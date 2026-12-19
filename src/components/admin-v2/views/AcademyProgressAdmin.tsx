
'use client'
import { useCallback,useEffect,useMemo,useState } from 'react'
import { libraryRequest } from '@/components/partners/AcademyLibrary'
type Learner={kind:string;id:string;name:string;email:string}
type Reading={learner_type:string;learner_id:string;title:string;kind:string;percent:number;completed:number;seconds:number;last_activity:string}
type Attempt={learner_type:string;learner_id:string;title:string;score:number;passed:number;created_at:string}
type Report={learners:Learner[];reading:Reading[];attempts:Attempt[]}
const label=(kind:string)=>kind==='employee'?'موظف':'شريك'
export function AcademyProgressAdmin(){
 const [data,setData]=useState<Report>()
 const [query,setQuery]=useState('')
 const [chosen,setChosen]=useState('')
 const [error,setError]=useState('')
 const reload=useCallback(async()=>{try{setData(await libraryRequest<Report>('/api/partners/admin/academy/progress'));setError('')}catch(e){setError(e instanceof Error?e.message:'تعذر تحميل التقدم')}},[])
 useEffect(()=>{void reload()},[reload])
 const visible=useMemo(()=>data?.learners.filter(l=>(l.name+' '+l.email).toLowerCase().includes(query.trim().toLowerCase()))||[],[data,query])
 const learner=visible.find(l=>l.kind+':'+l.id===chosen)
 const rows=learner?data?.reading.filter(r=>r.learner_type===learner.kind&&r.learner_id===learner.id)||[]:[]
 const attempts=learner?data?.attempts.filter(r=>r.learner_type===learner.kind&&r.learner_id===learner.id)||[]:[]
 return <section className="space-y-4 rounded-2xl border bg-white p-4 text-slate-900 sm:p-6">
   <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-black">متابعة تقدم كل متعلم</h2><button type="button" className="min-h-11 rounded-xl border px-4 font-bold" onClick={()=>void reload()}>تحديث</button></div>
   {error&&<p role="alert" className="text-red-700">{error}</p>}
   <input className="w-full rounded-xl border p-3" placeholder="ابحث بالاسم أو البريد" value={query} onChange={e=>setQuery(e.target.value)}/>
   <div className="max-h-80 space-y-2 overflow-auto">
    {visible.map(l=> {
      const reading=data?.reading.filter(r=>r.learner_type===l.kind&&r.learner_id===l.id)||[]
      const scores=data?.attempts.filter(r=>r.learner_type===l.kind&&r.learner_id===l.id)||[]
      return <button type="button" key={l.kind+':'+l.id} aria-pressed={chosen===l.kind+':'+l.id} onClick={()=>setChosen(l.kind+':'+l.id)}
        className="flex min-h-14 w-full flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-start hover:border-sky-600 aria-pressed:border-sky-600 aria-pressed:bg-sky-50">
         <span><strong>{l.name}</strong> <small>{label(l.kind)}</small><span className="block break-all text-xs text-slate-500">{l.email}</span></span>
         <span className="text-sm font-bold">{reading.filter(r=>r.completed).length} مكتمل · {reading.filter(r=>!r.completed).length} قيد القراءة · {scores.length} امتحان</span>
      </button>
    })}
   </div>
   {learner&&<div className="space-y-4 rounded-xl bg-slate-50 p-4">
     <h3 className="text-lg font-black">{learner.name} — تفاصيل النشاط</h3>
     <h4 className="font-bold">المقالات والكتب</h4>
     {!rows.length&&<p className="text-sm">لم يبدأ القراءة بعد.</p>}
     {rows.map((r,i)=><div key={i} className="rounded-xl border bg-white p-3">
       <div className="flex flex-wrap justify-between gap-2"><strong>{r.title}</strong><span>{r.completed?'مكتمل ✓':r.percent+'%'}</span></div>
       <progress max={100} value={r.percent} className="mt-2 block h-2 w-full accent-sky-600"/>
       <p className="mt-1 text-xs text-slate-500">{r.kind==='article'?'مقال':'كتاب'} · {r.kind==='article'&&Math.round(r.seconds/60)+' دقيقة قراءة · '}{r.last_activity}</p>
     </div>)}
     <h4 className="font-bold">محاولات الامتحان ونتائجها</h4>
     {!attempts.length&&<p className="text-sm">لم يسلّم امتحانًا بعد.</p>}
     {attempts.map((a,i)=><div key={i} className="flex flex-wrap justify-between gap-2 rounded-lg border bg-white p-3"><strong>{a.title}</strong><div>{a.score}% · {a.passed?'ناجح':'لم يجتز'} · {a.created_at}</div></div>)}
   </div>}
 </section>
}
