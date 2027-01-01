import { pricingJoin } from './flow-inventory'
import { hash, json, type Env } from './store'
import { flowConnections } from './flow-connections'

export async function flowSale(env:Env,user:string,body:Record<string,unknown>) {
  const {id,reference,lines}=body
  if(body.action==='stock'){
    const access=await flowConnections(env,user)
    if(!access.ok) return access
    const {history}=await access.json() as {history:{id:string;store_id:string;warehouse_id:string|null;closed_at:number|null}[]}
    const link=history.find(h=>h.id===id && h.closed_at===null)
    if(!link?.warehouse_id) return json({error:'warehouse_required'},403)
    const rows=await stockRows(env,link.store_id,link.warehouse_id)
    return rows.results.length>5000 ? json({error:'limit'},413) : json({items:rows.results})
  }
  if (typeof reference!=='string' || !/^[\w-]{1,100}$/.test(reference) || !Array.isArray(lines) ||
    !lines.length || lines.length>100 || lines.some(l=>!l || typeof l.product!=='string'|| !l.product ||
      (l.variant!==null && typeof l.variant!=='string') || !Number.isSafeInteger(l.qty)||l.qty<1||l.qty>1e12))
    return json({error:'invalid'},400)
  const access=await flowConnections(env,user)
  if(!access.ok) return access
  const {history}=await access.json() as {history:{id:string;store_id:string;warehouse_id:string|null;closed_at:number|null}[]}
  const link=history.find(h=>h.id===id && h.closed_at===null)
  if(!link?.warehouse_id) return json({error:'warehouse_required'},403)
  const payload=JSON.stringify(lines.map(({product,variant,qty})=>({product,variant,qty})))
  const digest=await hash(JSON.stringify([user,id,payload]))
  const db=env.ECOSYSTEM_STORE_DB!
  if(body.verifyOnly){
    const prior=await db.prepare('SELECT digest FROM flow_stock_sales WHERE store_id=? AND reference=?').bind(link.store_id,reference).first<{digest:string}>()
    if(!prior)return json({error:'not_recorded'},409)
    return prior.digest===digest?json({ok:true,replayed:true}):json({error:'reference_conflict'},409)
  }
  try {
    const inserted=await db.prepare(`INSERT INTO flow_stock_sales(store_id,reference,warehouse_id,actor,digest,lines)
      VALUES(?,?,?,?,?,?) ON CONFLICT(store_id,reference) DO NOTHING RETURNING reference`)
      .bind(link.store_id,reference,link.warehouse_id,user,digest,payload).first()
    if(!inserted){
      const prior=await db.prepare('SELECT digest FROM flow_stock_sales WHERE store_id=? AND reference=?')
        .bind(link.store_id,reference).first<{digest:string}>()
      if(prior?.digest!==digest) return json({error:'reference_conflict'},409)
    }
    return json({ok:true,reference,replayed:!inserted})
  } catch(e) {
    if(String(e).includes('flow_stock_unavailable')) return json({error:'stock_unavailable'},409)
    throw e
  }
}

export async function stockRows(env:Env,store:string,warehouse?:string){
    const rows=await env.ECOSYSTEM_STORE_DB!.prepare(`SELECT v.product_id AS product,v.id AS variant,p.name,v.name AS label,
        v.is_default AS isDefault,pr.id AS pricingId,json_extract(pr.result_json,'$.profit') AS profit,
        coalesce(v.sale_price_minor,round(p.price*100)) AS price,v.barcode,ip.unit,i.stock_value_minor AS stockValue,i.warehouse_id AS warehouseId,i.last_purchase_cost_minor AS lastCost,i.revision,i.on_hand_milli AS onHand,i.reserved_milli AS reserved,v.low_stock_milli AS threshold,ip.quantity_step_milli AS step,i.on_hand_milli-i.reserved_milli AS available,w.name AS warehouse
      FROM inventory_items i
      JOIN inventory_settings s ON s.store_id=i.store_id AND s.basic_enabled=1
      JOIN inventory_warehouses w ON w.store_id=i.store_id AND w.id=i.warehouse_id AND w.archived_at IS NULL
      JOIN inventory_variants v ON v.store_id=i.store_id AND v.id=i.variant_id AND v.archived_at IS NULL
      JOIN inventory_product_settings ip ON ip.store_id=v.store_id AND ip.product_id=v.product_id AND ip.tracking_enabled=1 AND ip.archived_at IS NULL
      JOIN products p ON p.store_id=v.store_id AND p.id=v.product_id
      ${pricingJoin}
      WHERE i.store_id=? ${warehouse ? "AND i.warehouse_id=?" : ""} ORDER BY p.name,v.name,w.name LIMIT 5001`).bind(store,...(warehouse?[warehouse]:[])).all()
    return rows
}
