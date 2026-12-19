import { FREE_TOOLS_HUB_SLUG, getFreeToolBySlug } from '../../src/data/tools'
import { growthConsent } from '../../shared/growth-context'
import { hash, json, sameOrigin, type Env } from './store'

const isTrackedPage = (slug: string) => slug === FREE_TOOLS_HUB_SLUG || !!getFreeToolBySlug(slug)
const kinds = ['visit', 'use', 'matjari', 'request']
const sources = ['direct','facebook','instagram','google','whatsapp','youtube','tiktok','referral']
const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' })

export async function collectToolEvent(request: Request, env: Env) {
  if (request.method !== 'POST') return json({ error: 'Method unavailable' }, 405)
  if (!sameOrigin(request) || request.headers.get('Sec-Fetch-Site') === 'cross-site') return json({ error: 'Forbidden' }, 403)
  const consent = growthConsent(request.headers.get('Cookie') || '')
  if (consent !== 'analytics' && consent !== 'marketing') return new Response(null, { status: 204 })
  if (/bot|crawler|spider|headless/i.test(request.headers.get('User-Agent') || '')) return new Response(null, { status: 204 })
  const reader = request.body?.getReader()
  if (!reader) return json({ error: 'Invalid event' }, 400)
  const decoder = new TextDecoder()
  let raw = ''
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > 512) { await reader.cancel(); return json({ error: 'Event too large' }, 413) }
    raw += decoder.decode(value, { stream: true })
  }
  let event
  try { event = JSON.parse(raw + decoder.decode()) } catch { return json({ error: 'Invalid event' }, 400) }
  if (!event || typeof event.slug !== 'string' || !isTrackedPage(event.slug) ||
    !kinds.includes(event.kind) || typeof event.session !== 'string' || !/^[a-f0-9-]{36}$/.test(event.session) ||
    !sources.includes(event.source)) return json({ error: 'Invalid event' }, 400)
  if (!env.DB) return json({ error: 'Storage unavailable' }, 503)

  const now = Date.now()
  const scope = new URL(request.url).origin
  const ip = request.headers.get('CF-Connecting-IP') || 'local'
  const rateKey = 'free-tools:' + await hash(scope + ':' + ip + ':' + Math.floor(now / 60000))
  const limit = await env.DB.prepare('INSERT INTO login_attempts(key,attempts,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1 RETURNING attempts')
    .bind(rateKey, now + 120000).first<{ attempts: number }>()
  if ((limit?.attempts ?? 0) > 60) return json({ error: 'Too many events' }, 429)
  if (limit?.attempts === 1) await env.DB.prepare('DELETE FROM login_attempts WHERE expires_at <= ? AND key LIKE ?').bind(now, 'free-tools:%').run()
  await env.DB.prepare('INSERT OR IGNORE INTO free_tool_events(scope,day,slug,kind,session_id,source,created_at) VALUES (?,?,?,?,?,?,?)')
    .bind(scope, dayFormat.format(now), event.slug, event.kind, await hash(scope + ':' + event.session), event.source, now).run()
  return new Response(null, { status: 204 })
}

export async function toolAnalytics(request: Request, env: Env) {
  const url = new URL(request.url)
  const admin = env.ADMIN_EMAIL!.trim().toLowerCase()
  const db = env.DB!
  if (request.method === 'POST') {
    let body
    try { body = await request.json() } catch { return json({ error: 'طلب غير صالح' }, 400) }
    const slug = body?.slug
    const through = body?.through
    if (typeof slug !== 'string' || !isTrackedPage(slug) || !Number.isSafeInteger(through) || through <= 0) {
      return json({ error: 'تنبيه غير صالح' }, 400)
    }
    const saved = await db.prepare(`
      INSERT INTO free_tool_reads(scope,admin,slug,through_seq)
      SELECT scope,?,slug,seq FROM free_tool_events WHERE scope=? AND slug=? AND seq=? AND kind='visit'
      ON CONFLICT(scope,admin,slug) DO UPDATE SET through_seq=MAX(through_seq,excluded.through_seq)
      RETURNING through_seq
    `).bind(admin, url.origin, slug, through).first<{ through_seq: number }>()
    return saved ? json({ ok: true }) : json({ error: 'الإشعار غير موجود أو تغيّر' }, 404)
  }
  if (request.method !== 'GET') return json({ error: 'غير مسموح' }, 405)
  const day = dayFormat.format(new Date())
  const inbox = await db.prepare(`
    SELECT e.slug, COUNT(*) AS count, MAX(e.seq) AS through, MAX(e.created_at) AS last_seen,
      (SELECT latest.source FROM free_tool_events latest WHERE latest.scope=e.scope AND latest.slug=e.slug AND latest.kind='visit' ORDER BY latest.seq DESC LIMIT 1) AS source
    FROM free_tool_events e LEFT JOIN free_tool_reads r ON r.scope=e.scope AND r.slug=e.slug AND r.admin=?
    WHERE e.scope=? AND e.kind='visit' AND e.day>=date(?, '-6 days') AND e.seq>COALESCE(r.through_seq,0)
    GROUP BY e.slug ORDER BY last_seen DESC
  `).bind(admin, url.origin, day).all()
  if (url.searchParams.get('inbox') === '1') return json({ inbox: inbox.results })
  const days = Number(url.searchParams.get('days') || 7)
  if (![1,7,30,90].includes(days)) return json({ error: 'الفترة غير صالحة' }, 400)
  const counts = await db.prepare(`
    SELECT slug, day, kind, COUNT(*) AS count FROM free_tool_events
    WHERE scope=? AND day BETWEEN date(?, ? || ' days') AND ?
    GROUP BY slug,day,kind ORDER BY day
  `).bind(url.origin, day, 1 - days, day).all()
  return json({ counts: counts.results, day })
}
