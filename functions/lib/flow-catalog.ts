import { json, type Env } from './store'
import { flowConnections } from './flow-connections'

export async function flowCatalog(env:Env, userId:string, url:URL) {
  const access = await flowConnections(env,userId)
  if (!access.ok) return access
  const {history} = await access.json() as {history:{id:string;store_id:string;closed_at:number|null}[]}
  const link = history.find(h=>h.id===url.searchParams.get('id') && h.closed_at===null)
  if (!link) return json({error:'forbidden'},403)
  const db=env.ECOSYSTEM_STORE_DB!
  const variants=await db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('inventory_variants','inventory_product_settings')").first<{n:number}>()
  if (variants?.n===1) return json({error:'incomplete inventory schema'},503)
  const extended=variants?.n===2
  const query=`SELECT p.id AS product,p.name,p.price,s.currency,
    ${extended ? "CASE WHEN v.is_default=1 THEN NULL ELSE v.id END AS variant,v.name AS label,v.options_json AS options,v.barcode,v.sale_price_minor AS minor,COALESCE(i.unit,'piece') AS unit" :
    "NULL AS variant,'' AS label,'{}' AS options,NULL AS barcode,NULL AS minor,'piece' AS unit"}
    FROM products p JOIN stores s ON s.id=p.store_id
    ${extended ? 'LEFT JOIN inventory_product_settings i ON i.store_id=p.store_id AND i.product_id=p.id LEFT JOIN inventory_variants v ON v.store_id=p.store_id AND v.product_id=p.id' : ''}
    WHERE p.store_id=? AND p.is_available=1 ${extended?'AND v.archived_at IS NULL':''}
    ORDER BY p.id${extended?',v.id':''} LIMIT 5001`
  const rows=(await db.prepare(query).bind(link.store_id).all()).results
  if(rows.length>5000) return json({error:'catalog too large'},413)
  return json({store:link.store_id,rows})
}
