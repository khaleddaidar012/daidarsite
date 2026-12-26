import type { DatabaseSync } from 'node:sqlite'
import { createHash, randomUUID } from 'node:crypto'
import { validateDraft } from './validation'
import type { Catalog, Preview } from '../../shared/catalog'

const units = new Map(Object.entries({piece:'قطعة',kg:'كيلوجرام',g:'جرام',litre:'لتر',pack:'علبة',carton:'كرتونة'}))
export function syncCatalog(db:DatabaseSync, catalog:Catalog, approval?:string):Preview {
  const report:Preview={created:0,updated:0,unchanged:0,conflicts:[],changes:[],fingerprint:''}
  const counts=new Map<string,number>()
  for(const row of catalog.rows) if(row.barcode) counts.set(row.barcode.trim(),(counts.get(row.barcode.trim())||0)+1)
  db.exec('BEGIN IMMEDIATE')
  try {
    const find=db.prepare('SELECT p.*,m.last_name,m.last_price,m.last_barcode,m.last_unit FROM catalog_map m LEFT JOIN products p ON p.id=m.local_id WHERE m.source=?')
    const barcode=db.prepare('SELECT id FROM products WHERE barcode=?')
    const insert=db.prepare('INSERT INTO products(id,name,search_name,selling_price,barcode,unit,quantity,created_at,updated_at) VALUES(?,?,?,?,?,?,0,?,?)')
    const update=db.prepare('UPDATE products SET name=?,search_name=?,selling_price=?,barcode=?,unit=?,updated_at=?,revision=revision+1 WHERE id=?')
    const save=db.prepare('INSERT INTO catalog_map VALUES(?,?,?,?,?,?) ON CONFLICT(source) DO UPDATE SET last_name=excluded.last_name,last_price=excluded.last_price,last_barcode=excluded.last_barcode,last_unit=excluded.last_unit')
    const hash=createHash('sha256').update(JSON.stringify(catalog))
    const owners=new Map([...counts.keys()].map(code=>[code,barcode.get(code)]))
    const seen=new Set<string>()
    for(const row of catalog.rows){
      const source=JSON.stringify([catalog.store,row.product,row.variant])
      if(seen.has(source)) throw Error('duplicate identity')
      seen.add(source)
      const old=find.get(source)
      const code=row.barcode?.trim()||null
      const owner=code?owners.get(code):null
      hash.update(JSON.stringify([old,owner]))
      let name=row.name
      const reject=(reason:string)=>report.conflicts.push(name+' — '+reason)
      let draft
      try {
        const details=row.label || Object.values(JSON.parse(row.options)).join(' / ')
        if(details) name+=' · '+details
        const unit=units.get(row.unit)
        if(!unit){reject('وحدة غير مدعومة، صححها في متجري');continue}
        const price=row.minor??Math.round(row.price*100)
        if(!['EGP','ج.م','ج.م.','جنيه'].includes(row.currency.trim()) || !Number.isSafeInteger(price)||price<0||price>99999999999 ||
          (row.minor===null && Math.abs(row.price*100-price)>0.000001)){reject('راجع السعر والعملة في متجري');continue}
        draft=validateDraft({name,unit,sellingPrice:(price/100).toFixed(2),barcode:code||'',quantity:'0'})
      } catch {reject('راجع الاسم والباركود والسعر في متجري');continue}
      if(code && ((counts.get(code)||0)>1 || (owner && owner.id!==old?.id))){reject('باركود مكرر: '+code);continue}
      if(old){
        if(!old.is_active){reject('الصنف معطل محليًا');continue}
        if(old.unit!==draft.unit){reject('اختلاف الوحدة، راجع رصيد الصنف قبل تحويله');continue}
        if(old.name===draft.name && old.selling_price===draft.price && old.barcode===code){
          if(approval) save.run(source,old.id,draft.name,draft.price,code,draft.unit)
          report.unchanged++
          continue
        }
        if(old.selling_price!==old.last_price || old.name!==old.last_name || old.barcode!==old.last_barcode || old.unit!==old.last_unit){
          reject('تعديل محلي، طابق البيانات مع متجري قبل الإعادة');continue
        }
        report.updated++
      }else report.created++
      report.changes.push(draft.name+' · '+(old?Number(old.selling_price)/100+' ← ':'')+draft.price/100+' ج.م · '+draft.unit+' · '+(code||'بدون باركود'))
      if(approval){
        const id=old?.id??randomUUID(),now=new Date().toISOString()
        const values=[draft.name,draft.searchName,draft.price,code,draft.unit]
        if(old) update.run(...values,now,id)
        else insert.run(id,...values,now,now)
        save.run(source,id,draft.name,draft.price,code,draft.unit)
      }
    }
    report.fingerprint=hash.digest('hex')
    if(approval && approval!==report.fingerprint) throw Error('stale')
    db.exec('COMMIT')
    return report
  }catch(e){db.exec('ROLLBACK');throw e}
}
