import { hash, json, type Env } from './store'
import { cairoDay, dayStart } from './flow-report'

const amount = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= 1e12
const fail = (error = 'invalid', status = 400) => json({ error }, status)
const scope = 'store_id=? AND warehouse=?'
export const supplierKinds =
  "('pay','payable','purchase','warehouse_supplier','supplier_credit')"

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
  // Purchase receipts are scoped to the same branch as the book, including older single-line entries.
  if (kind === 'purchases') {
    if (typeof party !== 'string') return fail()
    const before = amount(b.before) ? b.before : Number.MAX_SAFE_INTEGER
    const { results } = await db
      .prepare(
        `
      SELECT f.seq,f.created_at,-f.cash paid,f.due,o.invoice_number number,o.notes note,
        coalesce(json_extract(op.result_json,'$.lines'),(
          SELECT json_group_array(json_object('name',p.name,'label',v.name,'barcode',v.barcode,
            'qty',l.received_milli,'cost',l.unit_cost_minor))
          FROM inventory_purchase_lines l JOIN inventory_variants v ON v.store_id=l.store_id AND v.id=l.variant_id
          JOIN products p ON p.store_id=v.store_id AND p.id=v.product_id
          WHERE l.store_id=f.store_id AND l.purchase_id=f.ref
        )) lines
      FROM flow_book f JOIN inventory_purchase_orders o ON o.store_id=f.store_id AND o.id=f.ref
        AND o.supplier_id=f.party AND o.warehouse_id=f.warehouse
      JOIN inventory_operations op ON op.store_id=f.store_id AND op.id=f.ref
      WHERE f.store_id=? AND f.warehouse=? AND f.party=? AND f.kind='purchase' AND f.seq<?
      ORDER BY f.seq DESC LIMIT 16`,
      )
      .bind(...keys, party, before)
      .all<{ lines: string }>()
    return json({
      invoices: results
        .slice(0, 15)
        .map((r) => ({ ...r, lines: JSON.parse(r.lines) })),
      more: results.length > 15,
    })
  }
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
      'supplier_credit',
      'receivable',
      'payable',
      'purchase',
    ].includes(kind) ||
    !amount(b.amount)
  )
    return fail()
  const purchase = kind === 'purchase',
    supplier = ['payable', 'pay', 'purchase', 'supplier_credit'].includes(kind)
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
    : ['receive', 'deposit', 'supplier_credit'].includes(kind)
      ? paid
      : 0
  let due = ['pay', 'receive'].includes(kind)
    ? -paid
    : ['receivable', 'payable'].includes(kind)
      ? paid
      : kind === 'supplier_credit'
        ? paid
        : 0
  const multi = purchase && b.lines !== undefined
  const number = typeof b.number === 'string' ? b.number.trim() : ''
  if (
    purchase &&
    (number.length > 60 ||
      (b.number !== undefined && typeof b.number !== 'string'))
  )
    return fail()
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
      ...(multi || (purchase && number) ? [number, b.lines] : []),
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
    const input = multi ? b.lines : [{ variant, qty, cost }]
    if (!Array.isArray(input) || !input.length || input.length > 50)
      return fail()
    const unique = new Set<string>()
    const lines = []
    let total = 0
    for (const line of input) {
      if (
        !line ||
        typeof line.variant !== 'string' ||
        !line.variant ||
        line.variant.length > 150 ||
        unique.has(line.variant) ||
        !amount(line.qty) ||
        !line.qty ||
        !amount(line.cost) ||
        !line.cost ||
        !Number.isSafeInteger(line.qty * line.cost)
      )
        return fail()
      unique.add(line.variant)
      const value = Math.round((line.qty * line.cost) / 1000)
      total += value
      if (!value || !amount(total)) return fail()
      lines.push({
        variant: line.variant,
        qty: line.qty,
        cost: line.cost,
        value,
      })
    }
    if (paid > total) return fail()
    due = total - paid
    const { results } = await db
      .prepare(
        `
      SELECT i.id,i.revision,p.name,v.name label,v.barcode FROM json_each(?) j
      JOIN inventory_items i ON i.variant_id=json_extract(j.value,'$.variant')
      JOIN inventory_settings s ON s.store_id=i.store_id AND s.basic_enabled=1
      JOIN inventory_variants v ON v.store_id=i.store_id AND v.id=i.variant_id AND v.archived_at IS NULL
      JOIN inventory_product_settings ip ON ip.store_id=v.store_id AND ip.product_id=v.product_id AND ip.tracking_enabled=1 AND ip.archived_at IS NULL
      JOIN products p ON p.store_id=v.store_id AND p.id=v.product_id
      WHERE i.store_id=? AND i.warehouse_id=? AND json_extract(j.value,'$.qty')%ip.quantity_step_milli=0 ORDER BY j.key`,
      )
      .bind(JSON.stringify(lines), ...keys)
      .all<{
        id: string
        revision: number
        name: string
        label: string
        barcode: string | null
      }>()
    if (results.length !== lines.length) return fail()
    const snapshot = lines.map((l, i) => ({
      ...l,
      ...results[i],
      line: i ? ref + '-' + i : ref,
    }))
    const list = JSON.stringify(snapshot)
    memo +=
      (number ? ' · #' + number : '') +
      ' · ' +
      snapshot
        .map(
          (l) =>
            [l.name, l.label].filter(Boolean).join(' ') + ' × ' + l.qty / 1000,
        )
        .join('، ')
    // The batch writes one ledger entry. A missing movement (e.g. stale stock)
    // makes the corresponding receipt fail its FK and rolls back all lines.
    batch.push(
      db
        .prepare(
          `INSERT INTO inventory_operations(store_id,id,kind,payload_hash,actor_id,actor_name,source,result_json)
        VALUES(?,?,'receipt',?,?,?,'flow',?)`,
        )
        .bind(
          store,
          ref,
          digest,
          user,
          user,
          JSON.stringify({ lines: snapshot }),
        ),
      db
        .prepare(
          `INSERT INTO inventory_purchase_orders(store_id,id,supplier_id,warehouse_id,purchased_on,status,actor_id,invoice_number,notes)
        VALUES(?,?,?,?,?,'received',?,CASE WHEN ?='' OR NOT EXISTS(
        SELECT 1 FROM inventory_purchase_orders WHERE store_id=? AND supplier_id=? AND invoice_number=? COLLATE NOCASE AND status<>'cancelled')
        THEN ? END,?)`,
        )
        .bind(
          store,
          ref,
          party,
          warehouse,
          cairoDay(now),
          user,
          number,
          store,
          party,
          number,
          number,
          note,
        ),
      db
        .prepare(
          `INSERT INTO inventory_purchase_lines(store_id,id,purchase_id,variant_id,ordered_milli,received_milli,unit_cost_minor)
        SELECT ?,json_extract(value,'$.line'),?,json_extract(value,'$.variant'),json_extract(value,'$.qty'),json_extract(value,'$.qty'),json_extract(value,'$.cost')
        FROM json_each(?)`,
        )
        .bind(store, ref, list),
      db
        .prepare(
          `INSERT INTO inventory_movements(store_id,id,operation_id,line_no,item_id,kind,before_milli,delta_milli,after_milli,value_before_minor,value_delta_minor,value_after_minor,reason)
        SELECT i.store_id,json_extract(j.value,'$.line'),?,j.key,i.id,'receipt',i.on_hand_milli,json_extract(j.value,'$.qty'),
          i.on_hand_milli+json_extract(j.value,'$.qty'),i.stock_value_minor,json_extract(j.value,'$.value'),i.stock_value_minor+json_extract(j.value,'$.value'),'توريد'
        FROM json_each(?) j JOIN inventory_items i ON i.id=json_extract(j.value,'$.id')
        JOIN inventory_variants v ON v.store_id=i.store_id AND v.id=i.variant_id AND v.archived_at IS NULL
        WHERE i.store_id=? AND i.warehouse_id=? AND i.revision=json_extract(j.value,'$.revision')`,
        )
        .bind(ref, list, ...keys),
      db
        .prepare(
          `INSERT INTO inventory_purchase_receipts(store_id,id,purchase_line_id,movement_id,quantity_milli)
        SELECT ?,json_extract(value,'$.line'),json_extract(value,'$.line'),json_extract(value,'$.line'),json_extract(value,'$.qty') FROM json_each(?)`,
        )
        .bind(store, list),
      db
        .prepare(
          `UPDATE inventory_items SET on_hand_milli=on_hand_milli+json_extract(j.value,'$.qty'),
        stock_value_minor=stock_value_minor+json_extract(j.value,'$.value'),last_purchase_cost_minor=json_extract(j.value,'$.cost'),
        revision=revision+1,last_movement_at=CURRENT_TIMESTAMP FROM json_each(?) j
        WHERE store_id=? AND warehouse_id=? AND inventory_items.id=json_extract(j.value,'$.id') AND revision=json_extract(j.value,'$.revision')`,
        )
        .bind(list, ...keys),
    )
  }
  // A rejected cash or debt limit must abort a purchase as well. NULL violates NOT NULL.
  batch.unshift(
    db
      .prepare(
        `INSERT INTO flow_book(store_id,warehouse,ref,kind,cash,due,party,memo,actor,digest)
   VALUES(?,?,?,?,
   CASE WHEN ?>=0 OR (SELECT coalesce(sum(cash),0) FROM flow_book WHERE ${scope})+?>=0 THEN ? END,
   CASE WHEN ${kind === 'supplier_credit' ? '?<0' : '?>=0'} OR (SELECT coalesce(sum(due),0) FROM flow_book WHERE ${scope} AND party=? AND kind ${supplier ? '' : 'NOT'} IN ${supplierKinds})+? ${kind === 'supplier_credit' ? '<=0' : '>=0'} THEN ? END,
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
    if (
      purchase &&
      String(e).includes('inventory_purchase_orders.invoice_number')
    )
      return fail('invoice_number', 409)
    if (/constraint|conflict/i.test(String(e)))
      return fail('balance_conflict', 409)
    throw e
  }
  return json({ ok: true })
}
