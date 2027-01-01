const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
module.exports = async ({ api, store, id, pos }) => {
  const list = 'store/products?store_id=s'
  const read = async () => (await api(list + '&flow=' + id)).products
  const publicRows = async () => (await api(list, null, 200, '')).products
  const option = (name, barcode, price, qty = 2) => ({
    name,
    barcode,
    price,
    qty,
    cost: 500,
  })
  const create = {
    name: 'Tee',
    category: 'Cotton',
    store_id: 's',
    price: 25,
    images: [],
    flow: {
      link: id,
      request: randomUUID(),
      options: [option('M', '0002', null), option('L', '0003', 3000)],
    },
  }
  await api(list + '&flow=wrong', null, 403)
  await api(
    'store/products',
    { ...create, flow: { ...create.flow, link: 'other' } },
    403,
  )
  await api(
    'store/products',
    {
      ...create,
      flow: { ...create.flow, options: [option('M', '0001', null)] },
    },
    409,
  )
  assert.equal((await read()).length, 1)
  const product = (await api('store/products', create)).product.id
  await api('store/products', create, 409)
  const current = async () => (await read()).find((p) => p.id === product)
  const p = await current()
  const [a, b] = p.options
  assert.equal(b.available, 2000)
  const save = async (price, revision, options, status = 200) =>
    api(
      'store/products/' + product,
      {
        name: 'Tee',
        price,
        category: 'Cotton',
        flow: { request: randomUUID(), link: id, revision, options },
      },
      status,
      undefined,
      'PUT',
    )
  const options = [
    { id: a.id, ...option('M', '0002', null) },
    { id: b.id, ...option('Large', '0003', 3200) },
  ]
  await save(26, p.revision, options)
  await save(31, p.revision, options, 409)
  await save(
    40,
    (await current()).revision,
    [options[0], { ...options[1], remove: true }],
    409,
  )
  await save(
    40,
    (await current()).revision,
    [options[0], { ...options[1], barcode: '0001' }],
    409,
  )
  assert.equal((await current()).price, 26)
  const pub = (await publicRows()).find((x) => x.id === product)
  assert.equal(pub.variants[1].price, 32)
  assert.equal(pub.variants[0].price, 26)
  assert.ok(!JSON.stringify(pub).includes('barcode'))
  assert.equal(
    (await pos('state')).items.find((x) => x.variant === b.id).price,
    3200,
  )
  const detailsLine = { product_id: product, variant_id: b.id, quantity: 1 }
  const coupon = 'store/stores/s/coupons/validate'
  await api(coupon, { code: 'TEST10', items: [detailsLine] }, 400, '')
  await store
    .prepare(
      "INSERT INTO store_coupons(id,store_id,code,discount_type,discount_value) VALUES('c','s','TEST10','percent',10)",
    )
    .run()
  assert.equal(
    (await api(coupon, { code: 'TEST10', items: [detailsLine] }, 200, ''))
      .final_total,
    28.8,
  )
  await api(
    'store/stores/s/abandoned-carts',
    {
      customer_phone: '01000000000',
      consent_contact: true,
      items: [detailsLine],
    },
    201,
    '',
  )
  const abandoned = await store
    .prepare(
      'SELECT snapshot_total,items_json FROM store_abandoned_carts WHERE store_id=?',
    )
    .bind('s')
    .first()
  assert.equal(abandoned.snapshot_total, 32)
  assert.equal(JSON.parse(abandoned.items_json)[0].variant_id, b.id)
  console.log('PASS coupon preview and abandoned cart use the selected price')
  const basket = {
    store_id: 's',
    customer_name: 'Preview buyer',
    customer_phone: '01000000000',
    customer_address: 'Preview',
    items: [
      { product: { id: product, variant_id: b.id, price: 32 }, quantity: 1 },
    ],
    client_request_id: randomUUID(),
  }
  await api(
    'store/orders',
    {
      ...basket,
      items: [{ product: { id: product, variant_id: 'v' }, quantity: 1 }],
    },
    409,
    '',
  )
  const order = await api('store/orders', basket, 200, '')
  const details = await store
    .prepare('SELECT items_json FROM orders WHERE id=?')
    .bind(order.orderId)
    .first()
  assert.equal(JSON.parse(details.items_json)[0].product.name, 'Tee · Large')
  assert.equal((await current()).options[1].available, 1000)
  await api(
    'store/products/' + product,
    { name: 'Tee', price: 28, category: 'Cotton' },
    200,
    undefined,
    'PUT',
  )
  assert.equal(
    (await pos('state')).items.find((x) => x.variant === a.id).price,
    2800,
  )
  assert.equal(
    (await pos('state')).items.find((x) => x.variant === b.id).price,
    3200,
  )
  console.log(
    'PASS variants, owner access, atomic price edits, conflicts, duplicate barcode rollback, storefront checkout and reservations',
  )
}

module.exports.browser = async (page, site, { pos, api }) => {
  page.setDefaultTimeout(30000)
  const root = site + '/ar/hub/systems'
  const main = page.locator('[data-flow-screen]:visible')
  async function check(label, w) {
    await page.setViewportSize({ width: w, height: 844 })
    await page.screenshot({
      path: process.env.HUB_SHOTS + '/catalog-' + label + '.png',
    })
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          Array.from(document.querySelectorAll('[data-flow-screen]')).every(
            (s) => s.scrollWidth <= s.clientWidth + 1,
          ),
      ),
      'overflow ' + label,
    )
  }
  try {
    await page.goto(root, { waitUntil: 'domcontentloaded', timeout: 150000 })
    const shortcuts = main.getByRole('navigation', { name: 'أقسام الحسابات' })
    async function switchTo(tab, name) {
      assert.equal(await shortcuts.getByRole('link').count(), 3)
      await shortcuts.getByRole('link', { name }).click()
      await main.locator('nav [aria-current="page"][href$="?tab=' + tab + '"]').waitFor()
      assert.equal(await shortcuts.locator('[aria-current]').count(), 1)
      assert.equal(new URL(page.url()).searchParams.get('tab'), tab)
    }
    await shortcuts.waitFor()
    await switchTo('pos', /الكاشير/)
    if (process.env.FLOW_SCANNER_ONLY) {
      await page.evaluate(() => {
        window.prints=[]
        const append=document.body.appendChild.bind(document.body)
        document.body.appendChild=function(el){
          const result=append(el)
          if(el.tagName==='IFRAME')el.contentWindow.print=()=>window.prints.push(el.contentDocument.body.innerText)
          return result
        }
      })
      const search=main.getByPlaceholder('ابحث بالاسم أو امسح الباركود')
      const scan=async code=>{
        await search.focus()
        await page.keyboard.type(code)
        await page.keyboard.press('Enter')
      }
      await main.getByText('البيع بدون وردية متاح').waitFor()
      await scan('000301')
      const form=main.locator('form').filter({has:page.locator('[name=barcode]')})
      assert.equal(await form.locator('[name=barcode]').inputValue(),'000301')
      for(const [key,value] of Object.entries({name:'Scanner example',price:'21',qty:'8',cost:'12'})){
        await form.locator('[name='+key+']').fill(value)
      }
      await form.getByRole('button',{name:'نشر المنتج وحفظ الرصيد'}).click()
      await main.getByRole('button',{name:/Scanner example/}).waitFor()
      await scan('000301')
      await scan('000301')
      const history=()=>pos('history',{days:1}).then(h=>h.receipts)
      assert.equal((await history()).length,0)
      await check('scanner-cart',320)
      await search.press('Enter')
      await page.waitForFunction(()=>window.prints.length===1)
      assert.ok(await page.evaluate(()=>window.prints[0].includes('Scanner example')))
      assert.equal(JSON.parse((await history())[0].lines)[0].qty,2000)
      const noPrint=main.getByRole('button',{name:'تأكيد البيع بدون طباعة'})
      await noPrint.waitFor()
      await main.locator('summary').filter({hasText:'سجل المبيعات'}).click()
      const list=main.locator('details').filter({hasText:'سجل المبيعات'})
      for(const name of ['آخر ٧ أيام','آخر ٣٠ يوم','اليوم']){
        await list.getByRole('button',{name}).click()
        await list.getByText('بدون وردية',{exact:true}).waitFor()
      }
      await list.getByRole('button',{name:'معاينة'}).click()
      await main.getByText('Powered by Daidar Hub',{exact:false}).first().waitFor()
      await list.getByRole('button',{name:'طباعة'}).click()
      await page.waitForFunction(()=>window.prints.length===2)
      await check('scanner-history',390)
      await scan('000301')
      await noPrint.click()
      await noPrint.waitFor()
      await page.waitForFunction(()=>document.body.innerText.includes('آخر فاتورة'))
      assert.equal((await history()).length,2)
      assert.equal(await page.evaluate(()=>window.prints.length),2)
      assert.equal((await pos('state')).items.find(i=>i.barcode==='000301').available,5000)
      await check('scanner-wide',1366)
      console.log('PASS scanner product, repeated scans, Enter sale, preview, reprint and no print')
      return
    }
    await main.getByRole('button', { name: 'فتح الوردية', exact: true }).click()
    await main.getByRole('button', { name: /Coffee/ }).first().click()
    const decrease = main.getByRole('button', { name: 'تقليل', exact: true })
    await decrease.waitFor()
    await check('cashier-nav', 320)
    await switchTo('inventory', 'المخزون')
    await main.getByRole('link', { name: 'ملصقات الباركود' }).waitFor()
    await check('stock-nav', 390)
    await switchTo('products', 'المنتجات')
    await main.getByRole('button', { name: 'تعديل Tee' }).waitFor()
    await switchTo('pos', /الكاشير/)
    await decrease.click()
    await main.getByText('اختار صنف لإضافته').waitFor()
    await switchTo('products', 'المنتجات')
    console.log('PASS account shortcuts, active screen and retained cart')
    await main.getByRole('button', { name: 'تعديل Tee' }).waitFor()
    await check('desktop', 1366)
    await check('phone', 390)
    await check('small', 320)
    const search = main.getByRole('searchbox', { name: 'بحث المنتجات' })
    await search.fill('0003')
    assert.equal(await main.locator('article').count(), 1)
    await main.getByRole('button', { name: 'تعديل Tee' }).click()
    await check('edit', 320)
    await main.getByLabel('سعر المتغير').fill('35.50')
    await main.getByRole('button', { name: 'حفظ ومزامنة' }).click()
    await main.getByText('تم حفظ المنتج في متجري والحسابات.').waitFor()
    assert.equal(
      (await pos('state')).items.find((x) => x.barcode === '0003').price,
      3550,
    )
    await main.getByRole('button', { name: 'منتج جديد' }).click()
    await main.getByLabel('اسم المنتج').fill('قميص قطن')
    await main.locator('input[type=file]').setInputFiles({
      name: 'product.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        'base64',
      ),
    })
    await main
      .getByRole('button', { name: 'حذف الصورة 1' })
      .waitFor({ timeout: 5000 })
    await main.getByLabel('سعر البيع الأساسي').fill('149.95')
    await main.getByLabel('النوع أو المقاس').fill('أبيض')
    await main.getByLabel('كمية البداية').fill('10')
    await main.getByLabel('الباركود', { exact: true }).fill('0006')
    await main.getByRole('button', { name: 'إضافة متغير' }).click()
    await main.getByLabel('النوع أو المقاس').last().fill('أزرق')
    await main.getByLabel('الباركود', { exact: true }).last().fill('AZ-070')
    await main.getByLabel('كمية البداية').last().fill('4')
    await main.getByRole('button', { name: 'حفظ ومزامنة' }).click()
    await main.getByRole('button', { name: 'تعديل قميص قطن' }).waitFor()
    await check('saved', 390)
    const uploaded = (
      await api('store/products?store_id=s', null, 200, '')
    ).products.find((x) => x.name === 'قميص قطن')
    assert.ok(uploaded.images[0].startsWith('data:image/'))
    const stock = (await pos('state')).items.filter(
      (x) => x.name === 'قميص قطن',
    )
    assert.equal(stock.length, 2)
    assert.ok(stock.every((x) => x.price === 14995))
    await require('./check-flow-labels.cjs')({ page, main, check, pos })
    await page.goto(site + '/en/hub/systems?tab=products', {
      waitUntil: 'domcontentloaded',
      timeout: 100000,
    })
    await main.getByRole('button', { name: 'Edit Tee' }).waitFor()
    await check('english', 390)
    await main.getByRole('link', { name: 'Barcode labels' }).click()
    await main
      .getByRole('button', { name: 'Print labels', exact: true })
      .waitFor()
    await check('labels-english', 320)
    if (process.env.TEST_STOREFRONT) {
      if (site.startsWith('http://127.0.0.1:')) {
        const root = require('node:path').resolve(
          'build/flow-preview/test-store',
        )
        await page.route(site + '/matjari/**', (route) => {
          const name =
            new URL(route.request().url()).pathname.slice('/matjari/'.length) ||
            'index.html'
          if (!/^[a-zA-Z0-9_.\/-]+$/.test(name) || name.includes('..'))
            return route.abort()
          const path = root + '/' + name
          return require('node:fs').existsSync(path)
            ? route.fulfill({ path })
            : route.abort()
        })
      }
      await page.goto(site + '/matjari/?view=storefront&store_id=s', {
        waitUntil: 'domcontentloaded',
      })
      const later = page.getByText('ربما لاحقًا', { exact: true }).first()
      await page.addLocatorHandler(later, () => later.click())
      const pick = async (label) => {
        await page
          .getByText('Tee', { exact: true })
          .first()
          .click({ timeout: 15000 })
        await page
          .getByRole('button', { name: label })
          .first()
          .click({ timeout: 6000 })
        await page
          .locator('button')
          .filter({ hasText: /أضف إلى السلة ·|Add to Cart ·/ })
          .first()
          .click({ timeout: 6000 })
      }
      await pick(/^Large /)
      await pick(/^M /)
      await page.waitForFunction(
        () =>
          JSON.parse(localStorage.getItem('matjari:cart:s') || '[]').length ===
          2,
        null,
        { timeout: 5000 },
      )
      const lines = await page.evaluate(() =>
        JSON.parse(localStorage.getItem('matjari:cart:s')),
      )
      assert.deepEqual(
        lines.map((x) => x.product.price),
        [35.5, 28],
      )
      assert.notEqual(lines[0].product.variant_id, lines[1].product.variant_id)
      console.log('PASS two options on the same mobile storefront cart')
    }
    console.log(
      'PASS mobile and desktop catalog, barcode search, new variants, price edits, cashier and English',
    )
  } catch (error) {
    await page.screenshot({ path: process.env.HUB_SHOTS + '/catalog-fail.png' })
    console.log(
      page.url(),
      (await page.locator('body').innerText()).slice(-540),
    )
    throw error
  }
}
