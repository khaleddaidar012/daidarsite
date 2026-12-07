import type {EcoDB} from '../../shared/ecosystem';
import type {Actor} from './auth';
import {validateStoreSlug} from '../../shared/store-draft';
export async function shortLinkRoutes(request:Request,db:EcoDB,actor:Actor|null|undefined,path:string){
 if(!['short-link','slug-check','admin/domains/short-link'].includes(path))return null;
 const url=new URL(request.url),admin=path.startsWith('admin/');
 const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
 if(admin&&actor?.role!=='super_admin')return json({error:'غير مسموح'},403);
 if(path==='slug-check'&&request.method==='GET'){
  const rawSlug=url.searchParams.get('slug')||'';
  const check=validateStoreSlug(rawSlug);
  if(!check.valid)return json({available:false,slug:check.slug,error:check.errorAr,error_en:check.errorEn},200);
  let taken:any=null;
  try{
   taken=await db.prepare('SELECT store_id FROM store_short_links WHERE slug=? UNION ALL SELECT id AS store_id FROM stores WHERE id=? LIMIT 1').bind(check.slug,check.slug).first();
  }catch{
   taken=await db.prepare('SELECT id AS store_id FROM stores WHERE id=? LIMIT 1').bind(check.slug).first();
  }
  const ownedByCaller=Boolean(taken&&actor?.store_id&&taken.store_id===actor.store_id);
  if(taken&&!ownedByCaller){
   return json({available:false,slug:check.slug,error:'هذا الرابط مستخدم لمتجر آخر؛ اختر رابطًا آخر.',error_en:'This store link is already taken; please choose another.'},200);
  }
  return json({available:true,slug:check.slug},200);
 }
 if(request.method==='GET'){
  const slug=url.searchParams.get('slug'),id=url.searchParams.get('store_id');
  if(slug&&/^shop-\d+$/.test(slug))return json({error:'المتجر غير موجود'},404);
  let row=slug?await db.prepare('SELECT store_id,slug FROM store_short_links WHERE slug=?').bind(slug).first():id?await db.prepare('SELECT store_id,slug FROM store_short_links WHERE store_id=? AND is_primary=1').bind(id).first():null;
  if(!row&&id){const store=await db.prepare('SELECT id FROM stores WHERE id=?').bind(id).first();if(store)row={store_id:id,slug:id}}
  if(!row)return json({error:'المتجر غير موجود'},404);
  const domain=await db.prepare("SELECT domain FROM store_domain_links WHERE store_id=? AND status='active' UNION ALL SELECT domain FROM domain_requests WHERE store_id=? AND status='active' LIMIT 1").bind(row.store_id,row.store_id).first();
  return json({...row,domain:domain?.domain||null});
 }
 if(admin&&request.method==='PUT'){
  const b=await request.json() as any;
  const check=validateStoreSlug(b.slug);
  if(!check.valid||typeof b.store_id!=='string')return json({error:check.errorAr||'اكتب اسم رابط من 3 إلى 48 حرفًا إنجليزيًا صغيرًا أو رقمًا أو شرطة'},400);
  if(!await db.prepare('SELECT id FROM stores WHERE id=?').bind(b.store_id).first())return json({error:'المتجر غير موجود'},404);
  const existing=await db.prepare('SELECT store_id FROM store_short_links WHERE slug=?').bind(check.slug).first();
  if(existing&&existing.store_id!==b.store_id)return json({error:'اسم الرابط مستخدم لمتجر آخر'},409);
  try{await db.batch([
   db.prepare('UPDATE store_short_links SET is_primary=0 WHERE store_id=?').bind(b.store_id),
   db.prepare('INSERT INTO store_short_links(slug,store_id,is_primary) VALUES(?,?,1) ON CONFLICT(slug) DO UPDATE SET is_primary=1 WHERE store_id=excluded.store_id').bind(check.slug,b.store_id)
  ])}catch{return json({error:'تعذر حفظ الرابط؛ قد يكون الاسم مستخدمًا'},409)}
  return json({success:true,slug:check.slug});
 }
 return json({error:'غير مسموح'},405);
}
