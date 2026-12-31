import { hash, json, type Env } from './store'

type Link={id:string;store_id:string;warehouse_id:string|null}
type Line={name:string;label:string;qty:number;total:number}
type Invoice={lines:string;net:number;method:string;created_at:string}
const states:Record<string,string[]>={new:['contacted','preparing','cancelled'],contacted:['preparing','cancelled'],preparing:['shipped','delivered','cancelled'],shipped:['delivered','cancelled']}
const portion=(total:number,n:number,d:number)=>d?Number((BigInt(total)*BigInt(n)+BigInt(Math.floor(d/2)))/BigInt(d)):0
const bad=(error='invalid',status=400)=>json({error},status)
export async function flowOrders(env:Env,user:string,link:Link,b:Record<string,unknown>){
 const db=env.ECOSYSTEM_STORE_DB!,store=link.store_id
 const {channel,reference,action}=b
 // Web orders are fulfilled from the default warehouse, not every linked branch.
 const web=await db.prepare('SELECT 1 FROM inventory_warehouses WHERE store_id=? AND id=? AND is_default=1 AND archived_at IS NULL').bind(store,link.warehouse_id).first()
 if(action==='inbox'){
   const offset=Number.isSafeInteger(b.offset)&&Number(b.offset)>=0?Number(b.offset):0
   const rows=await db.prepare(`SELECT 'web' AS channel,o.id AS reference,o.status,o.created_at,
     CAST(round(o.total_price*100) AS INTEGER) AS net,w.reference IS NOT NULL AS paid
     FROM orders o LEFT JOIN flow_web_invoices w ON w.store_id=o.store_id AND w.reference=o.id
     WHERE o.store_id=? AND ?=1
     UNION ALL SELECT 'pos',r.reference,'delivered',r.created_at,r.subtotal-r.discount,1
     FROM flow_receipts r JOIN flow_shifts s ON r.shift=s.id WHERE r.store_id=? AND s.link=?
     ORDER BY created_at DESC,reference DESC LIMIT 31 OFFSET ?`).bind(store,web?1:0,store,link.id,offset).all()
   return json({orders:rows.results.slice(0,30),more:rows.results.length>30})
 }
 if(typeof reference!=='string'||!['web','pos'].includes(String(channel)))return bad()
 const isWeb=channel==='web'
 if(isWeb&&!web)return bad('forbidden',403)
 if(isWeb&&action==='progress'){
   if(typeof b.from!=='string'||typeof b.to!=='string'||!Object.hasOwn(states,b.from)||!states[b.from].includes(b.to))return bad()
   const changed=await db.prepare('UPDATE orders SET status=? WHERE store_id=? AND id=? AND status=? RETURNING id')
     .bind(b.to,store,reference,b.from).first()
   return changed?json({ok:true}):bad('order_changed',409)
 }
 if(isWeb&&action==='collect'){
   const row=await db.prepare(`INSERT INTO flow_web_invoices(store_id,reference,actor,lines,net)
     SELECT store_id,id,?,items_json,CAST(round(total_price*100) AS INTEGER) FROM orders
     WHERE store_id=? AND id=? AND status='delivered' AND round(total_price*100)=?
     ON CONFLICT(store_id,reference) DO NOTHING RETURNING reference`).bind(user,store,reference,b.net).first()
   if(!row&&!await db.prepare('SELECT 1 FROM flow_web_invoices WHERE store_id=? AND reference=? AND net=?').bind(store,reference,b.net).first())return bad('order_changed',409)
   return json({ok:true})
 }
 const doc=isWeb?await db.prepare("SELECT lines,net,'external' AS method,created_at FROM flow_web_invoices WHERE store_id=? AND reference=?").bind(store,reference).first<Invoice>()
   :await db.prepare('SELECT r.lines,r.subtotal-r.discount AS net,r.method,r.created_at FROM flow_receipts r JOIN flow_shifts s ON r.shift=s.id WHERE r.store_id=? AND r.reference=? AND s.link=?').bind(store,reference,link.id).first<Invoice>()
 if(!doc){
   if(isWeb&&action==='invoice'){
     const order=await db.prepare('SELECT items_json FROM orders WHERE store_id=? AND id=?').bind(store,reference).first<{items_json:string}>()
     if(order)return json({items:JSON.parse(order.items_json).map((x:any)=>({name:x.product.name,qty:x.quantity*1000,net:Math.round(x.product.price*100)*x.quantity}))})
   }
   return bad('not_found',404)
 }
 const lines:Line[]=JSON.parse(doc.lines).map((x:any)=>isWeb?{name:x.product.name,label:x.product.variant_label||'',qty:x.quantity*1000,total:Math.round(x.product.price*100)*x.quantity}:x)
 const previous=await db.prepare(`SELECT line_no,sum(qty) AS qty,sum(restock) AS good,sum(amount) AS amount FROM flow_return_items
   WHERE store_id=? AND reference=? AND channel=? GROUP BY line_no`).bind(store,reference,channel).all<{line_no:number;qty:number;good:number;amount:number}>()
 const events=await db.prepare(`SELECT e.line_no,e.qty,-m.value_delta_minor AS cost FROM flow_stock_events e JOIN inventory_movements m
   ON m.store_id=e.store_id AND m.operation_id=e.event_id WHERE e.store_id=? AND e.reference=? AND e.action=?`)
   .bind(store,reference,isWeb?'fulfill':'sale').all<{line_no:number;qty:number;cost:number}>()
 const total=lines.reduce((sum,l)=>sum+l.total,0)
 if(!Number.isSafeInteger(total)||doc.net>total||doc.net<0)return bad('invalid_invoice',409)
 let base=0
 const items=lines.map((l,line)=>{
   const old=previous.results.find(x=>x.line_no===line)
   const event=events.results.find(x=>x.line_no===line)
   const net=portion(doc.net,base+l.total,total)-portion(doc.net,base,total)
   base+=l.total
   return {name:l.name,label:l.label,qty:l.qty,net,returned:old?.qty||0,refunded:old?.amount||0,good:old?.good||0,tracked:event?.qty===l.qty,cost:event?.cost||0}
 })
 if(action==='invoice')return json({items:items.map(({cost,...item})=>item),method:doc.method,date:doc.created_at})
 if(action!=='refund'||typeof b.token!=='string'||!/^ret-[a-f0-9-]{36}$/.test(b.token)||!Array.isArray(b.lines)||!b.lines.length||b.lines.length>100)return bad()
 const digest=await hash(JSON.stringify([user,link.id,channel,reference,b.lines,b.amount]))
 const prior=()=>db.prepare('SELECT digest,amount FROM flow_returns WHERE store_id=? AND id=?').bind(store,b.token).first<{digest:string;amount:number}>()
 const replay=(r:{digest:string;amount:number})=>r.digest===digest?json({ok:true,amount:r.amount}):bad('reference_conflict',409)
 const saved=await prior()
 if(saved)return replay(saved)
 if(b.verifyOnly)return bad('not_recorded',409)
 const seen=new Set<number>(),parts=[]
 let amount=0
 for(const part of b.lines){
   if(!part||!Number.isSafeInteger(part.line)||seen.has(part.line))return bad()
   const {line,qty,restock}=part,x=items[line]
   if(!x||part.previous!==x.returned||!Number.isSafeInteger(qty)||qty<=0||qty>x.qty-x.returned||!Number.isSafeInteger(restock)||restock<0||restock>qty||
     (restock&&!x.tracked)||((isWeb||x.qty%1000===0)&&(qty%1000||restock%1000)))return bad('return_conflict',409)
   seen.add(line)
   const value=portion(x.net,x.returned+qty,x.qty)-x.refunded
   const cost=portion(x.cost,x.good+restock,x.qty)-portion(x.cost,x.good,x.qty)
   parts.push({line,qty,restock,previous:x.returned,amount:value,cost})
   amount+=value
 }
 if(b.amount!==amount)return bad('return_conflict',409)
 const cash=doc.method==='cash'&&amount>0
 const shift=cash?await db.prepare('SELECT id FROM flow_shifts WHERE store_id=? AND link=? AND actor=? AND closed_at IS NULL').bind(store,link.id,user).first<{id:string}>():null
 if(cash&&(!shift||(b.shift!==undefined&&b.shift!==shift.id)))return bad('shift_closed',409)
 try{
   const result=await db.prepare(`INSERT INTO flow_returns(store_id,id,channel,reference,actor,digest,shift,amount,lines)
     VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(store_id,id) DO NOTHING RETURNING digest,amount`)
     .bind(store,b.token,channel,reference,user,digest,shift?.id||null,amount,JSON.stringify(parts)).first<{digest:string;amount:number}>()
   return replay(result||(await prior())!)
 }catch(e){
   if(/return_conflict|shift_closed/.test(String(e)))return bad('return_conflict',409)
   throw e
 }
}
