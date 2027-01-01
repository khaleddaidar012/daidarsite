// HUB_PLANS_ONLY=1 FLOW_PREVIEW_URL=http://127.0.0.1:... node scripts/test-flow-preview.cjs
const assert = require('node:assert/strict')

module.exports = async function checkPlans(page, site, {hub, eco}) {
  await require('./hub-test-membership.cjs')(hub, eco)
  page.setDefaultTimeout(60000)
  for (const [locale, width] of [['ar', 1366], ['ar', 320], ['en', 390]]) {
    await page.setViewportSize({width, height:850})
    await page.goto(site+'/'+locale+'/hub/subscriptions',{waitUntil:'domcontentloaded',timeout:120000})
    const section = page.locator('[data-plan-comparison]')
    await section.waitFor()
    const cards = section.locator('[data-tier]')
    assert.equal(await cards.count(), 3)
    let previous = []
    for (const [i, count] of [6,12,17].entries()) {
      const card = cards.nth(i)
      assert.equal(await card.locator('strong').textContent(),String(250+100*i))
      await card.locator('summary').press('Enter')
      const apps = card.locator('[data-tier-app]:visible')
      const ids = await apps.evaluateAll(nodes=>nodes.map(n=>n.dataset.tierApp))
      assert.equal(ids.length, count)
      assert.equal(new Set(ids).size, count)
      assert.ok(!ids.includes('d_partners'))
      assert.deepEqual(ids.slice(0,previous.length),previous)
      assert.ok((await apps.allTextContents()).every(name=>name.trim()))
      previous = ids
    }
    assert.equal(await section.locator('a,button,form').count(), 0)
    assert.ok(await section.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
    if (process.env.HUB_SHOTS) {
      await page.setViewportSize({width, height:Math.ceil((await section.boundingBox()).height)+240})
      await section.evaluate(el=>el.scrollIntoView({block:'center'}))
      await section.screenshot({path:process.env.HUB_SHOTS+'/tiers-'+width+'.png'})
    }
  }
  console.log('PASS proposed tiers, cumulative services, hidden partner access, no checkout actions and responsive layouts')
}
