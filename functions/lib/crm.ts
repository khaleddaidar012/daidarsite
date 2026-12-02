import {json,type Env} from './store'
export async function ensureCrm(env:Env){
 await env.DB!.batch([
  env.DB!.prepare('CREATE TABLE IF NOT EXISTS crm_permissions(employee_id TEXT PRIMARY KEY REFERENCES employees(id),can_view INTEGER NOT NULL DEFAULT 0 CHECK(can_view IN(0,1)),can_edit INTEGER NOT NULL DEFAULT 0 CHECK(can_edit IN(0,1) AND can_edit<=can_view))'),
  env.DB!.prepare("CREATE TABLE IF NOT EXISTS crm_leads(id TEXT PRIMARY KEY,name TEXT NOT NULL,location TEXT NOT NULL,phone TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN('interested','no_response','subscribed')),service TEXT NOT NULL CHECK(service IN('subscription_store')),created_by TEXT NOT NULL,updated_by TEXT NOT NULL,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,revision INTEGER NOT NULL DEFAULT 1)"),
  env.DB!.prepare('CREATE INDEX IF NOT EXISTS crm_leads_updated ON crm_leads(updated_at DESC,id)'),
  env.DB!.prepare("CREATE TABLE IF NOT EXISTS crm_lead_contacts(id TEXT PRIMARY KEY,lead_id TEXT NOT NULL REFERENCES crm_leads(id) ON DELETE CASCADE,channel TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',created_by TEXT NOT NULL,created_by_name TEXT NOT NULL DEFAULT '',contacted_at INTEGER NOT NULL)"),
  env.DB!.prepare('CREATE INDEX IF NOT EXISTS crm_lead_contacts_lead ON crm_lead_contacts(lead_id,contacted_at DESC,id DESC)')
 ])
 const permissions=await env.DB!.prepare('PRAGMA table_info(crm_permissions)').all<{name:string}>()
 for(const column of ['can_add','can_delete'])if(!permissions.results.some(c=>c.name===column)){
  try{await env.DB!.prepare('ALTER TABLE crm_permissions ADD COLUMN '+column+' INTEGER NOT NULL DEFAULT 0 CHECK('+column+' IN(0,1))').run();if(column==='can_add')await env.DB!.prepare('UPDATE crm_permissions SET can_add=can_edit').run()}catch(error){if(!(error instanceof Error&&/duplicate column name/i.test(error.message)))throw error}
 }
 const leadColumns=await env.DB!.prepare('PRAGMA table_info(crm_leads)').all<{name:string}>()
 for(const column of ['deleted_at','deleted_by'])if(!leadColumns.results.some(c=>c.name===column)){try{await env.DB!.prepare('ALTER TABLE crm_leads ADD COLUMN '+column+(column==='deleted_at'?' INTEGER':' TEXT')).run()}catch(error){if(!(error instanceof Error&&/duplicate column name/i.test(error.message)))throw error}}
 const columns=await env.DB!.prepare('PRAGMA table_info(crm_leads)').all<{name:string}>()
 if(!columns.results.some(c=>c.name==='note')){
  try{await env.DB!.prepare("ALTER TABLE crm_leads ADD COLUMN note TEXT NOT NULL DEFAULT ''").run()}
  catch(error){if(!(error instanceof Error&&/duplicate column name.*note/i.test(error.message)))throw error}
 }
}
export async function crmRights(env:Env,employeeId:string){
 try{const row=await env.DB!.prepare('SELECT * FROM crm_permissions WHERE employee_id=?').bind(employeeId).first<{can_view:number;can_edit:number;can_add?:number;can_delete?:number}>();return {crm_add:row?.can_view===1?(row.can_add??row.can_edit??0):0,crm_delete:row?.can_view===1?(row.can_delete??0):0,crm_view:row?.can_view===1?1:0,crm_edit:row?.can_view===1&&row?.can_edit===1?1:0}}
 catch(error){if(error instanceof Error&&/no such table:.*crm_permissions/i.test(error.message))return {crm_view:0,crm_edit:0,crm_add:0,crm_delete:0};throw error}
}
const normalize=(value:string)=>value.normalize('NFKC').replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
const isUuid=(value:unknown):value is string=>typeof value==='string'&&/^[-a-f0-9]{36}$/i.test(value)
export async function crm(request:Request,env:Env,actor:{id:string;admin:boolean;name?:string}){
 if(actor.admin)await ensureCrm(env)
 const rights=actor.admin?{crm_view:1,crm_edit:1,crm_add:1,crm_delete:1}:await crmRights(env,actor.id)
 if(!rights.crm_view)return json({error:'ليس لديك صلاحية عرض CRM'},403)
 if(!actor.admin)await ensureCrm(env)
 const actorName=(actor.name||(actor.admin?'الإدارة':'')).trim().slice(0,120)
 const url=new URL(request.url)
 if(request.method==='GET'){
  const action=url.searchParams.get('action')
  if(action==='permissions'){
   if(!actor.admin)return json({error:'إدارة الصلاحيات للإدارة فقط'},403)
   return json({employees:(await env.DB!.prepare('SELECT e.id,e.name,e.active,COALESCE(p.can_view,0) AS can_view,COALESCE(p.can_edit,0) AS can_edit,COALESCE(p.can_add,0) AS can_add,COALESCE(p.can_delete,0) AS can_delete FROM employees e LEFT JOIN crm_permissions p ON p.employee_id=e.id ORDER BY e.name').all()).results})
  }
  if(action==='contacts'){
   const leadId=url.searchParams.get('lead_id')||''
   if(!isUuid(leadId))return json({error:'معرّف العميل غير صحيح'},422)
   const lead=await env.DB!.prepare('SELECT id FROM crm_leads WHERE id=? AND deleted_at IS NULL').bind(leadId).first<{id:string}>()
   if(!lead)return json({error:'العميل غير موجود'},404)
   const countRow=await env.DB!.prepare('SELECT COUNT(*) AS count FROM crm_lead_contacts WHERE lead_id=?').bind(leadId).first<{count:number}>()
   const history=await env.DB!.prepare('SELECT id,lead_id,channel,note,created_by_name,contacted_at FROM crm_lead_contacts WHERE lead_id=? ORDER BY contacted_at DESC,id DESC LIMIT 200').bind(leadId).all()
   return json({lead_id:leadId,total:countRow?.count||0,contacts:history.results,can_add:rights.crm_add===1,can_delete:rights.crm_delete===1,can_edit:rights.crm_edit===1})
  }
  const query=normalize(url.searchParams.get('q')||'').trim(),status=url.searchParams.get('status')||'',service=url.searchParams.get('service')||'',page=Number(url.searchParams.get('page')||1)
  if(query.length>160||!['','interested','no_response','subscribed'].includes(status)||!['','subscription_store'].includes(service)||!Number.isSafeInteger(page)||page<1||page>10000)return json({error:'خيارات البحث غير صحيحة'},422)
  const phone=query.replace(/[\s()+-]/g,'')
  const where="deleted_at IS NULL AND (?='' OR instr(lower(name),lower(?))>0 OR (?<>'' AND instr(phone,?)>0)) AND (?='' OR status=?) AND (?='' OR service=?)"
  const args=[query,query,phone,phone,status,status,service,service]
  const total=await env.DB!.prepare('SELECT COUNT(*) AS count FROM crm_leads WHERE '+where).bind(...args).first<{count:number}>()
  const rows=await env.DB!.prepare('SELECT id,name,location,phone,status,service,note,created_at,updated_at,revision,(SELECT COUNT(*) FROM crm_lead_contacts c WHERE c.lead_id=crm_leads.id) AS contact_count,(SELECT c.contacted_at FROM crm_lead_contacts c WHERE c.lead_id=crm_leads.id ORDER BY c.contacted_at DESC,c.id DESC LIMIT 1) AS last_contacted_at,(SELECT c.channel FROM crm_lead_contacts c WHERE c.lead_id=crm_leads.id ORDER BY c.contacted_at DESC,c.id DESC LIMIT 1) AS last_contact_channel FROM crm_leads WHERE '+where+' ORDER BY updated_at DESC,id LIMIT 50 OFFSET ?').bind(...args,(page-1)*50).all()
  return json({leads:rows.results,total:total?.count||0,page,can_add:rights.crm_add===1,can_delete:rights.crm_delete===1,can_edit:rights.crm_edit===1})
 }
 if(request.method!=='POST')return json({error:'طريقة غير مسموحة'},405)
 const raw=await request.text();if(raw.length>6000)return json({error:'الطلب كبير جدًا'},413)
 let body:any;try{body=JSON.parse(raw)}catch{return json({error:'بيانات غير صحيحة'},400)}
 if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'بيانات غير صحيحة'},422)
 if(body.action==='permissions'){
  if(!actor.admin)return json({error:'إدارة الصلاحيات للإدارة فقط'},403)
  if(typeof body.employee_id!=='string'||body.employee_id.length>64||![0,1].includes(body.can_view)||![0,1].includes(body.can_edit)||body.can_edit>body.can_view)return json({error:'صلاحية التعديل تستلزم العرض'},422)
  if(!await env.DB!.prepare('SELECT id FROM employees WHERE id=?').bind(body.employee_id).first())return json({error:'الموظف غير موجود'},404)
  const old=await crmRights(env,body.employee_id)
  const add=body.can_add??body.can_edit,remove=body.can_delete??old.crm_delete;
  if(![0,1].includes(add)||![0,1].includes(remove)||((add||remove)&&!body.can_view))return json({error:'صلاحيات الإضافة والحذف تستلزم العرض'},422)
  await env.DB!.prepare('INSERT INTO crm_permissions(employee_id,can_view,can_edit,can_add,can_delete) VALUES(?,?,?,?,?) ON CONFLICT(employee_id) DO UPDATE SET can_view=excluded.can_view,can_edit=excluded.can_edit,can_add=excluded.can_add,can_delete=excluded.can_delete').bind(body.employee_id,body.can_view,body.can_edit,add,remove).run()
  return json({success:true})
 }
 if(body.action==='delete'){
  if(!rights.crm_delete)return json({error:'ليس لديك صلاحية حذف عملاء CRM'},403)
  if(!isUuid(body.id)||!Number.isSafeInteger(body.revision))return json({error:'راجع بيانات العميل'},422)
  const result=await env.DB!.prepare('UPDATE crm_leads SET deleted_at=?,deleted_by=?,updated_by=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=? AND deleted_at IS NULL').bind(Date.now(),actor.id,actor.id,Date.now(),body.id,body.revision).run() as {meta?:{changes?:number};changes?:number}
  if((result.meta?.changes??result.changes??0)!==1)return json({error:'تم حذف العميل أو تعديله. حدّث القائمة.'},409)
  return json({success:true})
 }
 if(body.action==='create'?!rights.crm_add:!rights.crm_edit)return json({error:'لديك صلاحية العرض فقط'},403)
 if(body.action==='log_contact'){
  if(!isUuid(body.id)||!isUuid(body.lead_id))return json({error:'بيانات التواصل غير مكتملة'},422)
  if(typeof body.channel!=='string'||!body.channel.trim()||body.channel.trim().length>80)return json({error:'اختر أو اكتب وسيلة التواصل (حتى ٨٠ حرفًا)'},422)
  if(body.note!==undefined&&(typeof body.note!=='string'||body.note.length>2000))return json({error:'الملاحظة يجب ألا تتجاوز ٢٠٠٠ حرف'},422)
  const lead=await env.DB!.prepare('SELECT id FROM crm_leads WHERE id=?').bind(body.lead_id).first<{id:string}>()
  if(!lead)return json({error:'العميل غير موجود'},404)
  const channel=body.channel.trim(),note=body.note===undefined?'':body.note.trim(),now=Date.now()
  await env.DB!.prepare('INSERT OR IGNORE INTO crm_lead_contacts(id,lead_id,channel,note,created_by,created_by_name,contacted_at) VALUES(?,?,?,?,?,?,?)').bind(body.id,body.lead_id,channel,note,actor.id,actorName,now).run()
  const saved=await env.DB!.prepare('SELECT id,lead_id,channel,note,created_by,created_by_name,contacted_at FROM crm_lead_contacts WHERE id=?').bind(body.id).first<{id:string;lead_id:string;channel:string;note:string;created_by:string;created_by_name:string;contacted_at:number}>()
  if(!saved||saved.lead_id!==body.lead_id||saved.channel!==channel||saved.note!==note||saved.created_by!==actor.id)return json({error:'سجل التواصل محفوظ ببيانات أخرى؛ حدّث القائمة'},409)
  const countRow=await env.DB!.prepare('SELECT COUNT(*) AS count FROM crm_lead_contacts WHERE lead_id=?').bind(body.lead_id).first<{count:number}>()
  return json({success:true,id:saved.id,contact:{id:saved.id,lead_id:saved.lead_id,channel:saved.channel,note:saved.note,created_by_name:saved.created_by_name,contacted_at:saved.contacted_at},contact_count:countRow?.count||0})
 }
 if(!['create','update'].includes(body.action)||!isUuid(body.id)||typeof body.name!=='string'||!body.name.trim()||body.name.length>160||typeof body.location!=='string'||!body.location.trim()||body.location.length>200||typeof body.phone!=='string'||body.phone.length>40||!['interested','no_response','subscribed'].includes(body.status)||body.service!=='subscription_store')return json({error:'راجع الاسم والمكان والهاتف والحالة والخدمة'},422)
 if(body.note!==undefined&&(typeof body.note!=='string'||body.note.length>2000))return json({error:'الملاحظة يجب ألا تتجاوز ٢٠٠٠ حرف'},422)
 const name=body.name.trim(),location=body.location.trim(),phone=normalize(body.phone).replace(/[\s()+-]/g,'')
 if(!/^\+?\d{8,15}$/.test(phone))return json({error:'اكتب رقم هاتف صحيحًا من ٨ إلى ١٥ رقمًا'},422)
 const existing=await env.DB!.prepare('SELECT * FROM crm_leads WHERE id=?').bind(body.id).first()
 const note=body.note===undefined?String(existing?.note||''):body.note.trim()
 const now=Date.now()
 if(body.action==='create'){
  await env.DB!.prepare('INSERT OR IGNORE INTO crm_leads(id,name,location,phone,status,service,created_by,updated_by,created_at,updated_at,note) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(body.id,name,location,phone,body.status,body.service,actor.id,actor.id,now,now,note).run()
  const saved=await env.DB!.prepare('SELECT * FROM crm_leads WHERE id=?').bind(body.id).first()
  if(!saved||saved.deleted_at||saved.name!==name||saved.location!==location||saved.phone!==phone||saved.status!==body.status||saved.service!==body.service||saved.note!==note||saved.created_by!==actor.id)return json({error:'السجل محفوظ ببيانات أخرى؛ حدّث القائمة'},409)
 }else{
  if(!existing||existing.deleted_at)return json({error:'العميل غير موجود'},404)
  if(!Number.isSafeInteger(body.revision)||body.revision<1)return json({error:'حدّث بيانات العميل قبل الحفظ'},422)
  // D1's change count makes concurrent edits fail without overwriting another user's work.
  const result=await env.DB!.prepare('UPDATE crm_leads SET name=?,location=?,phone=?,status=?,service=?,note=?,updated_by=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=? AND deleted_at IS NULL').bind(name,location,phone,body.status,body.service,note,actor.id,now,body.id,body.revision).run() as {meta?:{changes?:number};changes?:number}
  if((result.meta?.changes??result.changes??0)!==1)return json({error:'تم تعديل العميل من مستخدم آخر. حدّث القائمة ثم أعد المحاولة.'},409)
 }
 return json({success:true,id:body.id})
}
