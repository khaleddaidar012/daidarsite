import { warehouses } from './flow-warehouses'
import {accounts} from './flow-accounts'
import {manageStock} from './flow-inventory'
import {schedule,windowDay} from './flow-schedule'
import { cairoDay, dayStart, flowReport } from './flow-report'
import { flowOrders } from './flow-orders'
import { hash, json, type Env } from './store'
import { flowConnections } from './flow-connections'
import { flowSale } from './flow-sale'

const money=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=1e12
type Receipt={digest:string;lines:string;shift:string}
export async function flowPos(env:Env,user:string,b:Record<string,unknown>){
  if(b.action==='verify'){
    const op=b.operation as Record<string,unknown>
    if(!op||op.id!==b.id||!['sale','checkout','refund'].includes(String(op.action)))return json({error:'invalid'},400)
    b={...op,verifyOnly:true}
    if(op.action==='sale')return flowSale(env,user,b)
  }
  const access=await flowConnections(env,user)
  if(!access.ok)return access
  const {history}=await access.json() as {history:{id:string;store_id:string;warehouse_id:string|null;closed_at:number|null}[]}
  const link=history.find(x=>x.id===b.id && x.closed_at===null)
  if(!link?.warehouse_id)return json({error:'warehouse_required'},403)
  // flowConnections already verifies the active merchant owner, never a store employee.
  if(b.action==='report')return flowReport(env,link,b)
  if(['inbox','invoice','collect','progress','refund'].includes(String(b.action)))return flowOrders(env,user,link,b)
  const db=env.ECOSYSTEM_STORE_DB!,store=link.store_id
  if(['warehouses','createWarehouse','moveStock'].includes(String(b.action)))
    return warehouses(env,user,store,link.warehouse_id,b)
  if(b.action==='accounts')return accounts(env,user,store,link.warehouse_id,b)
  const bad=(error='invalid',status=400)=>json({error},status)
  const scope=[store,link.id,user]
  const where='store_id=? AND link=? AND actor=?'
  const expected="opening+coalesce((SELECT SUM(subtotal-discount) FROM flow_receipts WHERE shift=flow_shifts.id AND method='cash'),0)-coalesce((SELECT SUM(amount) FROM flow_returns WHERE shift=flow_shifts.id),0)"
  if(b.action==='pricing'||b.action==='count'||b.action==='threshold')return manageStock(db,user,store,typeof b.warehouseId==='string'?b.warehouseId:link.warehouse_id,b)
  if(b.action==='history'){
    const days=b.days,before=b.before??Number.MAX_SAFE_INTEGER
    if(typeof days!=='number'||![1,7,30].includes(days)||typeof before!=='number'||!Number.isSafeInteger(before)||before<=0)return bad()
    const today=Date.parse(cairoDay(Date.now()))
    const boundary=(offset:number)=>dayStart(new Date(today+offset*86400000).toISOString().slice(0,10))
    const receipts=(await db.prepare(`SELECT r.rowid AS cursor,r.reference,r.lines,r.subtotal,r.discount,r.paid,r.method,r.created_at,
      CASE WHEN s.id NOT LIKE 'direct-%' THEN coalesce(s.plan_name,s.opened_at) END AS shift_name
      FROM flow_receipts r JOIN flow_shifts s ON r.shift=s.id AND s.store_id=r.store_id
      WHERE s.store_id=? AND s.link=? AND s.actor=? AND r.created_at>=? AND r.created_at<? AND r.rowid<?
      ORDER BY r.rowid DESC LIMIT 31`).bind(...scope,boundary(1-days),boundary(1),before).all()).results
    return json({receipts:receipts.slice(0,30),next:receipts.length>30?receipts[29].cursor:null})
  }
  const config=await schedule(db,scope)
  if(b.action==='schedule')return config.save(b)
  if(b.action==='state'){
    const stock=await flowSale(env,user,{action:'stock',id:b.id})
    if(!stock.ok)return stock
    const shift=await db.prepare(`SELECT *,${expected} AS balance FROM flow_shifts WHERE ${where} AND id NOT LIKE 'direct-%' ORDER BY rowid DESC LIMIT 1`).bind(...scope).first()
    const grant=await db.prepare('SELECT max_percent FROM flow_discount_grants WHERE store_id=? AND actor=?').bind(store,user).first()
    const last=await db.prepare('SELECT r.* FROM flow_receipts r JOIN flow_shifts s ON r.shift=s.id WHERE r.store_id=? AND s.link=? AND s.actor=? ORDER BY r.rowid DESC LIMIT 1').bind(...scope).first()
    const shop=await db.prepare('SELECT name,logo_data FROM stores WHERE id=?').bind(store).first()
    const recent=(await db.prepare(`SELECT plan_name,opened_at,closed_at,opening,counted,expected FROM flow_shifts WHERE ${where} AND id NOT LIKE 'direct-%' ORDER BY rowid DESC LIMIT 12`).bind(...scope).all()).results
    const adjustments=(await db.prepare(`SELECT m.created_at,m.before_milli,m.after_milli,m.reason,p.name,v.name AS label FROM inventory_movements m JOIN inventory_items i ON i.store_id=m.store_id AND i.id=m.item_id JOIN inventory_variants v ON v.store_id=i.store_id AND v.id=i.variant_id JOIN products p ON p.store_id=v.store_id AND p.id=v.product_id WHERE i.store_id=? AND i.warehouse_id=? AND m.kind='adjustment' ORDER BY m.rowid DESC LIMIT 20`).bind(store,link.warehouse_id).all()).results
    return json({...await stock.json() as object,shop,recent,adjustments,plans:config.publicPlans,revision:config.revision,shift,last,max:grant?.max_percent||0})
  }
  if(b.action==='open' && money(b.amount)){
    const plan=config.plans.find(p=>p.id===b.plan)
    if(config.plans.length&&!plan)return bad('shift_select',409)
    if(plan?.lockOpen){const error=await config.authorize(plan,b.password);if(error)return error}
    if(plan&&!windowDay(plan,Date.now()))return bad('shift_hours',409)
    const opened=await db.prepare(`INSERT INTO flow_shifts(id,store_id,link,actor,warehouse,opening,plan_id,plan_name)
      SELECT ?,?,?,?,?,?,?,? WHERE coalesce((SELECT revision FROM flow_schedule WHERE ${where}),'')=? ON CONFLICT DO NOTHING RETURNING id`)
      .bind(crypto.randomUUID(),...scope,link.warehouse_id,b.amount,plan?.id||null,plan?.name||null,...scope,config.revision).first()
    return opened?json({ok:true}):bad('already_open',409)
  }
  if(typeof b.shift!=='string')return bad()
  const direct=b.shift===''&&b.action==='checkout'
  const current=direct?{plan_id:null,opened_at:''}:await db.prepare(`SELECT plan_id,opened_at FROM flow_shifts WHERE ${where} AND id=?`).bind(...scope,b.shift).first<{plan_id:string|null;opened_at:string}>()
  if(!current)return bad('forbidden',403)
  const plan=config.plans.find(p=>p.id===current.plan_id)
  if(b.action==='close'&&money(b.amount)){
    if(current.plan_id&&!plan)return bad('shift_changed',409)
    if(plan?.lockClose){const error=await config.authorize(plan,b.password);if(error)return error}
    const result=await db.prepare(`UPDATE flow_shifts SET counted=?,expected=${expected},closed_at=CURRENT_TIMESTAMP
      WHERE ${where} AND id=? AND closed_at IS NULL RETURNING counted,expected`).bind(b.amount,...scope,b.shift).first()
    return result?json({ok:true,...result}):bad('shift_closed',409)
  }
  const {lines,method,paid,discount,reference}=b
  if(b.action!=='checkout'||!Array.isArray(lines)||!lines.length||lines.length>100||!money(discount)||!money(paid)||
    !['cash','card'].includes(String(method))||typeof reference!=='string'||!/^pos-[a-f0-9-]{36}$/.test(reference))return bad()

  const digest=await hash(JSON.stringify([direct?[link.id,user]:b.shift,lines,method,paid,discount]))
  const prior=()=>db.prepare('SELECT * FROM flow_receipts WHERE store_id=? AND reference=?').bind(store,reference).first<Receipt>()
  const replay=(r:Receipt)=>r.digest===digest?json({ok:true,receipt:r}):bad('reference_conflict',409)
  const previous=await prior()
  if(previous)return replay(previous)
  if(b.verifyOnly)return bad('not_recorded',409)
  if(direct&&config.plans.length)return bad('shift_select',409)
  if(current.plan_id){
    const day=plan&&windowDay(plan,Date.now())
    if(!day||!plan||day!==windowDay(plan,Date.parse(current.opened_at.replace(' ','T')+'Z')))return bad('shift_hours',409)
  }
  const ids=lines.map(l=>l?.variant)
  if(new Set(ids).size!==lines.length||ids.some(id=>typeof id!=='string'))return bad()
  const prices=await db.prepare(`SELECT v.id,v.product_id,p.name,v.name AS label,coalesce(v.sale_price_minor,round(p.price*100)) AS price
    FROM inventory_variants v JOIN products p ON p.store_id=v.store_id AND p.id=v.product_id
    WHERE v.store_id=? AND v.id IN (${ids.map(()=>'?').join(',')}) AND v.archived_at IS NULL`).bind(store,...ids).all()
  let subtotal=0
  const items=[]
  for(const line of lines){
    const v=prices.results.find(row=>row.id===line.variant)
    if(!v||!money(v.price)||line.price!==v.price)return bad('price_changed',409)
    if(!Number.isSafeInteger(line.qty)||line.qty<=0||!Number.isSafeInteger(line.qty*v.price))return bad()
    const total=Math.round(line.qty*v.price/1000)
    subtotal+=total
    items.push({product:v.product_id,variant:v.id,name:v.name,label:v.label,qty:line.qty,price:v.price,total})
  }
  if(!money(subtotal)||discount>subtotal||paid<subtotal-discount||(method==='card'&&paid!==subtotal-discount))return bad()
  try{
    // A direct sale uses a zero-opening settlement inside the same atomic batch.
    // This preserves the receipt and inventory triggers without opening a user shift.
    const settlement='direct-'+crypto.randomUUID()
    const insert=db.prepare(`INSERT INTO flow_receipts(store_id,reference,shift,digest,lines,subtotal,discount,method,paid)
      VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(store_id,reference) DO NOTHING RETURNING *`)
      .bind(store,reference,direct?settlement:b.shift,digest,JSON.stringify(items),subtotal,discount,method,paid)
    if(direct){
      const cash=method==='cash'?subtotal-discount:0
      await db.batch([
        db.prepare(`INSERT INTO flow_shifts(id,store_id,link,actor,warehouse,opening)
          SELECT ?,?,?,?,?,0 WHERE coalesce((SELECT revision FROM flow_schedule WHERE ${where}),'')=?
          AND NOT EXISTS(SELECT 1 FROM flow_receipts WHERE store_id=? AND reference=?)
          ON CONFLICT DO NOTHING`).bind(settlement,...scope,link.warehouse_id,...scope,config.revision,store,reference),
        insert,
        db.prepare('UPDATE flow_shifts SET closed_at=CURRENT_TIMESTAMP,counted=?,expected=? WHERE id=?').bind(cash,cash,settlement)
      ])
      return replay((await prior())!)
    }
    return replay((await insert.first<Receipt>())||(await prior())!)
  }catch(e){
    const code=String(e).match(/discount_denied|shift_closed|price_changed|reference_conflict|flow_stock_unavailable/)
    if(code)return bad(code[0],409)
    throw e
  }
}
