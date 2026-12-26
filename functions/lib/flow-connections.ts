import { json, type Env } from './store'

type Store = { id: string; name: string }
type Warehouse = Store & { store_id: string }

export async function flowConnections(env: Env, userId: string, body?: Record<string, unknown>) {
  const db = env.DB!, eco = env.ECOSYSTEM_DB, store = env.ECOSYSTEM_STORE_DB
  if (!eco || !store) return json({ error: 'unavailable' }, 503)
  const links = await eco.prepare(`SELECT s.local_id FROM ec_links h JOIN ec_links s ON h.user_id=s.user_id
    WHERE h.system='hub' AND h.local_id=? AND s.system='store'`).bind(userId).all<{ local_id: string }>()
  const ids = links.results.map(row => row.local_id)
  const stores = ids.length ? (await store.prepare(`SELECT DISTINCT s.id,s.name FROM stores s JOIN users u ON u.store_id=s.id
    WHERE u.role='merchant' AND u.is_active=1 AND s.is_active=1 AND u.id IN (${ids.map(() => '?').join(',')}) ORDER BY s.name`)
    .bind(...ids).all<Store>()).results : []
  if (!stores.length) return body ? json({error:'forbidden'},403) : json({stores,warehouses:[],history:[]})
  const storeIds = stores.map(s => s.id)
  const marks = storeIds.map(() => '?').join(',')
  if (body && !stores.some(s => s.id === body.store)) return json({error:'forbidden'},403)
  const configured = await store.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='inventory_warehouses'").first()
  const warehouses = configured ? (await store.prepare(`SELECT id,name,store_id FROM inventory_warehouses
    WHERE archived_at IS NULL AND store_id IN (${marks}) ORDER BY is_default DESC,name`).bind(...storeIds).all<Warehouse>()).results : []
  if (!body) {
    const history = await db.prepare(`SELECT id,store_id,branch,warehouse_id,created_at,closed_at FROM flow_connections
      WHERE user_id=? AND store_id IN (${marks}) ORDER BY closed_at IS NULL DESC,created_at DESC LIMIT 100`).bind(userId,...storeIds).all()
    return json({stores,warehouses,history:history.results})
  }
  if (body.action === 'disconnect' && typeof body.id === 'string') {
    const closed = await db.prepare('UPDATE flow_connections SET closed_at=? WHERE id=? AND user_id=? AND store_id=? AND closed_at IS NULL RETURNING id')
      .bind(Date.now(),body.id,userId,body.store).first()
    return closed ? json({ok:true}) : json({error:'conflict'},409)
  }
  const branch = typeof body.branch === 'string' ? body.branch.trim().replace(/\s+/g,' ') : ''
  if (body.action !== 'connect' || !branch || branch.length>80) return json({error:'invalid'},400)
  const choices = warehouses.filter(w => w.store_id===body.store)
  if (choices.length ? !choices.some(w => w.id===body.warehouse) : body.warehouse !== null) return json({error:'invalid'},400)
  const saved = await db.prepare(`INSERT INTO flow_connections(id,user_id,store_id,branch,warehouse_id,created_at)
    VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING id`).bind(crypto.randomUUID(),userId,body.store,branch,body.warehouse,Date.now()).first()
  return saved ? json({ok:true}) : json({error:'conflict'},409)
}
