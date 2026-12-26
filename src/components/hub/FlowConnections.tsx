import { useEffect, useState } from 'react'

type Item = { id:string; name:string }
type Data = {
  stores:Item[]
  warehouses:(Item & {store_id:string})[]
  history:{id:string;store_id:string;branch:string;warehouse_id:string|null;created_at:number;closed_at:number|null}[]
}

export default function FlowConnections({ar,onConnected}:{ar:boolean;onConnected?:()=>void}) {
  const t = (a:string,b:string) => ar?a:b
  const [data, setData] = useState<Data>()
  const [store,setStore] = useState('')
  const [warehouse,setWarehouse] = useState('')
  const [branch,setBranch] = useState('')
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState(0)
  const [confirm,setConfirm] = useState('')
  async function load(body?:object) {
    setBusy(true)
    setError(0)
    try {
      const url='/api/hub/flow-connections'
      if(body) {
        const saved=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
        if(!saved.ok){setError(saved.status);return}
        onConnected?.()
        setBranch('')
        setConfirm('')
      }
      const response=await fetch(url,{cache:'no-store'})
      if(!response.ok) throw Error()
      const next:Data=await response.json()
      setData(next)
      setStore(id=>next.stores.some(s=>s.id===id)?id:next.stores[0]?.id||'')
      setWarehouse('')
    } catch {setData(undefined);setError(500)}
    finally {setBusy(false)}
  }
  useEffect(()=>{void load()},[])
  const options=data?.warehouses.filter(w=>w.store_id===store)||[]
  const field='mt-1 w-full rounded-xl border border-slate-300 bg-transparent p-3 dark:bg-slate-900'
  return <section className="space-y-4 rounded-2xl border border-slate-200 p-5 text-sm dark:border-slate-700">
    <h3 className="text-lg font-black">{t('ربط فلو بمتجري','Connect Flow to a store')}</h3>
    <p className="leading-6">{t('الربط يحفظ اختيار الفرع والمخزن فقط. لا تتم مزامنة المنتجات أو الطلبات ولا تعديل الأرصدة.','Only the branch and warehouse selection is saved. Products, orders and stock remain unchanged.')}</p>
    {busy && <p role="status">{t('جارٍ التحديث…','Updating…')}</p>}
    {!!error && <p role="alert">{error===409?t('الفرع أو المخزن مرتبط بالفعل أو تغير الربط.','Branch or warehouse already linked or connection changed.'):t('تعذر إتمام العملية. راجع صلاحياتك وتوفر الخدمة.','Could not complete. Check permissions and availability.')} <button disabled={busy} className="underline" onClick={()=>load()}>{t('تحديث','Refresh')}</button></p>}
    {data && (!data.stores.length ? <p>{t('لا يوجد متجر نشط مرتبط بحسابك كمالك.','No active store linked to you as owner.')}</p> :
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <label className="block">{t('المتجر','Store')}<select className={field} value={store} onChange={e=>{setStore(e.target.value);setWarehouse('');setConfirm('');setBranch('')}}>
          {data.stores.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>{t('اسم فرع فلو','Flow branch')}<input className={field} maxLength={80} value={branch} onChange={e=>setBranch(e.target.value)} /></label>
          <label>{t('المخزن','Warehouse')}<select className={field} disabled={!options.length} value={warehouse} onChange={e=>setWarehouse(e.target.value)}>
            <option value="">{options.length?t('اختر المخزن','Choose warehouse'):t('إعداد مبدئي بدون مخزن','Setup without warehouse')}</option>
            {options.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}
          </select></label>
        </div>
        <button disabled={!branch.trim()||!!options.length&&!warehouse} className="rounded-xl bg-sky-700 px-5 py-3 font-bold text-white disabled:opacity-50" onClick={()=>load({action:'connect',store,warehouse:warehouse||null,branch})}>{t('تأكيد الربط','Confirm connection')}</button>
        <h4 className="font-bold">{t('سجل الربط والفصل','Connection history')}</h4>
        {data.history.filter(h=>h.store_id===store).map(h=><div key={h.id} className="break-words border-t py-3">
          <strong>{h.branch} · {options.find(w=>w.id===h.warehouse_id)?.name||h.warehouse_id||t('بدون مخزن','No warehouse')}</strong>
          <p>{new Date(h.created_at).toLocaleString(ar?'ar-EG':'en')}</p>
          {h.closed_at ? <p>{t('تم الفصل','Disconnected')} · {new Date(h.closed_at).toLocaleString(ar?'ar-EG':'en')}</p>
            : confirm===h.id ? <div className="flex gap-4"><button className="text-red-600" onClick={()=>load({action:'disconnect',id:h.id,store})}>{t('تأكيد الفصل','Confirm disconnect')}</button><button onClick={()=>setConfirm('')}>{t('إلغاء','Cancel')}</button></div>
            : <button className="mt-2 underline" onClick={()=>setConfirm(h.id)}>{t('فك الربط','Disconnect')}</button>}
        </div>)}
      </fieldset>)}
  </section>
}
