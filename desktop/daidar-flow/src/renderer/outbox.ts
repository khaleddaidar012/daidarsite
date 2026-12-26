import type {OrderRequest,Reply,Sale} from '../shared/pos'
import type {StockRequest} from '../shared/inventory'

type Direct=Extract<StockRequest,{action:'sale'}>
export type Write=Sale|Direct|OrderRequest
export type Entry={
  ref:string;action:Write['action'];status:'waiting'|'failed'|'conflict'|'done'
  attempts:number;updated:number;reason?:string;payload?:Write
}
type Queue={entries:Entry[];last?:number}
const key=(id:string)=>'flow.outbox.v1.'+id
const running=new Map<string,Promise<Reply>>()
const finalErrors=new Set(['reference_conflict','price_changed','discount_denied','shift_closed','invalid','return_conflict','order_changed','stock_unavailable','flow_stock_unavailable','forbidden','warehouse_required'])
export const reference=(b:Write)=>b.action==='refund'?b.token!:b.reference!
export function queue(id:string):Queue{
  const raw=localStorage.getItem(key(id))
  const value:Queue=raw?JSON.parse(raw):{entries:[]}
  if(!Array.isArray(value.entries))throw Error('storage')
  return value
}
function save(id:string,data:Queue){
  const pending=data.entries.filter(x=>x.payload)
  data.entries=[...pending,...data.entries.filter(x=>!x.payload).slice(0,25)]
  localStorage.setItem(key(id),JSON.stringify(data))
  window.dispatchEvent(new Event('flow-queue'))
}
export function pending(id:string,action:Write['action']){
  return queue(id).entries.find(e=>e.action===action&&e.payload)?.payload
}
export function migrate(id:string){
  for(const prefix of ['flow.pending.','flow.return.']){
    const raw=localStorage.getItem(prefix+id)
    if(!raw)continue
    const payload=JSON.parse(raw) as Write
    if(payload.id!==id||!['checkout','refund'].includes(payload.action)||!reference(payload))continue
    const data=queue(id)
    if(!data.entries.some(e=>e.ref===reference(payload)&&e.action===payload.action)){
      data.entries.unshift({payload,action:payload.action,ref:reference(payload),attempts:0,status:'waiting',updated:Date.now()})
      save(id,data)
    }
    localStorage.removeItem(prefix+id)
  }
}
export function transfer(b:Write,verify=false):Promise<Reply>{
  const ref=reference(b),id=b.id,lock=JSON.stringify([id,b.action,ref])
  if(!ref||!id||!['sale','checkout','refund'].includes(b.action))throw Error('invalid')
  const current=running.get(lock)
  if(current)return current
  const data=queue(id)
  const old=data.entries.find(e=>e.payload&&e.action===b.action)
  if(old&&JSON.stringify(old.payload)!==JSON.stringify(b))throw Error('pending')
  if(!old&&!navigator.onLine)return Promise.resolve({error:'offline'})
  const entry:Entry={ref,action:b.action,status:'waiting',attempts:(old?.attempts||0)+1,updated:Date.now(),payload:b}
  data.entries=[entry,...data.entries.filter(e=>e!==old)]
  save(id,data)
  const job=Promise.resolve().then(async()=>{
    let result:Reply
    try{
      if(verify)result=await window.daidar.inventory.pos({id,action:'verify',operation:b})
      else if(b.action==='sale'){
        const {items,...reply}=await window.daidar.inventory.stock(b)
        result=reply
      }else result=await window.daidar.inventory.pos(b)
    }catch{result={error:'network'}}
    const q=queue(id)
    const row=q.entries.find(e=>e.payload&&e.action===b.action&&e.ref===ref)
    if(!row)throw Error('storage')
    row.updated=Date.now()
    row.status=result.ok?'done':(!verify||result.error==='reference_conflict')&&finalErrors.has(result.error||'')?'conflict':'failed'
    row.reason=result.ok?undefined:result.error||'network'
    if(row.status==='done')q.last=row.updated
    if(row.status==='done'||row.status==='conflict')delete row.payload
    save(id,q)
    return result
  }).finally(()=>running.delete(lock))
  running.set(lock,job)
  return job
}
export async function drain(id:string,manual=false){
  if(!navigator.onLine)return
  for(const row of queue(id).entries.reverse()){
    if(!row.payload||(!manual&&row.status==='failed'&&row.reason!=='network'))continue
    const active=pending(id,row.action)
    if(!active||reference(active)!==row.ref)continue
    await transfer(row.payload,true)
  }
}
