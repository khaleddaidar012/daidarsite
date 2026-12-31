// Run with HUB_METRICS_ONLY=1 in test-flow-preview.cjs after a real checkout,
// web collection, replay, two refunds and a cancellation on disposable D1s.
const assert = require('node:assert/strict')
module.exports = async function seedMetrics({hub,eco,store,api,pos}) {
  const url='hub/metrics?viewer=test&store=s&metric='
  const get=key=>api(url+key)
  await api(url+'sales',null,401,'')
  await api(url+'sales',null,403)
  await require('./hub-test-membership.cjs')(hub,eco)
  await api(url.replace('viewer=test','viewer=other')+'messages',null,403)
  await api(url.replace('store=s','store=other')+'sales&offset=0',null,403)
  await api(url+'orders&offset=-1',null,400)
  await store.prepare("UPDATE users SET role='employee' WHERE id='merchant'").run()
  for(const key of ['sales','sales&offset=0','stock','orders'])await api(url+key,null,403)
  await store.prepare("UPDATE users SET role='merchant' WHERE id='merchant'").run()
  const baseline=await pos('report')
  assert.equal((await get('sales')).value,baseline.net)
  assert.equal(baseline.net,4000)
  assert.equal((await get('orders')).value,0)
  assert.equal((await get('messages')).value,0)
  await store.prepare('UPDATE inventory_variants SET low_stock_milli=3000 WHERE id=\'v\'').run()
  const stock=await get('stock&offset=0')
  assert.equal(stock.rows[0].available,stock.rows[0].threshold)
  assert.equal((await get('stock')).value,(await pos('report')).low.length)
  const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'})
  const day=ms=>fmt.formatToParts(ms).filter(p=>p.type!=='literal').map(p=>p.value).join('')
  let midnight=Math.floor(Date.now()/3600000)*3600000
  while(day(midnight-1)===day(midnight))midnight-=3600000
  const stamp=ms=>new Date(ms).toISOString().slice(0,19).replace('T',' ')
  for(const [id,at,amount] of [['past',midnight-1000,700],['first',midnight,300],['later',midnight+3600000,400]]){
    await store.prepare("INSERT INTO orders(id,store_id,customer_name,customer_phone,items_json,total_price,status,created_at) VALUES(?,'s','Test','0','[]',?,'delivered',?)").bind(id,amount/100,stamp(at)).run()
    await store.prepare("INSERT INTO flow_web_invoices(store_id,reference,actor,lines,net,created_at) VALUES('s',?,'test','[]',?,?)").bind(id,amount,stamp(at)).run()
  }
  const sales=await get('sales'),report=await pos('report')
  assert.equal(report.net,4700)
  assert.equal(sales.value,report.net)
  assert.equal(sales.points.at(-1),report.net)
  assert.equal(sales.count,report.rows.length)
  const entries=(await get('sales&offset=0')).rows
  assert.equal(entries.filter(row=>row.kind==='refund').length,2)
  assert.equal(entries.some(r=>r.id==='past'),false)
  assert.equal(entries.filter(r=>r.id==='first').length,1)
  const addOrder=store.prepare("INSERT INTO orders(id,store_id,customer_name,customer_phone,items_json,total_price,status) VALUES(?,'s','Test','0','[]',20,'new')")
  await store.batch(Array.from({length:21},(_,i)=>addOrder.bind('new-'+i)))
  assert.equal((await get('orders')).value,21)
  assert.equal((await get('orders&offset=20')).rows.length,1)
  for(const [id,owner,channel,n] of [['a','test','store_chat',3],['b','test','store_chat',0],['c','other','store_chat',5],['d','test','email',6]]){
    await hub.prepare('INSERT INTO inbox_threads(id,owner_id,channel,unread_count,last_message_at,created_at,updated_at) VALUES(?,?,?,?,1,1,1)').bind(id,owner,channel,n).run()
  }
  assert.equal((await get('messages')).value,(await api('inbox/threads?channel=store_chat')).summary.unread)
  assert.deepEqual((await get('messages&offset=0')).rows.map(r=>r.id),['a'])
  // Check genuine no-sales / no data without removing any invoices, then restore the branch.
  const link=await hub.prepare("SELECT * FROM flow_connections WHERE store_id='s' AND closed_at IS NULL").first()
  await hub.prepare("UPDATE flow_connections SET closed_at=1 WHERE id=?").bind(link.id).run()
  assert.deepEqual(await get('sales'),{setup:true})
  await store.prepare("INSERT INTO inventory_warehouses(store_id,id,name,is_default) VALUES('s','other','Second',0)").run()
  await hub.prepare("INSERT INTO flow_connections(id,user_id,store_id,branch,warehouse_id,created_at) VALUES('empty',?,'s','Empty','other',1)").bind(link.user_id).run()
  const empty=await get('sales')
  assert.equal(empty.count,0)
  assert.deepEqual(empty.points,[])
  await hub.prepare("UPDATE flow_connections SET closed_at=2 WHERE id='empty'").run()
  await hub.prepare("UPDATE flow_connections SET closed_at=NULL WHERE id=?").bind(link.id).run()
  console.log('PASS membership, owner, store, day boundary, recorded sales vs Flow, refunds, cancellations, stock at threshold, pagination and inbox')
}

module.exports.browser=async function checkCards(page,site,{store,hub}){
  page.setDefaultTimeout(50000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>localStorage.setItem('daidar-theme',location.pathname.startsWith('/en/')?'dark':'light'))
  const section=page.locator('[data-overview]')
  const card=key=>section.locator('[data-metric='+key+']')
  const ready=key=>section.locator('[data-metric='+key+'][data-phase=ready]').waitFor()
  const dialog=page.locator('dialog[open]')
  const keys=['sales','orders','stock','messages']
  const open=async(lang,width)=>{
    await page.setViewportSize({width,height:900})
    await page.goto(site+'/'+lang+'/hub',{waitUntil:'domcontentloaded',timeout:120000})
    await ready('orders')
    await page.evaluate(()=>document.fonts.ready)
  }
  const shot=async name=>{
    if(process.env.HUB_SHOTS)await page.screenshot({path:process.env.HUB_SHOTS+'/metrics-'+name+'.png'})
  }
  let release
  const blocked=new Promise(resolve=>release=resolve)
  await page.route('**/api/hub/metrics?*',async r=>{
    const key=new URL(r.request().url()).searchParams.get('metric')
    if(key==='stock')await blocked
    if(key==='messages')return r.fulfill({status:503,json:{error:'test'}})
    return r.fallback()
  })
  await open('ar',1366)
  await ready('sales')
  assert.equal(await card('stock').getAttribute('data-phase'),'loading')
  await section.locator('[data-phase=failed]').waitFor()
  assert.equal(await card('messages').getAttribute('data-value'),null)
  release()
  await ready('stock')
  await page.unroute('**/api/hub/metrics?*')
  await card('messages').locator('button').click()
  await ready('messages')
  console.log('PASS isolated loading, failure without fake zero, independent retry')
  for(const [lang,width] of [['ar',1366],['en',390],['ar',320],['ar',390],['en',1366]]){
    if(lang!=='ar'||width!==1366)await open(lang,width)
    await Promise.all(keys.map(ready))
    assert.deepEqual(await Promise.all(keys.map(k=>card(k).getAttribute('data-value'))),['4700','21','1','3'])
    assert.equal(await section.locator('[data-trend]').count(),1)
    assert.ok(await section.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    for(const key of keys)assert.ok(await card(key).evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    if(width>=390)await shot(lang+'-'+width)
    for(const [i,key] of keys.entries()){
      if(width<600&&i===2)await section.locator('button[aria-pressed]').last().tap()
      if(width<600)await card(key).tap()
      else await card(key).press('Enter')
      const rows=dialog.locator('[data-records='+key+'] li')
      await rows.first().waitFor()
      assert.equal(await rows.count(),[6,20,1,1][i])
      assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      if(key==='orders'&&width===1366){
        await dialog.getByRole('button',{name:/^(Next|التالي)$/}).click()
        await rows.first().waitFor()
        assert.equal(await rows.count(),1)
      }
      if(key==='sales'&&lang==='ar'&&width===1366)await shot('sales')
      await page.keyboard.press('Escape')
      await dialog.waitFor({state:'detached'})
    }
    console.log('PASS metric cards and filtered records',lang,width)
  }
  await hub.prepare("UPDATE inbox_threads SET unread_count=0 WHERE owner_id='test'").run()
  await store.prepare("UPDATE users SET role='employee' WHERE id='merchant'").run()
  await section.getByRole('button',{name:'Refresh'}).click()
  await section.locator('[data-metric=messages][data-value="0"]').waitFor()
  await card('sales').waitFor({state:'detached'})
  assert.equal(await section.locator('[data-trend]').count(),0)
  await card('messages').click()
  await dialog.getByText('No matching records right now.').waitFor()
  assert.deepEqual(errors,[])
  console.log('PASS empty ledger and financial redaction')
}
