import { activities, goals, type HubProgress } from '../../shared/hub-onboarding'
import { safeHubReturn } from '../../shared/hub-navigation'
import { hash, json, type Database, type Env } from './store'

const schema = `CREATE TABLE IF NOT EXISTS hub_onboarding (
  user_id TEXT PRIMARY KEY REFERENCES hub_users(id) ON DELETE CASCADE,
  step INTEGER NOT NULL DEFAULT 1 CHECK(step BETWEEN 1 AND 4),
  activity TEXT NOT NULL DEFAULT '',
  goals TEXT NOT NULL DEFAULT '[]',
  destination TEXT,
  paused INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 0,
  verified INTEGER NOT NULL DEFAULT 0,
  otp_hash TEXT,
  sent_at INTEGER,
  attempts INTEGER NOT NULL DEFAULT 0
)`
const ready = new WeakSet<Database>()
async function ensure(db: Database) {
  if (!ready.has(db)) {
    await db.prepare(schema).run()
    ready.add(db)
  }
}

// Enrollment happens only at actual registration. Never infer it from an empty service list.
export async function enroll(db: Database, id: string, target: unknown, google = false) {
  await ensure(db)
  await db.prepare('INSERT OR IGNORE INTO hub_onboarding(user_id,destination,verified) VALUES(?,?,?)')
    .bind(id, safeHubReturn(target), Number(google)).run()
}

export async function progress(env: Env, id: string): Promise<HubProgress | null> {
  await ensure(env.DB!)
  const row = await env.DB!.prepare('SELECT step,activity,goals,destination,paused,completed,revision,verified FROM hub_onboarding WHERE user_id=?')
    .bind(id).first<{step:number; activity:HubProgress['activity']; goals:string; destination:string|null; paused:number; completed:number; revision:number; verified:number}>()
  if (!row) return null
  return { ...row, goals: JSON.parse(row.goals), destination: safeHubReturn(row.destination),
    paused: !!row.paused, completed: !!row.completed, verified: !!row.verified,
    canVerify: !!(env.RESEND_API_KEY && env.RESEND_FROM_EMAIL) && !row.verified }
}

export async function updateProgress(env: Env, user: { id:string; email:string }, data: Record<string, unknown>) {
  const db = env.DB!
  const current = await progress(env, user.id)
  const fail = (status:number) => json({ error: 'Unable to update setup' }, status)
  if (!current || current.completed) return fail(409)
  const { action, activity, goals: selected, step, revision } = data
  const now = Date.now()
  if (action === 'send' || action === 'verify') {
    if (!current.canVerify) return fail(409)
    if (action === 'send') {
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0')
      const digest = await hash(user.id + ':' + code)
      const sent = await db.prepare(`UPDATE hub_onboarding SET otp_hash=?,sent_at=?,attempts=0
        WHERE user_id=? AND verified=0 AND (sent_at IS NULL OR sent_at<=?) RETURNING user_id`)
        .bind(digest, now, user.id, now - 60000).first()
      if (!sent) return fail(429)
      const ok = await fetch('https://api.resend.com/emails', { method: 'POST',
        headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type':'application/json' },
        body: JSON.stringify({from:env.RESEND_FROM_EMAIL,to:[user.email],subject:'Daidar Hub · تأكيد البريد',
          text:'رمز التأكيد صالح لعشر دقائق. Your code is valid for 10 minutes. ' + code})
      }).then(r => r.ok).catch(() => false)
      if (!ok) {
        await db.prepare('UPDATE hub_onboarding SET otp_hash=NULL WHERE user_id=? AND sent_at=?').bind(user.id,now).run()
        return fail(502)
      }
    } else {
      if (typeof data.code !== 'string' || !/^\d{6}$/.test(data.code)) return fail(422)
      const digest = await hash(user.id + ':' + data.code)
      const checked = await db.prepare(`UPDATE hub_onboarding SET attempts=attempts+1,verified=(otp_hash=?),
        otp_hash=CASE WHEN otp_hash=? THEN NULL ELSE otp_hash END WHERE user_id=? AND verified=0
        AND otp_hash IS NOT NULL AND attempts<5 AND sent_at>? RETURNING verified`)
        .bind(digest,digest,user.id,now-600000).first<{verified:number}>()
      if (!checked?.verified) return fail(422)
    }
  } else {
    if (!['save','skip','resume','complete'].includes(String(action)) || typeof revision !== 'number' ||
        typeof step !== 'number' || !Number.isInteger(step) || step < 1 || step > 4 ||
        typeof activity !== 'string' || (activity !== '' && !activities.some(a => a === activity)) ||
        !Array.isArray(selected) || selected.length > goals.length || selected.some(g => !goals.includes(g)) ||
        (action === 'complete' && step !== 4)) return fail(422)
    const done = action === 'complete' || action === 'skip'
    const destination = done ? null : safeHubReturn(data.destination) || current.destination
    const saved = await db.prepare(`UPDATE hub_onboarding SET step=?,activity=?,goals=?,destination=?,paused=?,completed=?,revision=revision+1
      WHERE user_id=? AND revision=? AND completed=0 RETURNING user_id`)
      .bind(step,activity,JSON.stringify([...new Set(selected)]),destination,Number(action==='skip'),Number(action==='complete'),user.id,revision).first()
    if (!saved) return fail(409)
  }
  return json({ onboarding: await progress(env,user.id) })
}
