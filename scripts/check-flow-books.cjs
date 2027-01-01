const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
module.exports = async function ({ hub, eco, pos, store }) {
  const read = () => pos('accounts')
  const ref = () => 'book-' + randomUUID()
  const post = (kind, amount, extra = {}, status = 200) =>
    pos('accounts', { kind, amount, ref: ref(), ...extra }, status)
  await pos('accounts', {}, 403)
  await require('./hub-test-membership.cjs')(hub, eco)
  await pos('accounts', { id: 'other' }, 403)
  const book = await read()
  assert.deepEqual(
    book.rows.map((r) => r.kind),
    ['web_return', 'web', 'pos_return', 'pos'],
  )
  assert.deepEqual(
    book.rows.map((r) => r.balance),
    [4000, 6000, 2000, 4000],
  )
  assert.equal(book.balance, 4000)
  const party = ref(),
    customer = ref()
  await post('supplier', 0, { ref: party, note: 'Supplier' })
  await post('customer', 0, { ref: customer, note: 'Customer' })
  await post('receivable', 1500, { party: customer })
  await post('receive', 1600, { party: customer }, 409)
  await post('receive', 500, { party: customer })
  await post('expense', 5000, {}, 409)
  await post('expense', 500)
  const purchase = { party, qty: 2000, cost: 3000, variant: 'v', ref: ref() }
  await post('purchase', 5000, purchase, 409)
  await post('purchase', 0, { ...purchase, variant: 'other' }, 400)
  await post('purchase', 0, { ...purchase, party: customer }, 400)
  assert.equal((await pos('state')).items[0].onHand, 3000)
  await post('purchase', 1000, purchase)
  await post('purchase', 1000, purchase)
  await post('purchase', 1001, purchase, 409)
  assert.equal((await pos('state')).items[0].onHand, 5000)
  assert.equal(
    (
      await store
        .prepare("SELECT stock_value_minor v FROM inventory_items WHERE id='i'")
        .first()
    ).v,
    9000,
  )
  assert.equal(
    (await read()).suppliers.find((x) => x.id === party).balance,
    5000,
  )
  await post('pay', 2000, { party })
  await post('deposit', 5000)
  await post('pay', 3001, { party }, 409)
  const end = await read()
  assert.equal(end.balance, 6000)
  assert.equal(end.customers[0].balance, 1000)
  assert.equal(end.suppliers.find((x) => x.id === party).balance, 3000)
  assert.equal(end.rows.length, 10)
  await post('supplier', 0, { note: 'Zero balance supplier' })
  const history = (id, before) =>
    pos('accounts', { kind: 'purchases', party: id, before })
  const old = (await history(party)).invoices[0]
  assert.equal(old.lines[0].name, 'Coffee')
  assert.equal(old.paid, 1000)
  assert.equal(old.due, 5000)
  assert.deepEqual((await history(customer)).invoices, [])
  if (!process.env.FLOW_PREVIEW_URL) {
    const item = async () =>
      (await pos('state')).items.find((x) => x.variant === 'v')
    const original = await item()
    const pricing = {
      variant: 'v',
      previous: original.price,
      pricingId: null,
      revision: original.revision,
      price: 4050,
      profit: 900,
    }
    await pos('pricing', { ...pricing, variant: 'other' }, 409)
    await pos('pricing', { ...pricing, price: -1 }, 400)
    await pos('pricing', { ...pricing, profit: 2.25 }, 400)
    await pos('pricing', pricing)
    const priced = await item()
    assert.equal(priced.price, 4050)
    assert.equal(priced.profit, 900)
    assert.equal(priced.stockValue, original.stockValue)
    assert.equal(priced.revision, original.revision)
    assert.equal(
      (await store.prepare("SELECT price FROM products WHERE id='p'").first())
        .price,
      40.5,
    )
    const edit = {
      ...pricing,
      previous: 4050,
      pricingId: priced.pricingId,
      profit: 0,
    }
    await pos('pricing', edit)
    assert.equal((await item()).profit, 0)
    await pos('pricing', { ...edit, price: 4200 }, 409)
    await pos('pricing', {
      ...edit,
      pricingId: (await item()).pricingId,
      profit: null,
    })
    assert.equal((await item()).profit, null)
    assert.equal((await item()).price, 4050)
    assert.equal((await read()).balance, end.balance)
    console.log(
      'PASS price sync, optional target, zero, clearing, stale pricing and unchanged inventory and ledger',
    )
    await store
      .prepare(
        "INSERT INTO inventory_variants(store_id,id,product_id,name,barcode) VALUES('s','v2','p','Large','0002')",
      )
      .run()
    await store
      .prepare(
        "INSERT INTO inventory_items(store_id,id,variant_id,warehouse_id) VALUES('s','i2','v2','w')",
      )
      .run()
    const line2 = (await pos('state')).items.find((x) => x.variant === 'v2')
    await pos('pricing', {
      variant: 'v2',
      previous: line2.price,
      pricingId: null,
      revision: line2.revision,
      price: 3599,
      profit: null,
    })
    assert.equal(
      (await pos('state')).items.find((x) => x.variant === 'v2').price,
      3599,
    )
    assert.equal((await item()).price, 4050)
    const lines = [
      { variant: 'v', qty: 2000, cost: 3010 },
      { variant: 'v2', qty: 3000, cost: 1005 },
    ]
    const draft = { party, lines, number: 'P-88', note: 'test', ref: ref() }
    await post('purchase', 7000, draft, 409)
    await post('purchase', 0, { ...draft, lines: [lines[0], lines[0]] }, 400)
    await post(
      'purchase',
      0,
      { ...draft, lines: [lines[0], { ...lines[1], variant: 'other' }] },
      400,
    )
    await post('purchase', 9036, draft, 400)
    await post('purchase', 0, { ...draft, lines: [] }, 400)
    const stock = async () =>
      (
        await store
          .prepare(
            'SELECT on_hand_milli,stock_value_minor,last_purchase_cost_minor FROM inventory_items ORDER BY id',
          )
          .all()
      ).results.map((x) => [
        x.on_hand_milli,
        x.stock_value_minor,
        x.last_purchase_cost_minor,
      ])
    assert.deepEqual(await stock(), [
      [5000, 9000, 3000],
      [0, 0, 0],
    ])
    await post('purchase', 2000, draft)
    await post('purchase', 2000, draft)
    await post(
      'purchase',
      2000,
      { ...draft, ref: ref(), number: ' p-88 ' },
      409,
    )
    await post('purchase', 2000, { ...draft, lines: lines.slice(1) }, 409)
    assert.deepEqual(await stock(), [
      [7000, 15020, 3010],
      [3000, 3015, 1005],
    ])
    assert.equal((await read()).balance, 4000)
    assert.equal(
      (await read()).suppliers.find((x) => x.id === party).balance,
      10035,
    )
    await store
      .prepare("UPDATE inventory_variants SET name='changed' WHERE id='v2'")
      .run()
    const invoices = (await history(party)).invoices
    assert.equal(invoices.length, 2)
    assert.equal(invoices[0].number, 'P-88')
    assert.equal(invoices[0].lines[1].label, 'Large')
    assert.equal(invoices[0].due, 7035)
    assert.deepEqual((await history(party, invoices[0].seq)).invoices, [old])
    console.log(
      'PASS multi-line invoice, partial payment, history, immutable labels, duplicate, invalid and rollback',
    )
  }
  console.log(
    'PASS ledger, running balances, access, purchase rollback, duplicate payments, debt limits and valuation',
  )
}
module.exports.browser = async function (page, site, { pos }) {
  page.setDefaultTimeout(30000)
  const root = site + '/ar/hub'
  const screen = page.locator('[data-flow-screen]:visible')
  const shot = async (name) => {
    await page.screenshot({ path: process.env.HUB_SHOTS + '/' + name + '.png' })
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          Array.from(document.querySelectorAll('[data-flow-screen]')).every(
            (el) => el.scrollWidth <= el.clientWidth + 1,
          ),
      ),
    )
  }
  try {
    await page.goto(root + '/systems', {
      waitUntil: 'domcontentloaded',
      timeout: 90000,
    })
    await screen.getByText('تحصيل طلب المتجر', { exact: true }).waitFor()
    await page.setViewportSize({ width: 1440, height: 950 })
    await shot('book-desktop')
    const payables = screen.getByRole('button', { name: /ديون علينا/ })
    assert.match(await payables.innerText(), /-30\b/)
    await payables.click()
    const zeroBalance = screen
      .getByText('Zero balance supplier', { exact: false })
      .first()
    assert.equal(await zeroBalance.locator('bdi').innerText(), '0')
    await screen.getByRole('button', { name: 'إغلاق', exact: true }).click()
    await page.setViewportSize({ width: 390, height: 844 })
    await shot('book-phone')
    await screen.getByRole('button', { name: 'إضافة أموال' }).click()
    await screen.getByLabel('المبلغ بالجنيه').fill('5.50')
    await screen.getByRole('button', { name: 'حفظ', exact: true }).click()
    await screen.getByText('تم الحفظ', { exact: true }).waitFor()
    assert.equal((await pos('accounts')).balance, 6550)
    await screen.getByRole('link', { name: /إجمالي المخزون/ }).click()
    const search = screen.getByRole('searchbox')
    await search.fill('0001')
    await screen.getByText('Coffee', { exact: true }).first().waitFor()
    await screen.getByRole('button', { name: 'إضافة صنف' }).waitFor()
    await page.waitForFunction(
      () =>
        !document.querySelector('[data-flow-screen=inventory] button:disabled'),
    )
    await shot('inventory-phone')
    await search.fill('xyz')
    await screen.getByText(/لا توجد أصناف مطابقة/).waitFor()
    await search.fill('Coffee')
    await screen.getByRole('button', { name: /تعديل الكمية/ }).click()
    await screen.getByLabel(/حد تنبيه/).fill('7')
    await screen.getByRole('button', { name: /حفظ حد/ }).click()
    await screen
      .getByText(/تم حفظ حد التنبيه/)
      .first()
      .waitFor()
    assert.equal((await pos('state')).items[0].threshold, 7000)
    const editPrice = screen.getByRole('button', { name: /تعديل الكمية/ })
    await editPrice.click()
    const price = screen.getByLabel(/سعر البيع/)
    const target = screen.getByLabel(/الربح المستهدف/)
    assert.equal(await price.inputValue(), '20')
    assert.equal(await target.inputValue(), '')
    await price.fill('25.50')
    await target.fill('5.25')
    await shot('inventory-pricing')
    await screen.getByRole('button', { name: 'حفظ السعر والربح' }).click()
    await screen.getByText('تم حفظ السعر والربح المستهدف').first().waitFor()
    await screen.getByText('25.50 ج.م', { exact: true }).first().waitFor()
    await screen.getByText('5.25 ج.م', { exact: true }).first().waitFor()
    const revised = (await pos('state')).items[0]
    assert.equal(revised.price, 2550)
    assert.equal(revised.profit, 525)
    assert.equal(revised.threshold, 7000)
    await editPrice.click()
    assert.equal(await target.inputValue(), '5.25')
    await target.fill('')
    await screen.getByRole('button', { name: 'حفظ السعر والربح' }).click()
    await target.waitFor({ state: 'hidden' })
    assert.equal((await pos('state')).items[0].profit, null)
    await screen.getByRole('button', { name: 'إضافة صنف' }).click()
    await screen.getByText(/الرصيد الافتتاحي للصنف/).waitFor()
    await page.setViewportSize({ width: 320, height: 720 })
    await shot('inventory-small')
    await screen.getByPlaceholder('اسم الصنف').fill('Tea')
    for (const [name, value] of [
      ['price', '22'],
      ['qty', '4'],
      ['cost', '10'],
      ['barcode', '987654321'],
    ])
      await screen.locator('input[name=' + name + ']').fill(value)
    await screen.getByRole('button', { name: 'نشر المنتج وحفظ الرصيد' }).click()
    await search.fill('987654321')
    await screen.getByText('Tea', { exact: true }).first().waitFor()
    assert.equal(
      (await pos('state')).items.find((x) => x.barcode === '987654321').onHand,
      4000,
    )
    await page.goto(root + '/dashboard?workspace=store', {
      waitUntil: 'domcontentloaded',
      timeout: 90000,
    })
    const link = page.getByRole('link', { name: 'إدارة المخزون', exact: true })
    await link.first().waitFor()
    await page.evaluate(() => (window.sessionMark = 'kept'))
    await link.first().click()
    await search.waitFor()
    assert.equal(await page.evaluate(() => window.sessionMark), 'kept')
    await screen.getByRole('link', { name: 'الحسابات', exact: true }).click()
    await screen.getByText('تحصيل طلب المتجر', { exact: true }).waitFor()
    await shot('book-small')
    await screen.getByRole('button', { name: /ديون علينا/ }).click()
    await screen
      .getByText(/Supplier/)
      .first()
      .waitFor()
    const supplierCard = screen
      .getByText(/^Supplier ·/)
      .first()
      .locator('..')
    await supplierCard.getByRole('button', { name: 'فاتورة شراء' }).click()
    await screen.getByLabel('رقم فاتورة المورد').fill('AB-53')
    await screen.getByRole('combobox', { name: /الصنف/ }).selectOption('v')
    await screen.getByLabel('الكمية', { exact: true }).fill('2')
    await screen.getByLabel('تكلفة الوحدة').fill('5')
    await screen.getByRole('button', { name: 'إضافة صنف آخر' }).click()
    await screen.getByRole('button', { name: 'حذف الصنف 2' }).click()
    const finder = screen.getByLabel('بحث سريع')
    await finder.fill('987654321')
    await finder.press('Enter')
    await screen.getByLabel('تكلفة الوحدة').last().fill('7.55')
    await screen.getByRole('button', { name: 'آجل', exact: true }).click()
    await screen.getByRole('button', { name: 'دفع كامل' }).click()
    assert.equal(await screen.getByLabel(/المدفوع الآن/).inputValue(), '17.55')
    await screen.getByLabel(/المدفوع الآن/).fill('22')
    await screen.getByText('المدفوع أكبر من إجمالي الفاتورة.').waitFor()
    await screen.getByLabel(/المدفوع الآن/).fill('10')
    await finder.scrollIntoViewIfNeeded()
    await shot('purchase-phone')
    await page.setViewportSize({ width: 1440, height: 950 })
    await screen
      .getByText('فاتورة شراء جديدة')
      .evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await shot('purchase-desktop')
    await page.setViewportSize({ width: 390, height: 844 })
    await screen
      .getByRole('button', { name: 'حفظ وتوريد' })
      .scrollIntoViewIfNeeded()
    await shot('purchase-payment')
    await screen.getByRole('button', { name: 'حفظ وتوريد' }).click()
    await screen.getByText('تم الحفظ', { exact: true }).waitFor()
    await screen.getByText('#AB-53', { exact: true }).click()
    const opened = screen.locator('details[open]')
    await opened.getByText(/Tea/).waitFor()
    await opened.getByText(/Coffee/).waitFor()
    await opened.getByText(/الآجل وقت الشراء/).waitFor()
    await shot('purchase-history')
    await screen.getByRole('button', { name: 'كل الموردين' }).click()
    await supplierCard.getByRole('button', { name: 'سجل المشتريات' }).click()
    await screen.getByText('#AB-53', { exact: true }).waitFor()
    await page.setViewportSize({ width: 320, height: 720 })
    await screen.getByText('#AB-53', { exact: true }).click()
    await shot('purchase-history-small')
    const updated = await pos('accounts')
    assert.equal(updated.balance, 5550)
    assert.equal(
      updated.suppliers.find((s) => s.name === 'Supplier').balance,
      3755,
    )
    assert.equal(
      (await pos('state')).items.find((x) => x.barcode === '987654321').onHand,
      5000,
    )
    console.log(
      'PASS mobile multi-item purchase, barcode, total, payment, debt and supplier history',
    )
    assert.equal(
      (await pos('state')).items.find((x) => x.variant === 'v').onHand,
      7000,
    )
    await screen.getByRole('button', { name: 'إغلاق', exact: true }).click()
    await screen.getByRole('link', { name: /الكاشير/ }).click()
    await screen.getByRole('heading', { name: 'نقطة البيع' }).waitFor()
    await page.goto(site + '/en/hub/systems', {
      waitUntil: 'domcontentloaded',
      timeout: 90000,
    })
    await screen.getByText('Order collected', { exact: true }).waitFor()
    await shot('book-en')
    console.log(
      'PASS mobile and desktop accounts, store shortcut, search, alert edit, deposit, cashier and English',
    )
  } catch (e) {
    console.log(
      page.url(),
      (await page.locator('body').innerText()).slice(-580),
    )
    await page.screenshot({ path: process.env.HUB_SHOTS + '/book-error.png' })
    throw e
  }
}
