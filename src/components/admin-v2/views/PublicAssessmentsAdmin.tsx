
'use client'
import { useEffect,useState } from 'react'
import { libraryRequest } from '@/components/partners/AcademyLibrary'
type Q={prompt:string;options:string[];correct:number}
type Invite={id:string;assessment_id:string;recipient_name:string;recipient_email:string;title:string;stage:string;score:number|null;submitted_at:string|null}
const stages:Record<string,string>={invited:'تم إنشاء الدعوة',reading:'يقرأ المقال',exam:'بدأ الامتحان',submitted:'سلّم الامتحان'}
type Data={invites:Invite[];assessments:{id:string;title:string;published:number}[];attempts:{name:string;email:string;phone:string;stage:string;score:number|null;submitted_at:string|null;title:string}[]}
const blank=():Q=>({prompt:'',options:['','',''],correct:0})
const field='mt-1 w-full rounded-lg border p-3'
const btn='min-h-11 rounded-xl bg-sky-700 px-4 py-2 font-bold text-white disabled:opacity-50'
export function PublicAssessmentsAdmin() {
 const endpoint='/api/partners/admin/assessments'
 const [data,setData]=useState<Data>()
 const [qs,setQs]=useState([blank()])
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
 const [copied,setCopied]=useState('')
 async function copy(link:string,id:string){try{await navigator.clipboard.writeText(link);setCopied(id)}catch{window.prompt('انسخ الرابط',link)}}
 const inviteLink=(i:Invite)=>location.origin+'/assessment?id='+i.assessment_id+'&invite='+i.id
 async function reload(){setData(await libraryRequest<Data>(endpoint))}
 async function run(fn:()=>Promise<void>){setBusy(true);setError('');try{await fn()}catch(e){setError(e instanceof Error?e.message:'تعذر الحفظ')}finally{setBusy(false)}}
 useEffect(()=>{void reload().catch(e=>setError(e.message))},[])
 return <section className="space-y-4 rounded-2xl border bg-white p-5 text-slate-900">
   <h2 className="text-xl font-black">الاختبارات العامة بدون تسجيل دخول</h2>
   {error&&<p role="alert" className="text-red-700">{error}</p>}
   <form className="space-y-3" onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const f=new FormData(form);void run(async()=>{
     await libraryRequest(endpoint,{title:f.get('title'),article:f.get('article'),questions:qs,published:f.has('publish')});form.reset();setQs([blank()]);await reload()
   })}}>
     <label className="block font-bold">عنوان المقال والامتحان<input name="title" className={field} required maxLength={160}/></label>
     <label className="block font-bold">نص المقال<textarea name="article" className={field} rows={8} required maxLength={100000}/></label>
     {qs.map((q,i)=><fieldset key={i} className="space-y-2 rounded-xl border p-3">
       <legend className="font-bold">السؤال {i+1}</legend>
       <input aria-label="السؤال" className={field} required value={q.prompt} maxLength={500} onChange={e=>setQs(qs.map((v,j)=>j===i?{...v,prompt:e.target.value}:v))}/>
       {q.options.map((o,j)=><label key={j} className="block">اختيار {j+1}<input required className={field} value={o} maxLength={240} onChange={e=>setQs(qs.map((v,k)=>k===i?{...v,options:v.options.map((x,l)=>l===j?e.target.value:x)}:v))}/></label>)}
       <label>الإجابة الصحيحة<select className={field} value={q.correct} onChange={e=>setQs(qs.map((v,j)=>j===i?{...v,correct:Number(e.target.value)}:v))}><option value={0}>1</option><option value={1}>2</option><option value={2}>3</option></select></label>
       {qs.length>1&&<button type="button" onClick={()=>setQs(qs.filter((_,j)=>j!==i))} className="text-red-700 underline">حذف السؤال</button>}
     </fieldset>)}
     <button type="button" className="rounded-lg border p-3" disabled={qs.length===40} onClick={()=>setQs([...qs,blank()])}>إضافة سؤال</button>
     <label className="flex items-center gap-2"><input type="checkbox" name="publish"/>انشر الاختبار فور الحفظ</label>
     <button className={btn} disabled={busy}>حفظ الاختبار</button>
   </form>
   <h3 className="font-bold">روابط الاختبارات</h3>
   {data?.assessments.map(a=><div key={a.id} className="space-y-2 rounded-xl border p-3">
     <strong>{a.title}</strong> · {a.published?'منشور':'مسودة'}
     <input aria-label="رابط الاختبار" className={field} dir="ltr" readOnly value={location.origin+'/assessment?id='+a.id} onFocus={e=>e.currentTarget.select()}/>
     <button type="button" className="min-h-11 rounded-xl border px-4 font-bold" onClick={()=>void copy(location.origin+'/assessment?id='+a.id,a.id)}>{copied===a.id?'تم النسخ':'نسخ الرابط العام'}</button>
     <button type="button" disabled={busy} className={btn} onClick={()=>void run(async()=>{await libraryRequest(endpoint,{id:a.id,published:!a.published});await reload()})}>{a.published?'إيقاف النشر':'نشر'}</button>
   </div>)}
   <form className="space-y-3 rounded-xl border p-4" onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const values=new FormData(form);void run(async()=>{await libraryRequest(endpoint,{action:'invite',id:values.get('assessment'),name:values.get('name'),email:values.get('email')});form.reset();await reload()})}}>
     <h3 className="font-bold">إرسال امتحان لشخص محدد</h3>
     <label className="block">الامتحان<select name="assessment" className={field} required><option value="">اختر امتحانًا منشورًا</option>{data?.assessments.filter(a=>a.published).map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select></label>
     <label className="block">اسم الشخص<input name="name" className={field} required minLength={2} maxLength={100}/></label>
     <label className="block">بريده الإلكتروني<input name="email" type="email" className={field} required maxLength={254}/></label>
     <button className={btn} disabled={busy}>إنشاء رابط دعوة شخصي</button>
   </form>
   {data?.invites.map(i=><article key={i.id} className="space-y-2 rounded-xl border p-3">
     <strong>{i.recipient_name} – {i.title}</strong><p className="break-all text-sm">{i.recipient_email} · {stages[i.stage]} {i.score!==null&&' · '+i.score+'%'}</p>
     <input aria-label="رابط الدعوة الشخصي" className={field} dir="ltr" readOnly value={inviteLink(i)} onFocus={e=>e.currentTarget.select()}/>
     <div className="flex flex-wrap gap-2"><button className={btn} type="button" onClick={()=>void copy(inviteLink(i),i.id)}>{copied===i.id?'تم النسخ':'نسخ رابط الدعوة'}</button>
     <a className="inline-flex min-h-11 items-center rounded-xl border px-4 font-bold" target="_blank" rel="noopener noreferrer" href={'https://wa.me/?text='+encodeURIComponent('مرحبًا '+i.recipient_name+'، هذا رابط امتحانك في دعيدر: '+inviteLink(i))}>مشاركة عبر واتساب</a>
     <a className="inline-flex min-h-11 items-center rounded-xl border px-4 font-bold" href={'mailto:'+encodeURIComponent(i.recipient_email)+'?subject='+encodeURIComponent(i.title)+'&body='+encodeURIComponent('رابط امتحانك: '+inviteLink(i))}>إرسال بالبريد</a></div>
   </article>)}
   <div className="flex items-center justify-between"><h3 className="font-bold">نتائج المتقدمين</h3><button type="button" className={btn} onClick={()=>void run(reload)}>تحديث النتائج</button></div>
   <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-sm"><thead><tr>{['الاختبار','الاسم','البريد','الهاتف','الحالة','النتيجة','وقت التسليم'].map(x=><th key={x} className="p-2 text-start">{x}</th>)}</tr></thead><tbody>
   {data?.attempts.map((a,i)=><tr key={i} className="border-t">{[a.title,a.name,a.email,a.phone,stages[a.stage],a.score===null?'—':a.score+'%',a.submitted_at||'—'].map((x,j)=><td key={j} className="p-2">{x}</td>)}</tr>)}</tbody></table></div>
 </section>
}
