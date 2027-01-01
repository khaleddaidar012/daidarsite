import { hash, json, type Env } from './store'
import { accounts, supplierKinds } from './flow-accounts'
import { stockRows } from './flow-sale'

const fail = (error = 'invalid', status = 400) => json({ error }, status)
const changed = () => fail('inventory_changed', 409)
const units = (n: unknown): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= 1e12
type Snapshot = {
  id: string
  rev: number
  q: number
  reserved: number
  value: number
  step: number
  name: string
  label: string
}
type Party = { id: string; name: string; balance: number }

export async function warehouses(
  env: Env,
  actor: string,
  store: string,
  ledger: string,
  b: Record<string, unknown>,
) {
  const db = env.ECOSYSTEM_STORE_DB!
  // The authenticated branch owns the cash journal, the selected warehouse owns the stock.
  const account = await accounts(env, actor, store, ledger, {})
  if (!account.ok) return account
  const { customers, suppliers } = (await account.json()) as {
    customers: Party[]
    suppliers: Party[]
  }
  if (b.action === 'warehouses') {
    const locations = await db
      .prepare(
        'SELECT id,name FROM inventory_warehouses WHERE store_id=? AND archived_at IS NULL ORDER BY created_at,rowid',
      )
      .bind(store)
      .all()
    const rows = await stockRows(env, store)
    if (rows.results.length > 5000) return fail('limit', 413)
    const movements = await db
      .prepare(
        `SELECT * FROM (
     SELECT m.id,m.kind,m.created_at,m.before_milli,m.after_milli,m.reason,m.operation_id,m.notes,i.warehouse_id warehouseId,w.name warehouse,p.name,v.name label,
     row_number() OVER(PARTITION BY i.warehouse_id ORDER BY m.rowid DESC) AS rn,m.rowid seq
     FROM inventory_movements m JOIN inventory_items i ON i.store_id=m.store_id AND i.id=m.item_id
     JOIN inventory_warehouses w ON w.store_id=i.store_id AND w.id=i.warehouse_id AND w.archived_at IS NULL
     JOIN inventory_variants v ON v.store_id=i.store_id AND v.id=i.variant_id
     JOIN products p ON p.store_id=v.store_id AND p.id=v.product_id
     WHERE m.store_id=?) WHERE rn<=20 ORDER BY seq DESC`,
      )
      .bind(store)
      .all()
    return json({
      locations: locations.results,
      items: rows.results,
      history: movements.results,
      customers,
      suppliers,
    })
  }
  const name =
    typeof b.name === 'string' ? b.name.trim().replace(/\s+/g, ' ') : ''
  if (b.action === 'createWarehouse') {
    if (!name || name.length > 80) return fail()
    const created = await db
      .prepare(
        `INSERT INTO inventory_warehouses(store_id,id,name)
      SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM inventory_warehouses WHERE store_id=? AND archived_at IS NULL AND trim(name)=? COLLATE NOCASE) RETURNING id`,
      )
      .bind(store, crypto.randomUUID(), name, store, name)
      .first()
    return created ? json(created) : fail('duplicate_warehouse', 409)
  }
  const {
    ref,
    warehouseId,
    variant,
    qty,
    kind,
    revision,
    price,
    paid,
    party,
    balance,
  } = b
  if (
    typeof ref !== 'string' ||
    !/^wh-[a-f0-9-]{36}$/.test(ref) ||
    typeof warehouseId !== 'string' ||
    typeof variant !== 'string' ||
    !units(qty) ||
    !qty ||
    !units(revision) ||
    !['in', 'internal', 'customer', 'supplier'].includes(String(kind))
  )
    return fail()
  const incoming = kind === 'in',
    supplier = kind === 'supplier',
    financial = supplier || kind === 'customer'
  if (
    !units(price) ||
    !units(paid) ||
    !Number.isSafeInteger(price * qty) ||
    (!financial && paid !== 0) ||
    (financial &&
      (!price ||
        !name ||
        name.length > 80 ||
        typeof party !== 'string' ||
        (!party && b.create !== true) ||
        typeof balance !== 'number' ||
        !Number.isSafeInteger(balance)))
  )
    return fail()
  const total = Math.round((qty * price) / 1000)
  if (paid > total || total > 1e12 || (financial && !total)) return fail()
  const digest = await hash(
    JSON.stringify([
      actor,
      ledger,
      warehouseId,
      variant,
      qty,
      revision,
      kind,
      price,
      paid,
      name,
      party,
      balance,
      b.create,
    ]),
  )
  const previous = () =>
    db
      .prepare(
        'SELECT payload_hash FROM inventory_operations WHERE store_id=? AND id=?',
      )
      .bind(store, ref)
      .first<{ payload_hash: string }>()
  const prior = await previous()
  if (prior)
    return prior.payload_hash === digest ? json({ ok: true, ref }) : changed()
  const location = await db
    .prepare(
      'SELECT name FROM inventory_warehouses WHERE store_id=? AND id=? AND archived_at IS NULL',
    )
    .bind(store, warehouseId)
    .first<{ name: string }>()
  if (!location) return fail('warehouse_required', 403)
  const stock = await db
    .prepare(
      `SELECT i.id,i.revision rev,i.on_hand_milli q,i.reserved_milli reserved,i.stock_value_minor value,ip.quantity_step_milli step,p.name,v.name label
    FROM inventory_variants v JOIN products p ON p.store_id=v.store_id AND p.id=v.product_id
    JOIN inventory_product_settings ip ON ip.store_id=v.store_id AND ip.product_id=v.product_id AND ip.tracking_enabled=1 AND ip.archived_at IS NULL
    JOIN inventory_settings s ON s.store_id=v.store_id AND s.basic_enabled=1
    LEFT JOIN inventory_items i ON i.store_id=v.store_id AND i.variant_id=v.id AND i.warehouse_id=?
    WHERE v.store_id=? AND v.id=? AND v.archived_at IS NULL`,
    )
    .bind(warehouseId, store, variant)
    .first<Snapshot>()
  if (!stock || revision !== (stock.rev ?? 0) || qty % stock.step)
    return changed()
  const before = stock.q ?? 0,
    old = stock.value ?? 0,
    delta = incoming ? qty : -qty,
    after = before + delta
  if (after < (stock.reserved ?? 0) || !units(after))
    return fail('inventory_reserved', 409)
  const change = incoming
    ? total
    : -Number(
        (BigInt(old) * BigInt(qty) + BigInt(Math.floor(before / 2))) /
          BigInt(before),
      )
  if (!units(old + change)) return fail()
  const item = stock.id || crypto.randomUUID(),
    parties = supplier ? suppliers : customers,
    table = supplier ? 'inventory_suppliers' : 'flow_customers'
  const who = parties.find((p) => p.id === party)
  if (
    financial &&
    (party
      ? !who || who.name !== name || who.balance !== balance
      : balance !== 0 ||
        parties.some((p) => p.name.trim().toLowerCase() === name.toLowerCase()))
  )
    return changed()
  const person = who?.id || crypto.randomUUID()
  const reason = incoming
    ? 'إضافة رصيد'
    : supplier
      ? 'مرتجع لمورد'
      : financial
        ? 'توريد لعميل'
        : 'سحب داخلي'
  const memo = [
    location.name,
    stock.name,
    stock.label,
    qty / 1000,
    financial ? name : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const batch = []
  if (!stock.id)
    batch.push(
      db
        .prepare(
          'INSERT INTO inventory_items(store_id,id,variant_id,warehouse_id) VALUES(?,?,?,?)',
        )
        .bind(store, item, variant, warehouseId),
    )
  if (financial && !who)
    batch.push(
      db
        .prepare(
          `INSERT INTO ${table}(store_id,id,name)
    VALUES(?,?,CASE WHEN NOT EXISTS(SELECT 1 FROM ${table} WHERE store_id=? AND trim(name)=? COLLATE NOCASE) THEN ? END)`,
        )
        .bind(store, person, store, name, name),
    )
  // A stale stock snapshot must abort the entire D1 batch, including party creation.
  batch.push(
    db
      .prepare(
        `INSERT INTO inventory_operations(store_id,id,kind,payload_hash,actor_id,actor_name,source,reference,result_json)
    VALUES(?,?,?,CASE WHEN EXISTS(
      SELECT 1 FROM inventory_items i JOIN inventory_warehouses w ON w.id=i.warehouse_id AND w.store_id=i.store_id AND w.archived_at IS NULL
      JOIN inventory_variants v ON v.store_id=i.store_id AND v.id=i.variant_id AND v.archived_at IS NULL
      JOIN inventory_product_settings ip ON ip.store_id=v.store_id AND ip.product_id=v.product_id AND ip.tracking_enabled=1 AND ip.archived_at IS NULL
      WHERE i.store_id=? AND i.id=? AND i.warehouse_id=? AND i.variant_id=? AND i.revision=? AND i.on_hand_milli=? AND i.reserved_milli=? AND i.stock_value_minor=? AND ip.quantity_step_milli=?
    ) THEN ? END,?,?,'flow',?,?)`,
      )
      .bind(
        store,
        ref,
        incoming ? 'receipt' : 'withdrawal',
        store,
        item,
        warehouseId,
        variant,
        revision,
        before,
        stock.reserved ?? 0,
        old,
        stock.step,
        digest,
        actor,
        actor,
        ref,
        JSON.stringify({
          ledger,
          kind,
          price,
          total,
          paid,
          party: financial ? person : null,
        }),
      ),
  )
  batch.push(
    db
      .prepare(
        `INSERT INTO inventory_movements(store_id,id,operation_id,line_no,item_id,kind,before_milli,delta_milli,after_milli,value_before_minor,value_delta_minor,value_after_minor,reason,notes)
    VALUES(?,?,?,0,?,?,?,?,?,?,?,?,?,?)`,
      )
      .bind(
        store,
        ref,
        ref,
        item,
        incoming ? 'receipt' : 'withdrawal',
        before,
        delta,
        after,
        old,
        change,
        old + change,
        reason,
        memo,
      ),
  )
  batch.push(
    db
      .prepare(
        `UPDATE inventory_items SET on_hand_milli=?,stock_value_minor=?,revision=revision+1,last_movement_at=CURRENT_TIMESTAMP,
    last_purchase_cost_minor=CASE WHEN ? THEN ? ELSE last_purchase_cost_minor END WHERE store_id=? AND id=?`,
      )
      .bind(after, old + change, incoming ? 1 : 0, price, store, item),
  )
  if (financial)
    batch.push(
      db
        .prepare(
          `INSERT INTO flow_book(store_id,warehouse,ref,kind,cash,due,party,memo,actor,digest)
    VALUES(?,?,?,?,?,CASE WHEN EXISTS(SELECT 1 FROM ${table} WHERE store_id=? AND id=? AND name=? ${supplier ? 'AND archived_at IS NULL' : ''})
      AND (SELECT coalesce(sum(due),0) FROM flow_book WHERE store_id=? AND warehouse=? AND party=? AND kind ${supplier ? '' : 'NOT'} IN ${supplierKinds})=? THEN ? END,?,?,?,?)`,
        )
        .bind(
          store,
          ledger,
          ref,
          supplier ? 'warehouse_supplier' : 'warehouse_customer',
          paid,
          store,
          person,
          name,
          store,
          ledger,
          person,
          balance,
          (supplier ? -1 : 1) * (total - paid),
          person,
          memo,
          actor,
          digest,
        ),
    )
  try {
    await db.batch(batch)
  } catch (e) {
    if ((await previous())?.payload_hash === digest)
      return json({ ok: true, ref })
    if (/constraint/i.test(String(e))) return changed()
    throw e
  }
  return json({ ok: true, ref })
}
