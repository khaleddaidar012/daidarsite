import {pending as queued,transfer} from './outbox'
import {useEffect,useState} from 'react'
import type {Order,OrderRequest,OrderReply} from '../shared/pos'

const next:Record<string,string[]>={new:['contacted','preparing','cancelled'],contacted:['preparing','cancelled'],preparing:['shipped','delivered','cancelled'],shipped:['delivered','cancelled']}
const money=(n:number)=>(n/100).toFixed(2)
const milli=(v:string)=>/^\d+(\.\d{1,3})?$/.test(v)?Math.round(Number(v)*1000):NaN
export function OrderDesk({id,en,branch,back,shift}:{shift?:string;id:string;en:boolean;branch:string;back:()=>void}){
 const t=(a:string,b:string)=>en?b:a
 const labels:Record<string,string>={new:t('جديد','New'),contacted:t('تم التواصل','Contacted'),preparing:t('قيد التجهيز','Preparing'),shipped:t('تم الشحن','Shipped'),delivered:t('تم التسليم','Delivered'),cancelled:t('ملغي','Cancelled')}
 const [orders,list]=useState<Order[]>([])
 const [current,select]=useState<Order>()
 const [doc,detail]=useState<OrderReply>()
 const [busy,wait]=useState(false)
 const [message,notify]=useState('')
 const [offset,page]=useState(0)
 const [more,setMore]=useState(false)
 const [values,edit]=useState<Record<number,string[]>>({})
 const [confirmation,ask]=useState<OrderRequest>()
 const [pending,hold]=useState<OrderRequest>()

 const request=async(b:OrderRequest)=>await window.daidar.inventory.pos(b) as unknown as OrderReply
 const retry=t('تعذر التأكد من النتيجة. أعد المحاولة بنفس المرجع.','Result unknown. Retry with the same reference.')
 async function browse(start:number,order?:Order){
   wait(true);notify('');ask(undefined);edit({});detail(undefined);select(undefined)
   try{
     if(order){
       const r=await request({id,action:'invoice',reference:order.reference,channel:order.channel})
       if(!r.items)throw Error()
       detail(r);select(order)
     }else{
       const r=await request({id,action:'inbox',offset:start})
       if(!r.orders)throw Error()
       list(r.orders);setMore(!!r.more);page(start)
     }
   }catch{notify(t('تعذر تحميل الطلبات. راجع اتصال الفرع.','Unable to load orders. Check branch connection.'))}
   finally{wait(false)}
 }
 useEffect(()=>{
   const saved=queued(id,'refund') as OrderRequest|undefined
   if(saved)hold(saved)
   else void browse(0)
 },[])
 async function submit(b:OrderRequest){
   if(busy)return
   wait(true);notify('');ask(undefined)
   try{
     if(!navigator.onLine){notify(t('يلزم الاتصال بالإنترنت','Connect to the internet'));return}
     if(b.action==='refund')hold(b)
     const r:OrderReply=b.action==='refund'?await transfer(b) as OrderReply:await request(b)
     if(b.action==='refund'&&queued(id,'refund'))throw Error()
     hold(undefined)
     await browse(offset)
     notify(r.ok?(b.action==='refund'?t('تم تسجيل المرتجع','Return recorded')+' · '+money(r.amount||0)+' EGP · '+b.token:t('تم تحديث الطلب','Order updated')):
       r.error==='shift_closed'?t('افتح وردية لرد النقدية.','Open a shift to refund cash.'):t('تغيّرت البيانات. راجع الفاتورة مجددًا.','Data changed. Review the invoice again.'))
   }catch{
     if(b.action==='refund'&&!queued(id,'refund')){hold(undefined);notify(t('راجع مساحة التخزين على الجهاز','Check local storage'))}
     else notify(retry)
   }finally{wait(false)}
 }
 useEffect(()=>{
   if(!pending||busy)return
   const resume=async()=>{
     if(!navigator.onLine)return
     try{
       const result=await transfer(pending,true)
       if(result.ok||!queued(id,'refund')){
         hold(undefined);await browse(0)
         notify(result.ok?t('تم تأكيد المرتجع','Refund confirmed'):t('تعارض المرجع. راجع الفاتورة','Reference mismatch, check invoice'))
       }else if(result.error==='not_recorded')notify(t('المرتجع غير مسجل. راجعه قبل التأكيد.','Refund not recorded. Review before confirming.'))
     }catch{notify(retry)}
   }
   const timer=setInterval(resume,30000)
   window.addEventListener('online',resume)
   return ()=>{clearInterval(timer);window.removeEventListener('online',resume)}
 },[pending,busy])
 const rows=doc?.items||[]
 const lines=rows.map((x,line)=>{
   const qty=milli(values[line]?.[0]||'0'),restock=milli(values[line]?.[1]||'0')
   const previous=x.returned||0
   return {line,qty,restock,previous}
 }).filter(l=>l.qty!==0||l.restock!==0)
 const valid=lines.length>0&&lines.every(l=>l.qty>0&&l.restock>=0&&l.restock<=l.qty&&l.qty+l.previous<=rows[l.line].qty&&
    (rows[l.line].qty%1000!==0||!(l.qty%1000||l.restock%1000)))
 const amount=valid?lines.reduce((n,l)=>{
   const x=rows[l.line]
   return n+Number((BigInt(x.net)*BigInt(l.previous+l.qty)+BigInt(Math.floor(x.qty/2)))/BigInt(x.qty))-(x.refunded||0)
 },0):0
 const ref={id,channel:current?.channel,reference:current?.reference}
 return <section className="flowpos" dir={en?'ltr':'rtl'}>
   <div className="posbar">
     <button disabled={busy} onClick={current&&!pending?()=>browse(offset):back}>← {current&&!pending?t('كل الطلبات','All orders'):t('الكاشير','POS')}</button>
     <strong>{t('الطلبات والفواتير','Orders & invoices')} · {branch}</strong>
     {!pending&&!current&&<button disabled={busy} onClick={()=>browse(offset)}>{t('تحديث','Refresh')}</button>}
   </div>
   {message&&<p role="status" style={{overflowWrap:'anywhere'}}>{message}</p>}
   {busy&&<p>{t('جارٍ التحقق…','Checking…')}</p>}
   {pending?<button disabled={busy} onClick={()=>submit(pending)}>{t('استكمال المرتجع','Retry return')} · {pending.reference} · {money(pending.amount||0)} EGP</button>
    :current&&doc?<div className="poslayout">
     <article className="posreceipt">
       <h2>{current.paid?t('فاتورة مدفوعة','Paid invoice'):t('طلب متجر','Store order')}</h2>
       <strong>{branch}</strong><small>{current.reference}</small><small>{doc.date||current.created_at} UTC</small>
       {rows.map((x,i)=><div key={i}><b>{x.name} {x.label}</b> · {x.qty/1000} · {money(x.net)} EGP
          {!!x.returned&&<p>{t('مرتجع','Returned')} {x.returned/1000} · {money(x.refunded||0)} EGP</p>}</div>)}
       <strong>{t('الإجمالي','Total')} {money(current.net)} EGP</strong>
       {!!current.paid&&<><strong>{t('الصافي بعد المرتجع','After refunds')} {money(current.net-rows.reduce((a,x)=>a+(x.refunded||0),0))} EGP</strong>
         <button onClick={()=>window.print()}>{t('طباعة','Print')}</button></>}
     </article>
     <aside>
       {confirmation?<><strong>{confirmation.action==='refund'?t('تأكيد تسجيل رد','Confirm refund')+' '+money(amount)+' EGP':
        confirmation.to?labels[confirmation.to]:t('تأكيد تحصيل كامل المبلغ خارج الصندوق','Confirm full payment outside the till')}</strong>
        {confirmation.action==='refund'&&<p>{doc.method==='cash'?t('خصم من الوردية الحالية','Deduct from current shift'):t('سجّل بعد رد المبلغ خارجيًا. لن يتم تحويل أموال هنا.','Confirm only after external refund. No funds are transferred here.')}</p>}
        <button className="primary" disabled={busy} onClick={()=>submit(confirmation)}>{t('تأكيد','Confirm')}</button>
        <button disabled={busy} onClick={()=>ask(undefined)}>{t('رجوع','Back')}</button></>
       :current.paid?<>
         <h3>{t('مرتجع كامل أو جزئي','Full or partial return')}</h3>
         <button onClick={()=>edit(Object.fromEntries(rows.map((x,i)=>[i,[String((x.qty-(x.returned||0))/1000),'0']])))}>{t('اختيار كل المتبقي','Select remaining items')}</button>
         <div className="poslines">{rows.map((x,i)=>x.qty>(x.returned||0)&&<div key={i}>
           <strong>{x.name} {x.label} · {t('المتبقي','Remaining')} {(x.qty-(x.returned||0))/1000}</strong>
           {[0,1].map(k=><label key={k}>{k?t('صالح للمخزن','Restock'):t('كمية الرد','Return qty')}
             <input disabled={k===1&&!x.tracked} inputMode="decimal" placeholder="0" value={values[i]?.[k]||''} onChange={e=>{
               const v=[...(values[i]||['',''])];v[k]=e.target.value;edit({...values,[i]:v})
             }}/></label>)}
         </div>)}</div>
         <small>{t('فقط الكمية الصالحة تعود للمخزن الأصلي.','Only restock quantities return to original stock.')}</small>
         <button className="primary" disabled={!valid||busy} onClick={()=>ask({...ref,action:'refund',shift:shift||'',token:'ret-'+crypto.randomUUID(),amount,lines})}>{t('مراجعة الرد','Review refund')} · {money(amount)} EGP</button>
       </>:<>
         <strong>{labels[current.status]||current.status}</strong>
         {next[current.status]?.map(to=><button key={to} onClick={()=>ask({...ref,action:'progress',from:current.status,to})}>{labels[to]}</button>)}
         {current.status==='delivered'&&<button className="primary" onClick={()=>ask({...ref,action:'collect',net:current.net})}>{t('تسجيل التحصيل الخارجي وإصدار الفاتورة','Record external payment & issue invoice')}</button>}
       </>}
     </aside>
    </div>:<>
      <div className="posorders">{orders.map(o=><button key={o.channel+o.reference} disabled={busy} onClick={()=>browse(offset,o)}>
        <strong>{o.channel==='web'?t('الموقع','Web'):t('الكاشير','POS')} · {o.paid?t('مدفوع','Paid'):labels[o.status]||o.status}</strong>
        <small>{o.reference}</small><small>{o.created_at} UTC</small><b>{money(o.net)} EGP</b>
      </button>)}</div>
      {!orders.length&&!busy&&<p>{t('لا توجد طلبات لهذا الفرع','No orders for this branch')}</p>}
      <button disabled={!offset||busy} onClick={()=>browse(offset-30)}>{t('السابق','Previous')}</button>
      <button disabled={!more||busy} onClick={()=>browse(offset+30)}>{t('التالي','Next')}</button>
    </>}
 </section>
}
