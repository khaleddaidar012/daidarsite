'use client'
import {useEffect,useState,useRef,type FormEvent} from 'react'
import {Users,Search,Plus,ShieldCheck,PhoneCall,History,X,Clock,User,CheckCircle2} from 'lucide-react'

type Lead={
 note:string
 id:string
 name:string
 location:string
 phone:string
 status:string
 service:string
 revision:number
 contact_count?:number
 last_contacted_at?:number|null
 last_contact_channel?:string|null
}
type ContactLog={
 id:string
 lead_id:string
 channel:string
 note:string
 created_by_name:string
 contacted_at:number
}
type Staff={id:string;name:string;active:number;can_view:number;can_edit:number;can_add:number;can_delete:number}

const statuses:Record<string,string>={interested:'مهتم',no_response:'لم يرد',subscribed:'اشترك'}
const services:Record<string,string>={subscription_store:'متجر إلكتروني باشتراك'}
const colors:Record<string,string>={interested:'bg-amber-50 text-amber-800',no_response:'bg-slate-100 text-slate-600',subscribed:'bg-emerald-50 text-emerald-800'}
const channelOptions=[
 {key:'whatsapp',label:'واتساب',badge:'border-emerald-200 bg-emerald-50 text-emerald-800'},
 {key:'phone',label:'مكالمة هاتفية',badge:'border-sky-200 bg-sky-50 text-sky-800'},
 {key:'facebook',label:'فيسبوك / ماسنجر',badge:'border-blue-200 bg-blue-50 text-blue-800'},
 {key:'instagram',label:'إنستجرام',badge:'border-pink-200 bg-pink-50 text-pink-800'},
 {key:'email',label:'إيميل',badge:'border-amber-200 bg-amber-50 text-amber-800'},
 {key:'meeting',label:'مقابلة',badge:'border-violet-200 bg-violet-50 text-violet-800'},
 {key:'other',label:'أخرى',badge:'border-slate-200 bg-slate-100 text-slate-700'}
] as const
const channelLabels:Record<string,string>=Object.fromEntries(channelOptions.map(c=>[c.key,c.label]))
const channelBadges:Record<string,string>=Object.fromEntries(channelOptions.map(c=>[c.key,c.badge]))
const channelLabel=(value:string)=>channelLabels[value]||value
const channelBadge=(value:string)=>channelBadges[value]||'border-slate-200 bg-slate-100 text-slate-700'

function formatContactTime(timestamp:number){
 try{
  return new Intl.DateTimeFormat('ar-EG',{timeZone:'Africa/Cairo',dateStyle:'medium',timeStyle:'short'}).format(new Date(timestamp))
 }catch{
  return new Date(timestamp).toLocaleString('ar-EG')
 }
}

function formatContactCount(count:number){
 if(count<=0)return 'لم يتم التواصل بعد'
 if(count===1)return 'مرة واحدة'
 if(count===2)return 'مرتان'
 if(count<=10)return `${count.toLocaleString('ar-EG')} مرات`
 return `${count.toLocaleString('ar-EG')} مرة`
}

const blank={note:'',id:'',name:'',location:'',phone:'',status:'interested',service:'subscription_store',revision:1}
const field='mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900'

export default function CrmManager({scope='admin'}:{scope?:'admin'|'employee'}){
 const [rows,setRows]=useState<Lead[]>([])
 const [staff,setStaff]=useState<Staff[]>([])
 const [showStaff,setShowStaff]=useState(false)
 const [form,setForm]=useState(blank)
 const [editing,setEditing]=useState(false)
 const [creating,setCreating]=useState(true)
 const [canAdd,setCanAdd]=useState(scope==='admin'),[canDelete,setCanDelete]=useState(scope==='admin')
 const [canEdit,setCanEdit]=useState(scope==='admin')
 const [search,setSearch]=useState('')
 const [query,setQuery]=useState('')
 const [status,setStatus]=useState('')
 const [service,setService]=useState('')
 const [page,setPage]=useState(1)
 const [total,setTotal]=useState(0)
 const [busy,setBusy]=useState(false)
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [revision,setRevision]=useState(0)

 const [contactLead,setContactLead]=useState<Lead|null>(null)
 const [contactLogs,setContactLogs]=useState<ContactLog[]>([])
 const [contactTotal,setContactTotal]=useState(0)
 const [contactLoading,setContactLoading]=useState(false)
 const [contactSaving,setContactSaving]=useState(false)
 const [contactError,setContactError]=useState('')
 const [contactSuccess,setContactSuccess]=useState('')
 const [contactChannel,setContactChannel]=useState<string>('whatsapp')
 const [customChannel,setCustomChannel]=useState('')
 const [contactNote,setContactNote]=useState('')
 const [contactOpId,setContactOpId]=useState('')

 const sequence=useRef(0)
 const contactSequence=useRef(0)

 async function api(method='GET',body?:unknown,queryString=''){
  const r=await fetch(`/api/${scope}/crm${queryString}`,{method,cache:'no-store',headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})
  const d=await r.json().catch(()=>({}))
  if(!r.ok){
   if(r.status===403){setCanEdit(false);setCanAdd(false);setCanDelete(false);setRows([]);setEditing(false)}
   throw new Error(d.error||'تعذر تنفيذ العملية')
  }
  return d
 }

 useEffect(()=>{const timer=setTimeout(()=>{setQuery(search);setPage(1)},300);return()=>clearTimeout(timer)},[search])

 useEffect(()=>{
  let active=true
  const id=++sequence.current
  setLoading(true);setError('');setRows([])
  api('GET',undefined,'?'+new URLSearchParams({q:query,status,service,page:String(page)}))
   .then(d=>{if(active&&sequence.current===id){setRows(d.leads);setTotal(d.total);setCanEdit(d.can_edit);setCanAdd(d.can_add);setCanDelete(d.can_delete)}})
   .catch(e=>{if(active)setError(e.message)})
   .finally(()=>{if(active)setLoading(false)})
  return()=>{active=false}
 },[query,status,service,page,revision,scope]) // eslint-disable-line react-hooks/exhaustive-deps

 useEffect(()=>{
  if(!contactLead)return
  const onKeyDown=(e:KeyboardEvent)=>{
   if(e.key==='Escape'&&!contactSaving)setContactLead(null)
  }
  window.addEventListener('keydown',onKeyDown)
  return()=>window.removeEventListener('keydown',onKeyDown)
 },[contactLead,contactSaving])

 async function loadContacts(leadId:string){
  const reqId=++contactSequence.current
  setContactLoading(true)
  setContactError('')
  try{
   const d=await api('GET',undefined,'?'+new URLSearchParams({action:'contacts',lead_id:leadId}))
   if(contactSequence.current!==reqId)return
   const logs:ContactLog[]=Array.isArray(d.contacts)?d.contacts:[]
   const count=typeof d.total==='number'?d.total:logs.length
   setContactLogs(logs)
   setContactTotal(count)
   if(typeof d.can_edit==='boolean')setCanEdit(d.can_edit)
   const latest=logs[0]
   setRows(list=>list.map(item=>item.id===leadId?{...item,contact_count:count,last_contacted_at:latest?.contacted_at??item.last_contacted_at??null,last_contact_channel:latest?.channel??item.last_contact_channel??null}:item))
   setContactLead(current=>current&&current.id===leadId?{...current,contact_count:count,last_contacted_at:latest?.contacted_at??current.last_contacted_at??null,last_contact_channel:latest?.channel??current.last_contact_channel??null}:current)
  }catch(e){
   if(contactSequence.current===reqId)setContactError((e as Error).message)
  }finally{
   if(contactSequence.current===reqId)setContactLoading(false)
  }
 }

 function openContacts(lead:Lead){
  setContactLead(lead)
  setContactLogs([])
  setContactTotal(lead.contact_count||0)
  setContactError('')
  setContactSuccess('')
  setContactChannel('whatsapp')
  setCustomChannel('')
  setContactNote('')
  setContactOpId(crypto.randomUUID())
  void loadContacts(lead.id)
 }

 function closeContacts(){
  if(contactSaving)return
  contactSequence.current++
  setContactLead(null)
 }

 async function saveContact(e:FormEvent){
  e.preventDefault()
  if(!contactLead||contactSaving||!canEdit)return
  const resolvedChannel=contactChannel==='other'?(customChannel.trim()||'other'):contactChannel
  if(!resolvedChannel||resolvedChannel.length>80){
   setContactError('اختر أو اكتب وسيلة التواصل (حتى ٨٠ حرفًا)')
   return
  }
  const opId=contactOpId||crypto.randomUUID()
  if(!contactOpId)setContactOpId(opId)
  setContactSaving(true)
  setContactError('')
  setContactSuccess('')
  try{
   const d=await api('POST',{action:'log_contact',id:opId,lead_id:contactLead.id,channel:resolvedChannel,note:contactNote})
   const entry:ContactLog=d.contact
   const nextCount=typeof d.contact_count==='number'?d.contact_count:contactTotal+1
   setContactLogs(prev=>[entry,...prev.filter(item=>item.id!==entry.id)])
   setContactTotal(nextCount)
   setRows(list=>list.map(item=>item.id===contactLead.id?{...item,contact_count:nextCount,last_contacted_at:entry.contacted_at,last_contact_channel:entry.channel}:item))
   setContactLead(current=>current&&current.id===contactLead.id?{...current,contact_count:nextCount,last_contacted_at:entry.contacted_at,last_contact_channel:entry.channel}:current)
   setContactNote('')
   setCustomChannel('')
   setContactOpId(crypto.randomUUID())
   setContactSuccess('تم تسجيل التواصل بنجاح')
  }catch(e){
   setContactError((e as Error).message)
  }finally{
   setContactSaving(false)
  }
 }

 async function save(e:FormEvent){
  e.preventDefault()
  if(busy)return
  setBusy(true);setError('');setNotice('')
  try{
   await api('POST',{...form,action:creating?'create':'update'})
   setEditing(false);setForm(blank);setRevision(n=>n+1)
   setNotice(creating?'تمت إضافة العميل':'تم تحديث بيانات العميل')
  }catch(e){
   setError((e as Error).message)
  }finally{
   setBusy(false)
  }
 }

 async function permissions(){
  setBusy(true);setError('')
  try{
   const d=await api('GET',undefined,'?action=permissions')
   setStaff(d.employees);setShowStaff(true)
  }catch(e){
   setError((e as Error).message)
  }finally{
   setBusy(false)
  }
 }

 return <section dir="rtl" className="space-y-5 rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 sm:p-7">
  <header className="flex flex-wrap items-center justify-between gap-4">
   <div className="flex items-center gap-3">
    <span className="rounded-2xl bg-violet-100 p-3 text-violet-700"><Users size={26}/></span>
    <div>
     <h2 className="text-xl font-extrabold">CRM · متابعة العملاء</h2>
     <p className="mt-1 text-sm text-slate-500">من أول تواصل إلى التعاقد، بيانات العملاء في مكان واحد.</p>
    </div>
   </div>
   <div className="flex flex-wrap gap-2">
    {scope==='admin'&&<button type="button" disabled={busy} onClick={()=>showStaff?setShowStaff(false):void permissions()} className="inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold disabled:opacity-50"><ShieldCheck size={17}/>صلاحيات الفريق</button>}
    {canAdd&&<button type="button" disabled={busy} onClick={()=>{setForm({...blank,id:crypto.randomUUID()});setCreating(true);setEditing(true);setError('');setNotice('')}} className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"><Plus size={18}/>إضافة عميل</button>}
   </div>
  </header>

  {error&&<p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
  {notice&&<p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}

  {showStaff&&scope==='admin'&&<section className="space-y-3 rounded-2xl border border-violet-200 bg-violet-50/40 p-4">
   <h3 className="font-bold">من يستطيع عرض وتعديل CRM؟</h3>
   <p className="text-xs text-slate-500">التعديل يشمل إضافة العملاء وتغيير بياناتهم وتسجيل مرات التواصل، ويستلزم العرض. تُحفظ كل صلاحية فور تغييرها.</p>
   {staff.map(person=><div key={person.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-3">
    <span className="text-sm font-bold">{person.name}{!person.active&&<small className="ms-2 text-slate-500">حساب موقوف</small>}</span>
    <div className="flex flex-wrap gap-4">
     {(['can_view','can_add','can_edit','can_delete'] as const).map(key=><label key={key} className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={person[key]===1} disabled={busy||!person.active} onChange={async e=>{
       const checked=e.target.checked
       const next={...person,[key]:checked?1:0}
       if(key!=='can_view'&&checked)next.can_view=1
       if(key==='can_view'&&!checked){next.can_edit=0;next.can_add=0;next.can_delete=0}
       setBusy(true);setError('')
       try{
        await api('POST',{action:'permissions',employee_id:person.id,can_view:next.can_view,can_edit:next.can_edit,can_add:next.can_add,can_delete:next.can_delete})
        setStaff(list=>list.map(p=>p.id===person.id?next:p))
        setNotice('تم حفظ صلاحيات '+person.name)
       }catch(err){
        setError((err as Error).message)
       }finally{
        setBusy(false)
       }
      }}/>{{can_view:'مشاهدة',can_add:'إضافة',can_edit:'تعديل',can_delete:'حذف'}[key]}
     </label>)}
    </div>
   </div>)}
   {!staff.length&&<p className="text-sm">لا يوجد موظفون مسجلون.</p>}
  </section>}

  {editing&&(creating?canAdd:canEdit)&&<form onSubmit={save} className="grid gap-4 rounded-2xl border border-violet-200 bg-violet-50/30 p-4 sm:grid-cols-2">
   <h3 className="font-bold sm:col-span-2">{creating?'إضافة عميل جديد':'تعديل بيانات العميل'}</h3>
   {(['name','location','phone'] as const).map(key=><label key={key} className="text-sm font-bold">{{name:'اسم العميل',location:'مكان التواجد',phone:'رقم التليفون'}[key]}<input required disabled={busy} type={key==='phone'?'tel':'text'} dir={key==='phone'?'ltr':undefined} maxLength={key==='name'?160:key==='location'?200:40} className={field} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>)}
   <label className="text-sm font-bold">حالة التعاقد<select disabled={busy} className={field} value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{Object.entries(statuses).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
   <label className="text-sm font-bold">نوع الخدمة<select disabled={busy} className={field} value={form.service} onChange={e=>setForm({...form,service:e.target.value})}>{Object.entries(services).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
   <label className="text-sm font-bold sm:col-span-2">ملاحظة (اختياري)<textarea rows={3} disabled={busy} maxLength={2000} className={field} value={form.note} onChange={e=>setForm({...form,note:e.target.value})} placeholder="تفاصيل التواصل أو موعد المتابعة…"/></label>
   <p className="text-xs leading-6 text-slate-500 sm:col-span-2">حالة «اشترك» للمتابعة فقط؛ لا تفعّل اشتراكًا أو تنشئ حسابًا للعميل.</p>
   <div className="flex gap-3 sm:col-span-2">
    <button disabled={busy} className="rounded-xl bg-violet-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy?'جارٍ الحفظ…':'حفظ العميل'}</button>
    <button type="button" disabled={busy} className="rounded-xl border px-4 py-3 text-sm" onClick={()=>setEditing(false)}>إلغاء</button>
   </div>
  </form>}

  <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
   <label className="text-xs font-bold text-slate-500"><span className="inline-flex gap-1"><Search size={14}/>بحث بالاسم أو التليفون</span><input type="search" className={field} value={search} maxLength={160} onChange={e=>setSearch(e.target.value)} placeholder="اسم العميل أو رقم التليفون…"/></label>
   <label className="text-xs font-bold text-slate-500">حالة التعاقد<select className={field} value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}><option value="">كل الحالات</option>{Object.entries(statuses).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
   <label className="text-xs font-bold text-slate-500">نوع الخدمة<select className={field} value={service} onChange={e=>{setService(e.target.value);setPage(1)}}><option value="">كل الخدمات</option>{Object.entries(services).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
  </div>

  <div className="flex items-center justify-between gap-3 text-sm text-slate-500">
   <p role="status">{loading?'جارٍ تحميل العملاء…':`${total.toLocaleString('ar-EG')} عميل`}</p>
   <button type="button" onClick={()=>setRevision(n=>n+1)} className="rounded-lg border px-3 py-2 text-xs font-bold">تحديث القائمة</button>
  </div>

  {!loading&&!error&&!rows.length&&<p className="rounded-2xl bg-slate-50 p-8 text-center text-sm text-slate-500">{query||status||service?'لا توجد نتائج مطابقة للبحث.':'لا يوجد عملاء بعد. أضف أول عميل لبدء المتابعة.'}</p>}

  <div className="grid gap-3 lg:grid-cols-2">
   {rows.map(lead=>{
    const count=lead.contact_count||0
    return <article key={lead.id} className="space-y-3 rounded-2xl border border-slate-200 p-5">
     <div className="flex items-start justify-between gap-3">
      <h3 className="break-words font-extrabold">{lead.name}</h3>
      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${colors[lead.status]}`}>{statuses[lead.status]}</span>
     </div>
     <dl className="space-y-2 text-sm">
      <div className="flex gap-2"><dt className="text-slate-500">المكان:</dt><dd className="break-words">{lead.location}</dd></div>
      <div className="flex gap-2"><dt className="text-slate-500">التليفون:</dt><dd><a dir="ltr" href={'tel:'+lead.phone} className="text-sky-700">{lead.phone}</a></dd></div>
      <div className="flex gap-2"><dt className="text-slate-500">الخدمة:</dt><dd>{services[lead.service]}</dd></div>
     </dl>
     <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs text-slate-600">
      <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
       <History size={14} className="text-emerald-600"/>
       عدد مرات التواصل:
       <span className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${count>0?'bg-emerald-100 text-emerald-800':'bg-slate-200 text-slate-600'}`}>{count.toLocaleString('ar-EG')}</span>
      </span>
      {lead.last_contacted_at&&<span className="text-slate-500">
       آخر تواصل: <strong className="font-semibold text-slate-700">{channelLabel(lead.last_contact_channel||'')}</strong> · {formatContactTime(lead.last_contacted_at)}
      </span>}
     </div>
     {lead.note&&<div className="rounded-xl bg-slate-50 p-3 text-sm"><h4 className="mb-1 font-bold text-slate-500">ملاحظة</h4><p className="whitespace-pre-wrap break-words">{lead.note}</p></div>}
     <div className="flex flex-wrap items-center gap-2 pt-1">
      <button type="button" disabled={busy} onClick={()=>openContacts(lead)} className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition disabled:opacity-50 ${canEdit?'bg-emerald-600 text-white hover:bg-emerald-700':'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'}`}>
       {canEdit?<PhoneCall size={15}/>:<History size={15}/>}
       <span>{canEdit?'تم التواصل':'سجل التواصل'}</span>
       <span className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${canEdit?'bg-white/20 text-white':'bg-emerald-200/70 text-emerald-900'}`}>{count.toLocaleString('ar-EG')}</span>
      </button>
      {canDelete&&<button type="button" disabled={busy} className="rounded-lg bg-red-50 px-4 py-2 text-sm font-bold text-red-700" onClick={async()=>{if(!confirm('حذف العميل «'+lead.name+'» من القائمة؟ سيُحتفظ بسجله للمراجعة.'))return;setBusy(true);setError('');try{await api('POST',{action:'delete',id:lead.id,revision:lead.revision});setRevision(n=>n+1);if(form.id===lead.id)setEditing(false);setNotice('تم حذف العميل من القائمة')}catch(e){setError((e as Error).message)}finally{setBusy(false)}}}>حذف العميل</button>}
      {canEdit&&<button type="button" disabled={busy} className="rounded-lg bg-violet-50 px-4 py-2 text-sm font-bold text-violet-700 transition hover:bg-violet-100 disabled:opacity-50" onClick={()=>{
       setForm({id:lead.id,name:lead.name,location:lead.location,phone:lead.phone,status:lead.status,service:lead.service,note:lead.note,revision:lead.revision})
       setCreating(false);setEditing(true);setError('');setNotice('')
       window.scrollTo({top:0,behavior:'smooth'})
      }}>تعديل البيانات والحالة</button>}
     </div>
    </article>
   })}
  </div>

  {total>50&&<nav aria-label="صفحات العملاء" className="flex items-center justify-center gap-4">
   <button disabled={page===1||loading} onClick={()=>setPage(p=>p-1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">السابق</button>
   <span className="text-sm">{page} / {Math.ceil(total/50)}</span>
   <button disabled={page*50>=total||loading} onClick={()=>setPage(p=>p+1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">التالي</button>
  </nav>}

  {contactLead&&<div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[2px] sm:p-5" onClick={e=>{if(e.target===e.currentTarget)closeContacts()}}>
   <div role="dialog" aria-modal="true" aria-labelledby="crm-contact-modal-title" dir="rtl" className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
    <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-5 py-4">
     <div className="min-w-0 space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
       <h3 id="crm-contact-modal-title" className="truncate text-lg font-extrabold text-slate-900">التواصل مع {contactLead.name}</h3>
       <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
        إجمالي مرات التواصل: {contactTotal.toLocaleString('ar-EG')} ({formatContactCount(contactTotal)})
       </span>
      </div>
      <p className="text-xs text-slate-500">
       التليفون: <a dir="ltr" href={'tel:'+contactLead.phone} className="font-semibold text-sky-700">{contactLead.phone}</a> · {contactLead.location}
      </p>
     </div>
     <button type="button" disabled={contactSaving} onClick={closeContacts} aria-label="إغلاق" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40">
      <X size={18}/>
     </button>
    </header>

    <div className="flex-1 space-y-5 overflow-y-auto p-5">
     {contactError&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{contactError}</p>}
     {contactSuccess&&<p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800"><CheckCircle2 size={17}/>{contactSuccess}</p>}

     {canEdit&&<form onSubmit={saveContact} className="space-y-4 rounded-2xl border border-emerald-200/80 bg-emerald-50/30 p-4">
      <h4 className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
       <PhoneCall size={16} className="text-emerald-700"/>
       تسجيل تواصل جديد
      </h4>

      <div className="space-y-2">
       <span className="block text-sm font-bold text-slate-700">تواصلت عن طريق إيه؟</span>
       <div className="flex flex-wrap gap-2">
        {channelOptions.map(option=>{
         const selected=contactChannel===option.key
         return <button key={option.key} type="button" disabled={contactSaving} onClick={()=>{setContactChannel(option.key);setContactError('')}} className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition disabled:opacity-50 ${selected?'border-emerald-600 bg-emerald-600 text-white shadow-sm':'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50'}`}>
          {option.label}
         </button>
        })}
       </div>
       {contactChannel==='other'&&<input type="text" disabled={contactSaving} maxLength={80} className={field} value={customChannel} onChange={e=>setCustomChannel(e.target.value)} placeholder="اكتب وسيلة التواصل (اختياري، مثل: تليجرام، SMS، زيارة…)"/>}
      </div>

      <label className="block text-sm font-bold text-slate-700">
       ملاحظة (اختياري)
       <textarea rows={3} disabled={contactSaving} maxLength={2000} className={field} value={contactNote} onChange={e=>setContactNote(e.target.value)} placeholder="اكتب ما دار في التواصل أو الخطوة القادمة…"/>
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3">
       <button type="submit" disabled={contactSaving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50">
        <CheckCircle2 size={16}/>
        {contactSaving?'جارٍ الحفظ…':'حفظ التواصل'}
       </button>
       {contactNote.length>0&&<span className="text-xs text-slate-400">{contactNote.length.toLocaleString('ar-EG')} / ٢٬٠٠٠</span>}
      </div>
     </form>}

     <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
       <h4 className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
        <History size={16} className="text-violet-700"/>
        سجل مرات التواصل ({contactTotal.toLocaleString('ar-EG')})
       </h4>
       <button type="button" disabled={contactLoading||contactSaving} onClick={()=>void loadContacts(contactLead.id)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40">تحديث السجل</button>
      </div>

      {contactLoading&&<p className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500">جارٍ تحميل سجل التواصل…</p>}

      {!contactLoading&&!contactLogs.length&&<p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">لم يتم تسجيل أي تواصل مع هذا العميل بعد.</p>}

      {!contactLoading&&contactLogs.length>0&&<ol className="space-y-2.5">
       {contactLogs.map((entry,index)=>{
        const attemptNumber=Math.max(1,contactTotal-index)
        return <li key={entry.id} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
         <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
           <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-extrabold text-slate-700">المرة #{attemptNumber.toLocaleString('ar-EG')}</span>
           <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${channelBadge(entry.channel)}`}>{channelLabel(entry.channel)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
           {entry.created_by_name&&<span className="inline-flex items-center gap-1"><User size={12}/>{entry.created_by_name}</span>}
           <time className="inline-flex items-center gap-1"><Clock size={12}/>{formatContactTime(entry.contacted_at)}</time>
          </div>
         </div>
         {entry.note?<p className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">{entry.note}</p>:<p className="text-xs italic text-slate-400">بدون ملاحظة</p>}
        </li>
       })}
      </ol>}

      {!contactLoading&&contactTotal>contactLogs.length&&<p className="text-center text-xs text-slate-400">يُعرض أحدث {contactLogs.length.toLocaleString('ar-EG')} من أصل {contactTotal.toLocaleString('ar-EG')} تواصل.</p>}
     </div>
    </div>
   </div>
  </div>}
 </section>
}
