'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, Circle, MailCheck, Sparkles } from 'lucide-react'
import { useHubAuth } from '@/components/providers/HubAuthProvider'
import { activities, goals, type HubProgress, type Goal } from '../../../shared/hub-onboarding'
import { HUB_SERVICE_REGISTRY } from '../../../shared/hub-service-registry'
import { safeHubReturn } from '../../../shared/hub-navigation'
import { afterEntry, destination, translate, type Language } from './hubEntryRouting'
import { getDisplayStatusMeta, HUB_SERVICE_UI_META } from './HubServiceIcons'

const labels = {
  shop:['صاحب محل أو نشاط تجاري','Local business owner'],store:['صاحب متجر إلكتروني','Online store owner'],
  company:['صاحب شركة','Company owner'],provider:['مقدم خدمات','Service provider'],
  marketer:['مسوّق إلكتروني','Digital marketer'],explore:['أستكشف المنظومة','Just exploring'],
  stores:['إنشاء متجر إلكتروني','Start a store'],systems:['إدارة المبيعات والمخزون','Sales and inventory'],
  crm:['إدارة العملاء','Customer management'],ads:['التسويق والإعلانات','Marketing and ads'],
  social:['إدارة منصات التواصل','Social media'],tools:['الأدوات المجانية','Free tools'],
  partners:['برنامج الشركاء','Partner program'],services:['استكشاف الخدمات','Explore services'],
} as const

const suggested:Record<HubProgress['activity'],Goal[]> = {
  shop:['systems','stores'],store:['stores','crm'],company:['systems','crm'],
  provider:['crm','tools'],marketer:['social','ads','partners'],explore:['tools','services'],'':['services']
}

async function save(progress:HubProgress, action:string, extra:object={}) {
  const r=await fetch('/api/hub/onboarding',{method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({step:progress.step,activity:progress.activity,goals:progress.goals,revision:progress.revision,action,...extra})})
  if (!r.ok) throw r.status
  return (await r.json()).onboarding as HubProgress
}

export function ResumeSetup({lang}:{lang:Language}) {
  const {account,setProgress,refreshSession}=useHubAuth()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const t=translate(lang)
  const progress=account?.onboarding
  if (!progress?.paused) return null
  async function resume(){
    if (!progress) return
    setBusy(true)
    try {setProgress(await save(progress,'resume'))}
    catch (e) {if(e===401||e===409)void refreshSession(true);else setError(true)}
    finally {setBusy(false)}
  }
  return <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/40 bg-cyan-500/10 p-4">
    <span>{error?t('تعذّر الاستكمال. حاول مجددًا.','Could not resume. Try again.'):t('حفظنا تقدّمك. كمّل إعداد حسابك وقت ما يناسبك.','Your setup is saved. Continue when you’re ready.')}</span>
    <button className="he-primary" disabled={busy} onClick={resume}>{t('استكمال الإعداد','Resume setup')}</button>
  </div>
}

export function HubSetup({lang,progress,name,email}:{lang:Language;progress:HubProgress;name:string;email:string}) {
  const {account,setProgress,refreshSession}=useHubAuth()
  const visible=(g:Goal)=>g!=='partners'||!!account?.user.partner
  const t=translate(lang)
  const {step,activity,goals:chosen}=progress
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(0)
  const [verify,setVerify]=useState(false)
  const [code,setCode]=useState('')
  const [seconds,setSeconds]=useState(0)
  const [search,setSearch]=useState('')
  const home='/'+lang+'/hub'
  const requested=safeHubReturn(location.pathname+location.search)
  const target=destination(lang)||(requested && !/^\/(ar|en)\/hub\/?$/.test(requested)?requested:progress.destination)
  const services=(chosen.length?chosen:suggested[activity]).filter(visible)
  useEffect(()=>{
    if(!seconds)return
    const id=window.setTimeout(()=>setSeconds(s=>Math.max(0,s-1)),1000)
    return ()=>window.clearTimeout(id)
  },[seconds])
  async function update(action:string,patch:Partial<HubProgress>={}){
    if(busy)return
    setBusy(true);setError(0)
    try{
      const next=await save(progress, action, {destination:target, ...patch, ...(action==='verify'?{code}:{})})
      if(action==='send'){setVerify(true);setSeconds(60)}
      if(action==='verify'){setVerify(false);setCode('')}
      if(action==='complete'||action==='skip'){
        const url=afterEntry(lang,target||home)
        if(url!==home || location.search || location.pathname!==home){location.replace(url);return}
      }
      setProgress(next)
    }catch(e){
      if(e===401||e===409)void refreshSession(true)
      else if(e===429){setVerify(true);setSeconds(60);setError(429)}
      else setError(typeof e==='number'?e:500)
    }finally {setBusy(false)}
  }
  return <>
    <div className="flex gap-2" aria-label={t('خطوة','Step')+' '+step+'/4'}>
      {[1,2,3,4].map(n=><span key={n} className={'h-1.5 flex-1 rounded-full '+(n<=step?'bg-[#08bcd4]':'bg-slate-200 dark:bg-slate-600')}/>)}
    </div>
    <small className="block">{t('إعداد حسابك','Account setup')} · {step} / 4</small>
    {verify?<><h2>{t('تأكيد البريد الإلكتروني','Verify email')}</h2>
      <p>{t('أدخل الرمز المرسل إلى','Enter the code sent to')} <bdi>{email[0]}•••@{email.split('@')[1]}</bdi></p>
      <label className="he-field">{t('رمز التأكيد','Verification code')}<span>
        <input dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
          onChange={event=>setCode(event.target.value.replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[^0-9]/g,''))}/>
      </span></label>
      <button disabled={busy||code.length!==6} className="he-primary" onClick={()=>update('verify')}>{t('تأكيد الرمز','Verify code')}</button>
      <button disabled={busy||seconds>0} className="he-link" onClick={()=>update('send')}>{t('إعادة الإرسال','Resend')} {seconds||''}</button>
      <button disabled={busy} className="he-link" onClick={()=>{setVerify(false);setError(0)}}>{t('الرجوع للإعداد','Back to setup')}</button>
    </>:<>
      {step===1&&<>
        <Sparkles className="text-cyan-600" size={30}/>
        <h2>{t('أهلًا بك في دعيدر هب، ','Welcome to Daidar Hub, ')}<bdi>{name}</bdi></h2>
        <p>{t('اختار نشاطك وأهدافك عشان نرشّح لك خدمات تنظم شغلك، من إدارة المبيعات لحد التسويق.','Tell us about your business and goals to find useful services, from sales to marketing.')}</p>
        {progress.canVerify&&<button className="he-secondary" disabled={busy} onClick={()=>seconds?setVerify(true):update('send')}><MailCheck size={18}/>{t('تأكيد البريد الإلكتروني (اختياري)','Verify email (optional)')}</button>}
        {progress.verified&&<div className="he-note">{t('تم تأكيد بريدك الإلكتروني.','Your email is verified.')}</div>}
      </>}
      {step===2&&<>
        <h2>{t('ما طبيعة نشاطك؟','What describes you best?')}</h2>
        <label className="he-field"><span><input type="search" value={search} placeholder={t('ابحث عن نشاط','Find a business type')} onChange={e=>setSearch(e.target.value)}/></span></label>
        <div className="he-options">{activities.filter(a=>t(labels[a][0],labels[a][1]).toLowerCase().includes(search.toLowerCase())).map(a=>
          <button key={a} aria-pressed={a===activity} disabled={busy} onClick={()=>update('save',{activity:a})}>
            {a===activity?<CheckCircle2 size={19}/>:<Circle size={18}/>}{t(labels[a][0],labels[a][1])}</button>)}</div>
      </>}
      {step===3&&<>
        <h2>{t('عايز تحقق إيه؟','What are your goals?')}</h2>
        <p>{t('اختار هدف واحد أو أكتر.','Choose one or more.')}</p>
        <div className="he-options">{goals.filter(visible).map(g=><button key={g} disabled={busy} aria-pressed={chosen.includes(g)}
          onClick={()=>update('save',{goals:chosen.includes(g)?chosen.filter(x=>x!==g):[...chosen,g]})}>
          {chosen.includes(g)?<CheckCircle2 size={19}/>:<Circle size={18}/>}{t(labels[g][0],labels[g][1])}</button>)}</div>
      </>}
      {step===4&&<>
        <h2>{t('خدمات تناسب أهدافك','Services for your goals')}</h2>
        <p>{t('اختياراتك مش هتنشئ متجر أو تفعّل اشتراك.','Your choices won’t create a store or start a subscription.')}</p>
        {services.map(g=>{
          const service=HUB_SERVICE_REGISTRY.find(s=>s.slug===g)
          if(!service)return <div key={g} className="he-result">{t('دليل الخدمات متاح للاستكشاف مجانًا','Browse the service directory for free')}</div>
          const meta=HUB_SERVICE_UI_META[service.key]
          const Icon=meta.icon
          const requirement=g==='partners'?t('يتطلب موافقة الإدارة','Approval required'):g==='stores'?t('يتطلب إعداد متجر واختيار خطة','Store setup and plan selection'):
            [service.requiresStore?t('متجر مرتبط','Linked store'):'',service.requiresPaidOrTrialEntitlement?t('اشتراك أو تجربة نشطة','Active trial or plan'):'',
             service.integrationRequirements.status==='pending_provider'?t('ربط خارجي','External integration'):''].filter(Boolean).join(' · ')||t('بدون متطلبات إضافية','No extra setup')
          return <div className="he-result" key={g}><Icon className="size-6"/><div>
            {t(service.labelAr,service.labelEn)} · {getDisplayStatusMeta(meta.displayStatus,lang==='ar').label}
            <p>{requirement}</p></div></div>
        })}
      </>}
      <button className="he-primary" disabled={busy} onClick={()=>step===4?update('complete'):update('save',{step:step+1})}>
        {step===1?t('بدء الإعداد','Get started'):step===4?(target?t('متابعة إلى وجهتك','Continue to destination'):t('دخول مساحة العمل','Open workspace')):t('متابعة','Continue')}</button>
      <div className="flex items-center justify-between">
        {step>1&&<button className="he-link" disabled={busy} onClick={()=>update('save',{step:step-1})}>{t('السابق','Back')}</button>}
        <button className="he-link" disabled={busy} onClick={()=>update('skip')}>{t('تخطي وإكمال الإعداد لاحقًا','Skip and finish later')}</button>
      </div>
    </>}
    {!!error&&<div role="alert">{error===422?t('الرمز غير صحيح أو انتهت صلاحيته.','Invalid or expired code.'):error===429?t('انتظر قبل إعادة الإرسال.','Please wait before resending.'):t('تعذّر إتمام الخطوة. حاول مرة أخرى.','Could not save this step. Try again.')}</div>}
  </>
}
