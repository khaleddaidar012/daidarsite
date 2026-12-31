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
    const zeroBalance = screen.getByText('Zero balance supplier', { exact: false }).first()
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
    await screen.getByRole('button', { name: 'توريد بضاعة' }).last().click()
    await screen.getByRole('combobox', { name: /الصنف/ }).selectOption('v')
    await screen.getByLabel('الكمية', { exact: true }).fill('2')
    await screen.getByLabel('تكلفة الوحدة').fill('5')
    await screen.getByLabel(/المدفوع الآن/).fill('0')
    await shot('purchase-phone')
    await screen.getByRole('button', { name: 'حفظ', exact: true }).click()
    await screen.getByText('تم الحفظ', { exact: true }).waitFor()
    assert.equal((await pos('accounts')).balance, 6550)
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
