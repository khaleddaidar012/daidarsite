import { hash, json, type Env } from './store'
import { cairoDay, dayStart } from './flow-report'

const amount = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= 1e12
const fail = (error = 'invalid', status = 400) => json({ error }, status)
const scope = 'store_id=? AND warehouse=?'
const supplierKinds = "('pay','payable','purchase')"

export async function accounts(
  env: Env,
  user: string,
  store: string,
  warehouse: string,
  b: Record<string, unknown>,
) {
  const now = Date.now(),
    db = env.ECOSYSTEM_STORE_DB!
  if (
    !(await env
      .DB!.prepare(
        "SELECT 1 FROM hub_subscriptions WHERE user_id=? AND product_id='daidar-flow' AND status='active' AND (starts_at IS NULL OR starts_at<=?) AND (expires_at IS NULL OR expires_at>?)",
      )
      .bind(user, now, now)
      .first())
  )
    return fail('subscription', 403)
  const keys = [store, warehouse]
  if (
    !(await db
      .prepare(
        'SELECT 1 FROM inventory_warehouses WHERE store_id=? AND id=? AND archived_at IS NULL',
      )
      .bind(...keys)
      .first())
  )
    return fail('warehouse_required', 403)
  if (
    !(await db
      .prepare(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='flow_book'",
      )
      .first())
  )
    return fail('book_setup', 503)
  const { kind, ref, party, qty, cost, variant } = b
  if (kind === undefined) {
    const start = dayStart(cairoDay(now))
    const cursor = amount(b.before) ? b.before : Number.MAX_SAFE_INTEGER
    const parties = (supplier: boolean) =>
      db
        .prepare(
          `SELECT p.id,p.name,coalesce(sum(f.due),0) balance FROM ${supplier ? 'inventory_suppliers' : 'flow_customers'} p
     LEFT JOIN flow_book f ON f.store_id=p.store_id AND f.warehouse=? AND f.party=p.id AND f.kind ${supplier ? '' : 'NOT'} IN ${supplierKinds}
     WHERE p.store_id=? ${supplier ? 'AND (p.archived_at IS NULL OR f.party IS NOT NULL)' : ''} GROUP BY p.id ORDER BY balance DESC,p.name`,
        )
        .bind(warehouse, store)
    const [totals, rows, suppliers, customers] = (await db.batch([
      db
        .prepare(
          `SELECT coalesce(sum(cash),0) balance,
      coalesce(sum(cash) FILTER(WHERE cash>0 AND created_at>=?),0) incoming,
      -coalesce(sum(cash) FILTER(WHERE cash<0 AND created_at>=?),0) outgoing
      FROM flow_book WHERE ${scope}`,
        )
        .bind(start, start, ...keys),
      db
        .prepare(
          `SELECT * FROM (SELECT seq,kind,cash,due,memo,ref,created_at,
        sum(cash) OVER (ORDER BY seq) balance FROM flow_book WHERE ${scope} AND seq<?)
        ORDER BY seq DESC LIMIT 31`,
        )
        .bind(...keys, cursor),
      parties(true),
      parties(false),
    ])) as { results: Record<string, unknown>[] }[]
    return json({
      ...totals.results[0],
      rows: rows.results.slice(0, 30),
      more: rows.results.length > 30,
      suppliers: suppliers.results,
      customers: customers.results,
    })
  }
  if (
    typeof ref !== 'string' ||
    !/^book-[a-f0-9-]{36}$/.test(ref) ||
    typeof kind !== 'string'
  )
    return fail()
  const note = typeof b.note === 'string' ? b.note.trim() : ''
  if (note.length > 120) return fail()
  if (kind === 'supplier' || kind === 'customer') {
    if (!note) return fail()
    const table = kind === 'supplier' ? 'inventory_suppliers' : 'flow_customers'
    await db
      .prepare(
        `INSERT INTO ${table}(store_id,id,name) VALUES(?,?,?) ON CONFLICT DO NOTHING`,
      )
      .bind(store, ref, note)
      .run()
    return (await db
      .prepare(`SELECT 1 FROM ${table} WHERE store_id=? AND id=? AND name=?`)
      .bind(store, ref, note)
      .first())
      ? json({ ok: true })
      : fail('conflict', 409)
  }
  if (
    ![
      'deposit',
      'expense',
      'receive',
      'pay',
      'receivable',
      'payable',
      'purchase',
    ].includes(kind) ||
    !amount(b.amount)
  )
    return fail()
  const purchase = kind === 'purchase',
    supplier = ['payable', 'pay', 'purchase'].includes(kind)
  const person = !['deposit', 'expense'].includes(kind)
  let memo = note
  if (person) {
    if (typeof party !== 'string') return fail()
    const who = await db
      .prepare(
        `SELECT name FROM ${supplier ? 'inventory_suppliers' : 'flow_customers'} WHERE store_id=? AND id=? ${supplier ? 'AND archived_at IS NULL' : ''}`,
      )
      .bind(store, party)
      .first<{ name: string }>()
    if (!who) return fail()
    memo = [who.name, note].filter(Boolean).join(' · ')
  }
  const paid = b.amount
  if (!purchase && !paid) return fail()
  const cash = ['pay', 'purchase', 'expense'].includes(kind)
    ? -paid
    : ['receive', 'deposit'].includes(kind)
      ? paid
      : 0
  let due = ['pay', 'receive'].includes(kind)
    ? -paid
    : ['receivable', 'payable'].includes(kind)
      ? paid
      : 0
  const digest = await hash(
    JSON.stringify([
      user,
      warehouse,
      kind,
      paid,
      note,
      party,
      variant,
      qty,
      cost,
    ]),
  )
  const previous = () =>
    db
      .prepare(
        'SELECT digest FROM flow_book WHERE store_id=? AND ref=? AND digest IS NOT NULL',
      )
      .bind(store, ref)
      .first<{ digest: string }>()
  const replay = (d: string) =>
    d === digest ? json({ ok: true }) : fail('conflict', 409)
  const saved = await previous()
  if (saved) return replay(saved.digest)
  const batch = []
  if (purchase) {
    if (
      typeof variant !== 'string' ||
      !amount(qty) ||
      !qty ||
      !amount(cost) ||
      !cost ||
      !Number.isSafeInteger(qty * cost)
    )
      return fail()
    const total = Math.round((qty * cost) / 1000)
    if (!amount(total) || total === 0 || paid > total) return fail()
    due = total - paid
    const item = await db
      .prepare(
        `SELECT i.id,i.revision,p.name,v.name label FROM inventory_items i
      JOIN inventory_settings s ON s.store_id=i.store_id AND s.basic_enabled=1
      JOIN inventory_variants v ON v.store_id=i.store_id AND v.id=i.variant_id AND v.archived_at IS NULL
      JOIN inventory_product_settings ip ON ip.store_id=v.store_id AND ip.product_id=v.product_id AND ip.tracking_enabled=1 AND ip.archived_at IS NULL
      JOIN products p ON p.store_id=v.store_id AND p.id=v.product_id
      WHERE i.store_id=? AND i.warehouse_id=? AND i.variant_id=? AND ?%ip.quantity_step_milli=0`,
      )
      .bind(...keys, variant, qty)
      .first<{ id: string; revision: number; name: string; label: string }>()
    if (!item) return fail()
    memo += ' · ' + item.name + ' ' + item.label + ' × ' + qty / 1000
    // A missing movement (including a stale revision) fails the receipt FK and rolls back the entire D1 batch.
    batch.push(
      db
        .prepare(
          "INSERT INTO inventory_operations(store_id,id,kind,payload_hash,actor_id,actor_name,source,result_json) VALUES(?,?,'receipt',?,?,?,'flow','{}')",
        )
        .bind(store, ref, digest, user, user),
      db
        .prepare(
          "INSERT INTO inventory_purchase_orders(store_id,id,supplier_id,warehouse_id,purchased_on,status,actor_id) VALUES(?,?,?,?,?,'received',?)",
        )
        .bind(store, ref, party, warehouse, cairoDay(now), user),
      db
        .prepare(
          'INSERT INTO inventory_purchase_lines(store_id,id,purchase_id,variant_id,ordered_milli,received_milli,unit_cost_minor) VALUES(?,?,?,?,?,?,?)',
        )
        .bind(store, ref, ref, variant, qty, qty, cost),
      db
        .prepare(
          `INSERT INTO inventory_movements(store_id,id,operation_id,line_no,item_id,kind,before_milli,delta_milli,after_milli,value_before_minor,value_delta_minor,value_after_minor,reason)
      SELECT store_id,?,?,0,id,'receipt',on_hand_milli,?,on_hand_milli+?,stock_value_minor,?,stock_value_minor+?,'توريد'
      FROM inventory_items WHERE store_id=? AND id=? AND revision=?`,
        )
        .bind(ref, ref, qty, qty, total, total, store, item.id, item.revision),
      db
        .prepare(
          'INSERT INTO inventory_purchase_receipts(store_id,id,purchase_line_id,movement_id,quantity_milli) VALUES(?,?,?,?,?)',
        )
        .bind(store, ref, ref, ref, qty),
      db
        .prepare(
          'UPDATE inventory_items SET on_hand_milli=on_hand_milli+?, stock_value_minor=stock_value_minor+?,last_purchase_cost_minor=?,revision=revision+1,last_movement_at=CURRENT_TIMESTAMP WHERE store_id=? AND id=? AND revision=?',
        )
        .bind(qty, total, cost, store, item.id, item.revision),
    )
  }
  // A rejected cash or debt limit must abort a purchase as well. NULL violates NOT NULL.
  batch.unshift(
    db
      .prepare(
        `INSERT INTO flow_book(store_id,warehouse,ref,kind,cash,due,party,memo,actor,digest)
   VALUES(?,?,?,?,
   CASE WHEN ?>=0 OR (SELECT coalesce(sum(cash),0) FROM flow_book WHERE ${scope})+?>=0 THEN ? END,
   CASE WHEN ?>=0 OR (SELECT coalesce(sum(due),0) FROM flow_book WHERE ${scope} AND party=? AND kind ${supplier ? '' : 'NOT'} IN ${supplierKinds})+?>=0 THEN ? END,
   ?,?,?,?)`,
      )
      .bind(
        ...keys,
        ref,
        kind,
        cash,
        ...keys,
        cash,
        cash,
        due,
        ...keys,
        person ? party : null,
        due,
        due,
        person ? party : null,
        memo,
        user,
        digest,
      ),
  )
  try {
    await db.batch(batch)
  } catch (e) {
    const prior = await previous()
    if (prior) return replay(prior.digest)
    if (/constraint|conflict/i.test(String(e)))
      return fail('balance_conflict', 409)
    throw e
  }
  return json({ ok: true })
}
