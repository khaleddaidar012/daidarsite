const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const { DatabaseSync } = require('node:sqlite')

function load(file, deps = {}) {
  const m = { exports: {} }
  const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  new Function('require', 'module', 'exports', out)((n) => {
    if (deps[n]) return deps[n]
    if (n.startsWith('.')) {
      const resolved = path.resolve(path.dirname(file), n)
      if (fs.existsSync(resolved + '.ts')) return load(resolved + '.ts')
    }
    return require(n)
  }, m, m.exports)
  return m.exports
}

const sqlite = new DatabaseSync(':memory:')
sqlite.exec('PRAGMA foreign_keys=ON')
for (const file of [
  '0001_initial_schema.sql',
  '0002_auth_sessions.sql',
  '0003_subscription_payment_requests.sql',
  '0004_employee_store_renewal_requests.sql',
  '0009_order_notes.sql',
  '0010_store_theme.sql',
  '0013_trial_and_soft_delete.sql',
  '0014_orders_idempotency_and_analytics.sql',
  '0015_kashier_payment_sessions.sql',
  '0016_catalog_storefront_hero.sql',
  '0019_store_badges_and_referrals.sql',
  '0031_store_order_export_logs.sql',
]) {
  sqlite.exec(fs.readFileSync('matjari/migrations/' + file, 'utf8'))
}

const DB = {
  prepare(sql) {
    let args = []
    return {
      bind(...values) {
        args = values
        return this
      },
      async first() {
        return sqlite.prepare(sql).get(...args) || null
      },
      async all() {
        return { results: sqlite.prepare(sql).all(...args) }
      },
      async run() {
        const res = sqlite.prepare(sql).run(...args)
        return { meta: { changes: Number(res.changes) }, changes: Number(res.changes) }
      },
    }
  },
  async batch(statements) {
    sqlite.exec('BEGIN')
    try {
      const out = []
      for (const s of statements) out.push(await s.run())
      sqlite.exec('COMMIT')
      return out
    } catch (e) {
      sqlite.exec('ROLLBACK')
      throw e
    }
  },
}

const auth = load('matjari/lib/auth.ts')
const { onRequest } = load('matjari/functions/api/[[route]].ts', { '../../lib/auth': auth })

const call = (route, method = 'GET', body, cookie = '') =>
  onRequest({
    env: { DB },
    request: new Request('https://test.example/api/' + route, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
        Origin: 'https://test.example',
        'CF-Connecting-IP': '127.0.0.1',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  })

const sessionCookie = (res) => res.headers.get('set-cookie').split(';')[0]

function setPaidPlan(storeId, planId, price, endDate = '2099-12-31') {
  sqlite.prepare('UPDATE stores SET is_active = 1 WHERE id = ?').run(storeId)
  sqlite.prepare('DELETE FROM subscriptions WHERE store_id = ?').run(storeId)
  sqlite
    .prepare(
      `INSERT INTO subscriptions (id, store_id, plan_name, status, start_date, end_date, price, notes, created_at)
       VALUES (?, ?, ?, 'active', '2025-01-01', ?, ?, ?, datetime('now'))`
    )
    .run(
      'sub_' + planId + '_' + Math.random().toString(36).slice(2, 7),
      storeId,
      planId,
      endDate,
      price,
      JSON.stringify({ plan_id: planId, features: ['main_store', `store_plan:${planId}`] })
    )
}

async function main() {
  const regA = await call('auth/register', 'POST', {
    store_name: 'متجر التقارير الذهبي',
    activity_type: 'ملابس',
    whatsapp_number: '01011112222',
    email: 'gold-a@example.com',
    password: 'Password123!',
  })
  assert.equal(regA.status, 200)
  const cookieA = sessionCookie(regA)
  const storeA = (await regA.json()).store.id

  const regB = await call('auth/register', 'POST', {
    store_name: 'متجر آخر',
    activity_type: 'أحذية',
    whatsapp_number: '01033334444',
    email: 'gold-b@example.com',
    password: 'Password123!',
  })
  assert.equal(regB.status, 200)
  const cookieB = sessionCookie(regB)
  const storeB = (await regB.json()).store.id

  // 1. Basic & Silver MUST be rejected on server (403 GOLD_PLAN_REQUIRED)
  for (const [planId, price] of [['basic', 200], ['silver', 350]]) {
    setPaidPlan(storeA, planId, price)
    const rSales = await call(`stores/${storeA}/reports/sales?from=2026-12-01&to=2026-12-31`, 'GET', undefined, cookieA)
    assert.equal(rSales.status, 403, `${planId} must be blocked from sales report`)
    assert.equal((await rSales.json()).code, 'GOLD_PLAN_REQUIRED')

    const rExp = await call(`stores/${storeA}/orders/export.csv?from=2026-12-01&to=2026-12-31`, 'GET', undefined, cookieA)
    assert.equal(rExp.status, 403, `${planId} must be blocked from order CSV export`)
    assert.equal((await rExp.json()).code, 'GOLD_PLAN_REQUIRED')
  }

  // 2. Enable Gold for both stores & verify Cross-Tenant Isolation (403)
  setPaidPlan(storeA, 'gold', 550)
  setPaidPlan(storeB, 'gold', 550)

  assert.equal((await call(`stores/${storeA}/reports/sales`, 'GET', undefined, cookieB)).status, 403)
  assert.equal((await call(`stores/${storeA}/orders/export.csv`, 'GET', undefined, cookieB)).status, 403)

  // 3. Seed synthetic orders with UTC->Cairo midnight rollover, multiple statuses, cancelled, out-of-range, and test_orders
  const insOrder = sqlite.prepare(
    `INSERT INTO orders (id, store_id, customer_name, customer_phone, customer_address, items_json, total_price, status, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
  // 2026-12-10 22:30:00 UTC => 2026-12-11 00:30:00 Africa/Cairo!
  insOrder.run(
    'ord-cairo-1',
    storeA,
    'منى عبد الرحمن',
    '01099112233',
    'القاهرة، مدينة نصر',
    JSON.stringify([{ product: { id: 'p1', name: 'قميص قطن', price: 250 }, quantity: 2 }]),
    500,
    'delivered',
    'توصيل صباحي',
    '2026-12-10 22:30:00'
  )
  // 2026-12-11 10:00:00 UTC => 2026-12-11 12:00:00 Africa/Cairo (contains CSV quotes, newline, and formula injection payload!)
  insOrder.run(
    'ord-cairo-2',
    storeA,
    "=CMD|' /C calc'!A0",
    '01055667788',
    'الجيزة، "الدقي"\nعمارة 5',
    JSON.stringify([{ product: { id: 'p2', name: 'بنطلون كلاسيك', price: 300 }, quantity: 1 }]),
    300,
    'new',
    '+SUM(1,2) ملاحظة',
    '2026-12-11 10:00:00'
  )
  // Cancelled order on 2026-12-11 — MUST be excluded from gross_sales, delivered_revenue, and top_products!
  insOrder.run(
    'ord-cairo-3',
    storeA,
    'عميل ملغي',
    '01000000000',
    'الإسكندرية',
    JSON.stringify([{ product: { id: 'p3', name: 'منتج ملغي', price: 333 }, quantity: 3 }]),
    999,
    'cancelled',
    'إلغاء قبل الشحن',
    '2026-12-11 15:00:00'
  )
  // Out-of-range order on 2026-12-01
  insOrder.run(
    'ord-old-4',
    storeA,
    'عميل قديم',
    '01111111111',
    'المنصورة',
    JSON.stringify([{ product: { id: 'p1', name: 'قميص قطن', price: 250 }, quantity: 4 }]),
    1000,
    'delivered',
    '',
    '2026-12-01 08:00:00'
  )
  // Isolated test order — MUST NEVER appear in sales report or real CSV export!
  sqlite
    .prepare(
      `INSERT INTO test_orders (id, store_id, actor_id, customer_name, customer_phone, items_json, total_price, status, created_at)
       VALUES ('test-1', ?, 'actor-1', 'اختبار', '010', '[]', 7777, 'test', '2026-12-11 12:00:00')`
    )
    .run(storeA)

  // 4. Verify Sales Report matches exact independent calculation (Task 165)
  const reportRes = await call(`stores/${storeA}/reports/sales?from=2026-12-11&to=2026-12-12`, 'GET', undefined, cookieA)
  assert.equal(reportRes.status, 200)
  const rep = await reportRes.json()
  assert.equal(rep.range.timezone, 'Africa/Cairo')
  assert.equal(rep.metrics.total_orders, 3)
  assert.equal(rep.metrics.non_cancelled_orders, 2)
  assert.equal(rep.metrics.delivered_orders, 1)
  assert.equal(rep.metrics.cancelled_orders, 1)
  assert.equal(rep.metrics.gross_sales, 800)        // 500 + 300 (excludes 999 cancelled & 7777 test & 1000 out-of-range)
  assert.equal(rep.metrics.delivered_revenue, 500)  // ONLY delivered
  assert.equal(rep.metrics.cancelled_value, 999)
  assert.equal(rep.metrics.average_order_value, 400) // 800 / 2
  assert.equal(rep.metrics.total_items_sold, 3)      // 2 + 1 (excludes 3 cancelled)
  assert.equal(rep.daily_series.length, 1)
  assert.equal(rep.daily_series[0].date, '2026-12-11')
  assert.equal(rep.daily_series[0].gross_sales, 800)
  assert.equal(rep.top_products[0].name, 'قميص قطن')
  assert.equal(rep.top_products[0].revenue, 500)
  assert.ok(!rep.top_products.some((p) => p.name === 'منتج ملغي'))

  // 5. Verify Order CSV Export: BOM, Arabic, quotes/newlines, formula neutralization, filters, and audit log (Task 166)
  const expRes = await call(`stores/${storeA}/orders/export.csv?from=2026-12-11&to=2026-12-12`, 'GET', undefined, cookieA)
  assert.equal(expRes.status, 200)
  assert.ok(expRes.headers.get('Content-Type').includes('text/csv'))
  assert.ok(expRes.headers.get('Content-Disposition').includes('attachment; filename="orders-'))
  assert.equal(expRes.headers.get('Cache-Control'), 'no-store')

  const rawBytes = new Uint8Array(await expRes.arrayBuffer())
  assert.deepEqual(Array.from(rawBytes.slice(0, 3)), [0xef, 0xbb, 0xbf], 'CSV export must start with raw UTF-8 BOM bytes')
  const csvBody = new TextDecoder('utf-8', { ignoreBOM: true }).decode(rawBytes)
  assert.ok(csvBody.startsWith('\uFEFForder_id,created_at_cairo,status,customer_name,customer_phone,customer_address,items_summary,items_count,total_price,currency,notes'))
  assert.ok(csvBody.includes('منى عبد الرحمن'))
  // Formula payloads MUST be neutralized with leading apostrophe!
  assert.ok(csvBody.includes("'=CMD|' /C calc'!A0"), 'Customer name formula payload must be neutralized')
  assert.ok(csvBody.includes("'+SUM(1,2) ملاحظة"), 'Notes formula payload must be neutralized')
  // Embedded quotes and newline must be RFC-4180 escaped
  assert.ok(csvBody.includes('"الجيزة، ""الدقي""\nعمارة 5"'))
  // Out-of-range and test orders must NOT appear
  assert.ok(!csvBody.includes('ord-old-4'))
  assert.ok(!csvBody.includes('test-1'))

  // Filtered CSV export (status=delivered + search query)
  const expFiltered = await call(`stores/${storeA}/orders/export.csv?from=2026-12-11&to=2026-12-12&status=delivered&q=${encodeURIComponent('منى')}`, 'GET', undefined, cookieA)
  assert.equal(expFiltered.status, 200)
  const filteredCsv = await expFiltered.text()
  assert.ok(filteredCsv.includes('ord-cairo-1'))
  assert.ok(!filteredCsv.includes('ord-cairo-2'))
  assert.ok(!filteredCsv.includes('ord-cairo-3'))

  // Audit log recorded 2 exports with accurate row counts and no PII
  const logs = sqlite.prepare('SELECT row_count, filters_json FROM store_order_export_logs WHERE store_id = ? ORDER BY rowid ASC').all(storeA)
  assert.equal(logs.length, 2)
  assert.equal(logs[0].row_count, 3)
  assert.equal(logs[1].row_count, 1)

  // 6. Expired Gold subscription blocked (403)
  setPaidPlan(storeA, 'gold', 550, '2020-01-01')
  assert.equal((await call(`stores/${storeA}/reports/sales`, 'GET', undefined, cookieA)).status, 403)
  assert.equal((await call(`stores/${storeA}/orders/export.csv`, 'GET', undefined, cookieA)).status, 403)

  console.log('ALL 165+166 GOLD SALES REPORTS & ORDER CSV EXPORT TESTS PASSED')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
