import {json,type Env} from './store'
export async function ensureCrm(env:Env){
 await env.DB!.batch([
  env.DB!.prepare('CREATE TABLE IF NOT EXISTS crm_permissions(employee_id TEXT PRIMARY KEY REFERENCES employees(id),can_view INTEGER NOT NULL DEFAULT 0 CHECK(can_view IN(0,1)),can_edit INTEGER NOT NULL DEFAULT 0 CHECK(can_edit IN(0,1) AND can_edit<=can_view))'),
  env.DB!.prepare("CREATE TABLE IF NOT EXISTS crm_leads(id TEXT PRIMARY KEY,name TEXT NOT NULL,location TEXT NOT NULL,phone TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN('interested','no_response','subscribed')),service TEXT NOT NULL CHECK(service IN('subscription_store')),created_by TEXT NOT NULL,updated_by TEXT NOT NULL,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,revision INTEGER NOT NULL DEFAULT 1)"),
  env.DB!.prepare('CREATE INDEX IF NOT EXISTS crm_leads_updated ON crm_leads(updated_at DESC,id)')
 ])
 const columns=await env.DB!.prepare('PRAGMA table_info(crm_leads)').all<{name:string}>()
 if(!columns.results.some(c=>c.name==='note')){
  try{await env.DB!.prepare("ALTER TABLE crm_leads ADD COLUMN note TEXT NOT NULL DEFAULT ''").run()}
  catch(error){if(!(error instanceof Error&&/duplicate column name.*note/i.test(error.message)))throw error}
 }
}
export async function crmRights(env:Env,employeeId:string){
 try{const row=await env.DB!.prepare('SELECT can_view,can_edit FROM crm_permissions WHERE employee_id=?').bind(employeeId).first<{can_view:number;can_edit:number}>();return {crm_view:row?.can_view===1?1:0,crm_edit:row?.can_view===1&&row?.can_edit===1?1:0}}
 catch(error){if(error instanceof Error&&/no such table:.*crm_permissions/i.test(error.message))return {crm_view:0,crm_edit:0};throw error}
}
const normalize=(value:string)=>value.normalize('NFKC').replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
export async function crm(request:Request,env:Env,actor:{id:string;admin:boolean}){
 if(actor.admin)await ensureCrm(env)
 const rights=actor.admin?{crm_view:1,crm_edit:1}:await crmRights(env,actor.id)
 if(!rights.crm_view)return json({error:'ليس لديك صلاحية عرض CRM'},403)
 if(!actor.admin)await ensureCrm(env)
 const url=new URL(request.url)
 if(request.method==='GET'){
  if(url.searchParams.get('action')==='permissions'){
   if(!actor.admin)return json({error:'إدارة الصلاحيات للإدارة فقط'},403)
   return json({employees:(await env.DB!.prepare('SELECT e.id,e.name,e.active,COALESCE(p.can_view,0) AS can_view,COALESCE(p.can_edit,0) AS can_edit FROM employees e LEFT JOIN crm_permissions p ON p.employee_id=e.id ORDER BY e.name').all()).results})
  }
  const query=normalize(url.searchParams.get('q')||'').trim(),status=url.searchParams.get('status')||'',service=url.searchParams.get('service')||'',page=Number(url.searchParams.get('page')||1)
  if(query.length>160||!['','interested','no_response','subscribed'].includes(status)||!['','subscription_store'].includes(service)||!Number.isSafeInteger(page)||page<1||page>10000)return json({error:'خيارات البحث غير صحيحة'},422)
  const phone=query.replace(/[\s()+-]/g,'')
  const where="(?='' OR instr(lower(name),lower(?))>0 OR (?<>'' AND instr(phone,?)>0)) AND (?='' OR status=?) AND (?='' OR service=?)"
  const args=[query,query,phone,phone,status,status,service,service]
  const total=await env.DB!.prepare('SELECT COUNT(*) AS count FROM crm_leads WHERE '+where).bind(...args).first<{count:number}>()
  const rows=await env.DB!.prepare('SELECT id,name,location,phone,status,service,note,created_at,updated_at,revision FROM crm_leads WHERE '+where+' ORDER BY updated_at DESC,id LIMIT 50 OFFSET ?').bind(...args,(page-1)*50).all()
  return json({leads:rows.results,total:total?.count||0,page,can_edit:rights.crm_edit===1})
 }
 if(request.method!=='POST')return json({error:'طريقة غير مسموحة'},405)
 const raw=await request.text();if(raw.length>6000)return json({error:'الطلب كبير جدًا'},413)
 let body:any;try{body=JSON.parse(raw)}catch{return json({error:'بيانات غير صحيحة'},400)}
 if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'بيانات غير صحيحة'},422)
 if(body.action==='permissions'){
  if(!actor.admin)return json({error:'إدارة الصلاحيات للإدارة فقط'},403)
  if(typeof body.employee_id!=='string'||body.employee_id.length>64||![0,1].includes(body.can_view)||![0,1].includes(body.can_edit)||body.can_edit>body.can_view)return json({error:'صلاحية التعديل تستلزم العرض'},422)
  if(!await env.DB!.prepare('SELECT id FROM employees WHERE id=?').bind(body.employee_id).first())return json({error:'الموظف غير موجود'},404)
  await env.DB!.prepare('INSERT INTO crm_permissions(employee_id,can_view,can_edit) VALUES(?,?,?) ON CONFLICT(employee_id) DO UPDATE SET can_view=excluded.can_view,can_edit=excluded.can_edit').bind(body.employee_id,body.can_view,body.can_edit).run()
  return json({success:true})
 }
 if(!rights.crm_edit)return json({error:'لديك صلاحية العرض فقط'},403)
 if(!['create','update'].includes(body.action)||typeof body.id!=='string'||!/^[-a-f0-9]{36}$/i.test(body.id)||typeof body.name!=='string'||!body.name.trim()||body.name.length>160||typeof body.location!=='string'||!body.location.trim()||body.location.length>200||typeof body.phone!=='string'||body.phone.length>40||!['interested','no_response','subscribed'].includes(body.status)||body.service!=='subscription_store')return json({error:'راجع الاسم والمكان والهاتف والحالة والخدمة'},422)
 if(body.note!==undefined&&(typeof body.note!=='string'||body.note.length>2000))return json({error:'الملاحظة يجب ألا تتجاوز ٢٠٠٠ حرف'},422)
 const name=body.name.trim(),location=body.location.trim(),phone=normalize(body.phone).replace(/[\s()+-]/g,'')
 if(!/^\+?\d{8,15}$/.test(phone))return json({error:'اكتب رقم هاتف صحيحًا من ٨ إلى ١٥ رقمًا'},422)
 const existing=await env.DB!.prepare('SELECT * FROM crm_leads WHERE id=?').bind(body.id).first()
 const note=body.note===undefined?String(existing?.note||''):body.note.trim()
 const now=Date.now()
 if(body.action==='create'){
  await env.DB!.prepare('INSERT OR IGNORE INTO crm_leads(id,name,location,phone,status,service,created_by,updated_by,created_at,updated_at,note) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(body.id,name,location,phone,body.status,body.service,actor.id,actor.id,now,now,note).run()
  const saved=await env.DB!.prepare('SELECT * FROM crm_leads WHERE id=?').bind(body.id).first()
  if(!saved||saved.name!==name||saved.location!==location||saved.phone!==phone||saved.status!==body.status||saved.service!==body.service||saved.note!==note||saved.created_by!==actor.id)return json({error:'السجل محفوظ ببيانات أخرى؛ حدّث القائمة'},409)
 }else{
  if(!existing)return json({error:'العميل غير موجود'},404)
  if(!Number.isSafeInteger(body.revision)||body.revision<1)return json({error:'حدّث بيانات العميل قبل الحفظ'},422)
  // D1's change count makes concurrent edits fail without overwriting another user's work.
  const result=await env.DB!.prepare('UPDATE crm_leads SET name=?,location=?,phone=?,status=?,service=?,note=?,updated_by=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=?').bind(name,location,phone,body.status,body.service,note,actor.id,now,body.id,body.revision).run() as {meta?:{changes?:number};changes?:number}
  if((result.meta?.changes??result.changes??0)!==1)return json({error:'تم تعديل العميل من مستخدم آخر. حدّث القائمة ثم أعد المحاولة.'},409)
 }
 return json({success:true,id:body.id})
}
