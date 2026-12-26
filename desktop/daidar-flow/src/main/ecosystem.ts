import {createHash} from 'node:crypto'
import fs from 'node:fs/promises';
import path from 'node:path';
import type {EcosystemAccountView,EcosystemStart} from '../shared/ecosystem';
interface Dependencies{directory:string;origin:string;encrypt:(s:string)=>Buffer;decrypt:(b:Buffer)=>string;open:(url:string)=>Promise<void>;fetcher?:typeof fetch;now?:()=>number}
type State={token:string;expiresAt:number;name:string;subscriptions:EcosystemAccountView['subscriptions']};
export class EcosystemAccount {
 private pending:{secret:string;code:string;expiresAt:number;lastPoll:number;device:string}|null=null;
 private readonly origin:string;private readonly file:string;private readonly fetcher:typeof fetch;private readonly now:()=>number;
 constructor(private readonly deps:Dependencies){const u=new URL(deps.origin);if(u.protocol!=='https:'||u.pathname!=='/'||u.search||u.hash)throw Error('Invalid ecosystem origin');this.origin=u.origin;this.file=path.join(deps.directory,'ecosystem-account.dpapi');this.fetcher=deps.fetcher||fetch;this.now=deps.now||Date.now}
 private async read():Promise<State|null>{try{const stat=await fs.stat(this.file);if(stat.size>65536)throw Error('Account storage too large');const value=JSON.parse(this.deps.decrypt(await fs.readFile(this.file)));if(!/^[a-f0-9-]{72}$/.test(value.token)||!Number.isSafeInteger(value.expiresAt))throw Error('Invalid account storage');return value}catch(e:any){if(e.code==='ENOENT')return null;throw Error('تعذر قراءة حساب المنظومة المحفوظ. بيانات العمل والتفعيل لم تتغير.')}}
 private async write(s:State){await fs.mkdir(this.deps.directory,{recursive:true});const tmp=this.file+'.tmp';await fs.writeFile(tmp,this.deps.encrypt(JSON.stringify(s)),{mode:0o600});await fs.rename(tmp,this.file)}
 private async call(p:string,body?:unknown,token?:string){return this.fetcher(this.origin+'/api/ecosystem/'+p,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(8000),redirect:'error'})}
 async start(deviceId:string):Promise<EcosystemStart>{if(!/^DFD1-[A-F0-9]{64}$/.test(deviceId))throw Error('معرف الجهاز غير متاح');const r=await this.call('device/start',{device_id:deviceId});const d=await r.json() as any;if(!r.ok)throw Error(d.error||'تعذر بدء الدخول');const u=new URL(d.verification_uri);if(u.origin!==this.origin||u.pathname!=='/ar/hub'||u.searchParams.get('flow_code')!==d.user_code||!/^[A-F0-9]{10}$/.test(d.user_code)||!/^[a-f0-9-]{72}$/.test(d.device_code))throw Error('رابط ربط الجهاز غير صحيح');this.pending={secret:d.device_code,code:d.user_code,expiresAt:this.now()+Math.min(Number(d.expires_in)||0,600)*1000,lastPoll:0,device:deviceId};await this.deps.open(u.toString());return{code:this.pending.code,expiresAt:this.pending.expiresAt}}
 async complete():Promise<EcosystemAccountView>{const p=this.pending;if(!p||p.expiresAt<this.now())throw Error('انتهى الكود. ابدأ الربط مرة أخرى.');if(this.now()-p.lastPoll<5000)throw Error('انتظر خمس ثوانٍ ثم تحقق مرة أخرى.');p.lastPoll=this.now();const r=await this.call('device/poll',{device_code:p.secret});const d=await r.json() as any;if(r.status===202)throw Error('لم تتم الموافقة بعد. أكد الكود في صفحة دعيدر هب.');if(!r.ok)throw Error(d.error||'تعذر استكمال الربط');if(!/^[a-f0-9-]{72}$/.test(d.access_token)||d.device_id!==p.device)throw Error('جلسة غير صالحة');await this.write({token:d.access_token,expiresAt:this.now()+Math.min(Number(d.expires_in)||0,604800)*1000,name:String(d.user?.name||''),subscriptions:[]});this.pending=null;return this.status()}
 async status():Promise<EcosystemAccountView>{const s=await this.read();if(!s||s.expiresAt<=this.now())return{connected:false,offline:false,subscriptions:[]};try{const r=await this.call('device/session',undefined,s.token);if(r.status===401)return{connected:false,offline:false,subscriptions:[],message:'انتهت الجلسة أو تم تسجيل الخروج. سجّل الدخول من جديد.'};if(!r.ok)throw Error('Network error');const d=await r.json() as any;s.name=String(d.user?.name||'');s.subscriptions=Array.isArray(d.entitlements)?d.entitlements.map((v:any)=>({plan:String(v.plan||''),status:String(v.status||''),expires_at:typeof v.expires_at==='number'?v.expires_at:null})):[];await this.write(s);return{connected:true,offline:false,name:s.name,subscriptions:s.subscriptions,expiresAt:s.expiresAt}}catch{return{connected:true,offline:true,name:s.name,subscriptions:s.subscriptions,expiresAt:s.expiresAt,message:'بيانات حساب محفوظة؛ تعذر التحقق عبر الإنترنت. الترخيص المحلي يظل المرجع للتفعيل.'}}}
 // Only reuse an encrypted snapshot for the same, unexpired local session.
 private async cachedRead(s:State,key:string,request:()=>Promise<Response>){
  const suffix=createHash('sha256').update(s.token+'|'+key).digest('hex')
  const file=path.join(this.deps.directory,'flow-cache-'+suffix)
  let response:Response
  try{response=await request()}catch(error){
    try{
      const cached=JSON.parse(this.deps.decrypt(await fs.readFile(file)))
      if(s.expiresAt<=this.now())throw error
      return {...cached,offline:true}
    }catch{throw error}
  }
  if(!response.ok){
    if([401,403].includes(response.status))await fs.rm(file,{force:true})
    throw Error(String(response.status))
  }
  const data=await response.json() as any
  const snapshot=key==='links'?{stores:data.stores,history:data.history.filter((h:any)=>!h.closed_at)}:
    {items:data.items,shift:data.shift&&!data.shift.closed_at?{id:data.shift.id}:null,max:0}
  try{
    await fs.writeFile(file,this.deps.encrypt(JSON.stringify({...snapshot,cachedAt:this.now()})),{mode:0o600})
  }catch{/* offline cache is optional */}
  return data
 }
 async stock(input:import('../shared/inventory').StockRequest|import('../shared/pos').Request,pos=false){
  const s=await this.read()
  if(!s||s.expiresAt<=this.now())return {error:'session'}
  if(pos&&input.action==='state'){
    return this.cachedRead(s,'state:'+input.id,()=>this.fetcher(this.origin+'/api/hub/flow-pos',{
      method:'POST',headers:{Origin:this.origin,'Content-Type':'application/json',Cookie:'__Host-daidar_ecosystem='+s.token},
      body:JSON.stringify(input),redirect:'error',signal:AbortSignal.timeout(8000)
    }))
  }
  const r=await this.fetcher(this.origin+(pos?'/api/hub/flow-pos':'/api/hub/flow-sale'),{
    method:'POST',headers:{Origin:this.origin,'Content-Type':'application/json',Cookie:'__Host-daidar_ecosystem='+s.token},
    body:JSON.stringify(input),redirect:'error',signal:AbortSignal.timeout(20000)
  })
  return await r.json()
 }
 async flowData(id?:string){
  const s=await this.read()
  if(!s||s.expiresAt<=this.now())throw Error('session')
  const path=id?'flow-catalog?id='+encodeURIComponent(id):'flow-connections'
  if(!id)return this.cachedRead(s,'links',()=>this.fetcher(this.origin+'/api/hub/flow-connections',{
    headers:{Cookie:'__Host-daidar_ecosystem='+s.token},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)
  }))
  const response=await this.fetcher(this.origin+'/api/hub/'+path,{headers:{Cookie:'__Host-daidar_ecosystem='+s.token},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(30000)})
  if(!response.ok)throw Error(String(response.status))
  return response.json()
 }
 async logout(){const s=await this.read();if(s){const r=await this.fetcher(this.origin+'/api/ecosystem/logout',{method:'POST',headers:{'Content-Type':'application/json',Cookie:'__Host-daidar_ecosystem='+s.token},body:'{}',signal:AbortSignal.timeout(8000),redirect:'error'});if(!r.ok)throw Error('تعذر إتمام الخروج الموحد. حاول عند عودة الاتصال.')}await fs.rm(this.file,{force:true});this.pending=null;return true}
}
