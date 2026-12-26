import {useEffect,useState} from 'react'
import {Download,RefreshCw} from 'lucide-react'
import {cairo,money,reportCsv,type Report,type ReportQuery} from '../shared/report'
import type {Link} from '../shared/catalog'
import './reports.css'

const api=window.daidar.inventory
type Metric='net'|'sales'|'refunds'|'cash'|'profit'|'pending'|'low'|'shifts'
export function Reports({back}:{back:()=>void}){
 const [links,branches]=useState<Link[]>([])
 const [query,filter]=useState<ReportQuery>({action:'report',day:'',channel:'all',shift:'',id:''})
 const [report,set]=useState<Report>()
 const [error,fail]=useState('')
 const [metric,select]=useState<Metric>('net')
 const [page,go]=useState(0)
 const [tick,refresh]=useState(0)
 const [en,lang]=useState(false)
 const t=(a:string,b:string)=>en?b:a
 const branch=links.find(l=>l.id===query.id)?.label||''
 useEffect(()=>{
   let live=true
   fail('');set(undefined);go(0)
   async function load(){
     if(!query.id){
       const result=await api.sync()
       if(!live)return
       if(!result.links?.length)throw Error('branch')
       branches(result.links);filter({...query,id:result.links[0].id});return
     }
     const data=await api.report(query)
     if(!live)return
     if(!data.rows)throw Error(data.error)
     set(data)
   }
   load().catch(e=>{if(live)fail(e.message||'network')})
   return ()=>{live=false}
 },[query,tick])
 const change=(part:Partial<ReportQuery>)=>{set(undefined);filter({...query,shift:'',...part});select('net')}
 function download(){
   if(!report)return
   const url=URL.createObjectURL(new Blob([reportCsv(report,branch)],{type:'text/csv;charset=utf-8'}))
   const a=document.createElement('a');a.href=url;a.download='Flow-'+report.day+'-'+report.channel+'.csv';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 const labels:Record<Metric,string>={
   net:t('صافي المبيعات','Net sales'),sales:t('المبيعات بعد الخصم','Sales after discounts'),refunds:t('المرتجعات','Refunds'),
   cash:t('صافي الحركة النقدية','Net cash flow'),profit:t('مجمل الربح','Gross profit'),pending:t('طلبات غير محصّلة الآن','Unpaid orders now'),
   low:t('نواقص المخزن الآن','Low stock now'),shifts:t('الورديات','Shifts')
 }
 const channels:Record<string,string>={pos:t('الكاشير','POS'),web:t('الموقع','Website'),all:t('كل القنوات','All channels')}
 const methods:Record<string,string>={cash:t('نقدي','Cash'),card:t('بطاقة','Card'),external:t('خارجي','External')}
 const statuses:Record<string,string>={new:t('جديد','New'),contacted:t('تم التواصل','Contacted'),preparing:t('تجهيز','Preparing'),shipped:t('تم الشحن','Shipped'),delivered:t('تم التسليم','Delivered')}
 const shifts=report?.shifts.filter(s=>!query.shift||query.shift===s.id)||[]
 const metrics:Metric[]=['net','sales','refunds','cash','profit','low',...(report?.web?['pending' as const]:[]),...(query.channel!=='web'?['shifts' as const]:[])]
 const value=(key:Metric)=>!report?'':key==='low'||key==='pending'?report[key].length:key==='shifts'?shifts.length:
   report[key]===null?t('غير متاح','Unavailable'):money(report[key])+' EGP'
 let headers:string[]=[],rows:(string|number)[][]=[]
 if(report){
   if(metric==='low'){
     headers=[t('الصنف','Product'),t('المتغير','Variant'),t('الباركود','Barcode'),t('المتاح','Available'),t('حد التنبيه','Threshold'),t('الوحدة','Unit')]
     rows=report.low.map(r=>[r.name,r.label||r.id,r.barcode||'—',r.available/1000,r.threshold/1000,r.unit])
   }else if(metric==='pending'){
     headers=[t('رقم الطلب','Order'),t('الحالة','Status'),t('الإنشاء','Created'),t('القيمة','Amount')]
     rows=report.pending.map(r=>[r.id,statuses[r.status]||r.status,cairo(r.created_at),money(r.amount)])
   }else if(metric==='shifts'){
     headers=[t('الوردية','Shift'),t('فتح','Opened'),t('إغلاق','Closed'),t('البداية','Float'),t('المتوقع','Expected'),t('الفعلي','Counted'),t('الفرق','Variance')]
     rows=shifts.map(r=>[r.id,cairo(r.opened_at),r.closed_at?cairo(r.closed_at):t('مفتوحة','Open'),money(r.opening),money(r.expected),money(r.counted),money(r.counted===null||r.expected===null?null:r.counted-r.expected)])
   }else{
     headers=[t('التوقيت','Time'),t('القناة','Channel'),t('المستند','Document'),t('الفاتورة الأصلية','Invoice'),t('الدفع','Payment'),t('المبلغ','Amount'),t('التكلفة','Cost')]
     rows=report.rows.filter(r=>metric==='sales'?r.kind==='sale':metric==='refunds'?r.kind==='refund':metric==='cash'?r.method==='cash':true)
       .map(r=>[cairo(r.at),channels[r.source],(r.kind==='sale'?t('بيع','Sale'):t('مرتجع','Refund'))+' · '+r.reference,r.invoice,methods[r.method],money(r.amount),money(r.cost)])
   }
 }
 return <section className="flow-report" dir={en?'ltr':'rtl'}>
   <header><button onClick={back}>← {t('الرئيسية','Home')}</button>
    <h2>{t('تقارير المبيعات','Sales reports')}</h2>
    <button onClick={()=>lang(!en)}>{en?'عربي':'English'}</button>
    <button onClick={()=>refresh(tick+1)}><RefreshCw size={16}/>{t('تحديث','Refresh')}</button>
    <button disabled={!report} onClick={download}><Download size={16}/> CSV</button>
   </header>
   <div className="reportfilters">
    <select aria-label={t('الفرع','Branch')} value={query.id} onChange={e=>change({id:e.target.value})}>{links.map(l=><option key={l.id} value={l.id}>{l.label}</option>)}</select>
    <input aria-label={t('تاريخ القاهرة','Cairo date')} type="date" value={query.day||report?.day||''} onChange={e=>change({day:e.target.value})}/>
    <button onClick={()=>change({day:''})}>{t('اليوم','Today')}</button>
    <select aria-label={t('القناة','Channel')} value={query.channel} onChange={e=>change({channel:e.target.value as ReportQuery['channel']})}>
      {Object.entries(channels).map(([k,v])=><option key={k} value={k}>{v}</option>)}
    </select>
    {query.channel!=='web'&&<select aria-label={t('الوردية','Shift')} value={query.shift} onChange={e=>change({shift:e.target.value})}>
     <option value="">{t('كل الورديات','All shifts')}</option>{report?.shifts.map(s=><option key={s.id} value={s.id}>{cairo(s.opened_at)} · {s.id.slice(-6)}</option>)}
    </select>}
   </div>
   {error?<p role="alert">{error==='branch'?t('اربط متجرًا ومخزنًا أولًا','Connect a store and warehouse first'):error==='report_limit'?t('تجاوز التقرير 5000 سجل. اختر قناة أو وردية.','Over 5000 records. Select a channel or shift.'):t('تعذر تحميل التقرير. راجع الاتصال والترخيص وربط المخزن.','Check connection, license and warehouse access.')}</p>:!report?<p>{t('جارٍ مطابقة الحركات…','Reconciling…')}</p>:<>
    <p>{t('بتوقيت القاهرة. النقدية تستبعد رصيد الافتتاح والبطاقات. النواقص تخص المخزن حاليًا، والطلبات غير المحصّلة تظهر للمخزن الافتراضي فقط.','Cairo time. Cash excludes opening float and cards. Low stock is live. Unpaid orders belong to the default warehouse.')}</p>
    <div className="reportcards">{metrics.map(k=><button key={k} aria-pressed={metric===k} onClick={()=>{select(k);go(0)}}>{labels[k]}<strong dir="ltr">{value(k)}</strong></button>)}</div>
    {report.profit===null&&<p>{t('مجمل الربح غير متاح لوجود بنود بدون تكلفة موثقة.','Gross profit unavailable because some costs are unverified.')}</p>}
    <h3>{labels[metric]} · {rows.length}</h3>
    <div className="reporttable"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>
      {rows.slice(page*25,page*25+25).map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}><bdi>{v}</bdi></td>)}</tr>)}
    </tbody></table></div>
    {!rows.length?<p>{t('لا توجد حركات مطابقة','No matching records')}</p>:rows.length>25&&<footer>
     <button disabled={!page} onClick={()=>go(page-1)}>{t('السابق','Previous')}</button> {page+1} / {Math.ceil(rows.length/25)} <button disabled={(page+1)*25>=rows.length} onClick={()=>go(page+1)}>{t('التالي','Next')}</button>
    </footer>}
   </>}
 </section>
}
