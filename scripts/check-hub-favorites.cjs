// HUB_FAVORITES_ONLY=1 FLOW_PREVIEW_URL=... node scripts/test-flow-preview.cjs
// Same local D1 databases, independent browser storage and authenticated sessions.
const assert = require('node:assert/strict')
const {createHash,randomUUID} = require('node:crypto')

module.exports = async function checkFavorites(isolatedPage,site,{hub,eco,api}) {
  await require('./hub-test-membership.cjs')(hub,eco)
  const base='hub/preferences?viewer=test&workspace='
  const store=base+'store:s', personal=base+'personal'
  const initial=['d_store','d_flow','d_analytics','d_crm']
  assert.deepEqual((await api(store)).favorites,initial)
  const eligible = (await api(store)).eligible
  assert.ok(eligible.includes('cashier') && eligible.includes('inventory'))
  await api(personal,{revision:0,favorites:['cashier']},403)
  await api(store,null,401,'')
  await api(base+'store:other',null,403)
  await api(store,{revision:0,favorites:['d_tools','d_tools']},400)
  await api(store,{revision:0,favorites:['d_partners']},403)
  await api(store,{revision:0,favorites:['unknown']},403)
  await api(personal,{revision:0,favorites:[]})
  assert.deepEqual((await api(personal)).favorites,[])
  assert.deepEqual((await api(store)).favorites,initial)
  const first=await api(store,{revision:0,favorites:initial})
  assert.equal(first.revision,1)
  await api(store,{revision:0,favorites:[]},409)
  await hub.prepare("UPDATE hub_workspace_preferences SET settings=json_set(settings,'$.layout','keep') WHERE workspace='store:s'").run()
  const expires=Date.now()+3600000
  async function makeSession(user){
    const key=randomUUID()+randomUUID(), family=randomUUID()
    await eco.prepare('INSERT INTO ec_families VALUES(?,?,0,?)').bind(family,user,expires).run()
    await eco.prepare('INSERT INTO ec_sessions VALUES(?,?,?)').bind(createHash('sha256').update(key).digest('hex'),family,expires).run()
    return key
  }
  await eco.prepare("INSERT INTO ec_users VALUES('second','second@example.test','Second Test',1,1)").run()
  const second=await makeSession('second')
  await api(store,null,403,second)
  await api('hub/preferences?viewer=second&workspace=store:s',{revision:1,favorites:[]},403,second)
  const other='hub/preferences?viewer=second&workspace=personal'
  await api(other,{revision:0,favorites:['d_tools']},200,second)
  assert.deepEqual((await api(personal)).favorites,[])
  console.log('PASS scopes, session, permissions, duplicate and stale write protection')
  const errors=[]
  async function open(lang,width,session){
    const page=await isolatedPage(session)
    page.setDefaultTimeout(45000)
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>localStorage.setItem('daidar-theme',location.pathname.startsWith('/en/')?'dark':'light'))
    await page.setViewportSize({width,height:860})
    await page.goto(site+'/'+lang+'/hub',{waitUntil:'domcontentloaded',timeout:100000})
    await page.locator('[data-favorites][data-ready=true]').waitFor()
    await page.evaluate(()=>document.fonts.ready)
    return page
  }
  const item=(p,id)=>p.locator('[data-favorite-id='+id+']')
  const order=p=>p.locator('[data-favorite-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.favoriteId))
  async function verify(p,ids){
    await p.locator('[data-favorites][aria-busy=false]').waitFor()
    assert.deepEqual(await order(p),ids)
    assert.ok(await p.locator('[data-favorites]').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    const top=await p.locator('[data-group=favorites] a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')))
    assert.deepEqual(top,await Promise.all(ids.slice(0,4).map(id=>item(p,id).locator('a').getAttribute('href'))))
  }
  async function save(page,action,status=200){
    const response=page.waitForResponse(r=>r.url().includes('/api/hub/preferences?') && r.request().method()==='POST')
    await action()
    assert.equal((await response).status(),status)
    await page.locator('[data-favorites][aria-busy=false]').waitFor()
  }
  async function shot(p,name){
    if(process.env.HUB_SHOTS)await p.screenshot({path:process.env.HUB_SHOTS+'/pins-'+name+'.png'})
  }
  const page=await open('ar',1366)
  await verify(page,initial)
  await page.locator('[data-add-favorite]').click()
  await save(page,()=>page.locator('[data-choice=d_tools]').click())
  await page.keyboard.press('Escape')
  await page.locator('[data-folder=growth] button').click()
  await save(page,()=>page.locator('[data-pin=d_social]').click())
  await page.keyboard.press('Escape')
  await page.getByRole('button',{name:'التطبيقات',exact:true}).click()
  const social=page.locator('[data-pin=d_social]')
  assert.equal(await social.getAttribute('aria-pressed'),'true')
  await save(page,()=>social.click())
  await save(page,()=>page.locator('[data-pin=d_marketing]').click())
  await page.getByRole('button',{name:'المجموعات',exact:true}).click()
  const six=[...initial,'d_tools','d_marketing']
  await verify(page,six)
  await page.locator('[data-daidar-main]').evaluate(el=>el.scrollTo(0,0))
  await shot(page,'desktop')
  const edit=page.locator('[data-favorites] button[aria-pressed]')
  await edit.click()
  await save(page,()=>item(page,'d_marketing').locator('[data-grip]').dragTo(item(page,'d_store')))
  const moved=['d_marketing',...initial,'d_tools']
  await verify(page,moved)
  await save(page,()=>item(page,'d_marketing').locator('[data-move=later]').press('Enter'))
  const ordered=['d_store','d_marketing',...initial.slice(1),'d_tools']
  await verify(page,ordered)
  await edit.click()
  await item(page,'d_store').locator('a').click()
  await page.getByText('إجمالي الطلبات',{exact:true}).first().waitFor()
  await page.goBack()
  await verify(page,ordered)
  assert.equal((await hub.prepare("SELECT json_extract(settings,'$.layout') AS kept FROM hub_workspace_preferences WHERE workspace='store:s'").first()).kept,'keep')
  console.log('PASS picker, folder, directory, drag, keyboard, sidebar, layout preservation and launch')
  const fail=r=>r.request().method()==='POST'?r.fulfill({status:503,json:{error:'test'}}):r.fallback()
  await page.route('**/api/hub/preferences?*',fail)
  await edit.click()
  await save(page,()=>item(page,'d_store').locator('button').first().click(),503)
  await page.locator('[data-favorites] [role=alert]').waitFor()
  await verify(page,ordered)
  await page.unroute('**/api/hub/preferences?*',fail)
  const version=await api(store)
  await api(store,{revision:version.revision,favorites:six})
  await save(page,()=>item(page,'d_store').locator('button').first().click(),409)
  await verify(page,six)
  await page.close()
  console.log('PASS rollback and concurrent edit recovery')
  const mobile=await open('en',390,await makeSession('test'))
  await verify(mobile,six)
  await shot(mobile,'mobile-dark')
  await mobile.locator('[data-favorites] button[aria-pressed]').tap()
  await save(mobile,()=>item(mobile,'d_flow').locator('[data-move=earlier]').tap())
  const newOrder=['d_flow','d_store',...six.slice(2)]
  await verify(mobile,newOrder)
  await mobile.setViewportSize({width:320,height:700})
  await verify(mobile,newOrder)
  await mobile.close()
  const again=await open('ar',390,await makeSession('test'))
  await verify(again,newOrder)
  await shot(again,'mobile')
  await again.close()
  await api('partners/journey')
  await hub.prepare("UPDATE partners SET status='active',approval_status='approved' WHERE global_user_id='test'").run()
  await api(store,{revision:(await api(store)).revision,favorites:['d_partners','d_tools']})
  const partner=await open('ar',1366)
  await verify(partner,['d_partners','d_tools'])
  await hub.prepare("UPDATE partners SET status='suspended' WHERE global_user_id='test'").run()
  await partner.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await item(partner,'d_partners').waitFor({state:'detached'})
  await verify(partner,['d_tools'])
  await api(store,{revision:(await api(store)).revision,favorites:['d_partners']},403)
  assert.deepEqual(errors,[])
  console.log('PASS new device, new session, mobile controls, and revoked favorite')
}
