const assert = require('node:assert/strict')
module.exports = async function ({ page, main, check, pos }) {
  const before = (await pos('state')).items
  const button = (name) =>
    main.getByRole('button', { name, exact: typeof name === 'string' })
  const labels = main.getByRole('link', { name: 'ملصقات الباركود' })
  await labels.click()
  const print = button('طباعة الملصقات')
  await print.waitFor()
  assert.equal(await print.isDisabled(), true)
  await button(/قميص قطن.*أبيض/)
    .first()
    .click()
  await button(/زيادة قميص قطن.*أبيض/).click()
  const search = main.getByRole('searchbox', { name: 'بحث الأصناف' })
  await search.fill('AZ-070')
  await search.press('Enter')
  await main.getByText('عدد الملصقات 3', { exact: true }).first().waitFor()
  const svg = main.locator('[data-label-preview] svg')
  await svg.getByText('AZ-070').waitFor()
  await svg.getByText(/149.95/).waitFor()
  await check('labels-phone', 390)
  await check('labels-small', 320)
  await button('معاينة وطباعة').click()
  await main.getByLabel('مقاس الملصق', { exact: true }).selectOption('-1')
  await main.getByLabel('العرض', { exact: true }).fill('24')
  assert.ok(await print.isDisabled())
  await main.getByLabel('العرض', { exact: true }).fill('25')
  await main
    .getByText(/اختار ملصق أعرض/)
    .first()
    .waitFor()
  assert.ok(await print.isDisabled())
  await main.getByLabel('العرض', { exact: true }).fill('50')
  await main.getByLabel('السعر', { exact: true }).uncheck()
  assert.equal(await svg.getByText(/149.95/).count(), 0)
  await main.getByLabel('السعر', { exact: true }).check()
  await print.scrollIntoViewIfNeeded()
  await check('labels-preview', 320)
  await main.getByLabel('مقاس الملصق', { exact: true }).selectOption('2')
  await page.setViewportSize({ width: 1366, height: 930 })
  await main
    .getByRole('heading', { name: 'ملصقات الباركود' })
    .evaluate((e) => e.scrollIntoView({ block: 'start' }))
  await check('labels-desktop', 1366)
  // Capture the document submitted to the browser without spooling to a real printer.
  await page.evaluate(() => {
    const proto = HTMLIFrameElement.prototype
    const original = Object.getOwnPropertyDescriptor(proto, 'contentWindow')
    Object.defineProperty(proto, 'contentWindow', {
      ...original,
      get() {
        const w = original.get.call(this)
        if (w && this.title.includes('Barcode labels')) {
          w.print = () => {
            window.labelJob = w.document.documentElement.outerHTML
          }
        }
        return w
      },
    })
  })
  const job = async (name, pages, count) => {
    await page.evaluate(() => (window.labelJob = null))
    await print.click()
    const html = await page.evaluate(() => window.labelJob)
    assert.ok(html, 'print dialog received the label document')
    const output = await page.context().browser().newPage()
    try {
      await output.setContent(html)
      assert.equal(await output.locator('section').count(), pages)
      assert.equal(await output.locator('svg').count(), count)
      const codes = await output
        .locator('svg')
        .evaluateAll((nodes) =>
          nodes.map((e) => e.querySelectorAll('text')[2].textContent),
        )
      assert.equal(codes.filter((x) => x === '0006').length, count - 1)
      assert.equal(codes.filter((x) => x === 'AZ-070').length, 1)
      await output.pdf({
        path: process.env.HUB_SHOTS + '/labels-' + name + '.pdf',
        preferCSSPageSize: true,
        printBackground: true,
      })
    } finally {
      await output.close()
    }
  }
  await job('roll', 3, 3)
  await main.getByLabel(/عدد نسخ قميص قطن.*أبيض/).fill('500')
  assert.equal(await print.isDisabled(), true)
  await main.getByLabel(/عدد نسخ قميص قطن.*أبيض/).fill('2')
  await button('ورق A4').click()
  await main.getByLabel(/عدد نسخ قميص قطن.*أبيض/).fill('27')
  await job('sheet', 2, 28)
  await button('مسح التحديد').click()
  await button(/Tee.*Large/).click()
  await svg.getByText(/35.50/).waitFor()
  await main.getByRole('link', { name: 'المخزون', exact: true }).click()
  await labels.click()
  await print.waitFor()
  assert.equal(await button('ورق A4').getAttribute('aria-pressed'), 'true')
  assert.equal(await print.isDisabled(), true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await print.waitFor()
  assert.equal(await button('ورق A4').getAttribute('aria-pressed'), 'true')
  assert.deepEqual((await pos('state')).items, before)
  console.log(
    'PASS barcode label preview, scanner, quantity, print layout, saved settings and unchanged stock',
  )
}
