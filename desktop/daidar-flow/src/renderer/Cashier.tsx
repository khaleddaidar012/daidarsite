import {useEffect,useRef,useState} from 'react'
import {SyncCenter} from './SyncCenter'
import {transfer,pending as queued,migrate,drain} from './outbox'
import {OrderDesk} from './OrderDesk'
import type {Link} from '../shared/catalog'
import type {Item,Receipt,Reply,Request,Sale} from '../shared/pos'
import './cashier.css'

const money=(n:number)=>(n/100).toFixed(2)
const minor=(s:string)=>/^\d+(\.\d{1,2})?$/.test(s)?Math.round(Number(s)*100):NaN
const api=window.daidar.inventory
export function Cashier({back}:{back:()=>void}){
  const [en,language]=useState(false)
  const t=(a:string,b:string)=>en?b:a
  const [desk,openDesk]=useState(false)
  const [links,setLinks]=useState<Link[]>([])
  const [id,select]=useState('')
  const [state,set]=useState<Reply>({})
  const [q,search]=useState('')
  const [cart,update]=useState<Record<string,number>>({})
  const [amount,enter]=useState('')
  const [discount,off]=useState('')
  const [card,mode]=useState(false)
  const [closing,close]=useState(false)
  const [busy,wait]=useState(false)
  const [error,warn]=useState('')
  const [pending,hold]=useState<Sale>()
  const [receipt,show]=useState<Receipt>()
  const scan=useRef<HTMLInputElement>(null)
  const pay=useRef<HTMLInputElement>(null)
  const shift=state.shift,active=shift&&!shift.closed_at
  const items=state.items||[]
  const basket=items.filter(i=>cart[i.variant]>0)
  const subtotal=basket.reduce((n,i)=>n+Math.round(cart[i.variant]*i.price/1000),0)
  const cut=minor(discount||'0'),total=subtotal-cut
  const paid=card||!amount?total:minor(amount)
  const [offline,flag]=useState(!navigator.onLine)
  const readOnly=offline||!!state.offline
  const [review,markReview]=useState(false)
  const draftKey='flow.draft.'+id
  const retryBusy=useRef(false)
  const failure=t('تعذر الاتصال. أعد المحاولة بنفس الإيصال.','Connection interrupted. Retry the same receipt.')
  function reset(){update({});search('');enter('');off('');mode(false);close(false)}
  async function load(branch:string){
    const r=await api.pos({id:branch,action:'state'})
    if(!r.items)throw Error()
    set(r)
    flag(!navigator.onLine||!!r.offline)
    const raw=localStorage.getItem('flow.draft.'+branch)
    if(raw&&!queued(branch,'checkout')){
      const saved=JSON.parse(raw) as Record<string,number>
      const restored=Object.fromEntries(r.items.filter(i=>saved[i.variant]>0).map(i=>[i.variant,saved[i.variant]]))
      update(restored)
      markReview(true)
    }
  }
  async function choose(branch:string){
    select(branch);reset();show(undefined);set({});hold(undefined);warn('');wait(true)
    try{
      migrate(branch)
      hold(queued(branch,'checkout') as Sale|undefined)
      markReview(false)
      await load(branch)
    }catch{warn(t('راجع الاتصال وربط المخزن في هب.','Check the warehouse link and connection.'))}
    finally{wait(false)}
  }
  async function reconnect(initial=false){
    if(retryBusy.current||busy||desk||receipt||closing)return
    retryBusy.current=true
    wait(true)
    try{
      const r=await api.sync()
      if(!r.links?.length){select('');hold(undefined);reset();setLinks([]);set({});warn(r.error||'اربط الفرع بالمخزن من هب · Link a warehouse in Hub');return}
      setLinks(r.links)
      for(const l of r.links){
        migrate(l.id)
        if(!r.offline && navigator.onLine)await drain(l.id)
      }
      const selected=r.links.find(l=>l.id===id)||r.links[0]
      if(initial||!id||id!==selected.id||readOnly||pending||!state.items)await choose(selected.id)
    }catch{warn(failure)}
    finally{wait(false);retryBusy.current=false}
  }
  useEffect(()=>{void reconnect(true)},[])
  useEffect(()=>{
    const online=()=>void reconnect()
    const down=()=>{
      flag(true)
      if(basket.length&&!pending&&!busy){localStorage.setItem(draftKey,JSON.stringify(cart));markReview(true)}
    }
    window.addEventListener('online',online)
    window.addEventListener('offline',down)
    const timer=setInterval(()=>{
      if(navigator.onLine&&(readOnly||!id||links.some(l=>queued(l.id,'checkout')||queued(l.id,'refund')||queued(l.id,'sale'))))online()
    },30000)
    return ()=>{window.removeEventListener('online',online);window.removeEventListener('offline',down);clearInterval(timer)}
  })
  function recover(){void choose(id)}

  useEffect(()=>{if(active&&!busy&&!closing&&!receipt)scan.current?.focus()},[active,busy,closing,receipt])
  async function send(request:Request){
    if(busy||readOnly||!navigator.onLine)return
    if(queued(id,'refund')&&request.action==='close'){warn(t('راجع المرتجع المعلّق قبل إغلاق الوردية','Resolve the pending refund before closing'));return}
    wait(true);warn('')
    try{
      if(request.action==='checkout')hold(request)
      const r=request.action==='checkout'?await transfer(request):await api.pos(request)
      if(r.error==='network'||(!r.ok&&!r.error))throw Error()
      if(request.action==='checkout'&&!queued(id,'checkout'))hold(undefined)
      if(!r.ok){
        warn(({discount_denied:t('الخصم غير مصرح','Discount denied'),flow_stock_unavailable:t('الرصيد غير كافٍ','Insufficient stock'),
          shift_closed:t('الوردية مغلقة','Shift closed'),price_changed:t('تغير السعر. حدّث القائمة.','Price changed. Refresh the list.')} as Record<string,string>)[r.error||'']||failure)
        return
      }
      if(request.action==='checkout')localStorage.removeItem(draftKey)
      reset();show(r.receipt);set({})
      try{await load(id)}catch{warn(t('تم الحفظ. حدّث الرصيد.','Saved. Refresh the balance.'))}
    }catch{if(request.action==='checkout'&&!queued(id,'checkout')){hold(undefined);warn(t('تعذر حفظ العملية على الجهاز. راجع مساحة التخزين.','Could not save on device. Check available storage.'))}else warn(failure)}finally{wait(false)}
  }
  const matches=items.filter(i=>i.barcode===q.trim()||[i.name,i.label,i.barcode].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  function change(i:Item,qty:number){
    if(qty>i.available||qty<0||qty%i.step){warn(t('راجع الكمية المتاحة','Check available quantity'));return}
    if(busy)return
    const updated={...cart,[i.variant]:qty}
    if(readOnly||review||!navigator.onLine){
      markReview(true)
      if(Object.values(updated).some(Boolean))localStorage.setItem(draftKey,JSON.stringify(updated))
      else{localStorage.removeItem(draftKey);markReview(false)}
    }
    update(updated);warn('');search('');scan.current?.focus()
  }
  const add=(i:Item)=>change(i,(cart[i.variant]||0)+Math.min(1000,i.available-(cart[i.variant]||0)))
  const allowed=!readOnly&&!review&&basket.every(i=>cart[i.variant]<=i.available)&&active&&basket.length>0&&basket.length<=100&&cut*100<=subtotal*(state.max||0)&&paid>=total&&total>=0
  function checkout(){
    if(!allowed||!shift||pending||busy||closing||receipt)return
    void send({action:'checkout',id,shift:shift.id,reference:'pos-'+crypto.randomUUID(),discount:cut,method:card?'card':'cash',paid,
      lines:basket.map(i=>({variant:i.variant,price:i.price,qty:cart[i.variant]}))})
  }
  if(desk)return <OrderDesk shift={active?shift.id:undefined} id={id} en={en} branch={links.find(l=>l.id===id)?.label||''} back={()=>{openDesk(false);void choose(id)}}/>
  return <section className="flowpos" dir={en?'ltr':'rtl'} onKeyDown={e=>{
    if(busy||e.repeat)return
    if(e.key==='F2'){e.preventDefault();scan.current?.focus()}
    if(e.key==='F9'){e.preventDefault();checkout()}
    if(e.key==='Escape'&&receipt)show(undefined)
  }}>
    <div className="posbar">
      <button disabled={busy||!!basket.length} onClick={back}>← {t('الرئيسية','Home')}</button>
      <strong>{t('نقطة البيع','Point of sale')}</strong>
      <select aria-label={t('الفرع','Branch')} disabled={busy||!!basket.length||!!pending} value={id} onChange={e=>choose(e.target.value)}>
        {links.map(l=><option value={l.id} key={l.id}>{l.label}</option>)}
      </select>
      <button onClick={()=>language(!en)}>{en?'عربي':'EN'}</button>
      {id&&<button disabled={busy||!!basket.length} onClick={()=>choose(id)}>{t('تحديث','Refresh')}</button>}
      {id&&!readOnly&&!basket.length&&!busy&&!pending&&!receipt&&!closing&&<button onClick={()=>openDesk(true)}>{t('الطلبات والفواتير','Orders & invoices')}</button>}
      {state.last&&!basket.length&&<button onClick={()=>show(state.last)}>{t('آخر إيصال','Last receipt')}</button>}
      {active&&!readOnly&&!closing&&!pending&&!receipt&&<button disabled={busy||!!basket.length} onClick={()=>{enter('');close(true)}}>{t('إغلاق الوردية','Close shift')}</button>}
    </div>
    <SyncCenter links={links} en={en} refresh={recover} blocked={busy||!!basket.length&&!pending}/>
    {readOnly&&<p role="status">{t('بدون اتصال · يمكنك تجهيز سلة فقط. الرصيد غير مؤكد.','Offline · Draft basket only. Stock unconfirmed.')} {state.cachedAt&&new Date(state.cachedAt).toLocaleString()} <button onClick={()=>reconnect()} disabled={busy}>{t('إعادة الاتصال','Reconnect')}</button></p>}
    {review&&!readOnly&&<p role="alert">{t('راجع الأصناف المتاحة والأسعار الحالية قبل البيع. الأصناف الغائبة لم تُضف.','Check refreshed prices and availability. Missing items omitted.')} <button onClick={()=>{localStorage.removeItem(draftKey);markReview(false)}}>{t('راجعت السلة','Basket reviewed')}</button></p>}
    {error&&<p role="alert">{error}</p>}
    {busy&&<p role="status">{t('جارٍ التحقق…','Checking…')}</p>}
    {receipt?<article className="posreceipt">
      <h2>{t('إيصال بيع','Sales receipt')}</h2>
      <strong>{links.find(l=>l.id===id)?.label}</strong>
      <p>{receipt.created_at} UTC</p><small>{receipt.reference}</small>
      {JSON.parse(receipt.lines).map((l:Item&{qty:number;total:number})=><p key={l.variant}>{l.name} {l.label} · {l.qty/1000} × {money(l.price)} = {money(l.total)}</p>)}
      <p>{t('الخصم','Discount')} {money(receipt.discount)}</p>
      <h3>{t('الإجمالي','Total')} {money(receipt.subtotal-receipt.discount)} EGP</h3>
      <p>{receipt.method==='cash'?t('نقدي','Cash'):t('بطاقة','Card')} {money(receipt.paid)} · {t('الباقي','Change')} {money(receipt.paid-receipt.subtotal+receipt.discount)}</p>
      <button onClick={()=>window.print()}>{t('طباعة','Print')}</button> <button onClick={()=>show(undefined)}>{t('رجوع','Back')} Esc</button>
    </article>:pending?<button disabled={busy||readOnly} onClick={()=>send(pending)}>{t('استكمال العملية المعلقة','Retry pending sale')} · {pending.reference} · {money(pending.paid)} EGP</button>
    :state.items&&(!active||closing)?<form className="posshift" onSubmit={e=>{e.preventDefault();if(Number.isFinite(minor(amount)))void send({id,action:active?'close':'open',amount:minor(amount),shift:shift?.id})}}>
      <h2>{active?t('جرد الصندوق','Cash count'):t('فتح وردية','Open shift')}</h2>
      {shift&&<p>{active?t('المتوقع','Expected')+' '+money(shift.balance):t('فرق آخر وردية','Last variance')+' '+money(shift.counted-shift.expected)} EGP</p>}
      <label>{active?t('النقدية الفعلية','Counted cash'):t('رصيد بداية الوردية','Opening float')}
        <input autoFocus required inputMode="decimal" value={amount} onChange={e=>enter(e.target.value)}/></label>
      {active&&Number.isFinite(minor(amount))&&<p>{t('الفرق','Variance')} {money(minor(amount)-shift.balance)}</p>}
      <button className="primary" disabled={readOnly||busy||!Number.isFinite(minor(amount))}>{t('تأكيد','Confirm')}</button>
      {active&&<button type="button" onClick={()=>{close(false);enter('')}}>{t('إلغاء','Cancel')}</button>}
    </form>:active&&<div className="poslayout">
      <div>
        <input ref={scan} className="possearch" placeholder={t('F2 · امسح الباركود أو ابحث بالاسم','F2 · Scan barcode or search')} value={q} onChange={e=>search(e.target.value)} onKeyDown={e=>{
          if(e.key!=='Enter'||!q.trim())return
          e.preventDefault()
          const item=items.find(i=>i.barcode===q.trim())||(matches.length===1?matches[0]:null)
          if(item&&item.available>(cart[item.variant]||0))add(item)
          else warn(t('اختر صنفًا متاحًا','Select an available item'))
        }}/>
        <div className="positems">{matches.slice(0,60).map(i=><button key={i.variant} disabled={busy||i.available<=(cart[i.variant]||0)} onClick={()=>add(i)}>
          <strong>{i.name} {i.label}</strong><small>{i.barcode} · {i.available/1000} {i.unit}</small><b>{money(i.price)} EGP</b>
        </button>)}</div>
        {!matches.length&&<p>{t('لا توجد أصناف مطابقة في المخزن','No matching stock items')}</p>}
      </div>
      <aside>
        <h3>{t('السلة','Basket')} · {basket.length}</h3>
        <div className="poslines">{basket.map(i=><div key={i.variant}>
          <strong>{i.name} {i.label} · {money(Math.round(i.price*cart[i.variant]/1000))}</strong>
          <div><button onClick={()=>change(i,Math.max(0,cart[i.variant]-1000))}>−</button>
          <input type="number" aria-label={i.name} step={i.step/1000} min="0" value={cart[i.variant]/1000} onChange={e=>change(i,Math.round(Number(e.target.value)*1000))}/>
          <button onClick={()=>add(i)}>+</button><button onClick={()=>change(i,0)}>×</button></div>
        </div>)}</div>
        {!!state.max&&<label>{t('خصم بالجنيه حتى','Discount EGP up to')} {state.max}% <input value={discount} onChange={e=>off(e.target.value)}/></label>}
        <h2>{t('الإجمالي','Total')} {money(total)} EGP</h2>
        <select value={card?'card':'cash'} onChange={e=>{mode(e.target.value==='card');enter('')}}>
          <option value="cash">{t('نقدي','Cash')}</option><option value="card">{t('تم الدفع بالبطاقة خارجيًا','Card paid externally')}</option>
        </select>
        {!card&&<label>{t('المستلم','Tendered')}<input ref={pay} placeholder={money(total)} value={amount} onChange={e=>enter(e.target.value)}/>{t('الباقي','Change')} {money(paid-total)}</label>}
        <button disabled={!allowed||busy} className="primary" onClick={checkout}>{t('إتمام البيع','Complete sale')} · F9</button>
      </aside>
    </div>}
  </section>
}
