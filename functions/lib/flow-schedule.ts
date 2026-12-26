import { json, verifyPassword, type Env } from './store'
import { cairoDay } from './flow-report'

type Plan = {
  id: string
  name: string
  start: string
  end: string
  lockOpen: boolean
  lockClose: boolean
  secret: string
}
type Config = { revision: string; plans: string }
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Cairo',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
export function windowDay(p: Pick<Plan, 'start' | 'end'>, ms: number) {
  const time = clock.format(ms),
    day = cairoDay(ms)
  if (p.start < p.end) return time >= p.start && time < p.end ? day : null
  if (time >= p.start) return day
  return time < p.end
    ? new Date(Date.parse(day + 'T00:00:00Z') - 86400000)
        .toISOString()
        .slice(0, 10)
    : null
}
async function encode(password: string) {
  const salt = crypto.randomUUID(),
    text = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    text.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: text.encode(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    key,
    256,
  )
  return (
    salt +
    ':' +
    Array.from(new Uint8Array(bits), (n) =>
      n.toString(16).padStart(2, '0'),
    ).join('')
  )
}
export async function schedule(
  db: NonNullable<Env['ECOSYSTEM_STORE_DB']>,
  scope: string[],
) {
  const where = 'store_id=? AND link=? AND actor=?'
  const row = await db
    .prepare('SELECT revision,plans FROM flow_schedule WHERE ' + where)
    .bind(...scope)
    .first<Config>()
  const plans: Plan[] = JSON.parse(row?.plans || '[]')
  const revision = row?.revision || ''
  const fail = (error: string) => json({ error }, 409)
  async function authorize(p: Plan, password: unknown) {
    if (typeof password !== 'string' || !password || password.length > 128)
      return fail('shift_password')
    const now = Date.now()
    const allowed = await db
      .prepare(
        'UPDATE flow_schedule SET attempts=CASE WHEN reset_at<=? THEN 1 ELSE attempts+1 END,reset_at=CASE WHEN reset_at<=? THEN ? ELSE reset_at END WHERE ' +
          where +
          ' AND revision=? AND (attempts<5 OR reset_at<=?) RETURNING attempts',
      )
      .bind(now, now, now + 60000, ...scope, revision, now)
      .first()
    if (!allowed) return fail('shift_wait')
    if (!(await verifyPassword(password, p.secret)))
      return fail('shift_password')
    await db
      .prepare(
        'UPDATE flow_schedule SET attempts=0 WHERE ' +
          where +
          ' AND revision=?',
      )
      .bind(...scope, revision)
      .first()
    return null
  }
  async function save(b: Record<string, unknown>) {
    if (b.revision !== revision) return fail('shift_changed')
    const old = plans.find((p) => p.id === b.plan)
    if (b.plan && !old) return fail('shift_changed')
    if (old?.secret) {
      const error = await authorize(old, b.password)
      if (error) return error
    }
    const next = plans.filter((p) => p !== old)
    if (b.remove !== true) {
      const { name, start, end, lockOpen, lockClose, newPassword } = b
      const valid = (v: unknown): v is string =>
        typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
      if (
        !valid(start) ||
        !valid(end) ||
        start === end ||
        typeof name !== 'string' ||
        !name.trim() ||
        name.length > 50 ||
        typeof lockOpen !== 'boolean' ||
        typeof lockClose !== 'boolean' ||
        next.length >= 24
      )
        return fail('shift_invalid')
      function spans(a: string, z: string) {
        return a < z
          ? [[a, z]]
          : [
              [a, '24:00'],
              ['00:00', z],
            ]
      }
      if (
        next.some(
          (p) =>
            p.name === name.trim() ||
            spans(start, end).some(([a, z]) =>
              spans(p.start, p.end).some(([x, y]) => a < y && x < z),
            ),
        )
      )
        return fail('shift_overlap')
      let secret = ''
      if (lockOpen || lockClose) {
        if (newPassword) {
          if (
            typeof newPassword !== 'string' ||
            newPassword.trim().length < 6 ||
            newPassword.length > 128
          )
            return fail('shift_length')
          secret = await encode(newPassword)
        } else if (old?.secret) secret = old.secret
        else return fail('shift_length')
      }
      next.push({
        id: old?.id || crypto.randomUUID(),
        name: name.trim(),
        start,
        end,
        lockOpen,
        lockClose,
        secret,
      })
    } else if (!old) return fail('shift_changed')
    next.sort((a, b) => a.start.localeCompare(b.start))
    const guard =
      'NOT EXISTS (SELECT 1 FROM flow_shifts WHERE ' +
      where +
      ' AND closed_at IS NULL AND plan_id=?)'
    const data = [crypto.randomUUID(), JSON.stringify(next)]
    const saved = revision
      ? await db
          .prepare(
            'UPDATE flow_schedule SET revision=?,plans=? WHERE ' +
              where +
              ' AND revision=? AND ' +
              guard +
              ' RETURNING revision',
          )
          .bind(...data, ...scope, revision, ...scope, old?.id || null)
          .first()
      : await db
          .prepare(
            'INSERT INTO flow_schedule(store_id,link,actor,revision,plans) SELECT ?,?,?,?,? WHERE ' +
              guard +
              ' ON CONFLICT DO NOTHING RETURNING revision',
          )
          .bind(...scope, ...data, ...scope, old?.id || null)
          .first()
    if (!saved) return fail('shift_changed')
    const persisted = await db
      .prepare('SELECT revision FROM flow_schedule WHERE ' + where)
      .bind(...scope)
      .first<{ revision: string }>()
    return persisted?.revision === data[0]
      ? json({ ok: true, revision: data[0] })
      : fail('shift_changed')
  }
  return {
    plans,
    revision,
    authorize,
    save,
    publicPlans: plans.map(({ secret, ...p }) => ({
      ...p,
      available: !!windowDay(p, Date.now()),
    })),
  }
}
