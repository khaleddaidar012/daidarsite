import {useEffect,useState} from 'react'
import {queue,drain} from './outbox'
import type {Link} from '../shared/catalog'

const reasons:Record<string,[string,string]>={
  network:['انقطع الاتصال، لم تتأكد النتيجة','Network interrupted, result unknown'],
  not_recorded:['غير مسجّلة. راجع العملية وأكّدها يدويًا.','Not recorded. Review and confirm manually.'],
  session:['سجّل الدخول مجددًا','Sign in again'],
  forbidden:['راجع صلاحية الحساب','Check access'],
  warehouse_required:['راجع ربط المخزن','Check warehouse connection'],
  reference_conflict:['مرجع مستخدم ببيانات أخرى، راجع الفاتورة','Reference mismatch, check receipt'],
  price_changed:['تغيّر السعر، راجع السلة','Price changed, review basket'],
  discount_denied:['خصم غير مصرح به','Discount denied'],
  shift_closed:['الوردية مغلقة، راجع العملية','Shift closed, review transaction'],
  return_conflict:['تغيّرت كميات الفاتورة، راجع المرتجع','Invoice changed, review return'],
  flow_stock_unavailable:['الرصيد غير كافٍ','Insufficient stock'],
  stock_unavailable:['الرصيد غير كافٍ','Insufficient stock'],
  invalid:['راجع القيم والكميات','Review quantities and values']
}
export function SyncCenter({links,en,refresh,blocked}:{links:Link[];en:boolean;refresh:()=>void;blocked:boolean}){
 const t=(ar:string,eng:string)=>en?eng:ar
 const [,tick]=useState(0)
 const [working,setWorking]=useState(false)
 const [problem,storage]=useState(false)
 useEffect(()=>{
   const update=()=>tick(i=>i+1)
   window.addEventListener('flow-queue',update)
   return ()=>window.removeEventListener('flow-queue',update)
 },[])
 if(!links.length)return null
 let data
 try{data=links.map(l=>({...l,...queue(l.id)}))}
 catch{return <p role="alert">{t('تعذر قراءة سجل المزامنة. احتفظ ببيانات الجهاز.','Cannot read queue. Keep local data intact.')}</p>}
 const rows=data.flatMap(l=>l.entries.map(e=>({...e,branch:l.label}))).sort((a,b)=>b.updated-a.updated)
 const last=Math.max(...data.map(l=>l.last||0))
 const count=rows.filter(e=>e.payload).length
 const date=(n:number)=>new Date(n).toLocaleString(en?'en':'ar-EG')
 async function retry(){
   setWorking(true)
   try{for(const l of links)await drain(l.id,true);refresh()}
   catch{storage(true)}finally{setWorking(false)}
 }
 return <details className="sync-center">
  <summary>{t('مركز المزامنة','Sync center')} · {count} {t('معلقة','pending')} · {rows.filter(r=>r.status==='conflict').length} {t('تعارضات','conflicts')} · {t('آخر عملية مؤكدة','Last confirmed')} {last?date(last):'—'}</summary>
  <p>{t('البيع يحتاج اتصالًا. راجع التعارضات قبل تسجيل عملية بديلة.','Sales require a connection. Review conflicts before making a replacement transaction.')}</p>
  {problem&&<p role="alert">{t('تعذر الحفظ محليًا','Local storage failed')}</p>}
  <button disabled={!count||blocked||working||!navigator.onLine} onClick={retry}>{t('تحقق من المعلّق','Check pending')}</button>
  <div className="sync-log">{rows.map((r,i)=><article key={i}>
   <strong>{r.branch} · {r.action==='refund'?t('مرتجع','Refund'):r.action==='sale'?t('حركة مخزون','Stock sale'):t('بيع','Sale')}</strong>
   <span data-sync={r.status}>{({done:t('تمت','Synced'),waiting:t('انتظار','Waiting'),failed:t('تعذر التأكيد','Unconfirmed'),conflict:t('تعارض','Conflict')})[r.status]}</span>
   <small>{r.ref} · {date(r.updated)} · {t('المحاولات','Attempts')} {r.attempts}</small>
   {r.reason&&<b>{reasons[r.reason]?.[en?1:0]||r.reason}</b>}
  </article>)}</div>
 </details>
}
