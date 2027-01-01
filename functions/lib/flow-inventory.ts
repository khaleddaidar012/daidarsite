import { hash, json, type Env } from './store'

type Snapshot = {
  id: string
  variant_id: string
  revision: number
  on_hand_milli: number
  reserved_milli: number
  stock_value_minor: number
  last_purchase_cost_minor: number
  quantity_step_milli: number
  low_stock_milli: number
}
const joins = `FROM inventory_items i
 JOIN inventory_warehouses w ON w.store_id=i.store_id AND w.id=i.warehouse_id AND w.archived_at IS NULL
 JOIN inventory_settings s ON s.store_id=i.store_id AND s.basic_enabled=1
 JOIN inventory_variants v ON v.store_id=i.store_id AND v.id=i.variant_id AND v.archived_at IS NULL
 JOIN inventory_product_settings p ON p.store_id=i.store_id AND p.product_id=v.product_id AND p.archived_at IS NULL AND p.tracking_enabled=1`
const scopeWhere = ' WHERE i.store_id=? AND i.warehouse_id=? AND i.variant_id=?'
const source = joins + scopeWhere

// A variant's latest pricing event is scoped to the store and shared across
// warehouses. Keep targets separate from the actual cost and movement ledgers.
export const pricingJoin = `LEFT JOIN inventory_operations pr ON pr.store_id=v.store_id AND pr.id=(
 SELECT op.id FROM inventory_operations op
 WHERE op.store_id=v.store_id AND op.reference=v.id AND op.kind='pricing'
 ORDER BY op.created_at DESC,op.rowid DESC LIMIT 1)`

const minor = (n: unknown): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= 1e12

async function updatePricing(
  db: NonNullable<Env['ECOSYSTEM_STORE_DB']>,
  actor: string,
  store: string,
  warehouse: string,
  b: Record<string, unknown>,
) {
  const { variant, price, profit, previous, pricingId, revision } = b
  if (
    typeof variant !== 'string' ||
    !minor(price) ||
    !price ||
    !minor(previous) ||
    !(profit === null || minor(profit)) ||
    !(pricingId === null || typeof pricingId === 'string') ||
    !minor(revision)
  )
    return json({ error: 'pricing_invalid' }, 400)
  const id = crypto.randomUUID()
  const result = JSON.stringify({ price, profit, previous })
  const digest = await hash(
    JSON.stringify([store, actor, variant, pricingId, result]),
  )
  // Only this event can authorize the two conditional price writes in this batch.
  const batch = [
    db
      .prepare(
        `INSERT INTO inventory_operations
    (store_id,id,kind,payload_hash,actor_id,actor_name,source,reference,result_json)
    SELECT i.store_id,?,'pricing',?,?,?,'flow',v.id,?
    ${joins} JOIN products prod ON prod.store_id=v.store_id AND prod.id=v.product_id
    ${pricingJoin} ${scopeWhere}
    AND i.revision=? AND pr.id IS ? AND coalesce(v.sale_price_minor,round(prod.price*100))=?
    RETURNING id`,
      )
      .bind(
        id,
        digest,
        actor,
        actor,
        result,
        store,
        warehouse,
        variant,
        revision,
        pricingId,
        previous,
      ),
  ]
  if (price !== previous) {
    batch.push(
      db
        .prepare(
          `UPDATE products SET price=?/100.0,updated_at=datetime('now')
        WHERE store_id=? AND id=(SELECT product_id FROM inventory_variants WHERE store_id=? AND id=? AND is_default=1)
        AND EXISTS (SELECT 1 FROM inventory_operations WHERE store_id=? AND id=?)`,
        )
        .bind(price, store, store, variant, store, id),
      db
        .prepare(
          `UPDATE inventory_variants SET sale_price_minor=CASE WHEN is_default=1 THEN NULL ELSE ? END
        WHERE store_id=? AND id=? AND EXISTS (SELECT 1 FROM inventory_operations WHERE store_id=? AND id=?)`,
        )
        .bind(price, store, variant, store, id),
    )
  }
  const [op] = (await db.batch(batch)) as { results: unknown[] }[]
  return op.results.length
    ? json({ ok: true })
    : json({ error: 'inventory_changed' }, 409)
}

export async function manageStock(
  db: NonNullable<Env['ECOSYSTEM_STORE_DB']>,
  actor: string,
  store: string,
  warehouse: string,
  b: Record<string, unknown>,
) {
  const fail = (error = 'inventory_invalid') => json({ error }, 409)
  if (b.action === 'pricing')
    return updatePricing(db, actor, store, warehouse, b)
  const { qty, variant, reason } = b
  if (
    typeof variant !== 'string' ||
    typeof qty !== 'number' ||
    !Number.isSafeInteger(qty) ||
    qty < 0 ||
    qty > 1e12
  )
    return fail()
  const scope = [store, warehouse, variant]
  const item = await db
    .prepare('SELECT i.*,p.quantity_step_milli,v.low_stock_milli ' + source)
    .bind(...scope)
    .first<Snapshot>()
  if (!item || b.revision !== item.revision) return fail('inventory_changed')
  if (qty % item.quantity_step_milli) return fail()
  if (b.action === 'threshold') {
    if (b.previous !== item.low_stock_milli) return fail('inventory_changed')
    const ok = await db
      .prepare(
        'UPDATE inventory_variants SET low_stock_milli=? WHERE store_id=? AND id=? AND low_stock_milli=? AND EXISTS(SELECT 1 ' +
          source +
          ' AND i.revision=?) RETURNING id',
      )
      .bind(qty, store, variant, item.low_stock_milli, ...scope, item.revision)
      .first()
    return ok ? json({ ok: true }) : fail('inventory_changed')
  }
  if (
    b.action !== 'count' ||
    typeof reason !== 'string' ||
    !reason.trim() ||
    reason.length > 200
  )
    return fail()
  const before = item.on_hand_milli,
    delta = qty - before
  if (qty < item.reserved_milli) return fail('inventory_reserved')
  if (!delta) return fail('inventory_same')
  const value = item.stock_value_minor
  // Round the value of the movement, matching the sale ledger.
  const cost = before > 0 ? value : item.last_purchase_cost_minor
  const basis = before > 0 ? before : 1000
  const diff =
    Number(
      (BigInt(cost) * BigInt(Math.abs(delta)) + BigInt(Math.floor(basis / 2))) /
        BigInt(basis),
    ) * Math.sign(delta)
  const after = value + diff
  if (!Number.isSafeInteger(after) || after < 0 || after > 1e12) return fail()
  const id = crypto.randomUUID(),
    digest = await hash(
      JSON.stringify([actor, ...scope, item.revision, qty, reason]),
    )
  const results = await db.batch([
    db
      .prepare(
        `INSERT INTO inventory_operations(store_id,id,kind,payload_hash,actor_id,actor_name,source,result_json)
 SELECT ?,?,'adjustment',?,?,?,'flow','{}' ${source} AND i.revision=? AND i.on_hand_milli=? AND i.reserved_milli=? AND i.stock_value_minor=? AND i.id=? RETURNING id`,
      )
      .bind(
        store,
        id,
        digest,
        actor,
        actor,
        ...scope,
        item.revision,
        before,
        item.reserved_milli,
        value,
        item.id,
      ),
    db
      .prepare(
        `INSERT INTO inventory_movements(store_id,id,operation_id,line_no,item_id,kind,before_milli,delta_milli,after_milli,value_before_minor,value_delta_minor,value_after_minor,reason)
 SELECT store_id,id,id,0,?,'adjustment',?,?,?,?,?,?,? FROM inventory_operations WHERE store_id=? AND id=?`,
      )
      .bind(
        item.id,
        before,
        delta,
        qty,
        value,
        diff,
        after,
        reason.trim(),
        store,
        id,
      ),
    db
      .prepare(
        'UPDATE inventory_items SET on_hand_milli=?,stock_value_minor=?,revision=revision+1,last_movement_at=CURRENT_TIMESTAMP WHERE store_id=? AND id=? AND EXISTS(SELECT 1 FROM inventory_movements WHERE store_id=? AND id=?)',
      )
      .bind(qty, after, store, item.id, store, id),
  ])
  const [op] = results as { results: unknown[] }[]
  return op.results.length ? json({ ok: true }) : fail('inventory_changed')
}
