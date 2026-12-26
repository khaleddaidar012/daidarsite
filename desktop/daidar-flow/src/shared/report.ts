export type ReportQuery={action:'report';id:string;channel:'all'|'pos'|'web';day:string;shift:string}
type Row={source:string;reference:string;invoice:string;kind:string;method:string;at:string;amount:number;shift:string|null;cost:number|null}
type Shift={id:string;opened_at:string;closed_at:string|null;opening:number;counted:number|null;expected:number|null}
export type Report={
 day:string;channel:string;shift:string;web:boolean;error?:string
 rows:Row[];shifts:Shift[];pending:{id:string;status:string;created_at:string;amount:number}[]
 low:{id:string;name:string;label:string;barcode:string|null;unit:string;available:number;threshold:number}[]
 sales:number;refunds:number;net:number;cash:number;profit:number|null
}
export const money=(value:number|null)=>value===null?'—':(value/100).toFixed(2)
export const cairo=(stamp:string)=>new Date(stamp.replace(' ','T')+'Z').toLocaleString('en-GB',{timeZone:'Africa/Cairo',hour12:false})
export function reportCsv(r:Report,branch:string){
 const rows:(string|number|null)[][]=[
  ['branch','Cairo date','channel','shift','sales EGP','refunds EGP','net EGP','cash flow EGP','gross profit EGP'],
  [branch,r.day,r.channel,r.shift,money(r.sales),money(r.refunds),money(r.net),money(r.cash),money(r.profit)],
  [],['Cairo time','channel','type','reference','invoice','shift','payment','amount EGP','cost EGP'],
  ...r.rows.map(x=>[cairo(x.at),x.source,x.kind,x.reference,x.invoice,x.shift,x.method,money(x.amount),money(x.cost)]),
  [],['Shift','Opened Cairo','Closed Cairo','Float EGP','Expected EGP','Counted EGP','Variance EGP'],
  ...r.shifts.filter(s=>!r.shift||s.id===r.shift).map(s=>[s.id,cairo(s.opened_at),s.closed_at?cairo(s.closed_at):'',money(s.opening),money(s.expected),money(s.counted),money(s.counted===null||s.expected===null?null:s.counted-s.expected)]),
  [],['Pending now','Status','Created Cairo','Amount EGP'],
  ...r.pending.map(o=>[o.id,o.status,cairo(o.created_at),money(o.amount)]),
  [],['Low stock now','Name','Variant','Barcode','Unit','Available','Threshold'],
  ...r.low.map(i=>[i.id,i.name,i.label,i.barcode,i.unit,i.available/1000,i.threshold/1000])
 ]
 return '\uFEFF'+rows.map(row=>row.map(value=>{
   const text=String(value??'')
   const safe=typeof value==='string'&&/^\s*[=+@-]/.test(text)&&!/^-[0-9]+\.\d{2}$/.test(text)?"'"+text:text
   return '"'+safe.replace(/"/g,'""')+'"'
 }).join(',')).join('\r\n')
}
