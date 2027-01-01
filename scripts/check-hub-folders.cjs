// HUB_FOLDERS_ONLY=1 FLOW_PREVIEW_URL=... node scripts/test-flow-preview.cjs
// All API calls are served by the parent test's disposable local databases.
const assert = require('node:assert/strict')

module.exports = async function checkFolders(page, site, {hub,eco,api}) {
  page.setDefaultTimeout(45000)
  await api('hub/flow-connections',{action:'connect',store:'s',warehouse:'w',branch:'Main'})
  await require('./hub-test-membership.cjs')(hub,eco)
  const errors = []
  page.on('pageerror',e => errors.push(e.message))
  await page.addInitScript(()=>localStorage.setItem('daidar-theme',location.pathname.startsWith('/en/')?'dark':'light'))
  const main = page.locator('[data-daidar-main]')
  const modal = page.locator('dialog[open]')
  const title = key => page.locator('[data-folder="'+key+'"] button')
  const apps = root => root.locator('[data-folder-app]')
  const keys = root => apps(root).evaluateAll(els => els.map(el => el.dataset.folderApp))
  const groups = {
    commerce: ['d_store','d_flow','inventory','cashier','d_ship','d_pay'],
    operations: ['d_crm','d_booking','d_inbox'],
    growth: ['d_marketing','d_social','d_ads','d_analytics'],
    tools: ['d_tools','d_academy','d_ai','d_community'],
  }
  const directory = page.locator('[aria-labelledby=hub-folders-title]')
  const card = key => directory.locator('[data-directory-app="'+key+'"]')
  const entries = directory.locator('[data-directory-app]')
  const appsView = directory.getByRole('button',{name:/^(التطبيقات|Apps)$/})
  const groupsView = directory.getByRole('button',{name:/^(المجموعات|Groups)$/})
  async function verify(expected){
    const actual = await entries.evaluateAll(els=>els.map(el=>el.dataset.directoryApp))
    assert.deepEqual(actual,expected)
    assert.equal(await directory.locator('[role=status]').innerText(),String(expected.length))
    assert.equal(await page.locator('[data-folder]').count(),0)
    assert.equal(await page.locator('[data-included-service]').count(),0)
    assert.ok(await directory.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  }
  const all = Object.values(groups).flat()
  const fits = el => el.scrollWidth <= el.clientWidth + 1
  for(const [lang,width] of [['ar',1366],['en',390],['ar',390],['en',1366],['ar',320]]){
    const mobile = width < 600
    await page.setViewportSize({width,height:width===320?568:850})
    const home = site+'/'+lang+'/hub'
    await page.goto(home,{waitUntil:'domcontentloaded',timeout:90000})
    await title('commerce').waitFor()
    await page.locator('[data-favorites][data-ready=true]').waitFor()
    await page.evaluate(()=>document.fonts.ready)
    assert.equal(await page.locator('[data-folder]').count(),4)
    assert.ok(await main.evaluate(fits))
    const shot = async name => {
      if(process.env.HUB_SHOTS)await page.screenshot({path:process.env.HUB_SHOTS+'/'+name+'-'+lang+'-'+width+'.png'})
    }
    await shot('folders')
    for(const [key,expected] of Object.entries(groups)){
      const button = title(key)
      assert.equal(await button.locator('bdi').innerText(),String(expected.length))
      assert.deepEqual(await keys(page.locator('[data-folder="'+key+'"]')),expected)
      if(mobile)await button.tap()
      else await button.press('Enter')
      await modal.waitFor()
      assert.equal(await main.evaluate(el=>getComputedStyle(el).overflowY),'hidden')
      assert.deepEqual(await keys(modal),expected)
      assert.equal(await modal.locator('[data-pin]').count(),expected.length)
      assert.ok(await modal.evaluate(fits))
      if(key==='commerce'){
        await shot('folder-open')
        assert.ok(await modal.locator('[data-pin=d_store][aria-pressed=true]').count())
        await page.keyboard.press('Control+k')
        await page.keyboard.press('Tab')
        assert.ok(await modal.locator('a:focus').count())
        await page.keyboard.press('Escape')
      }else if(key==='operations')await page.mouse.click(2,2)
      else if(mobile)await modal.getByRole('button',{name:/^(إغلاق المجلد|Close folder)$/}).tap()
      else await modal.getByRole('button',{name:/^(إغلاق المجلد|Close folder)$/}).click()
      await modal.waitFor({state:'detached'})
      assert.equal(await button.evaluate(el=>el===document.activeElement),true)
      assert.notEqual(await main.evaluate(el=>getComputedStyle(el).overflowY),'hidden')
    }
    console.log('PASS folders, counts, keyboard, focus and dismiss',lang,width)
    if(mobile)await appsView.tap()
    else await appsView.press('Enter')
    await verify(all)
    await directory.evaluate(el=>el.scrollIntoView({block:'start'}))
    await shot('directory')
    for(const [key,expected] of Object.entries(groups)){
      const control=directory.locator('[data-filter='+key+']')
      if(mobile)await control.tap()
      else await control.click()
      await verify(expected)
      assert.equal(await control.getAttribute('aria-pressed'),'true')
    }
    await directory.getByRole('button',{name:/^(الكل|All)/}).click()
    await verify(all)
    assert.equal(await directory.locator('a[href*="subscriptions"]').count(),0)
    assert.match(await card('d_booking').locator('a').getAttribute('href'),/tab=booking/)
    assert.match(await card('d_crm').locator('a').getAttribute('href'),/tab=crm/)
    assert.equal(await card('d_social').getAttribute('data-state'),'external')
    if(lang==='ar' && width===1366){
      await directory.locator('[data-filter=growth]').click()
      await card('d_social').locator('a').first().click()
      await page.locator('[data-social-start]').waitFor()
      await page.goBack()
      await card('d_social').waitFor()
      await verify(groups.growth)
      await card('d_social').locator('a').last().click()
      await page.locator('#connections').waitFor()
      await page.goBack()
      await card('d_social').waitFor()
    }
    await groupsView.click()
    await title('commerce').waitFor()
    assert.equal(await entries.count(),0)
    console.log('PASS directory, filters, states, layout and view switch',lang,width)
    if(lang!=='ar' || width===320)continue
    for(const key of ['d_store','d_flow','inventory','cashier']){
      const expanded = (key==='d_store')!==mobile
      if(expanded)await title('commerce').click()
      const destination = (expanded?modal:page.locator('[data-folder=commerce]')).locator('[data-folder-app='+key+']')
      if(mobile)await destination.tap()
      else await destination.click()
      await page.waitForURL(home+(key==='d_store'?'/dashboard?workspace=store':key==='cashier'?'/systems?tab=pos':key==='inventory'?'/systems?tab=inventory&from=store':'/systems'))
      if(key==='d_store')await main.getByText('إجمالي الطلبات',{exact:true}).first().waitFor()
      else if(key==='cashier')await page.locator('[data-flow-screen=pos] h1').filter({hasText:'نقطة البيع'}).waitFor()
      else if(key==='inventory')await page.locator('[data-flow-screen=inventory] h1').filter({hasText:'إدارة المخزون'}).waitFor()
      else await page.locator('[data-flow-screen=overview] h1').filter({hasText:'الحسابات'}).waitFor()
      console.log('PASS direct launch',key,width)
      await page.goBack()
      await title('commerce').waitFor()
      assert.equal(await modal.count(),0)
    }
  }
  await api('partners/journey')
  for(const status of ['approved','pending_verification','suspended']){
    const approved=status==='approved'
    await hub.prepare("UPDATE partners SET status=?,approval_status=? WHERE global_user_id='test'").bind(status==='suspended'?'suspended':'active',status==='pending_verification'?status:'approved').run()
    const decision=await api('ecosystem/services/d_partners/access',null,approved?200:403)
    assert.equal(decision.visible,approved)
    assert.equal(JSON.stringify(await api('ecosystem/catalog')).includes('d_partners'),approved)
    await page.goto(site+'/ar/hub',{waitUntil:'domcontentloaded'})
    await title('tools').waitFor()
    assert.equal(await title('tools').locator('bdi').innerText(),approved?'5':'4')
    await title('tools').tap()
    await modal.waitFor()
    assert.equal((await keys(modal)).includes('d_partners'),approved)
    await page.keyboard.press('Escape')
    await appsView.tap()
    await verify(approved?[...all,'d_partners']:all)
    assert.equal(await page.locator('a[href*="/hub/partners"]').count()>0,approved)
    await page.setViewportSize({width:1366,height:850})
    await page.locator('header input[type=search]').fill('Partners')
    assert.equal(await page.locator('header a[href*="/hub/partners"]').count()>0,approved)
    await page.keyboard.press('Escape')
  }
  await eco.prepare("DELETE FROM ec_links WHERE system='store' AND user_id='test'").run()
  async function reloadApps(){
    await page.goto(site+'/ar/hub',{waitUntil:'domcontentloaded'})
    await appsView.click()
    await entries.first().waitFor()
  }
  await reloadApps()
  assert.equal(await card('d_crm').getAttribute('data-state'),'open')
  assert.equal(await card('d_booking').getAttribute('data-state'),'setup')
  assert.equal(await card('d_ship').getAttribute('data-state'),'setup')
  assert.equal(await card('d_store').getAttribute('data-state'),'setup')
  assert.equal(await card('inventory').count(),0)
  assert.equal(await card('cashier').count(),0)
  assert.equal(await directory.locator('a[href*="subscriptions"]').count(),0)
  const loaded = ['contacts','followups','deals'].map(key=>page.waitForResponse(res=>
    new URL(res.url()).pathname==='/api/ecosystem/stores/workspace/crm/'+key))
  await card('d_crm').locator('a').click()
  await page.locator('[data-access-state=workspace-crm]').waitFor()
  for(const res of await Promise.all(loaded))assert.ok(res.ok(),res.url()+' '+res.status())
  await page.goBack()
  await card('d_crm').waitFor()
  await hub.prepare("UPDATE hub_subscriptions SET expires_at=2 WHERE id='grant-test'").run()
  await eco.prepare("UPDATE ec_entitlements SET expires_at=2 WHERE system='d_hub'").run()
  await reloadApps()
  assert.equal(await card('d_social').getAttribute('data-state'),'renew')
  assert.equal(await card('d_tools').getAttribute('data-state'),'open')
  await card('d_social').locator('a').click()
  await page.waitForURL(site+'/ar/hub/subscriptions')
  await eco.prepare("DELETE FROM ec_entitlements WHERE system='d_hub'").run()
  await hub.prepare("DELETE FROM hub_subscriptions WHERE id='grant-test'").run()
  await reloadApps()
  assert.equal(await card('d_social').getAttribute('data-state'),'subscribe')
  console.log('PASS standalone CRM, setup, expired and unsubscribed accounts')
  assert.deepEqual(errors,[])
  console.log('PASS approved, pending and suspended partner visibility')
}
