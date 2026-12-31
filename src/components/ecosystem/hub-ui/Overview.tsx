'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUpLeft, ArrowUpRight, MessagesSquare, PackageOpen, RefreshCw, ShoppingBag, TrendingUp, X } from 'lucide-react'
import { FolderDialog } from './FolderDialog'
import s from './metrics.module.css'
import ui from './hub.module.css'

const metrics = {
  sales: [TrendingUp,'مبيعات اليوم','Sales today','ج.م','EGP'],
  orders: [ShoppingBag,'طلبات جديدة','New orders','طلب','orders'],
  stock: [PackageOpen,'مخزون منخفض','Low stock','صنف','items'],
  messages: [MessagesSquare,'رسائل غير مقروءة','Unread messages','رسالة','messages'],
} as const
type Key = keyof typeof metrics
type Entry = {
  id:string; value:number; at:number|string; kind:string; source:string; invoice:string
  name:string; label:string; available:number; threshold:number; unit:string
}
type Report = {
  branch?:string; currency?:string; day?:string; web?:boolean; points?:number[]
  value:number; count:number; rows:Entry[]; more:boolean; setup?:boolean; refreshAt?:number
}
type Result = {state:'loading'|'hidden'|'failed'} | {state:'ready';data:Report}
const decimal = new Intl.NumberFormat('en-US',{maximumFractionDigits:3})
const pageSize = 20

function useReport(url:string) {
  const [attempt,retry] = useState(0)
  const [result,set] = useState<Result>({state:'loading'})
  useEffect(()=>{
    const controller = new AbortController()
    const timeout = setTimeout(()=>controller.abort(),20000)
    let active = true
    set({state:'loading'})
    async function read(){
      try {
        const res=await fetch(url,{cache:'no-store',signal:controller.signal})
        if (!active) return
        if (res.status===401 || res.status===403) return set({state:'hidden'})
        if (!res.ok) throw Error()
        const data:Report=await res.json()
        if (!data.setup && !Array.isArray(data.rows) && !Number.isFinite(data.value)) throw Error()
        if (active) set({state:'ready',data})
      } catch {
        if (active) set({state:'failed'})
      } finally {clearTimeout(timeout)}
    }
    void read()
    return ()=>{active=false; clearTimeout(timeout); controller.abort()}
  },[url,attempt])
  const reload=useCallback(()=>retry(n=>n+1),[])
  return {result, retry:reload}
}

function Trend({points}:{points:number[]}) {
  if(points.length<2) return null
  const min=Math.min(...points), range=Math.max(...points)-min
  const coords=points.map((v,i)=>[i*86/(points.length-1),range ? 30-(v-min)*26/range : 17].join(',')).join(' ')
  return <svg data-trend="" viewBox="-2 0 90 36" className={s.trend} aria-hidden>
    <polygon fill="currentColor" opacity=".12" points={'0,35 '+coords+' 86,35'}/>
    <polyline stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="none" points={coords}/>
  </svg>
}

function Ledger({metric,url,ar,summary,onDenied}:{
  metric:Key; url:string; ar:boolean; summary:Report; onDenied:()=>void
}) {
  const t=(a:string,b:string)=>ar?a:b
  const [offset,setOffset]=useState(0)
  const {result,retry}=useReport(url+'&offset='+offset)
  useEffect(()=>{if(result.state==='hidden') onDenied()},[result.state,onDenied])
  if(result.state==='failed')return <button className={ui.secondary} onClick={retry}>{t('تعذر تحميل السجل، أعد المحاولة','Could not load records. Retry')}</button>
  if(result.state!=='ready')return <p role="status">{t('جارٍ تحميل السجل…','Loading records…')}</p>
  const data=result.data
  if(data.setup || data.branch!==summary.branch || data.day!==summary.day)
    return <p>{t('تغيّر نطاق التقرير. أغلق السجل وحدّث المؤشرات.','Report scope changed. Close and refresh.')}</p>
  const note={
    sales:t('صافي الفواتير بعد الخصم والمرتجعات بتوقيت القاهرة. ','Net receipts after discounts and refunds, Cairo time. ')+
      (data.web?t('يشمل تحصيلات المتجر.','Includes collected online orders.'):t('الكاشير فقط.','POS only.')),
    orders:t('طلبات المتجر اللي لسه حالتها «جديد» من كل الأيام.','All store orders still marked new, across all dates.'),
    stock:t('المتاح بعد خصم المحجوز يساوي حد التنبيه أو أقل منه.','On hand minus reserved is at or below the alert threshold.'),
    messages:t('رسائل غير مقروءة في محادثات المتجر الداخلية لحسابك.','Unread messages in your account’s internal store chats.'),
  }[metric]
  return <>
    <p className={s.note}>{[data.branch,data.day,note].filter(Boolean).join(' · ')}</p>
    {!data.rows.length && <p>{t('مفيش سجلات مطابقة حاليًا.','No matching records right now.')}</p>}
    <ul data-records={metric} className={s.rows}>
      {data.rows.map(row=>{
        const date=metric==='stock' ? '' : new Date(typeof row.at==='string'?row.at.replace(' ','T')+'Z':row.at)
          .toLocaleString(ar?'ar-EG':'en-GB',{timeZone:'Africa/Cairo',dateStyle:'short',timeStyle:'short'})
        const title=metric==='sales'? (row.kind==='refund'?t('مرتجع','Refund'):t('بيع','Sale'))+' · '+
          (row.source==='web'?t('متجري','Online'):t('الكاشير','POS')) :
          metric==='stock'?[row.name,row.label].filter(Boolean).join(' · ') :
          metric==='orders'?t('طلب جديد','New order'):row.name||t('محادثة المتجر','Store chat')
        return <li key={row.id+'-'+row.source}>
          <div><strong>{title}</strong>
            {metric==='stock'? <small>{t('حد التنبيه','Threshold')} {decimal.format(row.threshold/1000)}</small> :
              <small>{date}</small>}
            {(metric==='sales'||metric==='orders')&&<small dir="ltr">{row.invoice||row.id}</small>}
          </div>
          {metric!=='orders' && <bdi dir="ltr">{metric==='sales'? decimal.format(row.value/100)+' '+(ar && data.currency==='EGP'?'ج.م':data.currency) :
            metric==='stock'?decimal.format(row.available/1000)+' '+row.unit : decimal.format(row.value)}</bdi>}
        </li>
      })}
    </ul>
    {(offset>0 || data.more)&&<div className={s.nav}>
      <button className={ui.secondary} disabled={!offset} onClick={()=>setOffset(offset-pageSize)}>{t('السابق','Previous')}</button>
      <span>{offset/pageSize+1}</span>
      <button className={ui.secondary} disabled={!data.more} onClick={()=>setOffset(offset+pageSize)}>{t('التالي','Next')}</button>
    </div>}
  </>
}

function Metric({metric,ar,url}:{metric:Key;ar:boolean;url:string}) {
  const [Icon,arabic,english,arUnit,enUnit]=metrics[metric]
  const title=ar?arabic:english
  const t=(a:string,e:string)=>ar?a:e
  const Arrow=ar?ArrowUpLeft:ArrowUpRight
  const [trigger,open]=useState<HTMLButtonElement|null>(null)
  const {result,retry}=useReport(url)
  const data=result.state==='ready'?result.data:undefined
  const refreshAt=data?.refreshAt
  useEffect(()=>{
    if(!refreshAt)return
    const timer=setTimeout(()=>{open(null);retry()},Math.max(1000,refreshAt-Date.now()+250))
    return ()=>clearTimeout(timer)
  },[refreshAt,retry])
  if(result.state==='hidden')return null
  const top=<span className={s.caption}><Icon size={17} aria-hidden/>{title}</span>
  const style=ui.panel+' '+s.card
  if(!data)return <div className={style} data-metric={metric} data-phase={result.state}>{top}
    {result.state==='failed'? <button className={s.retry} onClick={retry}>
      <RefreshCw size={15}/>{t('تعذّر التحميل، حاول تاني','Couldn’t load. Retry')}
    </button>: <span role="status" aria-label={t('جارٍ التحميل','Loading')} className={s.placeholder}/>}
  </div>
  if(data.setup)return <a className={style} href={'/'+(ar?'ar':'en')+'/hub/systems'} data-metric={metric} data-phase="setup">
    {top}<strong>{t('جهّز مخزن الفرع','Set up branch stock')}</strong></a>
  const plural={orders:'طلبات',stock:'أصناف',messages:'رسائل',sales:arUnit}
  const unit = ar ? (data.value%100>=3 && data.value%100<=10 ? plural[metric] : arUnit)
    : (data.value===1 ? enUnit.slice(0,-1) : enUnit)
  const currency=data.currency==='EGP' ? (ar?arUnit:enUnit) : data.currency
  const empty = metric==='sales' && data.count===0
  return <>
    <button type="button" className={style} data-metric={metric} data-phase="ready" data-value={data.value}
      onClick={event=>open(event.currentTarget)} aria-haspopup="dialog">
      <span className={s.line}>{top}<Arrow size={15} aria-hidden/></span>
      <span className={s.line}>
        <span className={s.amount}><bdi dir="ltr">{empty?'—':decimal.format(metric==='sales'?data.value/100:data.value)}</bdi>
          <small>{empty?t('لا توجد مبيعات','No sales'):metric==='sales'?currency:unit}</small></span>
        {data.points && <Trend points={data.points}/>}
      </span>
    </button>
    {trigger && <FolderDialog title={title} trigger={trigger} dismiss={()=>open(null)}>
      <div className={s.line}><h3>{title}</h3>
        <button className={ui.secondary} onClick={()=>open(null)} aria-label={t('إغلاق','Close')}><X size={17}/></button>
      </div>
      <Ledger metric={metric} url={url} ar={ar} summary={data} onDenied={()=>{open(null);retry()}}/>
    </FolderDialog>}
  </>
}

export function Overview({ar,viewer,store,flow,inbox}:{
  ar:boolean; viewer:string; store?:string; flow:boolean; inbox:boolean
}) {
  const [revision,setRevision]=useState(0)
  const track=useRef<HTMLDivElement>(null)
  const [second,setSecond]=useState(false)
  const keys=(Object.keys(metrics) as Key[]).filter(key=>key==='messages'?inbox:store&&(key==='orders'||flow))
  const base='/api/hub/metrics?'+new URLSearchParams({viewer,store:store||''})
  useEffect(()=>{
    const visible=()=>{if(!document.hidden)setRevision(n=>n+1)}
    document.addEventListener('visibilitychange',visible)
    window.addEventListener('online',visible)
    return ()=>{document.removeEventListener('visibilitychange',visible);window.removeEventListener('online',visible)}
  },[])
  if(!keys.length)return null
  return <section data-overview="" className={s.section} aria-labelledby="hub-overview">
    <div className={s.line}>
      <h2 id="hub-overview">{ar?'نظرة على شغلك':'Business overview'}</h2>
      <button type="button" className={s.refresh} onClick={()=>setRevision(n=>n+1)}>
        <RefreshCw size={15}/>{ar?'تحديث':'Refresh'}
      </button>
    </div>
    <div className={s.track} ref={track} onScroll={e=>setSecond(Math.abs(e.currentTarget.scrollLeft)>e.currentTarget.clientWidth/3)}>
      {keys.map(key=><Metric key={key+revision} metric={key} ar={ar} url={base+'&metric='+key}/>)}
    </div>
    {keys.length>2 && <div className={s.dots}>{[0,1].map(i=>
      <button key={i} type="button" aria-pressed={second===!!i} aria-label={(ar?'مجموعة المؤشرات ':'Metric group ')+(i+1)}
        onClick={()=>track.current?.scrollTo({left:i*(ar?-1:1)*track.current.scrollWidth})}/>)}</div>}
  </section>
}
