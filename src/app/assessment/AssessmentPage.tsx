
'use client'
import { useEffect, useState } from 'react'
import { AcademyArticleContent } from '@/components/partners/AcademyArticleContent'
type State = { title:string; stage?: 'reading'|'exam'|'submitted'; article?:string; token?:string; questions?:{prompt:string;options:string[]}[] }
const field='mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900'
const button='min-h-12 rounded-xl bg-sky-700 px-5 py-3 font-bold text-white disabled:opacity-50'
export default function AssessmentPage() {
  const [id,setId]=useState('')
  const [invite,setInvite]=useState('')
  const [token,setToken]=useState('')
  const [data,setData]=useState<State>()
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [answers,setAnswers]=useState<Record<number,number>>({})
  async function send(payload:object) {
    const res=await fetch('/api/assessment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store'})
    const value=await res.json()
    if(!res.ok)throw Error(value.error || 'تعذر الاتصال')
    return value as State
  }
  useEffect(()=>{
    const link=new URLSearchParams(location.search).get('id')||''
    setId(link)
    const invited=new URLSearchParams(location.search).get('invite')||''
    setInvite(invited)
    let saved=''
    try{saved=localStorage.getItem('assessment:'+link+':'+invited)||(!invited?localStorage.getItem('assessment:'+link):'')||''}catch{}
    setToken(saved)
    void send({id:link,invite:invited||undefined,action:saved?'status':'info',token:saved}).then(setData).catch(e=>setError(e.message))
    const onRestore=(event:PageTransitionEvent)=>{if(event.persisted)location.reload()}
    window.addEventListener('pageshow',onRestore)
    return()=>window.removeEventListener('pageshow',onRestore)
  },[])
  async function run(action:object) {
    setBusy(true);setError('')
    try{
      const next=await send({id,invite:invite||undefined,token,...action})
      if(next.token){setToken(next.token);try{localStorage.setItem('assessment:'+id+':'+invite,next.token)}catch{}}
      setData(next)
      window.scrollTo({top:0,behavior:'instant'})
    }catch(e){setError(e instanceof Error?e.message:'تعذر تنفيذ الطلب')}
    finally{setBusy(false)}
  }
  return <main dir="rtl" className="min-h-screen bg-slate-100 px-4 py-6 text-slate-900 sm:py-12">
    <div className="mx-auto max-w-3xl space-y-5 rounded-3xl border bg-white p-5 shadow-sm sm:p-9">
      <img src="/logo.png" alt="دعيدر" className="h-12 w-12 object-contain" />
      <h1 className="text-2xl font-black">{data?.title||'اختبار دعيدر'}</h1>
      {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{error}</p>}
      {!data&&!error&&<p>جارٍ التحميل…</p>}
      {data&&!data.stage&&<form className="space-y-4" onSubmit={e=>{
        e.preventDefault();const f=new FormData(e.currentTarget);void run({action:'register',name:f.get('name'),email:f.get('email'),phone:f.get('phone')})
      }}>
        <p>سجّل بياناتك لقراءة المقال ثم بدء الامتحان. ستصل النتيجة وبياناتك إلى إدارة دعيدر.</p>
        <label className="block">الاسم الكامل<input className={field} name="name" required maxLength={100} minLength={2}/></label>
        <label className="block">البريد الإلكتروني<input className={field} type="email" name="email" required maxLength={254}/></label>
        <label className="block">رقم الهاتف<input className={field} type="tel" name="phone" required maxLength={22}/></label>
        <button className={button} disabled={busy}>ابدأ قراءة المقال</button>
      </form>}
      {data?.stage==='reading'&&<section className="space-y-4">
        <AcademyArticleContent content={data.article || ""} />
        <p className="text-sm text-slate-600">عند بدء الامتحان لن تتمكن من العودة للمقال من نفس الرابط باستخدام جلسة الاختبار.</p>
        <button type="button" className={button} disabled={busy} onClick={()=>void run({action:'start'})}>انتهيت من القراءة – ابدأ الامتحان</button>
      </section>}
      {data?.stage==='exam'&&<form className="space-y-4" onSubmit={e=>{
        e.preventDefault();void run({action:'submit',answers:data.questions?.map((_,i)=>answers[i])})
      }}>
        {data.questions?.map((q,i)=><fieldset key={i} className="space-y-2 rounded-xl border p-4">
          <legend className="font-bold">{i+1}. {q.prompt}</legend>
          {q.options.map((o,j)=><label key={j} className="flex min-h-11 items-center gap-2 rounded-lg bg-slate-50 p-3"><input type="radio" name={'q'+i} required checked={answers[i]===j} onChange={()=>setAnswers({...answers,[i]:j})}/>{o}</label>)}
        </fieldset>)}
        <button className={button} disabled={busy}>إرسال الامتحان</button>
      </form>}
      {data?.stage==='submitted'&&<p role="status" className="rounded-xl bg-emerald-50 p-5 font-bold text-emerald-800">تم تسليم الامتحان بنجاح. شكرًا لمشاركتك.</p>}
    </div>
  </main>
}
