import { hubOffer } from '../../shared/dhub-plan'
import { resolveUserHubCatalog } from '../../shared/hub-service-registry'
import { approvedPartner, ecoUser, ecoLocalId, ecoPublish } from '../../shared/ecosystem'
import { storeAdapter } from '../../matjari/lib/ecosystem'
import { hubAdapter } from './ecosystem'
import { json, type Env } from './store'
import {
  getKashierConfig,
  createKashierPaymentSession,
  fetchKashierSessionStatus,
  isTrustedKashierUrl,
  verifyKashierWebhookSignature,
  parseKashierWebhookEvent,
  type KashierEnv,
} from '../../matjari/lib/kashier'

type BillingEnv = Env & KashierEnv & { KASHIER_FETCH?: typeof fetch }
type Payment = {
  id: string
  identity_id: string
  hub_id: string
  created: number
  mode: string
  session_id: string | null
  checkout: string | null
  transaction_id: string | null
  paid: number | null
  until_ms: number | null
  store_id: string | null
  synced: number | null
  state: string
}
const price = hubOffer.monthlyPrice
function monthEnd(start: number) {
  const d = new Date(start),
    day = d.getUTCDate()
  d.setUTCMonth(d.getUTCMonth() + 1, 1)
  const last = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
  ).getUTCDate()
  d.setUTCDate(Math.min(day, last))
  return d.getTime()
}

async function provision(e: BillingEnv, p: Payment) {
  const db = e.DB!,
    store = e.ECOSYSTEM_STORE_DB!,
    uid = p.identity_id
  if (!p.paid || !p.until_ms || p.until_ms <= Date.now()) return
  if ((await ecoLocalId(e, 'hub', uid)) !== p.hub_id)
    throw Error('Account changed')
  const sub = await db
    .prepare('SELECT status FROM hub_subscriptions WHERE id=?')
    .bind(p.id)
    .first()
  if (sub?.status !== 'active') throw Error('Inactive subscription')
  if (!p.synced) {
    for (const system of ['d_hub', 'flow']) {
      await ecoPublish(
        e,
        system,
        uid,
        p.id,
        'active',
        'D_hub',
        p.paid,
        p.until_ms,
      )
    }
    await db
      .prepare('UPDATE dhub_payments SET synced=1 WHERE id=?')
      .bind(p.id)
      .run()
  }
  if (p.store_id) return
  const local = await ecoLocalId(e, 'store', uid)
  if (!local) return
  const owner = await store
    .prepare(
      "SELECT u.store_id id FROM users u JOIN stores s ON s.id=u.store_id WHERE u.id=? AND u.role='merchant' AND u.is_active=1 AND NOT EXISTS (SELECT 1 FROM deleted_stores d WHERE d.store_id=s.id AND restored_at IS NULL)",
    )
    .bind(local)
    .first<{ id: string }>()
  if (!owner) return
  const notes = JSON.stringify({
    plan_id: 'gold',
    features: ['main_store', 'store_plan:gold'],
    payment_provider: 'dhub',
    dhub_id: p.id,
  })
  // Keep an existing longer contract intact. The bundle is billed only in Hub.
  const current = await store
    .prepare(
      'SELECT end_date,status FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1',
    )
    .bind(owner.id)
    .first()
  if (
    current?.status === 'suspended' ||
    (current?.status === 'active' &&
      Date.parse(String(current.end_date)) > p.until_ms)
  )
    return
  await store.batch([
    store
      .prepare(
        "INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price,notes,created_at,updated_at) VALUES(?,?,'D_hub','active',?,?,0,?,strftime('%Y-%m-%d %H:%M:%f','now'),datetime('now')) ON CONFLICT(id) DO NOTHING",
      )
      .bind(
        p.id,
        owner.id,
        new Date(p.paid).toISOString(),
        new Date(p.until_ms).toISOString(),
        notes,
      ),
    store
      .prepare(
        'UPDATE stores SET is_active=1 WHERE id=? AND EXISTS(SELECT 1 FROM subscriptions WHERE id=? AND store_id=stores.id)',
      )
      .bind(owner.id, p.id),
  ])
  const linked = await store
    .prepare('SELECT store_id FROM subscriptions WHERE id=?')
    .bind(p.id)
    .first()
  if (linked?.store_id !== owner.id) throw Error('Store changed')
  await storeAdapter({ ...e, DB: store }).sync(
    { id: uid, email: '', name: '', family: '', platform_admin: false },
    local,
  )
  await db
    .prepare('UPDATE dhub_payments SET store_id=? WHERE id=?')
    .bind(owner.id, p.id)
    .run()
}

export async function membership(
  request: Request,
  e: BillingEnv,
  hook = false,
) {
  const db = e.DB!,
    config = getKashierConfig(e),
    gateway = e.KASHIER_FETCH || fetch
  const url = new URL(request.url),
    now = Date.now()
  if (!e.ECOSYSTEM_DB || !e.ECOSYSTEM_STORE_DB)
    return json({ error: 'unavailable' }, 503)
  const identity = hook ? null : await ecoUser(request, e)
  if (!hook && !identity) return json({ error: 'login' }, 401)
  let p: Payment | null
  if (hook) {
    const data = await request.json()
    if (
      !config.configured ||
      !(await verifyKashierWebhookSignature(
        config.apiKey,
        request.headers.get('x-kashier-signature'),
        data,
      ))
    )
      return json({ error: 'signature' }, 403)
    const event = parseKashierWebhookEvent(data)
    p = await db
      .prepare('SELECT * FROM dhub_payments WHERE id=?')
      .bind(event.orderId)
      .first<Payment>()
    if (!p) return json({ error: 'missing' }, 404)
  } else {
    p = await db
      .prepare(
        "SELECT * FROM dhub_payments WHERE identity_id=? AND (state='pending' OR (state='paid' AND until_ms>?)) ORDER BY paid DESC, created DESC LIMIT 1",
      )
      .bind(identity!.id, now)
      .first<Payment>()
  }
  const enabled =
    config.configured &&
    (config.mode === 'live'
      ? url.origin === 'https://daidarsoluations.com'
      : url.hostname.endsWith('.pages.dev') || url.hostname === 'localhost')
  if (p?.state === 'pending') {
    if (!enabled || config.mode !== p.mode)
      return json({ error: 'gateway' }, 503)
    if (!p.session_id) {
      if (now - p.created < 120000) return json({ pending: true, enabled })
      await db
        .prepare(
          "UPDATE dhub_payments SET state='failed' WHERE id=? AND session_id IS NULL",
        )
        .bind(p.id)
        .run()
      return json({ error: 'retry' }, 409)
    }
    const result = await fetchKashierSessionStatus(
      config,
      p.session_id,
      gateway,
    ).catch(() => null)
    if (!result) return json({ error: 'verification_unavailable' }, 503)
    if (result.paid) {
      if (
        result.amount !== price ||
        result.currency !== hubOffer.currency ||
        !result.transactionId
      )
        return json({ error: 'verification' }, 409)
      const snapshot = JSON.stringify({
        productId: 'daidar-flow',
        product: 'D_hub',
        activity: 'D_hub',
        period: 'monthly',
        plan: 'd_hub',
        addons: [],
        devices: 1,
        total: price,
        paymentMode: 'kashier',
      })
      await db.batch([
        db
          .prepare(
            "UPDATE dhub_payments SET state='paid',paid=?,until_ms=?,transaction_id=? WHERE id=? AND state='pending'",
          )
          .bind(now, monthEnd(now), result.transactionId, p.id),
        db
          .prepare(
            "INSERT INTO hub_orders(id,order_number,user_id,snapshot,status,created_at,updated_at,reviewed_at) SELECT id,id,hub_id,?,'approved',created,paid,paid FROM dhub_payments WHERE id=? AND state='paid' ON CONFLICT(id) DO NOTHING",
          )
          .bind(snapshot, p.id),
        db
          .prepare(
            "INSERT INTO hub_subscriptions(id,user_id,source_order_id,product_id,snapshot,status,starts_at,expires_at,created_at) SELECT id,hub_id,id,'daidar-flow',?,'active',paid,until_ms,paid FROM dhub_payments WHERE id=? AND state='paid' ON CONFLICT(id) DO NOTHING",
          )
          .bind(snapshot, p.id),
      ])
      p = await db
        .prepare('SELECT * FROM dhub_payments WHERE id=?')
        .bind(p.id)
        .first<Payment>()
    } else if (
      ['EXPIRED', 'CANCELLED', 'CANCELED'].includes(
        result.rawStatus.toUpperCase(),
      )
    ) {
      await db
        .prepare(
          "UPDATE dhub_payments SET state='expired' WHERE id=? AND state='pending'",
        )
        .bind(p.id)
        .run()
      p = null
    } else {
      return json({
        pending: true,
        enabled,
        checkout:
          !hook && request.method === 'POST' && isTrustedKashierUrl(p.checkout)
            ? p.checkout
            : undefined,
      })
    }
  }
  if (p?.state === 'paid') {
    if (p.mode !== config.mode) return json({ error: 'mode' }, 409)
    await provision(e, p)
    if (hook) return json({ success: true })
  }
  // A complimentary grant must match both the linked Hub account and its live entitlement.
  let access =
    p?.state === 'paid' ? { id: p.id, start: p.paid, end: p.until_ms! } : null
  if (!access && !hook && !p) {
    const grant = await e.ECOSYSTEM_DB.prepare(
      "SELECT resource_id,starts_at,expires_at FROM ec_entitlements WHERE system='d_hub' AND plan='D_hub' AND user_id=? AND status='active' AND starts_at<=? AND expires_at>? AND resource_id LIKE 'grant-%' ORDER BY expires_at DESC LIMIT 1",
    )
      .bind(identity!.id, now, now)
      .first<{ resource_id: string; starts_at: number; expires_at: number }>()
    if (grant) {
      const hubId = await ecoLocalId(e, 'hub', identity!.id)
      const sub =
        hubId &&
        (await db
          .prepare(
            "SELECT expires_at FROM hub_subscriptions WHERE id=? AND user_id=? AND product_id='daidar-flow' AND status='active' AND starts_at<=? AND expires_at>? AND json_extract(snapshot,'$.plan')='d_hub' AND json_extract(snapshot,'$.paymentMode')='complimentary'",
          )
          .bind(grant.resource_id, hubId, now, now)
          .first<{ expires_at: number }>())
      if (sub)
        access = {
          id: grant.resource_id,
          start: grant.starts_at,
          end: Math.min(grant.expires_at, sub.expires_at),
        }
    }
  }
  if (access) {
    const link = await ecoLocalId(e, 'store', identity!.id)
    const hasStore =
      !!link &&
      !!(await e.ECOSYSTEM_STORE_DB.prepare(
        "SELECT 1 FROM users u JOIN stores s ON s.id=u.store_id WHERE u.id=? AND u.role='merchant' AND u.is_active=1 AND s.is_active=1 AND NOT EXISTS (SELECT 1 FROM deleted_stores WHERE store_id=s.id AND restored_at IS NULL)",
      )
        .bind(link)
        .first())
    const catalog = resolveUserHubCatalog(
      {
        authenticated: true,
        partner: await approvedPartner(e,identity!.id),
        hasStore,
        entitlements: [
          {
            system: 'd_hub',
            resource_id: access.id,
            status: 'active',
            plan: 'D_hub',
            starts_at: access.start,
            expires_at: access.end,
          },
        ],
      },
      url.searchParams.get('lang') === 'en' ? 'en' : 'ar',
    )
    const services = catalog.my_services
      .filter((item) => item.allowed)
      .map(({ key, label, route }) => ({ key, label, route }))
    return json({
      active: access.end > now,
      until: access.end,
      services,
      hasStore,
    })
  }
  if (hook || request.method === 'GET') return json({ enabled, active: false })
  if (!enabled) return json({ error: 'gateway' }, 503)
  const hub = await hubAdapter(e).ensureLocal(identity!)
  const id = 'dhub-' + crypto.randomUUID()
  await db
    .prepare(
      "INSERT OR IGNORE INTO dhub_payments(id,identity_id,hub_id,mode,created) SELECT ?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM dhub_payments WHERE identity_id=? AND state='paid' AND until_ms>?)",
    )
    .bind(id, identity!.id, hub, config.mode, now, identity!.id, now)
    .run()
  if (
    !(await db
      .prepare('SELECT id FROM dhub_payments WHERE id=?')
      .bind(id)
      .first())
  )
    return json({ error: 'retry' }, 409)
  const lang = url.searchParams.get('lang') === 'en' ? 'en' : 'ar'
  const redirect = url.origin + '/' + lang + '/hub/subscriptions'
  try {
    const session = await createKashierPaymentSession(
      config,
      {
        orderId: id,
        amount: price,
        currency: hubOffer.currency,
        customerEmail: identity!.email,
        customerReference: identity!.id,
        display: lang,
        merchantRedirect: redirect + '?dhub=return',
        cancelUrl: redirect,
        serverWebhook: url.origin + '/api/hub/membership/webhook',
      },
      gateway,
    )
    if (!isTrustedKashierUrl(session.sessionUrl))
      throw Error('Invalid checkout')
    await db
      .prepare(
        "UPDATE dhub_payments SET session_id=?,checkout=? WHERE id=? AND state='pending'",
      )
      .bind(session.kashierSessionId, session.sessionUrl, id)
      .run()
    if (
      !(await db
        .prepare(
          "SELECT 1 FROM dhub_payments WHERE id=? AND session_id=? AND state='pending'",
        )
        .bind(id, session.kashierSessionId)
        .first())
    )
      return json({ error: 'retry' }, 409)
    return json({ checkout: session.sessionUrl })
  } catch {
    await db
      .prepare(
        "UPDATE dhub_payments SET state='failed' WHERE id=? AND session_id IS NULL",
      )
      .bind(id)
      .run()
    return json({ error: 'gateway' }, 503)
  }
}
