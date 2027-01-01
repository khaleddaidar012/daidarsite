// Build the Pages Worker first: wrangler pages functions build --outfile build/flow-preview/worker.js
// Every run uses fresh isolated local D1s. No remote credentials or production requests.
const {Miniflare,convertV4MiniflareOptions}=require(process.env.MINIFLARE_PATH||'miniflare')
const {DatabaseSync}=require('node:sqlite')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {createHash,randomUUID}=require('node:crypto')
const origin='https://localhost'
const bundle=fs.readFileSync(process.env.FLOW_WORKER_FILE || 'build/flow-preview/worker.js','utf8')
const script=bundle.startsWith('--')?bundle.split(bundle.split(/\r?\n/)[0]).find(p=>p.includes('application/javascript+module')).split(/\r?\n\r?\n/).slice(1).join('\n\n'):bundle
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script,compatibilityDate:'2025-09-01',
 d1Databases:{DB:'hub',ECOSYSTEM_HUB_DB:'hub',ECOSYSTEM_DB:'identity',ECOSYSTEM_STORE_DB:'stores'},
 bindings:{ECOSYSTEM_CLIENT:'hub',ECOSYSTEM_HUB_ORIGIN:origin,ECOSYSTEM_STORE_ORIGIN:origin},
 outboundService:()=>new Response('External services disabled',{status:503})}))
async function migrate(binding,dir){
 const db=await mf.getD1Database(binding)
 const parser=new DatabaseSync(':memory:')
 const files=fs.readdirSync(dir).filter(f=>f.endsWith('.sql')).sort()
 for(const f of files){
   let sql=fs.readFileSync(dir+'/'+f,'utf8').replace(/^\uFEFF/,'')
   const cmds=[]
   while(sql.replace(/--[^\n]*/g,'').trim()){
     const statement=parser.prepare(sql)
     const source=statement.sourceSQL
     if(!source)break
     parser.exec(source)
     cmds.push(db.prepare(source))
     sql=sql.slice(source.length)
   }
   if(cmds.length)await db.batch(cmds).catch(e=>{throw Error(f+': '+e.message)})
 }
 parser.close()
 console.log(binding,files.length,'migrations')
 return db
}
const token=randomUUID()+randomUUID()
async function api(path,body,expected=200,session=token,method=body?'POST':'GET'){
 const r=await mf.dispatchFetch(origin+'/api/'+path,{method,headers:{Origin:origin,'Content-Type':'application/json',Cookie:'__Host-daidar_ecosystem='+session},body:body?JSON.stringify(body):undefined})
 const text=await r.text()
 assert.equal(r.status,expected,path+' '+r.status+' '+text.slice(0,150))
 return JSON.parse(text)
}
async function run(){
 const hub=await migrate('DB','migrations')
 const eco=await migrate('ECOSYSTEM_DB','ecosystem/migrations')
 const store=await migrate('ECOSYSTEM_STORE_DB','matjari/migrations')
 const expires=Date.now()+3600000
 await eco.batch([
  eco.prepare("INSERT INTO ec_users VALUES('test','flow@example.test','Flow Test',1,1)"),
  eco.prepare("INSERT INTO ec_links VALUES('store','merchant','test')"),
  eco.prepare("INSERT INTO ec_families VALUES('family','test',0,?)").bind(expires),
  eco.prepare("INSERT INTO ec_sessions VALUES(?,'family',?)").bind(createHash('sha256').update(token).digest('hex'),expires)
 ])
 await store.batch([
  "INSERT INTO stores(id,name,activity_type,currency) VALUES('s','Preview','general','EGP')",
  "INSERT INTO subscriptions(id,store_id,status) VALUES('sub','s','active')",
  "INSERT INTO users(id,username,password,store_id,role) VALUES('merchant','preview','disabled','s','merchant')",
  "INSERT INTO products(id,store_id,name,price,image_data) VALUES('p','s','Coffee',20,'')",
  "INSERT INTO inventory_settings(store_id,basic_enabled,fulfillment_status) VALUES('s',1,'delivered')",
  "INSERT INTO inventory_product_settings(store_id,product_id,tracking_enabled) VALUES('s','p',1)",
  "INSERT INTO inventory_warehouses(store_id,id,name,is_default) VALUES('s','w','Main',1)",
  "INSERT INTO inventory_variants(store_id,id,product_id,is_default,barcode) VALUES('s','v','p',1,'0001')",
  "INSERT INTO inventory_items(store_id,id,variant_id,warehouse_id,on_hand_milli,stock_value_minor) VALUES('s','i','v','w',5000,5000)"
 ].map(s=>store.prepare(s)))
 await api('hub/flow-connections',null,401,'')
 if(process.env.FLOW_PREVIEW_URL && process.env.HUB_FAVORITES_ONLY==='1'){
   await api('hub/flow-profile',{})
   return browserTest('favorites',{hub,eco,store,api})
 }
 if(process.env.FLOW_PREVIEW_URL && process.env.HUB_PLANS_ONLY==='1'){
   await api('hub/flow-profile',{})
   return browserTest('plans',{hub,eco,store,api})
 }
 if(process.env.FLOW_PREVIEW_URL && (process.env.HUB_WELCOME_ONLY==='1' || process.env.HUB_FOLDERS_ONLY==='1')){
   await api('hub/flow-profile',{})
   return browserTest(process.env.HUB_FOLDERS_ONLY==='1'?'folders':'welcome',{hub,eco,store,api})
 }
 if(process.env.FLOW_PREVIEW_URL && process.env.HUB_SHELL_ONLY==='1')return browserTest('shell')
 if(!process.env.FLOW_WAREHOUSE_ONLY && !process.env.FLOW_PRODUCTS_ONLY && process.env.FLOW_PREVIEW_URL && process.env.HUB_METRICS_ONLY!=='1' && !process.env.FLOW_BOOKS_ONLY)await browserTest()
 await api('hub/flow-profile',{})
 await api('hub/flow-profile',{})
 assert.equal((await hub.prepare('SELECT count(*) n FROM hub_users').first()).n,1)
 assert.ok((await api('hub/session')).user)
 await api('hub/catalog');await api('hub/orders')
 const link='hub/flow-connections'
 await api(link,{action:'connect',store:'s',warehouse:'w',branch:'Main'})
 const id=(await api(link)).history[0].id
 assert.equal((await api('hub/flow-catalog?id='+id)).rows[0].barcode,'0001')
 const pos=(action,data={},status=200)=>api('hub/flow-pos',{action,id,...data},status)
 if(process.env.FLOW_WAREHOUSE_ONLY){
   const fixture={pos,hub,eco,store}
   await require('./check-flow-warehouses.cjs')(fixture)
   if(process.env.FLOW_PREVIEW_URL)await browserTest('warehouses',fixture)
   return
 }
 if(process.env.FLOW_DIRECT_ONLY){
   const first=(await pos('state')).items[0]
   const sale={shift:'',lines:[{variant:first.variant,qty:1000,price:first.price}],paid:first.price,discount:0,method:'cash',reference:'pos-'+randomUUID()}
   const receipt=(await pos('checkout',sale)).receipt
   assert.equal(receipt.reference,sale.reference)
   assert.deepEqual((await pos('checkout',sale)).receipt,receipt)
   assert.equal((await pos('state')).items[0].available,4000)
   assert.equal((await store.prepare("SELECT sum(cash) total FROM flow_book WHERE kind='pos'").first()).total,first.price)
   const report=await pos('report',{channel:'pos'})
   assert.equal(report.shifts.length,0)
   assert.equal(report.net,first.price)
   assert.equal(report.rows[0].shift,null)
   assert.equal((await pos('state')).recent.length,0)
   for(const days of [1,7,30]){
     const h=await pos('history',{days})
     assert.equal(h.receipts.length,1)
     assert.equal(h.receipts[0].shift_name,null)
     assert.equal((await pos('history',{days,before:h.receipts[0].cursor})).receipts.length,0)
   }
   await pos('history',{days:0},400)
   await pos('checkout',{...sale,reference:'pos-'+randomUUID(),lines:[{...sale.lines[0],qty:5000}],paid:first.price*5},409)
   assert.equal((await store.prepare('SELECT count(*) n FROM flow_shifts').first()).n,1)
   await pos('open',{amount:0})
   await pos('checkout',{...sale,reference:'pos-'+randomUUID()},409)
   const shift=(await pos('state')).shift.id
   await pos('checkout',{...sale,shift,reference:'pos-'+randomUUID()})
   assert.ok((await pos('history',{days:7})).receipts[0].shift_name)
   assert.equal((await pos('state')).shift.balance,first.price)
   assert.equal((await pos('state')).items[0].available,3000)
   console.log('PASS direct checkout, replay, rollback, periods and real shift isolation')
   return
 }
 if(process.env.FLOW_PRODUCTS_ONLY){
   const products=require('./check-flow-products.cjs')
   await require('./hub-test-membership.cjs')(hub,eco)
   await products({store,api,id,pos})
   if(process.env.FLOW_PREVIEW_URL)await browserTest('products',{store,api,id,pos})
   return
 }
 const stockSnapshot=(await pos('state')).items[0]
 assert.equal(stockSnapshot.onHand,5000)
 const count={variant:'v',revision:stockSnapshot.revision,qty:3000,reason:'Verified count'}
 await pos('count',{...count,variant:'missing'},409)
 await pos('threshold',{...count,previous:0,qty:4000})
 await pos('count',count)
 await pos('count',count,409)
 const checked=await pos('state')
 assert.equal(checked.items[0].threshold,4000)
 assert.equal(checked.items[0].available,3000)
 assert.equal(checked.adjustments[0].before_milli,5000)
 assert.equal((await store.prepare("SELECT stock_value_minor FROM inventory_items WHERE id='i'").first()).stock_value_minor,3000)
 await store.prepare("UPDATE inventory_items SET reserved_milli=1000 WHERE id='i'").run()
 await pos('count',{...count,revision:checked.items[0].revision,qty:0},409)
 await store.prepare("UPDATE inventory_items SET reserved_milli=0 WHERE id='i'").run()
 await pos('count',{...count,revision:checked.items[0].revision,qty:5000})
 console.log('PASS counts, alerts, valuation, stale revision and reservation protection')
 const password=randomUUID()
 const hh=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',hourCycle:'h23'}).format(Date.now()))
 const clock=offset=>String((hh+offset+24)%24).padStart(2,'0')+':00'
 const schedule={revision:'',name:'Day',start:clock(-2),end:clock(2),lockOpen:true,lockClose:true,newPassword:password}
 await pos('schedule',schedule)
 assert.equal((await pos('checkout',{shift:'',lines:[{}],paid:0,discount:0,method:'cash',reference:'pos-'+randomUUID()},409)).error,'shift_select')
 const configured=await pos('state'),plan=configured.plans[0].id
 assert.ok(!JSON.stringify(configured).includes(password)&&!('secret' in configured.plans[0]))
 assert.equal((await pos('schedule',{...schedule,revision:configured.revision,name:'Overlap'},409)).error,'shift_overlap')
 await pos('schedule',{...schedule,revision:configured.revision,name:'Later',start:clock(3),end:clock(4),lockOpen:false,lockClose:false})
 const later=(await pos('state')).plans.find(p=>p.name==='Later')
 assert.equal((await pos('open',{amount:0,plan:later.id},409)).error,'shift_hours')
 await pos('open',{amount:0},409)
 await pos('open',{amount:0,password:'incorrect',plan},409)
 await pos('open',{amount:1000,password,plan})
 const active=await pos('state')
 await pos('schedule',{...schedule,revision:active.revision,plan,password,remove:true},409)
 await pos('schedule',{...schedule,revision:active.revision,plan:later.id,name:'Next',start:clock(3),end:clock(5),lockOpen:false,lockClose:false})
 assert.ok((await pos('state')).plans.some(p=>p.name==='Next'))
 const shift=active.shift.id
 const sale={shift,method:'cash',paid:4000,discount:0,reference:'pos-'+randomUUID(),lines:[{variant:'v',qty:2000,price:2000}]}
 await pos('checkout',sale)
 await pos('verify',{operation:{...sale,action:'checkout',id}})
 await pos('checkout',sale)
 const ref={reference:sale.reference,channel:'pos'}
 assert.equal((await pos('invoice',ref)).items[0].net,4000)
 const refund={...ref,token:'ret-'+randomUUID(),shift,amount:2000,lines:[{line:0,qty:1000,previous:0,restock:1000}]}
 await pos('refund',refund);await pos('refund',refund)
 const report=await pos('report')
 assert.deepEqual([report.net,report.cash,report.profit],[2000,2000,1000])
 assert.equal((await pos('state')).items[0].available,4000)
 await pos('close',{shift,amount:3000,password:'wrong'},409)
 assert.equal((await pos('close',{shift,amount:3000,password})).expected,3000)
 const updated=await pos('state')
 await pos('schedule',{revision:updated.revision,plan,remove:true,password:'wrong'},409)
 await pos('schedule',{revision:updated.revision,plan,remove:true,password})
 await pos('schedule',{revision:(await pos('state')).revision,plan:later.id,remove:true})
 console.log('PASS scheduled shifts, hours, password checks, overlap, deletion and privacy')
 const basket={store_id:'s',customer_name:'Test buyer',customer_phone:'01000000000',customer_address:'Preview',items:[{product:{id:'p'},quantity:2}],client_request_id:'ordreq-12345678-abcd-4fe'}
 await api('store/orders',{...basket,client_request_id:'invalid key'},400,'')
 const order=await api('store/orders',basket,200,'')
 assert.ok(order.orderId)
 assert.equal((await api('store/orders',basket,200,'')).orderId,order.orderId)
 assert.equal((await pos('state')).items[0].available,2000)
 const web={channel:'web',reference:order.orderId,net:4000}
 await pos('collect',web,409)
 for(const [from,to] of [['new','preparing'],['preparing','delivered']])await pos('progress',{...web,from,to})
 await pos('collect',web)
 await pos('collect',web)
 assert.equal((await pos('report',{channel:'web'})).net,4000)
 await pos('refund',{...web,token:'ret-'+randomUUID(),amount:2000,lines:[{line:0,qty:1000,previous:0,restock:1000}]})
 assert.equal((await pos('state')).items[0].available,3000)
 assert.equal((await pos('report')).net,4000)
 const cancel=await api('store/orders',{...basket,client_request_id:randomUUID()},200,'')
 await pos('progress',{channel:'web',reference:cancel.orderId,from:'new',to:'cancelled'})
 assert.equal((await pos('state')).items[0].available,3000)
 console.log('PASS online checkout, reservation, collection, partial return and cancellation')
 if(process.env.FLOW_BOOKS_ONLY==='1'){
   const fixture={hub,eco,store,api,pos}
   await require('./check-flow-books.cjs')(fixture)
   if(process.env.FLOW_PREVIEW_URL)await browserTest('books',fixture)
   return
 }
 if(process.env.HUB_METRICS_ONLY==='1'){
   const fixture={hub,eco,store,api,pos}
   await require('./check-hub-metrics.cjs')(fixture)
   if(process.env.FLOW_PREVIEW_URL)await browserTest('metrics',fixture)
   return
 }
 await api(link,{action:'disconnect',id,store:'s'})
 await pos('report',{},403)
 await api('hub/flow-catalog?id='+id,null,403)
 await store.prepare("UPDATE inventory_warehouses SET is_default=0,archived_at=CURRENT_TIMESTAMP WHERE id='w'").run()
 await api(link,{action:'connect',store:'s',warehouse:null,branch:'New branch'})
 const branch=(await api(link)).history.find(x=>!x.closed_at)
 const setup=(action,extra={},status=200)=>api('hub/flow-setup',{action,id:branch.id,...extra},status)
 await setup('prepare',{},403)
 const owner=(await hub.prepare('SELECT id FROM hub_users').first()).id
 const snapshot=JSON.stringify({productId:'daidar-flow',product:'D_hub',period:'monthly',plan:'d_hub',paymentMode:'complimentary',total:0})
 await hub.prepare("INSERT INTO hub_orders(id,order_number,user_id,snapshot,status,created_at,updated_at) VALUES('a','a',?,?,'approved',1,1)").bind(owner,snapshot).run()
 await hub.prepare("INSERT INTO hub_subscriptions(id,user_id,source_order_id,product_id,snapshot,status,starts_at,expires_at,created_at) VALUES('a',?,'a','daidar-flow',?,'active',1,?,1)").bind(owner,snapshot,expires).run()
 const crm='ecosystem/stores/workspace/crm/contacts'
 const gate='ecosystem/services/d_crm/access'
 await api(crm,null,403)
 await api('social/posts',null,403)
 await api(gate,null,403)
 await eco.prepare("INSERT INTO ec_entitlements(system,resource_id,user_id,status,starts_at,expires_at,plan,updated_at) VALUES('d_hub','a','test','active',1,?,'D_hub',1)").bind(expires).run()
 assert.ok((await api(gate)).allowed)
 assert.ok((await api('ecosystem/customer')).entitlements.some(x=>x.system==='d_hub'&&x.status==='active'))
 await api('social/posts')
 await api(crm,{full_name:'Test contact',phone:'01000000001'},201)
 await hub.prepare("UPDATE hub_subscriptions SET status='suspended' WHERE id='a'").run()
 await api(gate,null,403)
 await api('social/posts',null,403)
 await api(crm,null,403)
 await hub.prepare("UPDATE hub_subscriptions SET status='active',expires_at=2 WHERE id='a'").run()
 await api(gate,null,403)
 await hub.prepare("UPDATE hub_subscriptions SET expires_at=? WHERE id='a'").bind(expires).run()
 assert.ok((await api(gate)).allowed)
 assert.equal((await api('ecosystem/customer')).entitlements.filter(x=>x.system==='d_hub').length,1)
 await eco.prepare("DELETE FROM ec_links WHERE system='store' AND user_id='test'").run()
 assert.ok((await api(gate)).allowed)
 assert.ok(JSON.stringify(await api(crm)).includes('Test contact'))
 const partnerGate='ecosystem/services/d_partners/access'
 await api('partners/journey')
 async function checkPartner(approved){
   assert.equal((await api('ecosystem/customer')).user.partner,approved)
   assert.equal((await api(partnerGate,null,approved?200:403)).visible,approved)
   assert.equal(JSON.stringify(await api('ecosystem/catalog')).includes('d_partners'),approved)
 }
 await checkPartner(false)
 await hub.prepare("UPDATE partners SET status='active',approval_status='approved' WHERE global_user_id='test'").run()
 const jpeg=await require('sharp')({create:{width:120,height:100,channels:3,background:'#008baa'}}).jpeg().toBuffer()
 const upload=body=>mf.dispatchFetch(origin+'/api/social/images',{method:'POST',headers:{Origin:origin,'Content-Type':'image/jpeg',Cookie:'__Host-daidar_ecosystem='+token},body})
 assert.equal((await upload(Buffer.from('GIF89a'))).status,422)
 assert.equal((await upload(Buffer.concat([jpeg,jpeg]))).status,422)
 const uploaded=await upload(jpeg)
 assert.equal(uploaded.status,201)
 const photo=await uploaded.json()
 const media=photo.url.slice(5)
 assert.equal(photo.width,120)
 const imagePost={base_caption:'Photo test',media_url:photo.url,media_width:1,targets:[{channel:'facebook_page'},{channel:'instagram_business',custom_caption:'Another version'}]}
 const saved=(await api('social/posts',imagePost,201)).post
 assert.equal(saved.media_width,120)
 assert.equal(saved.media_height,100)
 assert.equal((await api('social/posts')).posts.find(p=>p.id===saved.id).media_url,photo.url)
 await api('social/posts',{...imagePost,status:'scheduled_pending_integration',review_confirmed:true},422)
 await api(media,null,401,'invalid')
 await hub.prepare("UPDATE social_images SET owner_id='other' WHERE url=?").bind(photo.url).run()
 await api(media,null,404)
 await api('social/posts',imagePost,422)
 await hub.prepare("UPDATE social_images SET owner_id='test' WHERE url=?").bind(photo.url).run()
 console.log('PASS social image upload, validation, private retrieval, draft, review gate and isolation')
 const channelPath='ecosystem/connections'
 await api(channelPath,null,401,'invalid')
 await api(channelPath,{provider:'facebook_page'},405)
 const list=async()=> (await api(channelPath)).accounts
 assert.deepEqual(await list(),[])
 await eco.prepare("INSERT INTO ec_users VALUES('other','other@example.test','Other',1,1)").run()
 const asset=(id,owner,end)=>eco.prepare("INSERT INTO ec_connected_accounts VALUES(?,?,'facebook_page','page','Demo',1,?,NULL)").bind(id,owner,end).run()
 await asset('theirs','other',expires)
 await asset('mine','test',expires)
 await assert.rejects(asset('dup','test',expires),/UNIQUE/)
 for(const [p,end] of [['publish',expires],['messages',1]])await eco.prepare("INSERT INTO ec_channel_grants VALUES('mine',?,?)").bind(p,end).run()
 assert.deepEqual(await list(),[{id:'mine',provider:'facebook_page',label:'Demo',expiresAt:expires,permissions:['publish'],status:'verified'}])
 await eco.prepare("UPDATE ec_connected_accounts SET expires_at=1 WHERE id='mine'").run()
 assert.equal((await list())[0].status,'expired')
 assert.deepEqual((await list())[0].permissions,[])
 await eco.prepare("UPDATE ec_connected_accounts SET expires_at=? WHERE id='mine'").bind(expires).run()
 const remove=async id=>(await mf.dispatchFetch(origin+'/api/'+channelPath,{method:'DELETE',headers:{Origin:origin,'Content-Type':'application/json',Cookie:'__Host-daidar_ecosystem='+token},body:JSON.stringify({id})})).status
 assert.equal(await remove('theirs'),404)
 assert.equal(await remove('mine'),200)
 assert.equal(await remove('mine'),404)
 assert.deepEqual(await list(),[])
 console.log('PASS channel ownership, duplicate, permission separation, expiry, renewal and disconnect')
 if(process.env.FLOW_PREVIEW_URL)await browserTest('connections')
 await checkPartner(true)
 if(process.env.FLOW_PREVIEW_URL)await browserTest('standalone')
 await eco.prepare("INSERT INTO ec_links VALUES('store','merchant','test')").run()
 await checkPartner(true)
 if(process.env.FLOW_PREVIEW_URL)await browserTest('roles')
 await hub.prepare("UPDATE partners SET status='suspended' WHERE global_user_id='test'").run()
 await checkPartner(false)
 console.log('PASS partner role with and without store and after suspension')
 console.log('PASS D_hub access, suspension, expiry, renewal and standalone CRM')
 await setup('prepare',{id:'wrong'},403)
 await store.prepare("UPDATE subscriptions SET start_date='2020-01-01',end_date='2099-01-01',price=200 WHERE store_id='s'").run()
 if(process.env.FLOW_PREVIEW_URL){
   await store.prepare("INSERT INTO flow_discount_grants VALUES('s',?,10)").bind(owner).run()
   await browserTest(true)
 }
 else await setup('prepare')
 const added=await api('store/products',{store_id:'s',name:'Tea',price:12,images:[],dedupe:true})
 const opening={product:added.product.id,qty:6,cost:700,barcode:'12345'}
 await setup('opening',opening)
 await setup('opening',opening,409)
 const state=await api('hub/flow-pos',{action:'state',id:branch.id})
 assert.equal(state.items.find(i=>i.barcode==='12345').available,6000)
 console.log('PASS web setup, empty branch, real store product, opening stock and duplicate protection')
 console.log('PASS Pages + isolated D1: identity, catalog, branch, sale replay, refund replay, report, shift and disconnect')
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>mf.dispose())

async function browserTest(active=false,fixture){
 const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright')
 const site=new URL(process.env.FLOW_PREVIEW_URL)
 if(!['plans','warehouses','products','welcome','folders','favorites','metrics','books'].includes(active) || !/^http:\/\/127\.0\.0\.1:\d+$/.test(site.origin))assert.match(site.origin,/^https:\/\/[a-z0-9-]+\.daidarsite2\.pages\.dev$/)
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
   async function isolatedPage(session=token){
     const page=await browser.newPage({serviceWorkers:'block',hasTouch:['products','folders','favorites','metrics','books'].includes(active)})
     page.setDefaultTimeout(13000)
     await page.route('**/*',async route=>{
       const req=route.request(),url=new URL(req.url())
       if(url.origin!==site.origin)return route.abort()
       if(!url.pathname.startsWith('/api/'))return req.method()==='GET'?route.continue():route.abort()
       const res=await mf.dispatchFetch(origin+url.pathname+url.search,{
         method:req.method(),headers:{Origin:origin,'Content-Type':req.headers()['content-type']||'application/json',Cookie:'__Host-daidar_ecosystem='+session},
         body:req.postDataBuffer()||undefined})
       if(res.status>=400)console.log(url.pathname,res.status)
       return route.fulfill({status:res.status,body:Buffer.from(await res.arrayBuffer()),contentType:res.headers.get('content-type')||'application/json'})
     })
     page.on('pageerror',e=>console.log(e.message.slice(0,120)))
     return page
   }
   if(active==='favorites')return await require('./check-hub-favorites.cjs')(isolatedPage,site.origin,fixture)
   const page=await isolatedPage()
   if(active==='warehouses')return await require('./check-flow-warehouses.cjs').browser(page,site.origin,fixture)
   if(active==='products')return await require('./check-flow-products.cjs').browser(page,site.origin,fixture)
   if(active==='books')return await require('./check-flow-books.cjs').browser(page,site.origin,fixture)
   if(active==='metrics')return await require('./check-hub-metrics.cjs').browser(page,site.origin,fixture)
   if(active==='plans')return await require('./check-hub-plans.cjs')(page,site.origin,fixture)
   if(active==='folders')return await require('./check-hub-folders.cjs')(page,site.origin,fixture)
   if(active==='welcome')return await require('./check-hub-welcome.cjs')(page,site.origin,fixture)
   if(active==='shell'){
     for(const locale of ['ar','en']){
       await page.setViewportSize({width:1366,height:850})
       const home=site.origin+'/'+locale+'/hub'
       await page.goto(home,{waitUntil:'domcontentloaded',timeout:45000})
       await require('./check-hub-shell.cjs')(page,home,locale)
     }
     return
   }
   if(active==='connections'){
     for(const [locale,width,source] of [['ar',1366,'social'],['en',390,'inbox'],['ar',390,'ads'],['en',1366,'social']]){
       await page.setViewportSize({width,height:865})
       const url=site.origin+'/'+locale+'/hub/'
       await page.goto(url+source,{waitUntil:'domcontentloaded',timeout:45000})
       if(source==='social'){
         const hero=page.locator('[data-social-start]')
         await hero.waitFor({timeout:30000})
         for(const size of [390,1366]){
           await page.setViewportSize({width:size,height:865})
           await page.evaluate(()=>document.fonts.ready)
           if(process.env.CONNECT_SHOTS)await hero.screenshot({path:process.env.CONNECT_SHOTS+'/editor-'+locale+'-'+size+'.png'})
           for(const field of ['social-preview','social-caption','social-image','social-time']){
             await hero.locator('[aria-controls="'+field+'"]').click()
             await page.locator('#'+field+':focus').waitFor()
           }
         }
         await page.setViewportSize({width,height:865})
         if(locale==='ar'){
           const input=page.locator('input[type=file]').first()
           await input.setInputFiles({name:'bad.gif',mimeType:'image/gif',buffer:Buffer.from('GIF89a')})
           await page.getByText(/اختر صورة JPG/).waitFor()
           const png=await require('sharp')({create:{width:400,height:350,channels:3,background:'#08BCD4'}}).png().toBuffer()
           await input.setInputFiles({name:'test.png',mimeType:'image/png',buffer:png})
           await page.getByText(/400 × 350/).waitFor()
           await page.locator('#social-caption').fill('Preview session')
           for(const key of ['facebook_page','instagram_business','LinkedIn','X','TikTok']){
             await page.locator('#social-preview button[aria-pressed]').nth(['facebook_page','instagram_business','LinkedIn','X','TikTok'].indexOf(key)).click()
             await page.locator('[data-social-preview="'+key+'"]').getByText('Preview session').waitFor()
           }
           await page.locator('[data-save-draft]').click()
           await page.getByText(/تم حفظ المسودة داخليًا/).waitFor()
           await page.reload({waitUntil:'domcontentloaded'})
           const picker=page.locator('[data-resume-draft]')
           await picker.locator('option').filter({hasText:'Preview session'}).waitFor({state:'attached'})
           await picker.selectOption({label:'Preview session'})
           await page.waitForFunction(()=>document.querySelector('[data-social-preview] img')?.naturalWidth===400)
           assert.equal(await page.locator('#social-caption').inputValue(),'Preview session')
           await page.locator('#social-caption').fill('Updated preview')
           await page.locator('[data-save-draft]').click()
           await page.getByText(/تم حفظ المسودة داخليًا/).waitFor()
           assert.ok((await api('social/posts')).posts.some(p=>p.base_caption==='Updated preview'))
           console.log('PASS photo upload, five previews, restore and edit in browser')
         }
         console.log('PASS social editor shortcuts',locale)
       }
       const banner=page.locator('[data-connections="'+source+'"]')
       const link=banner.locator('a')
       await link.waitFor({timeout:30000})
       const target=await link.getAttribute('href')
       assert.equal(target,'/'+locale+'/hub/account?from='+source+'#connections')
       assert.equal(await link.getAttribute('target'),'_blank')
       await page.evaluate(()=>document.fonts.ready)
       if(process.env.CONNECT_SHOTS)await banner.screenshot({path:process.env.CONNECT_SHOTS+'/'+source+'-'+locale+'.png'})
       await page.goto(site.origin+target,{waitUntil:'domcontentloaded',timeout:45000})
       const center=page.locator('#connections')
       await center.locator('[data-provider]').first().waitFor({timeout:30000})
       assert.equal(await center.locator('[data-provider]').count(),6)
       assert.ok(await center.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
       await page.evaluate(()=>document.fonts.ready)
       if(process.env.CONNECT_SHOTS)await center.screenshot({path:process.env.CONNECT_SHOTS+'/center-'+locale+'-'+width+'.png'})
       await center.locator('a').click()
       await banner.waitFor({timeout:30000})
       console.log('PASS connected accounts return',locale,width,source)
     }
     return
   }
   if(active==='roles'){
     const db=await mf.getD1Database('DB')
     for(const width of [1366,390]){
       await page.setViewportSize({width,height:850})
       for(const approved of [true,false]){
         await db.prepare("UPDATE partners SET approval_status=? WHERE global_user_id='test'").bind(approved?'approved':'pending_verification').run()
         await page.goto(site.origin+'/ar/hub/services',{waitUntil:'domcontentloaded',timeout:45000})
         await page.getByText(/D CRM/).first().waitFor()
         assert.equal((await page.locator('body').innerText()).includes('D Partners'),approved)
         await page.goto(site.origin+'/ar/hub/partners',{waitUntil:'domcontentloaded',timeout:45000})
         await page.getByText(approved?/مستواي وتطوري|منظومة شركاء دعيدر/:/D CRM/).first().waitFor()
         assert.equal((await page.locator('body').innerText()).includes('منظومة شركاء دعيدر'),approved)
       }
     }
     await db.prepare("UPDATE partners SET approval_status='approved' WHERE global_user_id='test'").run()
     console.log('PASS partner catalog and direct route desktop and mobile')
     return
   }
   if(active==='standalone'){
     await page.goto(site.origin+'/ar/hub/crm',{waitUntil:'domcontentloaded',timeout:45000})
     await page.getByRole('button',{name:/ملفات العملاء/}).first().click()
     await page.locator('[data-access-state="workspace-crm"]').getByText('Test contact',{exact:true}).first().waitFor()
     await page.goto(site.origin+'/ar/hub/my-services',{waitUntil:'domcontentloaded',timeout:45000})
     await page.locator('[data-included-service="d_booking"]').getByText('إعداد المتجر').waitFor()
     console.log('PASS workspace CRM without store')
     return
   }
   if(active){
     await page.goto(site.origin+'/ar/hub/crm',{waitUntil:'domcontentloaded',timeout:45000})
     await page.locator('[data-access-state="ready"] a[href*="tab=crm"]').waitFor()
     assert.equal(await page.locator('[data-access-state="subscription_required"]').count(),0)
     console.log('PASS active store CRM access without upgrade')
     await page.goto(site.origin+'/ar/hub/my-services',{waitUntil:'domcontentloaded',timeout:45000})
     await page.getByText('المتجر الإلكتروني',{exact:true}).first().waitFor()
     await page.getByText('d_flow',{exact:true}).first().waitFor()
     const cards=page.locator('[data-included-service]')
     assert.equal(await cards.count(),13)
     assert.equal(await page.locator('[data-included-service="d_partners"]').count(),0)
     assert.match(await page.locator('[data-included-service="d_crm"]').getAttribute('href'),/tab=crm/)
     await page.goto(site.origin+'/ar/hub',{waitUntil:'domcontentloaded',timeout:45000})
     await page.locator('[data-included-service="d_crm"]').waitFor()
     assert.equal(await cards.count(),13)
     console.log('PASS same included services on home and My Services')
     await page.goto(site.origin+'/ar/hub/my-services',{waitUntil:'domcontentloaded',timeout:45000})
     await page.getByRole('link',{name:'فتح الكاشير'}).first().click()
     await page.getByRole('button',{name:'إنشاء مخزن الفرع'}).click()
     await page.getByPlaceholder('اسم الصنف').fill('Web test')
     for(const [name,value] of [['price','20'],['qty','3'],['cost','10'],['barcode','987654321']])await page.locator('input[name='+name+']').fill(value)
     await page.getByRole('button',{name:'نشر المنتج وحفظ الرصيد'}).click()
     await page.getByRole('button',{name:/Web test/}).waitFor()
     await page.locator('input[name=amount]').fill('10')
     await page.getByRole('button',{name:'فتح الوردية'}).click()
     await page.getByRole('button',{name:/Web test/}).waitFor()
     await page.getByText(/الوردية مفتوحة/).waitFor()
     const scan=page.getByPlaceholder(/امسح الباركود/)
     await page.getByRole('button',{name:/Web test/}).click({trial:true})
     await scan.fill('987654321')
     await scan.press('Enter')
     const rebate=page.locator('#invoice-discount')
     await rebate.fill('3')
     assert.ok(await page.getByRole('button',{name:'تأكيد البيع وطباعة الفاتورة'}).isDisabled())
     await page.getByLabel('نوع الخصم').selectOption('percent')
     await rebate.fill('10')
     await page.getByText(/قيمة الخصم.*2.00/).waitFor()
     await page.evaluate(()=>window.navMarker='persist')
     const sidebar=page.locator('aside:has(> nav)')
     const spaces=sidebar.getByRole('button',{name:'تبديل مساحة العمل'})
     await spaces.click()
     await sidebar.locator('[data-hub-popup=spaces] a[href*="workspace=store"]').click()
     await page.getByText('المنتجات والتصنيفات',{exact:true}).first().waitFor()
     console.log('Store opened',page.url())
     assert.equal(await page.locator('aside:visible').count(),1)
     await sidebar.getByText('الطلبات',{exact:true}).first().click()
     await page.waitForURL(/tab=orders/)
     await spaces.click()
     await sidebar.locator('[data-hub-popup=spaces] a[href$="/systems"]').click()
     await page.locator('[data-flow-screen=overview]').getByRole('link',{name:/الكاشير/}).click()
     await page.getByRole('button',{name:'تأكيد البيع وطباعة الفاتورة'}).waitFor()
     assert.equal(await page.evaluate(()=>window.navMarker),'persist')
     await page.goBack()
     await page.waitForURL(/systems$/)
     await page.goBack()
     await page.waitForURL(/tab=orders/)
     await page.goForward()
     await page.waitForURL(/systems$/)
     await page.goForward()
     await page.waitForURL(/tab=pos/)
     assert.equal(await page.evaluate(()=>window.navMarker),'persist')
     console.log('PASS single shell and history without document reload')
     await page.getByRole('button',{name:'تأكيد البيع بدون طباعة'}).click();await page.getByRole('button',{name:'آخر فاتورة'}).click()
     await page.getByText(/معاينة الفاتورة/).waitFor()
     await page.locator('summary').filter({hasText:'إعدادات الطباعة'}).click()
     const ticket=page.locator('article.ticket')
     await ticket.getByText('Powered by Daidar Hub').waitFor()
     assert.match(await ticket.innerText(),/Preview/)
     assert.doesNotMatch(await ticket.innerText(),/NaN/)
     for(const width of [80,58]){
       await page.getByRole('button',{name:width+' mm',exact:true}).click()
       assert.equal(await ticket.evaluate(n=>n.style.width),width+'mm')
     }
     await page.evaluate(()=>{
       const original=document.body.appendChild.bind(document.body)
       document.body.appendChild=function(el){
         const node=original(el)
         if(el.tagName==='IFRAME')el.contentWindow.print=()=>{window.printed=el.contentDocument.body.innerText}
         return node
       }
     })
     await page.getByRole('button',{name:/^طباعة الفاتورة/}).click()
     await page.waitForFunction(()=>window.printed?.includes('Powered by Daidar Hub'))
     assert.doesNotMatch(await page.evaluate(()=>window.printed),/إدارة الورديات/)
     await page.getByRole('button',{name:'إقفال الوردية'}).click()
     await page.locator('input[name=amount]').fill('28')
     await page.getByRole('button',{name:'تأكيد الإقفال'}).click()
     await page.getByText(/فرق الدرج 0.00/).waitFor()
     await page.locator('summary').filter({hasText:'إدارة الورديات'}).click()
     await page.getByRole('button',{name:/إضافة وردية/}).click()
     await page.getByLabel('اسم الوردية').fill('Morning')
     await page.locator('[name=lockOpen]').check()
     await page.locator('[name=newPassword]').fill(randomUUID())
     await page.getByRole('button',{name:'حفظ الوردية'}).click()
     await page.getByText('تم تحديث جدول الورديات').waitFor()
     await page.locator('input[name=shiftPassword]').waitFor()
     await page.reload({waitUntil:'domcontentloaded',timeout:45000})
     await page.locator('input[name=shiftPassword]').waitFor()
     await page.locator('summary').filter({hasText:'إدارة الورديات'}).click()
     await page.getByText('Morning',{exact:true}).first().waitFor()
     const inventory=page.locator('details').filter({hasText:'المخازن والجرد'})
     await page.locator('[data-flow-screen=pos]').getByRole('link',{name:'المخزون'}).click()
     await inventory.getByRole('button',{name:'تعديل الكمية والتنبيه'}).first().click()
     await inventory.getByLabel(/حد تنبيه المتاح/).fill('3')
     await inventory.getByRole('button',{name:'حفظ حد التنبيه'}).click()
     await inventory.getByText(/تنبيهات النواقص/).first().waitFor()
     await inventory.getByRole('button',{name:'تعديل الكمية والتنبيه'}).first().click()
     await inventory.getByLabel(/الكمية الفعلية/).fill('1')
     await inventory.getByLabel(/سبب فرق الجرد/).fill('Counting test')
     await inventory.getByRole('button',{name:'مراجعة الجرد'}).click()
     await inventory.getByRole('button',{name:'تأكيد تسوية المخزون'}).click()
     await inventory.getByText('Counting test',{exact:true}).waitFor()
     console.log('PASS schedule after reload, warehouse UI, alert and counted movement')
     console.log('PASS shift editor, password control, receipt sizes and isolated print document')
     await page.setViewportSize({width:390,height:844})
     await page.goto(site.origin+'/en/hub/systems?tab=pos',{waitUntil:'domcontentloaded',timeout:45000})
     await page.getByRole('button',{name:'Open shift'}).waitFor()
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
     await page.goto(site.origin+'/ar/hub/stores?view=store_owner',{waitUntil:'domcontentloaded',timeout:45000})
     await page.locator('aside').getByText('المنتجات والتصنيفات',{exact:true}).first().waitFor()
     assert.equal(await page.locator('aside:visible').count(),1)
     console.log('PASS My Services to browser POS, sale, receipt, close, mobile')
     return
   }
   await page.goto(site.origin+'/ar/hub/systems',{waitUntil:'domcontentloaded',timeout:45000})
   try{
     await page.getByText('المتابعة بحساب D_hub',{exact:true}).click()
     await page.getByText('ابدأ مع دعيدر فلو',{exact:true}).waitFor()
     await page.getByText('ربط فلو بمتجري',{exact:true}).waitFor()
     assert.ok(!page.url().includes('store_owner'))
     await page.goto(site.origin+'/en/hub/systems',{waitUntil:'domcontentloaded',timeout:45000})
     await page.getByText('Get started with Flow',{exact:true}).waitFor()
     console.log('PASS preview static UI with isolated local API: merchant to Flow, Arabic and English')
   }catch(err){console.log((await page.locator('body').innerText()).slice(-500));throw err}
 }finally{await browser.close()}
}
