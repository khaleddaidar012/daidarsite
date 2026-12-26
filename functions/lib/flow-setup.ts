import { hash, json, type Env } from './store'
import { flowConnections } from './flow-connections'

export async function flowSetup(
  env: Env,
  user: string,
  b: Record<string, unknown>,
) {
  const now = Date.now(),
    hub = env.DB!
  if (
    !(await hub
      .prepare(
        "SELECT 1 FROM hub_subscriptions WHERE user_id=? AND product_id='daidar-flow' AND status='active' AND (starts_at IS NULL OR starts_at<=?) AND (expires_at IS NULL OR expires_at>?)",
      )
      .bind(user, now, now)
      .first())
  )
    return json({ error: 'subscription' }, 403)
  const access = await flowConnections(env, user)
  if (!access.ok) return access
  type Link = {
    id: string
    store_id: string
    branch: string
    warehouse_id: string | null
    closed_at: number | null
  }
  const { history, warehouses } = (await access.json()) as {
    history: Link[]
    warehouses: { store_id: string; id: string }[]
  }
  const link = history.find((l) => l.id === b.id && l.closed_at === null)
  if (!link) return json({ error: 'forbidden' }, 403)
  const db = env.ECOSYSTEM_STORE_DB!,
    store = link.store_id
  const options = warehouses.filter((w) => w.store_id === store)
  const conflict = () => json({ error: 'conflict' }, 409)
  try {
    if (b.action === 'prepare' && !link.warehouse_id) {
      const warehouse = options.length
        ? options.find((w) => w.id === b.warehouse)?.id
        : 'flow-' + link.id
      if (
        !warehouse ||
        history.some(
          (l) =>
            !l.closed_at &&
            l.store_id === store &&
            l.warehouse_id === warehouse,
        )
      )
        return conflict()
      if (!options.length)
        await db
          .prepare(
            'INSERT INTO inventory_warehouses(store_id,id,name,is_default) SELECT ?,?,?,1 WHERE NOT EXISTS(SELECT 1 FROM inventory_warehouses WHERE store_id=? AND archived_at IS NULL) ON CONFLICT DO NOTHING',
          )
          .bind(store, warehouse, link.branch, store)
          .run()
      if (
        !(await db
          .prepare(
            'SELECT 1 FROM inventory_warehouses WHERE id=? AND store_id=? AND archived_at IS NULL',
          )
          .bind(warehouse, store)
          .first())
      )
        return conflict()
      const ok = await hub
        .prepare(
          'UPDATE flow_connections SET warehouse_id=? WHERE id=? AND user_id=? AND closed_at IS NULL AND warehouse_id IS NULL RETURNING id',
        )
        .bind(warehouse, link.id, user)
        .first()
      return ok ? json({ ok: true }) : conflict()
    }
    const w = link.warehouse_id
    if (!w || !options.some((o) => o.id === w)) return conflict()
    if (b.action === 'choices') {
      const rows = await db
        .prepare(
          'SELECT id,name,price FROM products p WHERE store_id=? AND is_available=1 AND NOT EXISTS (SELECT 1 FROM inventory_product_settings i WHERE i.store_id=p.store_id AND i.product_id=p.id) ORDER BY name LIMIT 5000',
        )
        .bind(store)
        .all()
      return json({ choices: rows.results })
    }
    const { product, qty, cost } = b
    const barcode =
      typeof b.barcode === 'string' ? b.barcode.trim() || null : null
    if (
      b.action !== 'opening' ||
      typeof product !== 'string' ||
      typeof qty !== 'number' ||
      !Number.isSafeInteger(qty) ||
      qty < 1 ||
      qty > 1000000 ||
      typeof cost !== 'number' ||
      !Number.isSafeInteger(cost) ||
      cost < 0 ||
      cost * qty > 1e12 ||
      (barcode && barcode.length > 100)
    )
      return json({ error: 'invalid' }, 400)
    if (
      !(await db
        .prepare(
          'SELECT 1 FROM products WHERE store_id=? AND id=? AND is_available=1',
        )
        .bind(store, product)
        .first())
    )
      return conflict()
    const settings = await db
      .prepare('SELECT basic_enabled FROM inventory_settings WHERE store_id=?')
      .bind(store)
      .first()
    if (settings && !settings.basic_enabled)
      return json({ error: 'disabled' }, 409)
    const id = crypto.randomUUID(),
      q = qty * 1000,
      value = qty * cost
    await db.batch([
      db
        .prepare(
          'INSERT INTO inventory_settings(store_id,basic_enabled) VALUES(?,1) ON CONFLICT(store_id) DO NOTHING',
        )
        .bind(store),
      db
        .prepare(
          'INSERT INTO inventory_product_settings(store_id,product_id,tracking_enabled,opening_recorded_at) VALUES(?,?,1,CURRENT_TIMESTAMP)',
        )
        .bind(store, product),
      db
        .prepare(
          'INSERT INTO inventory_variants(store_id,id,product_id,is_default,barcode) VALUES(?,?,?,1,?)',
        )
        .bind(store, id, product, barcode),
      db
        .prepare(
          'INSERT INTO inventory_items(store_id,id,variant_id,warehouse_id,on_hand_milli,stock_value_minor,last_purchase_cost_minor) VALUES(?,?,?,?,?,?,?)',
        )
        .bind(store, id, id, w, q, value, cost),
      db
        .prepare(
          "INSERT INTO inventory_operations(store_id,id,kind,payload_hash,actor_id,actor_name,source,result_json) VALUES(?,?,'opening',?,?,?,'flow','{}')",
        )
        .bind(store, id, await hash(JSON.stringify([user,store,w,product,qty,cost,barcode])), user, user),
      db
        .prepare(
          "INSERT INTO inventory_movements(store_id,id,operation_id,line_no,item_id,kind,before_milli,delta_milli,after_milli,value_before_minor,value_delta_minor,value_after_minor,reason) VALUES(?,?,?,0,?,'opening',0,?,?,0,?,?,'Flow opening stock')",
        )
        .bind(store, id, id, id, q, q, value, value),
    ])
    return json({ ok: true })
  } catch (err) {
    if (/UNIQUE constraint/.test(String(err))) return conflict()
    throw err
  }
}
