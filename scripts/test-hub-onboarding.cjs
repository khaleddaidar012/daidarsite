const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const fs = require('node:fs')
const { load } = require('./test-partner-visits.cjs')
const { onRequest } = load('functions/api/hub/[[path]].ts')
const { safeHubReturn } = load('shared/hub-navigation.ts')
const { hubState } = load('shared/hub-onboarding.ts')
const sqlite = new DatabaseSync(':memory:')
for(const name of ['0001_admin','0003_hub','0047_hub_onboarding','0047_hub_onboarding','0050_hub_workspace_preferences']) {
  sqlite.exec(fs.readFileSync('migrations/'+name+'.sql','utf8'))
}
const DB = {
  prepare(sql) {
    let args=[]
    return {
      bind(...params){args=params;return this},
      async run(){return sqlite.prepare(sql).run(...args)},
      async first(){return sqlite.prepare(sql).get(...args)||null},
      async all(){return {results:sqlite.prepare(sql).all(...args)}},
    }
  },
  async batch(statements){return Promise.all(statements.map(s=>s.run()))},
}
const site='https://hub.example'
const env={DB}
const call=(path,cookie='',body,origin=site)=>onRequest({env,request:new Request(site+'/api/hub/'+path,{
  method:body?'POST':'GET',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined
})})
async function test() {
  assert.equal(hubState('loading'),'AUTH_LOADING')
  assert.equal(hubState('unauthenticated'),'GUEST')
  assert.equal(hubState('authenticated',null),'AUTHENTICATED')
  for(const path of ['//outside.test','https://outside.test','/ar/hub/login','/ar/hub/account/../login',
    '/ar/hub/\\evil','/ar/hub/account?return_to=bad','/ar/hub?flow_code=BAD','/ar/hub/%2Flogin']) assert.equal(safeHubReturn(path),null)
  for(const path of ['/en/hub?flow_code=0123456789','/ar/hub/account','/ar/hub/ads?tab=drafts','/ar/hub/stores/?view=store_owner']) assert.equal(safeHubReturn(path),path)
  const register=async (email,return_to,extra={})=>{
    const request=await call('signup','',{name:'Demo',email,password:'Local test account 123',return_to,...extra})
    assert.equal(request.status,200)
    return request.headers.get('set-cookie').split(';')[0]
  }
  const read=async token=>(await (await call('session',token)).json()).onboarding
  const a=await register('a@example.test','/en/hub/ads?tab=drafts')
  const b=await register('b@example.test','//outside.test')
  const viewer=async token=>(await (await call('session',token)).json()).user.id
  const prefs='business?viewer='+await viewer(a), other='business?viewer='+await viewer(b)
  const registration={email:'biz@example.test',name:'Owner',password:'Sample business 1234'}
  assert.equal((await call('signup','',{...registration,companyName:'   '})).status,422)
  const c=await register(registration.email,'',{companyName:'  نور   للتجارة  ',multiBranch:true})
  const cPath='business?viewer='+await viewer(c)
  const profile=async (path,token)=> (await call(path,token)).json()
  assert.deepEqual(await profile(cPath,c),{companyName:'نور للتجارة',multiBranch:true,revision:1})
  assert.equal((await call(cPath,a)).status,403)
  assert.equal((await call(cPath)).status,401)
  const defaults={companyName:'',multiBranch:false,revision:0}
  assert.deepEqual(await profile(prefs,a),defaults)
  const edit={companyName:'متجر ألف',multiBranch:true,revision:0}
  assert.equal((await call(prefs,b,edit)).status,403)
  assert.equal((await call(prefs,a,edit,'https://another.test')).status,403)
  assert.equal((await call(prefs,a,{...edit,multiBranch:'yes'})).status,422)
  assert.equal((await call(prefs,a,{...edit,companyName:'x'.repeat(121)})).status,422)
  assert.equal((await call(prefs,a,edit)).status,200)
  assert.equal((await call(prefs,a,edit)).status,409)
  assert.equal((await call(prefs,a,{...edit,revision:1,multiBranch:false})).status,200)
  assert.deepEqual(await profile(other,b),defaults)
  const login=async multiBranch=>{
    const res=await call('login','',{email:'a@example.test',password:'Local test account 123',companyName:'ignored',multiBranch})
    assert.equal(res.status,200)
    return profile(prefs,res.headers.get('set-cookie').split(';')[0])
  }
  for(const flag of [true,false,true])assert.deepEqual(await login(flag),{...edit,revision:3})
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM hub_subscriptions').get().n,0)
  console.log('PASS company signup, saved branch choice, account isolation, stale writes and subscription neutrality')
  const first=await read(a)
  assert.equal(hubState('authenticated',first),'ONBOARDING_REQUIRED')
  assert.equal(first.destination,'/en/hub/ads?tab=drafts')
  assert.equal((await read(b)).destination,null)
  assert.equal(first.canVerify,false)
  const save=(token,patch={},origin)=>call('onboarding',token,{action:'save',step:2,activity:'company',goals:['tools','crm'],revision:0,...patch},origin)
  assert.equal((await save('')).status,401)
  assert.equal((await save(a,{},'https://outside.test')).status,403)
  assert.equal((await save(a,{step:7})).status,422)
  assert.equal((await save(a,{goals:['unknown']})).status,422)
  assert.equal((await save(a,{user_id:'wrong',destination:'https://outside.test'})).status,200)
  assert.equal((await save(a)).status,409)
  assert.equal((await read(b)).step,1)
  const second=await read(a)
  assert.equal(second.destination,first.destination)
  assert.equal(hubState('authenticated',second),'ONBOARDING_IN_PROGRESS')
  assert.deepEqual(second.goals,['tools','crm'])
  assert.equal((await save(a,{action:'skip',revision:1})).status,200)
  assert.equal(hubState('authenticated',await read(a)),'AUTHENTICATED')
  assert.equal((await save(a,{action:'resume',revision:2})).status,200)
  assert.equal((await read(a)).step,2)
  assert.equal((await save(a,{action:'complete',step:4,revision:3})).status,200)
  assert.equal(hubState('authenticated',await read(a)),'ONBOARDING_COMPLETED')
  assert.equal((await save(a,{revision:4})).status,409)
  assert.equal(sqlite.prepare('SELECT count(*) n FROM hub_subscriptions').get().n,0)
  assert.equal(sqlite.prepare('SELECT count(*) n FROM hub_orders').get().n,0)
  const original=global.fetch
  try {
    env.RESEND_API_KEY='local'
    env.RESEND_FROM_EMAIL='local@example.test'
    let code
    global.fetch=async(url,opts)=>{
      assert.equal(url,'https://api.resend.com/emails')
      const data=JSON.parse(opts.body)
      assert.deepEqual(data.to,['b@example.test'])
      code=data.text.match(/\d{6}/)[0]
      return new Response('{}')
    }
    assert.equal((await save(b,{action:'send'})).status,200)
    assert.equal((await save(b,{action:'send'})).status,429)
    for(let n=0;n<5;n++)assert.equal((await save(b,{action:'verify',code:code==='000000'?'111111':'000000'})).status,422)
    assert.equal((await save(b,{action:'verify',code})).status,422)
    sqlite.exec('UPDATE hub_onboarding SET sent_at=0')
    assert.equal((await save(b,{action:'send'})).status,200)
    assert.equal((await save(b,{action:'verify',code})).status,200)
    assert.equal((await read(b)).verified,true)
    assert.equal((await save(b,{action:'verify',code})).status,409)
  } finally {global.fetch=original}
  sqlite.exec('UPDATE hub_sessions SET expires_at=0')
  assert.equal((await save(b)).status,401)
  assert.equal((await (await call('session',b)).json()).expired,true)
  console.log('PASS Hub states, recovery of saved choices, isolation, consent, safe redirects, email verification and expired sessions')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>sqlite.close())
