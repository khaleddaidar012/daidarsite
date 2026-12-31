import type { EcoEnv, EcoDB } from '../../shared/ecosystem'
import type { Actor } from './auth'
import { digest } from './auth'

type Option = {
  id?: string
  name: string
  barcode: string
  price: number | null
  qty: number
  cost: number
  remove?: boolean
}
type Variant = {
  id: string
  product_id: string
  name: string
  barcode: string | null
  is_default: number
  sale_price_minor: number | null
}
type Row = {
  id: string
  name: string
  price: number
  category: string
  description: string
  is_available: number
  updated_at: string
  image_data: string
  images_json: string
}
type Branch = { warehouse_id: string; user_id: string }

export async function productBranch(
  env: EcoEnv,
  actor: Actor | null | undefined,
  store: string,
  link: unknown,
): Promise<Branch | null> {
  if (
    !actor?.is_active ||
    actor.role !== 'merchant' ||
    actor.store_id !== store ||
    typeof link !== 'string' ||
    !env.ECOSYSTEM_HUB_DB ||
    !env.ECOSYSTEM_DB
  )
    return null
  const now = Date.now()
  const branch = await env.ECOSYSTEM_HUB_DB.prepare(
    `SELECT c.user_id,c.warehouse_id FROM flow_connections c
    JOIN hub_subscriptions s ON s.user_id=c.user_id AND s.product_id='daidar-flow' AND s.status='active'
    WHERE c.id=? AND c.store_id=? AND c.closed_at IS NULL AND c.warehouse_id IS NOT NULL
    AND (s.starts_at IS NULL OR s.starts_at<=?) AND (s.expires_at IS NULL OR s.expires_at>?)`,
  )
    .bind(link, store, now, now)
    .first()
  if (!branch) return null
  const ok = await env.ECOSYSTEM_DB.prepare(
    `SELECT 1 FROM ec_links h JOIN ec_links m ON m.user_id=h.user_id
    WHERE h.system='hub' AND h.local_id=? AND m.system='store' AND m.local_id=?`,
  )
    .bind(branch.user_id, actor.id)
    .first()
  return ok ? branch : null
}

const fields =
  'v.id,v.product_id,v.name,v.barcode,v.is_default,v.sale_price_minor'
const order = ' ORDER BY v.product_id,v.is_default DESC,v.id'
async function revision(p: Row, vs: Variant[]) {
  return digest(
    JSON.stringify([
      p.id,
      p.name,
      p.price,
      p.category,
      p.description,
      p.is_available,
      p.updated_at,
      p.image_data,
      p.images_json,
      vs.map((v) => [
        v.id,
        v.name,
        v.barcode,
        v.is_default,
        v.sale_price_minor,
      ]),
    ]),
  )
}

export async function attachVariants(
  db: EcoDB,
  store: string,
  rows: Row[],
  branch: Branch | null,
) {
  if (!rows.length) return rows
  const inventory = await db
    .prepare(
      "SELECT 1 FROM sqlite_master WHERE type='table' AND name='inventory_variants'",
    )
    .first()
  if (!inventory) return rows
  const list = await db
    .prepare(
      `SELECT ${fields}, i.on_hand_milli-i.reserved_milli available
    FROM inventory_variants v JOIN inventory_product_settings ps ON ps.store_id=v.store_id AND ps.product_id=v.product_id
    LEFT JOIN inventory_warehouses w ON w.store_id=v.store_id AND w.archived_at IS NULL AND ${branch ? 'w.id=?' : 'w.is_default=1'}
    LEFT JOIN inventory_items i ON i.store_id=v.store_id AND i.variant_id=v.id AND i.warehouse_id=w.id
    WHERE v.store_id=? AND v.archived_at IS NULL AND ps.archived_at IS NULL AND ps.tracking_enabled=1${order}`,
    )
    .bind(...(branch ? [branch.warehouse_id, store] : [store]))
    .all()
  const groups = new Map<string, (Variant & { available: number | null })[]>()
  for (const v of list.results) {
    if (!groups.has(v.product_id)) groups.set(v.product_id, [])
    groups.get(v.product_id)!.push(v)
  }
  return Promise.all(
    rows.map(async (p) => {
      const vs = groups.get(p.id) || []
      if (branch) return { ...p, revision: await revision(p, vs), options: vs }
      if (!vs.length) return p
      return {
        ...p,
        variants: vs.map((v) => ({
          id: v.id,
          name: v.name,
          price:
            v.sale_price_minor === null ? p.price : v.sale_price_minor / 100,
          inStock: (v.available ?? 0) > 0,
        })),
      }
    }),
  )
}

// Product and variant updates share a single D1 transaction. Its immutable operation
// guards both the revision and a retry with the same request ID.
export async function saveCatalog(
  env: EcoEnv & { DB: EcoDB },
  actor: Actor | null | undefined,
  store: string,
  id: string,
  create: boolean,
  body: any,
  stmt: any,
  limit: number | null,
) {
  const db = env.DB,
    flow = body.flow
  const branch = await productBranch(env, actor, store, flow?.link)
  if (!branch) return { error: 'flow_access', status: 403 }
  const w = branch.warehouse_id
  const conflict = { error: 'flow_stale', status: 409 }
  const invalid = { error: 'flow_invalid', status: 400 }
  const options: Option[] = flow.options
  if (
    !Array.isArray(options) ||
    !options.length ||
    options.length > 40 ||
    !/^[-\w]{12,80}$/.test(String(flow.request)) ||
    typeof body.name !== 'string' ||
    !body.name.trim() ||
    !Number.isSafeInteger(Math.round(body.price * 100)) ||
    body.price <= 0 ||
    Math.round(body.price * 100) / 100 !== body.price ||
    body.price > 1e10
  )
    return invalid
  const op = 'catalog-' + flow.request
  const signature = await digest(JSON.stringify([create ? null : id, body]))
  const replay = await db
    .prepare(
      'SELECT payload_hash FROM inventory_operations WHERE store_id=? AND id=?',
    )
    .bind(store, op)
    .first()
  if (replay)
    return replay.payload_hash === signature
      ? { error: 'flow_saved', status: 409 }
      : conflict
  let old: Variant[] = []
  let row: Row | undefined
  if (!create) {
    row = await db
      .prepare('SELECT * FROM products WHERE store_id=? AND id=?')
      .bind(store, id)
      .first()
    old = (
      await db
        .prepare(
          'SELECT ' +
            fields +
            ' FROM inventory_variants v WHERE v.store_id=? AND v.product_id=? AND v.archived_at IS NULL' +
            order,
        )
        .bind(store, id)
        .all()
    ).results
    if (!row || (await revision(row, old)) !== flow.revision) return conflict
  }
  const ids = new Set<string>(),
    names = new Set<string>(),
    codes = new Set<string>()
  for (const [index, v] of options.entries()) {
    if (
      !v ||
      typeof v.name !== 'string' ||
      v.name.trim().length > 100 ||
      typeof v.barcode !== 'string' ||
      v.barcode.trim().length > 100 ||
      (v.price !== null &&
        (!Number.isSafeInteger(v.price) || v.price <= 0 || v.price > 1e12)) ||
      (index === 0 && (v.price !== null || v.remove)) ||
      (!v.id && v.remove)
    )
      return invalid
    if (v.id) {
      if (
        ids.has(v.id) ||
        !old.some(
          (o) => o.id === v.id && o.is_default === (index === 0 ? 1 : 0),
        )
      )
        return conflict
      ids.add(v.id)
    } else if (
      !Number.isSafeInteger(v.qty) ||
      v.qty < 0 ||
      v.qty > 1000000 ||
      !Number.isSafeInteger(v.cost) ||
      v.cost < 0 ||
      v.cost > 1e12 ||
      v.qty * v.cost > 1e12
    )
      return invalid
    if (v.remove) continue
    const name = v.name.trim().toLowerCase(),
      code = v.barcode.trim()
    if ((index > 0 && !name) || names.has(name)) return invalid
    if (code && codes.has(code)) return { error: 'flow_barcode', status: 409 }
    names.add(name)
    if (code) codes.add(code)
  }
  if (ids.size !== old.length || (old.length && !options[0].id)) return conflict
  const sql = (s: string, ...args: unknown[]) => db.prepare(s).bind(...args)
  const enforce =
    limit !== null &&
    (body.is_available === undefined || !!body.is_available) &&
    !row?.is_available
  if (
    enforce &&
    (
      await db
        .prepare(
          'SELECT count(*) AS n FROM products WHERE store_id=? AND is_available=1',
        )
        .bind(store)
        .first()
    ).n >= limit!
  )
    return { error: 'flow_limit', status: 409 }
  const guard = row
    ? ` AND EXISTS(SELECT 1 FROM products WHERE store_id=? AND id=? AND updated_at IS ? AND name=? AND price=? AND category IS ? AND description IS ? AND is_available=?)
    AND (SELECT count(*) FROM inventory_variants WHERE store_id=? AND product_id=? AND archived_at IS NULL)=?
    AND NOT EXISTS (SELECT 1 FROM json_each(?) j LEFT JOIN inventory_variants v ON v.store_id=? AND v.product_id=? AND v.id=json_extract(j.value,'$.id') WHERE v.id IS NULL OR v.archived_at IS NOT NULL OR v.name<>json_extract(j.value,'$.name') OR v.barcode IS NOT json_extract(j.value,'$.barcode') OR v.sale_price_minor IS NOT json_extract(j.value,'$.sale_price_minor'))`
    : ''
  const check = row
    ? [
        store,
        id,
        row.updated_at,
        row.name,
        row.price,
        row.category,
        row.description,
        row.is_available,
        store,
        id,
        old.length,
        JSON.stringify(old),
        store,
        id,
      ]
    : []
  const batch = [
    sql(
      `INSERT INTO inventory_operations(store_id,id,kind,payload_hash,actor_id,actor_name,source,reference,result_json)
    VALUES(?,?,'catalog',CASE WHEN EXISTS(SELECT 1 FROM inventory_warehouses WHERE store_id=? AND id=? AND archived_at IS NULL)
    AND (? IS NULL OR (SELECT COUNT(*) FROM products WHERE store_id=? AND is_available=1) < ?)
    AND NOT EXISTS(SELECT 1 FROM inventory_settings WHERE store_id=? AND basic_enabled=0) ${guard}
    THEN ? ELSE NULL END,?,?,'flow',?,'{}')`,
      store,
      op,
      store,
      w,
      enforce ? limit : null,
      store,
      enforce ? limit : null,
      store,
      ...check,
      signature,
      branch.user_id,
      branch.user_id,
      id,
    ),
    stmt,
    sql(
      'INSERT INTO inventory_settings(store_id,basic_enabled) VALUES(?,1) ON CONFLICT(store_id) DO NOTHING',
      store,
    ),
  ]
  if (!old.length)
    batch.push(
      sql(
        'INSERT INTO inventory_product_settings(store_id,product_id,tracking_enabled,opening_recorded_at) VALUES(?,?,1,CURRENT_TIMESTAMP)',
        store,
        id,
      ),
    )
  // Release only this product's active codes first so two options can swap codes.
  if (old.length)
    batch.push(
      sql(
        'UPDATE inventory_variants SET barcode=NULL WHERE store_id=? AND product_id=? AND archived_at IS NULL',
        store,
        id,
      ),
    )
  for (const [i, v] of options.entries()) {
    if (v.id) {
      if (v.remove)
        batch.push(
          sql(
            `UPDATE inventory_variants SET archived_at=CURRENT_TIMESTAMP,name=CASE WHEN EXISTS(
        SELECT 1 FROM inventory_items WHERE store_id=? AND variant_id=? AND (on_hand_milli<>0 OR reserved_milli<>0 OR stock_value_minor<>0)) THEN NULL ELSE name END
        WHERE store_id=? AND product_id=? AND id=? AND is_default=0`,
            store,
            v.id,
            store,
            id,
            v.id,
          ),
        )
      else
        batch.push(
          sql(
            'UPDATE inventory_variants SET name=?,barcode=?,sale_price_minor=? WHERE store_id=? AND product_id=? AND id=?',
            v.name.trim(),
            v.barcode.trim() || null,
            v.price,
            store,
            id,
            v.id,
          ),
        )
      continue
    }
    const vid = crypto.randomUUID(),
      q = v.qty * 1000,
      value = v.qty * v.cost
    batch.push(
      sql(
        'INSERT INTO inventory_variants(store_id,id,product_id,name,barcode,is_default,sale_price_minor) VALUES(?,?,?,?,?,?,?)',
        store,
        vid,
        id,
        v.name.trim(),
        v.barcode.trim() || null,
        i === 0 ? 1 : 0,
        v.price,
      ),
      sql(
        'INSERT INTO inventory_items(store_id,id,warehouse_id,variant_id,on_hand_milli,stock_value_minor,last_purchase_cost_minor) VALUES(?,?,?,?,?,?,?)',
        store,
        vid,
        w,
        vid,
        q,
        value,
        v.cost,
      ),
    )
    if (q)
      batch.push(
        sql(
          `INSERT INTO inventory_movements(store_id,id,operation_id,line_no,item_id,kind,before_milli,delta_milli,after_milli,value_before_minor,value_delta_minor,value_after_minor,reason) VALUES(?,?,?,?,?,'opening',0,?,?,0,?,?,'Catalog opening stock')`,
          store,
          vid,
          op,
          i,
          vid,
          q,
          q,
          value,
          value,
        ),
      )
  }
  try {
    const result = await db.batch(batch)
    return { result: result[1] }
  } catch (e) {
    const message = String(e)
    if (message.includes('inventory_variants.barcode'))
      return { error: 'flow_barcode', status: 409 }
    if (message.includes('inventory_variants.name'))
      return { error: 'flow_in_stock', status: 409 }
    if (message.includes('FOREIGN KEY'))
      return { error: 'flow_limit', status: 409 }
    if (/constraint/i.test(message)) return conflict
    throw e
  }
}

export async function selectedVariant(
  db: EcoDB,
  store: string,
  product: string,
  id: unknown,
) {
  if (typeof id !== 'string' || !id) return null
  return (await db
    .prepare(
      'SELECT sale_price_minor,name FROM inventory_variants WHERE store_id=? AND product_id=? AND id=? AND archived_at IS NULL',
    )
    .bind(store, product, id)
    .first()) as { sale_price_minor: number | null; name: string } | null
}
