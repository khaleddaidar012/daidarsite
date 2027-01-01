import {json,type Env} from './store'

const localDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'})
export function cairoDay(ms:number){
  const parts=localDate.formatToParts(ms)
  return ['year','month','day'].map(key=>parts.find(x=>x.type===key)?.value).join('-')
}
// Find the first UTC second of the civil date, including DST transitions at midnight.
export function dayStart(day:string){
  const approx=Date.parse(day+'T00:00:00Z')/1000
  let lo=approx-86400,hi=approx+86400
  while(lo<hi){
    const mid=Math.floor((lo+hi)/2)
    if(cairoDay(mid*1000)<day)lo=mid+1
    else hi=mid
  }
  return new Date(lo*1000).toISOString().slice(0,19).replace('T',' ')
}
// Shared by the branch report and the Hub dashboard. Only collected web invoices are sales.
export const flowDocuments = `WITH scope AS (SELECT ? store,? branch,? since,? until,? web,? pos,? selected),
  docs AS (
    SELECT 'pos' source,r.reference,r.reference invoice,'sale' kind,r.method,r.created_at at,r.subtotal-r.discount amount,
      CASE WHEN r.shift NOT LIKE 'direct-%' THEN r.shift END shift,json_array_length(r.lines) n
    FROM flow_receipts r JOIN flow_shifts s ON s.id=r.shift JOIN scope f
    WHERE f.pos AND r.store_id=f.store AND s.link=f.branch AND r.created_at>=f.since AND r.created_at<f.until
    UNION ALL
    SELECT 'web',w.reference,w.reference,'sale','external',w.created_at,w.net,NULL,json_array_length(w.lines)
    FROM flow_web_invoices w JOIN scope f WHERE f.web AND w.store_id=f.store AND w.created_at>=f.since AND w.created_at<f.until
    UNION ALL
    SELECT a.channel,a.id,a.reference,'refund',coalesce(r.method,'external'),a.created_at,-a.amount,coalesce(a.shift,r.shift),0
    FROM flow_returns a JOIN scope f LEFT JOIN flow_receipts r ON a.channel='pos' AND r.store_id=a.store_id AND r.reference=a.reference
    LEFT JOIN flow_shifts s ON s.id=coalesce(a.shift,r.shift)
    WHERE a.store_id=f.store AND a.created_at>=f.since AND a.created_at<f.until AND
      ((f.web AND a.channel='web') OR (f.pos AND a.channel='pos' AND s.link=f.branch))
  )`
export const lowInventory = `SELECT v.id,p.name,v.name label,v.barcode,ip.unit,i.on_hand_milli-i.reserved_milli available,v.low_stock_milli threshold
    FROM inventory_items i JOIN inventory_variants v ON v.store_id=i.store_id AND i.variant_id=v.id
    JOIN inventory_product_settings ip ON ip.store_id=v.store_id AND ip.product_id=v.product_id
    JOIN products p ON p.store_id=v.store_id AND p.id=v.product_id
    WHERE i.store_id=? AND i.warehouse_id=? AND ip.tracking_enabled=1 AND ip.archived_at IS NULL AND v.archived_at IS NULL
      AND i.on_hand_milli-i.reserved_milli<=v.low_stock_milli`

type Link={id:string;store_id:string;warehouse_id:string|null}
type Entry={source:string;reference:string;invoice:string;kind:string;method:string;at:string;amount:number;shift:string|null;cost:number|null}
export async function flowReport(env:Env,link:Link,b:Record<string,unknown>){
  const db=env.ECOSYSTEM_STORE_DB!,store=link.store_id
  const day=b.day||cairoDay(Date.now()),channel=b.channel||'all',shift=b.shift||''
  if(typeof day!=='string'||!/^20\d\d-\d\d-\d\d$/.test(day)||!Number.isFinite(Date.parse(day))||
    new Date(day).toISOString().slice(0,10)!==day||typeof shift!=='string'||typeof channel!=='string'||
    !['all','web','pos'].includes(channel)||(channel==='web'&&shift))return json({error:'invalid'},400)
  const start=dayStart(day),end=dayStart(new Date(Date.parse(day)+86400000).toISOString().slice(0,10))
  const warehouse=await db.prepare('SELECT is_default FROM inventory_warehouses WHERE store_id=? AND id=? AND archived_at IS NULL')
    .bind(store,link.warehouse_id).first<{is_default:number}>()
  if(!warehouse)return json({error:'forbidden'},403)
  const web=warehouse.is_default===1&&channel!=='pos'&&!shift
  const shifts=channel==='web'?[]:(await db.prepare(`SELECT id,opened_at,closed_at,opening,counted,expected FROM flow_shifts
    WHERE store_id=? AND link=? AND id NOT LIKE 'direct-%' AND opened_at<? AND (closed_at IS NULL OR closed_at>=?) ORDER BY opened_at DESC,rowid DESC`).bind(store,link.id,end,start).all()).results
  if(shift&&!shifts.some(s=>s.id===shift))return json({error:'invalid_shift'},400)
  // Costs are based on original stock movements, never on today's purchase price.
  const rows=(await db.prepare(`${flowDocuments}
  SELECT d.*,CASE WHEN d.kind='refund' THEN
    (SELECT CASE WHEN sum(CASE WHEN restock>0 AND cost=0 THEN 1 ELSE 0 END)=0 THEN -sum(cost) END
      FROM flow_return_items WHERE store_id=f.store AND return_id=d.reference)
    ELSE (SELECT CASE WHEN count(*)=d.n AND max(m.value_delta_minor)<0 THEN -sum(m.value_delta_minor) END
      FROM flow_stock_events e JOIN inventory_movements m ON m.store_id=e.store_id AND m.operation_id=e.event_id
      WHERE e.store_id=f.store AND e.reference=d.reference AND e.source=CASE d.source WHEN 'web' THEN 'web' ELSE 'flow' END
      AND e.action=CASE d.source WHEN 'web' THEN 'fulfill' ELSE 'sale' END) END cost
    FROM docs d JOIN scope f WHERE f.selected='' OR d.shift=f.selected ORDER BY d.at DESC,d.reference LIMIT 5001`)
    .bind(store,link.id,start,end,web?1:0,channel==='web'?0:1,shift).all<Entry>()).results
  const pending=web?(await db.prepare(`SELECT o.id,o.status,o.created_at,round(o.total_price*100) amount FROM orders o
    WHERE o.store_id=? AND o.status!='cancelled' AND NOT EXISTS(SELECT 1 FROM flow_web_invoices w WHERE w.store_id=o.store_id AND w.reference=o.id)
    ORDER BY o.created_at LIMIT 5001`).bind(store).all()).results:[]
  const low=(await db.prepare(`${lowInventory} ORDER BY available,p.name LIMIT 5001`).bind(store,link.warehouse_id).all()).results
  if(Math.max(rows.length,pending.length,low.length)>5000)return json({error:'report_limit'},413)
  const sum=(filter:(r:Entry)=>boolean)=>rows.reduce((a,r)=>a+(filter(r)?r.amount:0),0)
  const net=sum(()=>true)
  const profit=rows.some(r=>r.cost===null)?null:net-rows.reduce((v,r)=>v+(r.cost??0),0)
  return json({day,channel,shift,shifts,web,rows,pending,low,net,profit,cash:sum(r=>r.method==='cash'),
    sales:sum(r=>r.kind==='sale'),refunds:-sum(r=>r.kind==='refund')})
}
