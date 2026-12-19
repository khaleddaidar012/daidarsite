
'use client'
import { useEffect,useState } from 'react'
import { libraryRequest } from '@/components/partners/AcademyLibrary'
type Q={prompt:string;options:string[];correct:number}
type Data={assessments:{id:string;title:string;published:number}[];attempts:{name:string;email:string;phone:string;score:number;submitted_at:string;title:string}[]}
const blank=():Q=>({prompt:'',options:['','',''],correct:0})
const field='mt-1 w-full rounded-lg border p-3'
const btn='min-h-11 rounded-xl bg-sky-700 px-4 py-2 font-bold text-white disabled:opacity-50'
export function PublicAssessmentsAdmin() {
 const endpoint='/api/partners/admin/assessments'
 const [data,setData]=useState<Data>()
 const [qs,setQs]=useState([blank()])
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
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
     <button type="button" disabled={busy} className={btn} onClick={()=>void run(async()=>{await libraryRequest(endpoint,{id:a.id,published:!a.published});await reload()})}>{a.published?'إيقاف النشر':'نشر'}</button>
   </div>)}
   <div className="flex items-center justify-between"><h3 className="font-bold">نتائج المتقدمين</h3><button type="button" className={btn} onClick={()=>void run(reload)}>تحديث النتائج</button></div>
   <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-sm"><thead><tr>{['الاختبار','الاسم','البريد','الهاتف','النتيجة','وقت التسليم'].map(x=><th key={x} className="p-2 text-start">{x}</th>)}</tr></thead><tbody>
   {data?.attempts.map((a,i)=><tr key={i} className="border-t">{[a.title,a.name,a.email,a.phone,a.score+'%',a.submitted_at].map((x,j)=><td key={j} className="p-2">{x}</td>)}</tr>)}</tbody></table></div>
 </section>
}
