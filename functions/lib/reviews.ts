import { hash, json, sameOrigin, type Env } from './store'
import { recordAdminNotification } from './notifications'

export const REVIEW_INVITE_CODE = 'dr9x4k-7m2p'

export interface ClientReviewRow {
  id: string
  client_name: string
  client_role: string
  rating: number
  comment: string
  visible?: number
  created_at: number
}

const isUuid = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9-]{36}$/i.test(value)

export async function ensureReviews(env: Env) {
  await env.DB!.batch([
    env.DB!.prepare(
      'CREATE TABLE IF NOT EXISTS client_reviews(id TEXT PRIMARY KEY,client_name TEXT NOT NULL,client_role TEXT NOT NULL,rating INTEGER NOT NULL CHECK(rating>=1 AND rating<=5),comment TEXT NOT NULL,visible INTEGER NOT NULL DEFAULT 1 CHECK(visible IN(0,1)),created_at INTEGER NOT NULL)'
    ),
    env.DB!.prepare(
      'CREATE INDEX IF NOT EXISTS client_reviews_visible_created ON client_reviews(visible,created_at DESC)'
    ),
  ])
}

export async function listPublicReviews(env: Env) {
  if (!env.DB) return json({ reviews: [], stats: { count: 0, average: 0 } })
  await ensureReviews(env)
  const rows = await env.DB.prepare(
    'SELECT id,client_name,client_role,rating,comment,created_at FROM client_reviews WHERE visible=1 ORDER BY created_at DESC LIMIT 50'
  ).all<ClientReviewRow>()
  const reviews = rows.results || []
  const count = reviews.length
  const average = count
    ? Math.round((reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / count) * 10) / 10
    : 0
  return json({ reviews, stats: { count, average } })
}

export async function submitPublicReview(request: Request, env: Env) {
  if (!sameOrigin(request)) return json({ error: 'طلب غير مسموح' }, 403)
  if (!env.DB) return json({ error: 'قاعدة البيانات غير مهيأة حاليًا' }, 503)

  const raw = await request.text()
  if (raw.length > 6000) return json({ error: 'الطلب كبير جدًا' }, 413)

  let body: Record<string, unknown>
  try {
    body = JSON.parse(raw)
  } catch {
    return json({ error: 'بيانات غير صحيحة' }, 400)
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return json({ error: 'بيانات غير صحيحة' }, 422)
  }

  // Honeypot anti-bot field
  if (typeof body.website_url === 'string' && body.website_url.trim().length > 0) {
    return json({ success: true })
  }

  if (body.invite_code !== REVIEW_INVITE_CODE) {
    return json({ error: 'رابط تسجيل الرأي غير صالح' }, 403)
  }

  const clientName = typeof body.client_name === 'string' ? body.client_name.trim() : ''
  const clientRole = typeof body.client_role === 'string' ? body.client_role.trim() : ''
  const comment = typeof body.comment === 'string' ? body.comment.trim() : ''
  const rating = Number(body.rating)
  const id = isUuid(body.id) ? body.id : crypto.randomUUID()

  if (clientName.length < 2 || clientName.length > 100) {
    return json({ error: 'يرجى كتابة اسمك بشكل صحيح (من حرفين إلى ١٠٠ حرف).' }, 422)
  }
  if (clientRole.length < 2 || clientRole.length > 120) {
    return json({ error: 'يرجى كتابة المنصب أو اسم النشاط (من حرفين إلى ١٢٠ حرفًا).' }, 422)
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return json({ error: 'يرجى اختيار تقييم من ١ إلى ٥ نجوم.' }, 422)
  }
  if (comment.length < 10 || comment.length > 1200) {
    return json({ error: 'يرجى كتابة رأيك بشكل واضح (من ١٠ إلى ١٢٠٠ حرف).' }, 422)
  }

  await ensureReviews(env)

  // Rate-limit per IP (max 5 submissions per 15 minutes)
  const now = Date.now()
  try {
    const ipHash = await hash(request.headers.get('CF-Connecting-IP') || 'local')
    const key = `review:${ipHash}:${Math.floor(now / 900000)}`
    await env.DB.prepare(
      'INSERT INTO login_attempts(key,attempts,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1'
    )
      .bind(key, now + 900000)
      .run()
    const attempt = await env.DB.prepare('SELECT attempts FROM login_attempts WHERE key=?')
      .bind(key)
      .first<{ attempts: number }>()
    if ((attempt?.attempts || 0) > 5) {
      return json({ error: 'تم إرسال عدة تقييمات مؤخرًا. حاول مرة أخرى بعد قليل.' }, 429)
    }
  } catch {
    // Do not block valid review if login_attempts table is unavailable in a minimal test DB
  }

  const insertRes = (await env.DB.prepare(
    'INSERT OR IGNORE INTO client_reviews(id,client_name,client_role,rating,comment,visible,created_at) VALUES(?,?,?,?,?,1,?)'
  )
    .bind(id, clientName, clientRole, rating, comment, now)
    .run()) as { meta?: { changes?: number }; changes?: number }

  const saved = await env.DB.prepare(
    'SELECT id,client_name,client_role,rating,comment,created_at FROM client_reviews WHERE id=?'
  )
    .bind(id)
    .first<ClientReviewRow>()

  if (
    !saved ||
    saved.client_name !== clientName ||
    saved.client_role !== clientRole ||
    Number(saved.rating) !== rating ||
    saved.comment !== comment
  ) {
    return json({ error: 'تعذر حفظ التقييم، حدّث الصفحة وحاول مرة أخرى.' }, 409)
  }

  const inserted = (insertRes?.meta?.changes ?? insertRes?.changes ?? 0) === 1
  if (inserted) {
    try {
      await recordAdminNotification(env, {
        id: saved.id,
        actor: clientName,
        eventType: 'client_review',
        title: `تقييم جديد (${rating}/5 نجوم)`,
        detail: `${clientName} — ${clientRole}`,
        target: 'overview',
      })
    } catch {
      // Non-fatal notification failure
    }
  }

  return json({ success: true, review: saved }, 201)
}

export async function manageAdminReviews(request: Request, env: Env) {
  await ensureReviews(env)
  if (request.method === 'GET') {
    const rows = await env.DB!.prepare(
      'SELECT id,client_name,client_role,rating,comment,visible,created_at FROM client_reviews ORDER BY created_at DESC LIMIT 200'
    ).all<ClientReviewRow>()
    return json({ reviews: rows.results || [] })
  }

  if (request.method === 'POST') {
    const raw = await request.text()
    if (raw.length > 4000) return json({ error: 'الطلب كبير جدًا' }, 413)
    let body: Record<string, unknown>
    try {
      body = JSON.parse(raw)
    } catch {
      return json({ error: 'بيانات غير صحيحة' }, 400)
    }
    const id = typeof body.id === 'string' ? body.id.trim() : ''
    if (!id || id.length > 64) return json({ error: 'معرّف الرأي غير صحيح' }, 422)

    if (body.action === 'delete') {
      await env.DB!.prepare('DELETE FROM client_reviews WHERE id=?').bind(id).run()
      return json({ success: true })
    }
    if (body.action === 'toggle') {
      const visible = body.visible === 0 || body.visible === false ? 0 : 1
      await env.DB!.prepare('UPDATE client_reviews SET visible=? WHERE id=?').bind(visible, id).run()
      return json({ success: true, visible })
    }
    return json({ error: 'إجراء غير مدعوم' }, 422)
  }

  return json({ error: 'طريقة غير مسموحة' }, 405)
}
