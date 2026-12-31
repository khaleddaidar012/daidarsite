import { accountEntitlements, ecoLocalId, ecoUser } from '../../shared/ecosystem'
import { customerOverview } from '../../shared/ecosystem-customer'
import { canAccessHubService, type HubAccessContext } from '../../shared/hub-service-registry'
import { cairoDay, dayStart, flowDocuments, lowInventory } from './flow-report'
import { json, type Database, type Env } from './store'

const denied = () => json({error:'forbidden'},403)
const unavailable = () => json({error:'unavailable'},503)
const pageSize = 20

// The card and the drill-down share a scoped query. Never fetch conversation bodies
// or customer details just to render a count.
async function readMetric(db: Database, query: string, args: unknown[], order: string,
    offset: number | null, meta: Record<string,unknown> = {}, sales = false) {
  if (offset !== null) {
    const {results} = await db.prepare(`${query} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .bind(...args,pageSize+1,offset).all()
    return json({...meta, rows:results.slice(0,pageSize), more:results.length>pageSize})
  }
  if (sales) {
    const {results} = await db.prepare(`SELECT substr(at,1,13) hour, sum(value) amount, count(*) n
      FROM (${query}) GROUP BY hour ORDER BY hour`).bind(...args).all<{amount:number;n:number}>()
    let value=0
    const points=results.map(row=>value+=row.amount)
    return json({...meta, value, count:results.reduce((n,row)=>n+row.n,0), points})
  }
  const sum = await db.prepare(`SELECT count(*) count, coalesce(sum(value),0) value FROM (${query})`)
    .bind(...args).first<{count:number;value:number}>()
  return sum ? json({...meta,...sum}) : unavailable()
}

export async function hubMetric(request: Request, env: Env) {
  const params = new URL(request.url).searchParams
  const metric = params.get('metric'), store = params.get('store')
  const offset = params.has('offset') ? Number(params.get('offset')) : null
  if (!metric || !['sales','orders','stock','messages'].includes(metric) ||
    (offset !== null && (!Number.isSafeInteger(offset) || offset < 0))) return json({error:'invalid'},400)
  if (!env.ECOSYSTEM_DB || !env.DB) return unavailable()
  try {
    const user = await ecoUser(request,env)
    if (!user) return json({error:'session'},401)
    if (user.id !== params.get('viewer')) return denied()
    const ctx:HubAccessContext = { authenticated:true, platformAdmin:user.platform_admin, hasStore:false,
      entitlements:metric==='orders'?[]:await accountEntitlements(env,user) }
    if (metric === 'messages') {
      if (!canAccessHubService('d_inbox',ctx).allowed) return denied()
      // Inbox belongs to the signed-in account, independently of any selected shop.
      return await readMetric(env.DB,`SELECT id, customer_name name, last_message_at at, unread_count value
        FROM inbox_threads WHERE owner_id=? AND channel='store_chat' AND unread_count>0`,
        [user.id],'at DESC,id',offset)
    }
    const db = env.ECOSYSTEM_STORE_DB
    if (!db) return unavailable()
    if (!store) return denied()
    const overview = await customerOverview(env,user,{accessOnly:true})
    if (overview.unavailable.includes('store')) return unavailable()
    const shop = overview.services.find(s=>s.system==='store' && s.id===store && s.can_access)
    if (!shop) return denied()
    const localStore = await ecoLocalId(env,'store',user.id)
    const merchant = await db.prepare(`SELECT s.currency FROM users u JOIN stores s ON u.store_id=s.id
      WHERE u.id=? AND s.id=? AND u.is_active=1 AND s.is_active=1 AND u.role='merchant'`)
      .bind(localStore,store).first<{currency:string}>()
    if (!merchant) return denied()
    if (metric === 'orders') {
      return await readMetric(db,`SELECT id, created_at at, 1 value FROM orders WHERE store_id=? AND status='new'`,
        [store],'at DESC,id',offset)
    }
    if (overview.unavailable.includes('hub')) return unavailable()
    ctx.hasStore=true
    ctx.entitlements=[...(ctx.entitlements??[]), ...overview.services.filter(s=>s.system==='flow').map(s=>({
      system:s.system, resource_id:s.id, status:s.status, starts_at:s.start, expires_at:s.end,
    }))]
    if (!canAccessHubService('d_flow',ctx).allowed) return denied()
    const localHub = await ecoLocalId(env,'hub',user.id)
    // Match the initial active branch in WebPOS. A disconnected or missing warehouse
    // must not appear as a legitimate day with no sales.
    const link = localHub && await env.DB.prepare(`SELECT c.id, c.branch, c.warehouse_id FROM flow_connections c
      JOIN hub_users u ON u.id=c.user_id AND u.active=1
      WHERE c.user_id=? AND c.store_id=? AND c.closed_at IS NULL ORDER BY c.created_at DESC LIMIT 1`)
      .bind(localHub,store).first<{id:string;branch:string;warehouse_id:string|null}>()
    if (!link || !link.warehouse_id) return json({setup:true})
    const warehouse = await db.prepare('SELECT is_default FROM inventory_warehouses WHERE store_id=? AND id=? AND archived_at IS NULL')
      .bind(store,link.warehouse_id).first<{is_default:number}>()
    if (!warehouse) return json({setup:true})
    if (metric==='stock') {
      return await readMetric(db,`SELECT id,name,label,unit,available,threshold,1 value FROM (${lowInventory})`,
        [store,link.warehouse_id],'available,name,id',offset,{branch:link.branch})
    }
    const day=cairoDay(Date.now())
    const end=dayStart(new Date(Date.parse(day)+86400000).toISOString().slice(0,10))
    return await readMetric(db,`${flowDocuments} SELECT reference id,invoice,source,kind,at,amount value FROM docs`,
      [store,link.id,dayStart(day),end,warehouse.is_default,1,''],'at DESC,id,source',offset,
      {day,refreshAt:Date.parse(end.replace(" ","T")+"Z"),branch:link.branch,web:!!warehouse.is_default,currency:merchant.currency},true)
  } catch {
    return unavailable()
  }
}
