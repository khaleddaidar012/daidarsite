// HUB_WELCOME_ONLY=1 FLOW_PREVIEW_URL=... node scripts/test-flow-preview.cjs
// The parent test intercepts all APIs and supplies disposable D1 databases.
const assert = require('node:assert/strict')

module.exports = async function checkWelcome(page, site, {hub,eco,store,api}) {
  page.setDefaultTimeout(45000)
  const owner = (await hub.prepare('SELECT id FROM hub_users').first()).id
  const now = Date.now(), end = now + 30 * 86400000
  const snapshot = JSON.stringify({productId:'daidar-flow',product:'D_hub',period:'monthly',plan:'d_hub',paymentMode:'complimentary',total:0})
  await hub.prepare("INSERT INTO hub_orders(id,order_number,user_id,snapshot,status,created_at,updated_at) VALUES('grant-test','TEST-1',?,?,'approved',1,1)").bind(owner,snapshot).run()
  await hub.prepare("INSERT INTO hub_subscriptions(id,user_id,source_order_id,product_id,snapshot,status,starts_at,expires_at,created_at) VALUES('grant-test',?,'grant-test','daidar-flow',?,'active',1,?,1)").bind(owner,snapshot,end).run()
  await eco.prepare("INSERT INTO ec_entitlements(system,resource_id,user_id,status,starts_at,expires_at,plan,updated_at) VALUES('d_hub','grant-test','test','active',1,?,'D_hub',1)").bind(end).run()
  // Old plan history must not prompt the holder of the current plan to renew.
  await hub.prepare("INSERT INTO hub_orders(id,order_number,user_id,snapshot,status,created_at,updated_at) VALUES('old','TEST-0',?,?,'approved',0,0)").bind(owner,snapshot).run()
  await hub.prepare("INSERT INTO hub_subscriptions(id,user_id,source_order_id,product_id,snapshot,status,starts_at,expires_at,created_at) VALUES('old',?,'old','daidar-flow',?,'expired',1,2,0)").bind(owner,snapshot).run()
  const customer = await api('ecosystem/customer')
  assert.deepEqual(customer.hubOffer,{monthlyPrice:450,currency:'EGP'})
  assert.equal((await api('hub/membership')).active,true)
  const banner = page.locator('[data-hub-welcome]')
  const errors=[],payments=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',req=>{if(req.method()==='POST' && req.url().includes('/api/hub/membership'))payments.push(req.url())})
  await page.addInitScript(()=>localStorage.setItem('daidar-theme',location.pathname.startsWith('/en/')?'dark':'light'))
  async function show(lang,expected,width) {
    await page.setViewportSize({width,height:850})
    const home=site+'/'+lang+'/hub'
    await page.goto(home,{waitUntil:'domcontentloaded',timeout:90000})
    await banner.waitFor()
    await page.evaluate(()=>document.fonts.ready)
    const copy=await banner.innerText()
    assert.equal(await banner.getAttribute('data-hub-welcome'),expected,copy)
    assert.doesNotMatch(copy,/NaN|Invalid Date|undefined|null/)
    assert.ok(await banner.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().right<=innerWidth+1))
    if(process.env.HUB_SHOTS)await banner.screenshot({path:process.env.HUB_SHOTS+'/welcome-'+lang+'-'+expected+'-'+width+'.png'})
    console.log('PASS',lang,expected,width)
    return copy
  }
  for(const [lang,width] of [['ar',1366],['en',390],['ar',390],['en',1366]]){
    const copy=await show(lang,'active',width)
    assert.match(copy,/Flow/)
    assert.match(copy,/Preview/)
    assert.match(copy,/450/)
    assert.match(copy,lang==='ar'?/جنيه شهريًا/:/EGP/)
    assert.match(copy,lang==='ar'?/تجديد يدوي/:/Manual renewal/)
    assert.equal(await banner.locator('time').last().getAttribute('datetime'),new Date(end).toISOString())
    assert.equal(await page.getByText(/^(تجديد الاشتراك|Renew Plan)$/).count(),0)
    const response=page.waitForResponse(r=>r.url().includes('/api/hub/membership'))
    await banner.getByRole('link').click()
    await page.waitForURL(site+'/'+lang+'/hub/subscriptions')
    assert.ok((await response).ok())
    await page.getByRole('heading',{name:lang==='ar'?'الاشتراكات والطلبات':'Subscriptions & Requests',exact:true}).first().waitFor()
    await page.getByText(lang==='ar'?'فتح خدماتي':'Open my services',{exact:true}).first().waitFor()
    assert.equal(await page.getByText(/^(تجديد الاشتراك|Renew Plan)$/).count(),0)
    assert.equal(await page.getByRole('button',{name:/Kashier|متابعة الدفع|Resume payment/}).count(),0)
  }
  await hub.prepare("UPDATE hub_subscriptions SET status='suspended' WHERE id='grant-test'").run()
  await show('en','inactive',768)
  await hub.prepare("UPDATE hub_subscriptions SET status='active', expires_at=2 WHERE id='grant-test'").run()
  await eco.prepare("UPDATE ec_entitlements SET expires_at=2 WHERE system='d_hub'").run()
  await show('ar','expired',1366)
  await eco.prepare("DELETE FROM ec_entitlements WHERE system='d_hub'").run()
  await store.prepare("UPDATE subscriptions SET status='trial',start_date=?,end_date=? WHERE id='sub'").bind(new Date(now-1000).toISOString(),new Date(end).toISOString()).run()
  assert.match(await show('ar','storeTrial',320),/تجربة المتجر فقط/)
  const partial={...customer,services:[],user:{...customer.user,name:' '},entitlements:[],hubOffer:{currency:'USD',monthlyPrice:29}}
  await page.route('**/api/ecosystem/customer',r=>r.fulfill({json:partial}))
  assert.match(await show('en','none',390),/29\s+USD/)
  delete partial.entitlements
  delete partial.hubOffer
  const copy=await show('ar','unknown',320)
  assert.match(copy,/السعر غير متاح/)
  assert.match(copy,/أهلًا بيك في دعيدر هب/)
  assert.doesNotMatch(copy,/450/)
  assert.deepEqual(payments,[])
  assert.deepEqual(errors,[])
  console.log('PASS billing navigation, manual grant, trial isolation, missing data, zero payment requests')
}
