const {Worker,workerData,isMainThread}=require('node:worker_threads')
const {DatabaseSync}=require('node:sqlite')
const fs=require('node:fs'),assert=require('node:assert/strict')
const file=workerData?.file || require('node:path').join(require('node:os').tmpdir(),'flow-'+crypto.randomUUID()+'.sqlite')
const db=new DatabaseSync(file)
db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=10000')
function order(id,qty=1){
 db.prepare("INSERT INTO orders(id,store_id,customer_name,customer_phone,items_json,total_price) VALUES(?,'s','buyer','0',?,1)").run(id,JSON.stringify([{product:{id:'p'},quantity:qty}]))
}
function sale(ref,qty=1000,more=[]){
 return db.prepare("INSERT INTO flow_stock_sales(store_id,reference,warehouse_id,actor,digest,lines) VALUES('s',?,'w','owner',?,?) ON CONFLICT(store_id,reference) DO NOTHING").run(ref,'a'.repeat(64),JSON.stringify([{product:'p',variant:null,qty},...more])).changes
}
const update=(id,status)=>db.prepare('UPDATE orders SET status=? WHERE id=?').run(status,id)
const balance=()=>Object.values(db.prepare("SELECT on_hand_milli,reserved_milli,stock_value_minor FROM inventory_items WHERE id='i'").get())
async function run(){
 for(const name of ['0001_initial_schema','0011_inventory_foundation','0035_flow_stock','0036_flow_pos','0037_flow_returns','0038_flow_schedule']) db.exec(fs.readFileSync('matjari/migrations/'+name+'.sql','utf8'))
 db.exec(`
 INSERT INTO stores(id,name,activity_type) VALUES('s','Store','general');
 INSERT INTO products(id,store_id,name,price,image_data) VALUES('p','s','item',1,'');
 INSERT INTO inventory_settings(store_id,basic_enabled,fulfillment_status) VALUES('s',1,'delivered');
 INSERT INTO inventory_product_settings(store_id,product_id,tracking_enabled) VALUES('s','p',1);
 INSERT INTO inventory_warehouses(store_id,id,name,is_default) VALUES('s','w','Main',1);
 INSERT INTO inventory_variants(store_id,id,product_id,is_default) VALUES('s','v','p',1);
 INSERT INTO inventory_items(store_id,id,variant_id,warehouse_id,on_hand_milli,stock_value_minor) VALUES('s','i','v','w',3000,300);
 `)
 const ts=require('typescript')
 const store={prepare(sql){
   let args=[]
   return {bind(...v){args=v;return this},first(){return db.prepare(sql).get(...args)},all(){return {results:db.prepare(sql).all(...args)}}}
 }}
 const api={}
 let closed=null
 const json=(value,status=200)=>Response.json(value,{status})
 const access=async()=>json({history:[{id:'link',store_id:'s',warehouse_id:'w',closed_at:closed}]})
 new Function('require','exports',ts.transpileModule(fs.readFileSync('functions/lib/flow-sale.ts','utf8'),{
   compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
 }).outputText)(name=>name==='./store'?{json,hash:s=>require('node:crypto').createHash('sha256').update(s).digest('hex')}:{flowConnections:access},api)
 const call=body=>api.flowSale({ECOSYSTEM_STORE_DB:store},'owner',{id:'link',...body})
 const receipt=qty=>call({action:'sale',reference:'sold',lines:[{product:'p',variant:'v',qty}]})
 order('first',2)
 assert.equal((await (await call({action:'stock'})).json()).items[0].available,1000)
 assert.equal((await receipt(2000)).status,409)
 closed=Date.now()
 assert.equal((await receipt(1000)).status,403)
 closed=null
 assert.deepEqual(balance(),[3000,2000,300])
 assert.throws(()=>sale('short',2000),/flow_stock_unavailable/)
 update('first','cancelled');update('first','cancelled')
 assert.deepEqual(balance(),[3000,0,300])
 assert.throws(()=>update('first','new'),/flow_stock_final/)
 order('second')
 update('second','shipped')
 assert.deepEqual(balance(),[3000,1000,300])
 update('second','delivered');update('second','delivered')
 assert.deepEqual(balance(),[2000,0,200])
 assert.throws(()=>sale('mixed',1000,[{product:'missing',qty:1000}]),/flow_stock_unavailable/)
 assert.deepEqual(balance(),[2000,0,200])
 assert.equal((await (await receipt(1000)).json()).replayed,false)
 assert.equal((await (await receipt(1000)).json()).replayed,true)
 assert.equal((await receipt(2000)).status,409)
 assert.deepEqual(balance(),[1000,0,100])
 const gate=new SharedArrayBuffer(4)
 const results=await Promise.all(['site','counter'].map(channel=>new Promise((resolve,reject)=>{
   const w=new Worker(__filename,{workerData:{file,channel,gate}})
   w.on('message',resolve);w.on('error',reject)
 })))
 assert.deepEqual(results.sort(),['blocked','ok'])
 if(db.prepare("SELECT id FROM orders WHERE id='race'").get())update('race','delivered')
 assert.deepEqual(balance(),[0,0,0])
 assert.equal(db.prepare('SELECT count(*) n FROM inventory_movements').get().n,3)
 assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0)
 await testPos(store,access,json,api)
 console.log('Last unit race, retries, cancellation, delivery, valuation and atomic basket passed')
}
if(isMainThread){
 run().finally(()=>{db.close();fs.unlinkSync(file)})
}else{
 const gate=new Int32Array(workerData.gate)
 if(Atomics.add(gate,0,1)===0)Atomics.wait(gate,0,1,10000)
 else Atomics.notify(gate,0)
 let result='ok'
 try{workerData.channel==='site'?order('race'):sale('race')}
 catch(e){if(!e.message.includes('flow_stock_unavailable'))throw e;result='blocked'}
 db.close()
 require('node:worker_threads').parentPort.postMessage(result)
}
async function testPos(store,access,json,stock){
 const pos={},ts=require('typescript')
 const deps={'./store':{json,hash:s=>require('node:crypto').createHash('sha256').update(s).digest('hex')},'./flow-connections':{flowConnections:access},'./flow-sale':stock}
 deps['./flow-report']={}
 new Function('require','exports',ts.transpileModule(fs.readFileSync('functions/lib/flow-report.ts','utf8'),{
   compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
 }).outputText)(name=>deps[name],deps['./flow-report'])
 const {dayStart}=deps['./flow-report']
 assert.equal(dayStart('2026-01-02'),'2026-01-01 22:00:00')
 assert.equal(dayStart('2026-07-02'),'2026-07-01 21:00:00')
 deps['./flow-schedule']={}
 new Function('require','exports',ts.transpileModule(fs.readFileSync('functions/lib/flow-schedule.ts','utf8'),{
   compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
 }).outputText)(name=>deps[name],deps['./flow-schedule'])
 const {windowDay}=deps['./flow-schedule']
 const night={start:'22:00',end:'06:00'}
 assert.equal(windowDay(night,Date.parse('2026-01-01T23:00Z')),'2026-01-01')
 assert.equal(windowDay(night,Date.parse('2026-01-02T04:00Z')),null)
 deps['./flow-orders']={}
 new Function('require','exports',ts.transpileModule(fs.readFileSync('functions/lib/flow-orders.ts','utf8'),{
   compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
 }).outputText)(name=>deps[name],deps['./flow-orders'])
 new Function('require','exports',ts.transpileModule(fs.readFileSync('functions/lib/flow-pos.ts','utf8'),{
   compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
 }).outputText)(name=>deps[name],pos)
 const call=(action,extra={},user='owner')=>pos.flowPos({ECOSYSTEM_STORE_DB:store},user,{id:'link',action,...extra})
 db.exec(`UPDATE inventory_items SET on_hand_milli=5000;
 INSERT INTO inventory_variants(store_id,id,product_id,name,barcode,sale_price_minor) VALUES('s','blue','p','Blue','000123',250);
 INSERT INTO inventory_items(store_id,id,variant_id,warehouse_id,on_hand_milli) VALUES('s','j','blue','w',1000);`)
 assert.equal((await call('open',{amount:500})).status,200)
 assert.equal((await call('open',{amount:500})).status,409)
 const state=await (await call('state')).json()
 const shift=state.shift.id
 assert.equal(state.items.length,2)
 const sale={shift,reference:'pos-'+crypto.randomUUID(),discount:45,paid:500,method:'cash',
 lines:[{variant:'v',qty:2000,price:100},{variant:'blue',qty:1000,price:250}]}
 const verify=()=>call('verify',{operation:{id:'link',action:'checkout',...sale}})
 assert.equal((await (await verify()).json()).error,'not_recorded')
 const check=(extra={})=>call('checkout',{...sale,...extra})
 assert.equal((await call('checkout',sale,'another')).status,403)
 assert.equal((await check()).status,409)
 assert.equal(balance()[0],5000)
 db.exec("INSERT INTO flow_discount_grants VALUES('s','owner',10)")
 assert.equal((await check({discount:46})).status,409)
 assert.equal((await check({paid:1})).status,400)
 assert.equal((await check({lines:[{variant:'v',qty:1000,price:1}]})).status,409)
 assert.equal((await check()).status,200)
 assert.equal((await verify()).status,200)
 assert.equal((await check()).status,200)
 assert.equal((await check({paid:600})).status,409)
 assert.equal(db.prepare('SELECT count(*) n FROM flow_receipts').get().n,1)
 assert.equal(balance()[0],3000)
 assert.equal((await check({reference:'pos-'+crypto.randomUUID()})).status,409)
 assert.equal(balance()[0],3000)
 const card={reference:'pos-'+crypto.randomUUID(),method:'card',lines:[sale.lines[0]],discount:0,paid:200}
 assert.equal((await check(card)).status,200)
 const closed=await (await call('close',{shift,amount:900})).json()
 assert.equal(closed.expected,905)
 assert.equal(closed.counted-closed.expected,-5)
 assert.equal((await check({...card,reference:'pos-'+crypto.randomUUID()})).status,409)
 assert.equal((await check()).status,200)
 await testReturns(call,sale,card)
 const report=async extra=>(await call('report',extra)).json()
 const day=await report({})
 assert.deepEqual([day.sales,day.refunds,day.net,day.cash],[705,705,0,0])
 assert.equal(day.rows.length,7)
 assert.equal(day.profit,null)
 assert.equal(day.shifts.length,2)
 assert.equal((await report({channel:'web'})).sales,100)
 assert.equal((await report({shift})).cash,405)
 assert.equal((await report({shift:day.shifts.find(s=>!s.closed_at).id})).cash,-405)
 assert.equal((await call('report',{shift:'another'})).status,400)
 assert.equal((await call('report',{id:'another'})).status,403)
 assert.equal((await call('report',{day:'2026-02-30'})).status,400)
 assert.deepEqual((await report({day:'2020-01-01'})).rows,[])
 const previousShift=day.shifts.find(s=>!s.closed_at).id
 assert.equal((await call('close',{shift:previousShift,amount:595})).status,200)
 assert.equal((await call('open',{amount:0})).status,200)
 const openShift=(await (await call('state')).json()).shift.id
 db.exec("UPDATE inventory_items SET on_hand_milli=2000,stock_value_minor=120 WHERE id='i'")
 const costed={...card,shift:openShift,reference:'pos-'+crypto.randomUUID(),lines:[{variant:'v',qty:1000,price:100}],paid:100}
 assert.equal((await check(costed)).status,200)
 const priced=await report({shift:openShift})
 assert.equal(priced.rows.find(x=>x.reference===costed.reference).cost,60)
 assert.equal(priced.profit,40)
 order('unpaid')
 const unpaid=await report({})
 assert.equal(unpaid.net,100)
 assert.ok(unpaid.pending.some(o=>o.id==='unpaid'))
 assert.ok(unpaid.low.some(i=>i.id==='v'&&i.available===0))
 assert.equal((await report({channel:'pos'})).pending.length,0)
 update('unpaid','cancelled')
 console.log('PASS Cairo day, paid web, POS, returns, cash and shift reconciliation')
 console.log('POS: shift, grants, variants, payment, replay and till variance passed')
}
async function testReturns(call,sale,card){
 const ref={channel:'pos',reference:sale.reference}
 const invoice=await (await call('invoice',ref)).json()
 assert.deepEqual(invoice.items.map(x=>x.net),[180,225])
 const first={...ref,shift:undefined,token:'ret-'+crypto.randomUUID(),amount:90,lines:[{line:0,previous:0,qty:1000,restock:1000}]}
 assert.equal((await call('refund',first)).status,409)
 await call('open',{amount:1000})
 const before=balance()[0]
 const verifyRefund=()=>call('verify',{operation:{...first,id:'link',action:'refund'}})
 assert.equal((await (await verifyRefund()).json()).error,'not_recorded')
 assert.equal((await call('refund',{...first,shift:'other'})).status,409)
 assert.equal((await call('refund',first)).status,200)
 assert.equal((await call('refund',first)).status,200)
 assert.equal((await verifyRefund()).status,200)
 assert.equal(balance()[0],before+1000)
 assert.equal((await call('refund',{...first,amount:91})).status,409)
 const rest={...ref,token:'ret-'+crypto.randomUUID(),amount:315,lines:[{line:0,previous:1000,qty:1000,restock:0},{line:1,previous:0,qty:1000,restock:1000}]}
 assert.equal((await call('refund',rest)).status,200)
 assert.equal(balance()[0],before+1000)
 assert.equal((await call('refund',{...first,token:'ret-'+crypto.randomUUID()})).status,409)
 assert.equal((await call('refund',{...ref,reference:card.reference,token:'ret-'+crypto.randomUUID(),amount:200,lines:[{line:0,previous:0,qty:2000,restock:0}]})).status,200)
 assert.equal((await (await call('state')).json()).shift.balance,595)
 const web={channel:'web',reference:'web-test',net:100}
 db.prepare("INSERT INTO orders(id,store_id,customer_name,customer_phone,items_json,total_price) VALUES('web-test','s','buyer','0',?,1)").run(JSON.stringify([{product:{id:'p',name:'Product',price:1},quantity:1}]))
 assert.equal((await call('collect',web)).status,409)
 for(const [from,to] of [['new','preparing'],['preparing','delivered']])assert.equal((await call('progress',{...web,from,to})).status,200)
 for(let i=0;i<2;i++)assert.equal((await call('collect',web)).status,200)
 assert.equal(db.prepare('SELECT count(*) n FROM flow_web_invoices').get().n,1)
 assert.equal((await call('refund',{...web,token:'ret-'+crypto.randomUUID(),amount:100,lines:first.lines})).status,200)
 assert.equal((await (await call('inbox')).json()).orders.filter(o=>o.reference==='web-test').length,1)
 console.log('PASS web invoice, partial/full returns, replay, damaged stock and cash isolation')
}
