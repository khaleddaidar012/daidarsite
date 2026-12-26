import {StockSale} from './StockSale'
import {useState} from 'react'
import type {Link,Preview} from '../shared/catalog'

export function CatalogSync({reload}:{reload:()=>void}){
  const [links,setLinks]=useState<Link[]>([])
  const [id,setId]=useState('')
  const [preview,setPreview]=useState<Preview>()
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  async function run(link?:string,approval?:string){
    setBusy(true);setMessage('');setPreview(undefined)
    try {
      const data=await window.daidar.inventory.sync(link,approval)
      if(data.error)setMessage(data.error)
      if(data.links){
        setLinks(data.links);setId(data.links[0]?.id||'')
        if(!data.links.length)setMessage('اربط متجرك بفرع فلو أولًا من دعيدر هب.')
      }
      if(data.preview && approval){
        setMessage('تمت إضافة '+data.preview.created+' وتحديث '+data.preview.updated+' · تعارضات لم تُحفظ: '+data.preview.conflicts.length)
        reload()
      }else setPreview(data.preview)
    }catch{setMessage('تعذرت المزامنة. أعد المحاولة.')}
    finally{setBusy(false)}
  }
  return <details style={{padding:16,border:'1px solid #8299aa66',borderRadius:14,marginBlock:12}}>
    <summary style={{cursor:'pointer',fontWeight:700}}>مزامنة المنتجات من متجري</summary>
    <p>استيراد إلى مخزون هذا الجهاز. لا تتغير الكميات، والأصناف الجديدة تبدأ برصيد صفر. لا تُحذف الأصناف الغائبة.</p>
    <fieldset disabled={busy} style={{border:0,display:'flex',flexWrap:'wrap',gap:12}}>
      <button type="button" onClick={()=>run()}>تحميل الفروع المرتبطة</button>
      {links.length>0 && <><select aria-label="المتجر والفرع" value={id} onChange={e=>{setId(e.target.value);setPreview(undefined);setMessage('')}}>
        {links.map(l=><option key={l.id} value={l.id}>{l.label}</option>)}
      </select><button type="button" onClick={()=>run(id)}>معاينة التغييرات</button></>}
    </fieldset>
    <p role="status">{busy?'جارٍ المراجعة…':message}</p>
    {preview && <>
      <strong>جديد {preview.created} · تحديث {preview.updated} · مطابق {preview.unchanged} · تعارضات {preview.conflicts.length}</strong>
      {preview.conflicts.length>0 && <details open><summary>صحح الأصناف التالية ثم أعد المعاينة</summary>
        <ul style={{maxHeight:140,overflow:'auto'}}>{preview.conflicts.map((s,i)=><li key={i}>{s}</li>)}</ul></details>}
      <ul style={{maxHeight:220,overflow:'auto'}}>{preview.changes.map((s,i)=><li key={i}>{s}</li>)}</ul>
      {preview.changes.length>0 && <button type="button" disabled={busy} onClick={()=>run(id,preview.fingerprint)}>اعتماد الأصناف السليمة فقط</button>}
    </>}
    {id && <StockSale key={id} id={id} branch={links.find(l=>l.id===id)?.label||''}/>}
  </details>
}
