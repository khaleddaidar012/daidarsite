import { partnerNotice } from './partner-notifications'
import { partnerTemporaryPrefix, passwordHash } from '../../matjari/lib/auth'
import type { PartnerProfile } from '../../shared/partners-types'
import { json, type Database, type Env } from './store'

async function ensureCustomerStores(db: Database) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS partner_customer_stores (
      store_id TEXT PRIMARY KEY REFERENCES stores(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      partner_id TEXT NOT NULL,
      referral_code TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare('CREATE INDEX IF NOT EXISTS partner_customer_stores_owner ON partner_customer_stores(partner_id, created_at)'),
  ])
}

export async function partnerCustomerStores(request: Request, env: Env, partner: PartnerProfile, locale: 'ar' | 'en') {
  const t = (ar: string, en: string) => locale === 'ar' ? ar : en
  const fail = (status: number, ar: string, en: string) => json({ error: t(ar, en) }, status)
  if (partner.status !== 'active' || partner.approval_status !== 'approved') {
    return fail(403, 'إنشاء المتاجر متاح للشركاء المعتمدين النشطين فقط.', 'An active approved partner account is required.')
  }
  const db = env.ECOSYSTEM_STORE_DB
  if (!db || !env.ECOSYSTEM_DB) return fail(503, 'خدمة المتاجر غير متاحة حاليًا.', 'Store service unavailable.')
  if (request.method === 'GET') {
    await ensureCustomerStores(db)
    const { results } = await db.prepare(`SELECT s.name, u.username FROM partner_customer_stores p
      JOIN stores s ON s.id=p.store_id JOIN users u ON u.id=p.user_id AND u.store_id=p.store_id
      WHERE p.partner_id=? AND u.role='merchant' ORDER BY p.created_at DESC, p.rowid DESC LIMIT 10`)
      .bind(partner.id).all()
    return json({ stores: results })
  }
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') return json({ error: 'JSON required' }, 415)
  const raw = await request.text()
  if (raw.length > 4096) return json({ error: 'Request too large' }, 413)
  let body: Record<string, unknown>
  try { body = JSON.parse(raw) } catch { return json({ error: 'Invalid JSON' }, 400) }
  const fields = ['store_name','activity_type','whatsapp_number','username','password']
  if (!body || typeof body !== 'object' || Object.keys(body).some(key => !fields.includes(key))) {
    return fail(400, 'بيانات غير مسموح بها.', 'Unexpected fields.')
  }
  const field = (key: string) => typeof body[key] === 'string' ? body[key].trim() : ''
  const name = field('store_name')
  const activity = field('activity_type') || 'عام'
  const phone = field('whatsapp_number').replace(/[\s()-]/g, '')
  const username = field('username')
  const password = body.password
  if (!name || name.length > 160 || activity.length > 100 || !/^\+?[0-9]{8,15}$/.test(phone)) {
    return fail(422, 'راجع اسم المتجر والنشاط ورقم واتساب العميل.', 'Check the name, business type and WhatsApp number.')
  }
  if (!/^[\p{L}\p{N}][\p{L}\p{N}._-]{2,63}$/u.test(username) || /^ecosystem-/i.test(username)) {
    return fail(422, 'استخدم من ٣ إلى ٦٤ حرفًا أو رقمًا لاسم المستخدم بدون مسافات أو بريد إلكتروني.', 'Use a username of 3–64 characters without spaces or an email address.')
  }
  if (typeof password !== 'string' || password.trim().length < 12 || password.length > 256 || password === username) {
    return fail(422, 'اختر كلمة مرور مؤقتة من ١٢ إلى ٢٥٦ حرفًا مختلفة عن اسم المستخدم.', 'Use a temporary password of 12–256 characters different from the username.')
  }

  const now = Date.now()
  const limit = await env.DB!.prepare(`INSERT INTO login_attempts(key, attempts, expires_at) VALUES(?,1,?)
    ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN expires_at<=? THEN 1 ELSE attempts+1 END,
    expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING attempts`)
    .bind('partner-store:' + partner.id, now + 3600000, now, now).first<{ attempts: number }>()
  if (!limit || limit.attempts > 20) return fail(429, 'محاولات كثيرة، جرّب بعد ساعة.', 'Too many attempts. Try again in an hour.')
  const taken = () => fail(409, 'اسم المستخدم محجوز. اختار اسم تاني.', 'Username taken. Choose another one.')
  if (await db.prepare('SELECT 1 FROM users WHERE username=? COLLATE NOCASE LIMIT 1').bind(username).first()) return taken()

  await ensureCustomerStores(db)
  const storeId = 'store-' + crypto.randomUUID()
  const userId = 'usr-' + crypto.randomUUID()
  const credential = partnerTemporaryPrefix + await passwordHash(password)
  // One Matjari transaction. No partner session transfer, paid conversion or trial claim.
  try {
    await db.batch([
      db.prepare("INSERT INTO stores(id,name,activity_type,whatsapp_number,is_active) VALUES(?,?,?,?,0)")
        .bind(storeId, name, activity, phone),
      db.prepare("INSERT INTO users(id,username,password,role,store_id,is_active) VALUES(?,?,?,'merchant',?,1)")
        .bind(userId, username, credential, storeId),
      db.prepare("INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price) VALUES(?,?,'الباقة المجانية','awaiting_activation',date('now'),date('now'),0)")
        .bind('sub-' + crypto.randomUUID(), storeId),
      db.prepare('INSERT INTO partner_customer_stores(store_id,user_id,partner_id,referral_code) VALUES(?,?,?,?)')
        .bind(storeId, userId, partner.id, partner.referral_code),
    ])
  } catch (err) {
    if (err instanceof Error && /UNIQUE constraint failed: users.username/i.test(err.message)) return taken()
    return fail(503, 'تعذر حفظ المتجر. راجع قائمة المتاجر قبل المحاولة مرة أخرى.', 'Could not save. Check your store list before retrying.')
  }
  // The store is already committed in a different database. Never retry creation on inbox failure.
  if (env.DB) await partnerNotice(env.DB, partner.id, 'customer_store', storeId,
    'تم إنشاء متجر العميل', 'Customer store created',
    'متجر «' + name + '» جاهز لتسليمه للعميل.', 'The store “' + name + '” is ready to hand over.')
    .run().catch(() => console.warn('Customer store notification unavailable'))
  return json({ store: { name, username } }, 201)
}
