'use client'

import { useEffect, useState, type FormEvent } from 'react'
import './hub-entry.css'
import { Building2, CircleCheck } from 'lucide-react'
import { companyName, type HubBusiness } from '../../../shared/hub-business'
import { BranchChoice, CompanyField } from './BusinessFields'

export function BusinessSettings({viewer,ar}:{viewer:string;ar:boolean}) {
  const t = (a:string,e:string) => ar ? a : e
  const url = '/api/hub/business?viewer=' + encodeURIComponent(viewer)
  const [saved, setSaved] = useState<HubBusiness>()
  const [reload, setReload] = useState(0)
  const [state,setState] = useState<'loading'|'error'|'ready'|'invalid'|'busy'|'failed'|'conflict'|'saved'>('loading')
  useEffect(() => {
    const controller = new AbortController()
    setState('loading')
    fetch(url,{cache:'no-store',signal:controller.signal}).then(async response => {
      if (!response.ok) throw new Error()
      const result = await response.json()
      if (!controller.signal.aborted) {
        setSaved(result)
        setState('ready')
      }
    }).catch(() => {if (!controller.signal.aborted) setState('error')})
    return () => controller.abort()
  },[url,reload])

  async function save(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!saved || state==='busy' || state==='conflict') return
    const form = new FormData(e.currentTarget)
    const name = companyName(form.get('companyName'))
    if (!name) return setState('invalid')
    setState('busy')
    try {
      const res = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({companyName:name,multiBranch:form.has('multiBranch'),revision:saved.revision})})
      if (res.status===409) return setState('conflict')
      if (!res.ok) throw new Error()
      setSaved(await res.json())
      setState('saved')
    } catch {setState('failed')}
  }

  const refresh = <button className="he-link" type="button" onClick={()=>setReload(n=>n+1)}>{t('إعادة التحميل','Reload')}</button>
  return <section className="he-business" aria-labelledby="business-title">
    <h3 id="business-title"><Building2 size={19} aria-hidden/>{t('هوية الشركة','Company profile')}</h3>
    {state==='loading' ? <p role="status">{t('جارٍ تحميل بيانات النشاط…','Loading your business…')}</p>
      : state==='error' || !saved ? <div role="alert">{t('تعذّر تحميل البيانات.','Could not load the profile.')} {refresh}</div>
      : <form key={saved.revision} onSubmit={save} onChange={()=>{if(state==='saved'||state==='invalid'||state==='failed')setState('ready')}}>
        <fieldset disabled={state==='busy'||state==='conflict'}>
          <CompanyField ar={ar} initial={saved.companyName}/>
          <BranchChoice ar={ar} initial={saved.multiBranch} settings/>
          <button className="he-primary" type="submit">{state==='busy'?t('جارٍ الحفظ…','Saving…'):t('حفظ بيانات النشاط','Save business profile')}</button>
        </fieldset>
        {state==='saved'&&<p role="status"><CircleCheck size={17}/>{t('تم حفظ بيانات النشاط','Business profile saved')}</p>}
        {state==='invalid'&&<p role="alert">{t('أدخل اسمًا صحيحًا للشركة.','Enter a valid company name.')}</p>}
        {state==='failed'&&<p role="alert">{t('لم يتم الحفظ. حاول مرة أخرى.','Could not save. Try again.')}</p>}
        {state==='conflict'&&<div role="alert">{t('اتغيّرت البيانات من جهاز تاني. حمّل أحدث نسخة قبل التعديل.','The profile changed. Reload before editing.')} {refresh}</div>}
      </form>}
  </section>
}
