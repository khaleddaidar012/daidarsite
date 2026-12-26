import {transfer,pending} from './outbox'
import {useState} from 'react'
import type {StockItem} from '../shared/inventory'

export function StockSale({id,branch}:{id:string;branch:string}){
  const [items,setItems]=useState<StockItem[]>([])
  const [variant,select]=useState('')
  const [receipt,setReceipt]=useState('')
  const [quantity,setQuantity]=useState('1')
  const [confirm,setConfirm]=useState(false)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const product=items.find(i=>i.variant===variant)
  const qty=Math.round(Number(quantity)*1000)
  const valid=product && /^\d+(\.\d{1,3})?$/.test(quantity) && qty>0 && qty<=product.available &&
    qty%product.step===0 && /^[\w-]{1,100}$/.test(receipt)
  async function run(sale:boolean){
    if(!navigator.onLine){setMessage('الاتصال مطلوب للبيع من المخزون المشترك.');return}
    if(sale&&pending(id,'sale')){setMessage('تحقق من الحركة المعلقة أولًا');return}
    if(sale && (!valid || !confirm))return
    setBusy(true);setMessage('')
    try{
      const result=sale && product?await transfer(
        {id,action:'sale',reference:receipt,lines:[{product:product.product,variant,qty}]}):await window.daidar.inventory.stock({id,action:'stock'})
      if(result.ok){
        setMessage(('replayed' in result && result.replayed?'الإيصال مسجّل بالفعل دون خصم جديد':'تم خصم البيع من المخزن')+' · '+receipt)
        setItems([]);select('');setReceipt('');setQuantity('1')
      }else if(result.items){
        setItems(result.items);select('')
        if(!result.items.length)setMessage('لا توجد أصناف متتبعة في المخزن المرتبط.')
      }else{
        setMessage(result.error==='stock_unavailable'?'الرصيد غير كافٍ أو تغير إعداد الصنف. حدّث الرصيد.':
          result.error==='reference_conflict'?'رقم الإيصال مستخدم لعملية مختلفة. راجع الإيصال الأصلي.':
          result.error==='warehouse_required'?'اربط الفرع بمخزن متاح في هب أولًا.':
          'تعذر التحقق. راجع الاتصال وأعد المحاولة بنفس رقم الإيصال.')
      }
    }catch{setMessage('تعذر التحقق. أعد المحاولة بنفس رقم الإيصال.')}
    finally{setBusy(false);setConfirm(false)}
  }
  return <fieldset disabled={busy} style={{padding:14,border:'1px solid #8299aa66',borderRadius:12}}>
    {pending(id,'sale')&&<button type="button" onClick={async()=>{
      setBusy(true)
      try{
        const op=pending(id,'sale')
        if(op){
          const r=await transfer(op)
          setMessage(r.ok?'تأكد تسجيل الإيصال '+op.reference:'تعذر التسجيل. راجع مركز المزامنة')
          setItems([]);setConfirm(false)
        }
      }finally{setBusy(false)}
    }}>إعادة تأكيد حركة المخزون · {pending(id,'sale')?.reference}</button>}
    <legend>الرصيد المشترك · {branch}</legend>
    <button type="button" onClick={()=>run(false)}>تحديث الرصيد من متجري</button>
    {!!items.length && <>
      <p>مخزن {items[0].warehouse} · تسجيل حركة بيع مباشرة فقط، بدون تحصيل أو تغيير الرصيد المحلي.</p>
      <div style={{display:'flex',flexWrap:'wrap',gap:12}}>
        <select aria-label="الصنف" value={variant} onChange={e=>{select(e.target.value);setConfirm(false)}}>
          <option value="">اختر الصنف</option>
          {items.map(i=><option key={i.variant} value={i.variant}>{i.name} {i.label} {i.barcode} · متاح {i.available/1000} {i.unit}</option>)}
        </select>
        <label>الكمية <input inputMode="decimal" value={quantity} onChange={e=>{setQuantity(e.target.value);setConfirm(false)}}/></label>
        <label>رقم الإيصال <input dir="ltr" placeholder="POS-1001" value={receipt} onChange={e=>{setReceipt(e.target.value.trim());setConfirm(false)}}/></label>
        <button type="button" disabled={!valid} onClick={()=>confirm?run(true):setConfirm(true)}>{confirm?'تأكيد خصم '+quantity+' · '+product?.name:'مراجعة البيع'}</button>
        {confirm && <button type="button" onClick={()=>setConfirm(false)}>إلغاء</button>}
      </div>
    </>}
    <p role="status">{busy?'جارٍ التحقق…':message}</p>
  </fieldset>
}
