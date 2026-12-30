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
    commerce: ['d_store','d_flow','d_ship','d_pay'],
    operations: ['d_crm','d_booking','d_inbox'],
    growth: ['d_marketing','d_social','d_ads','d_analytics'],
    tools: ['d_tools','d_academy','d_ai','d_community'],
  }
  const fits = el => el.scrollWidth <= el.clientWidth + 1
  for(const [lang,width] of [['ar',1366],['en',390],['ar',390],['en',1366],['ar',320]]){
    const mobile = width < 600
    await page.setViewportSize({width,height:width===320?568:850})
    const home = site+'/'+lang+'/hub'
    await page.goto(home,{waitUntil:'domcontentloaded',timeout:90000})
    await title('commerce').waitFor()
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
      assert.equal(await modal.locator('[role=img]').count(),expected.length)
      assert.ok(await modal.evaluate(fits))
      if(key==='commerce'){
        await shot('folder-open')
        assert.ok(await modal.locator('[data-folder-app=d_store] [data-on=true]').count())
        await page.keyboard.press('Control+k')
        await page.keyboard.press('Tab')
        assert.ok(await modal.locator('a:focus').count())
        await page.keyboard.press('Escape')
      }else if(key==='operations')await page.mouse.click(2,2)
      else if(mobile)await modal.getByRole('button').tap()
      else await modal.getByRole('button').click()
      await modal.waitFor({state:'detached'})
      assert.equal(await button.evaluate(el=>el===document.activeElement),true)
      assert.notEqual(await main.evaluate(el=>getComputedStyle(el).overflowY),'hidden')
    }
    console.log('PASS folders, counts, keyboard, focus and dismiss',lang,width)
    if(lang!=='ar' || width===320)continue
    for(const key of ['d_store','d_flow']){
      const expanded = (key==='d_store')!==mobile
      if(expanded)await title('commerce').click()
      const destination = (expanded?modal:page.locator('[data-folder=commerce]')).locator('[data-folder-app='+key+']')
      if(mobile)await destination.tap()
      else await destination.click()
      await page.waitForURL(home+(key==='d_store'?'/dashboard?workspace=store':'/systems'))
      if(key==='d_store')await main.getByText('إجمالي الطلبات',{exact:true}).first().waitFor()
      else await page.getByRole('heading',{name:'نقطة البيع',exact:true}).waitFor()
      console.log('PASS direct launch',key,width)
      await page.goBack()
      await title('commerce').waitFor()
      assert.equal(await modal.count(),0)
    }
  }
  await api('partners/journey')
  for(const approved of [true,false]){
    await hub.prepare("UPDATE partners SET status='active',approval_status=? WHERE global_user_id='test'").bind(approved?'approved':'pending_verification').run()
    await page.goto(site+'/ar/hub',{waitUntil:'domcontentloaded'})
    await title('tools').waitFor()
    assert.equal(await title('tools').locator('bdi').innerText(),approved?'5':'4')
    await title('tools').tap()
    await modal.waitFor()
    assert.equal((await keys(modal)).includes('d_partners'),approved)
  }
  assert.deepEqual(errors,[])
  console.log('PASS approved and pending partner visibility')
}
