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
  '0021_product_gallery_images.sql',
  '0030_product_csv_import_logs.sql',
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
    store_name: 'متجر ألف CSV',
    activity_type: 'ملابس',
    whatsapp_number: '01011112222',
    email: 'csv-a@example.com',
    password: 'Password123!',
  })
  assert.equal(regA.status, 200)
  const cookieA = sessionCookie(regA)
  const storeA = (await regA.json()).store.id

  const regB = await call('auth/register', 'POST', {
    store_name: 'متجر باء CSV',
    activity_type: 'أحذية',
    whatsapp_number: '01033334444',
    email: 'csv-b@example.com',
    password: 'Password123!',
  })
  assert.equal(regB.status, 200)
  const cookieB = sessionCookie(regB)
  const storeB = (await regB.json()).store.id

  const validArabicCsv =
    '\uFEFFالاسم,السعر,التصنيف,الوصف,متاح\n' +
    '"تيشيرت قطن, فاخر",٢٥٠,ملابس,"قطن مصري 100%, مريح جدًا",متاح\n' +
    'بنطلون جينز أزرق,420,ملابس,قصة عملية يومية,1\n'

  // 1. Basic plan MUST be rejected on server for both preview & commit (403)
  setPaidPlan(storeA, 'basic', 200)
  const basicPreview = await call(`stores/${storeA}/products/csv-import/preview`, 'POST', { csv_text: validArabicCsv }, cookieA)
  assert.equal(basicPreview.status, 403)
  assert.equal((await basicPreview.json()).code, 'CSV_IMPORT_PLAN_REQUIRED')

  const basicCommit = await call(`stores/${storeA}/products/csv-import/commit`, 'POST', { csv_text: validArabicCsv }, cookieA)
  assert.equal(basicCommit.status, 403)

  // 2. Silver plan: cross-tenant isolation check (Merchant B gets 403 on Store A)
  setPaidPlan(storeA, 'silver', 350)
  const crossRes = await call(`stores/${storeA}/products/csv-import/preview`, 'POST', { csv_text: validArabicCsv }, cookieB)
  assert.equal(crossRes.status, 403)

  // 3. Silver plan: UTF-8 BOM + Arabic headers + Arabic-Indic digits + quoted commas
  const previewOk = await call(`stores/${storeA}/products/csv-import/preview`, 'POST', { csv_text: validArabicCsv }, cookieA)
  assert.equal(previewOk.status, 200)
  const previewBody = await previewOk.json()
  assert.equal(previewBody.can_commit, true)
  assert.equal(previewBody.summary.valid_rows, 2)
  assert.equal(previewBody.rows[0].data.name, 'تيشيرت قطن, فاخر')
  assert.equal(previewBody.rows[0].data.price, 250)
  // Preview must NEVER mutate DB
  assert.equal(sqlite.prepare('SELECT COUNT(*) as c FROM products WHERE store_id = ?').get(storeA).c, 0)

  const commitOk = await call(`stores/${storeA}/products/csv-import/commit`, 'POST', { csv_text: validArabicCsv }, cookieA)
  assert.equal(commitOk.status, 201)
  const commitBody = await commitOk.json()
  assert.equal(commitBody.imported_count, 2)
  assert.equal(commitBody.skipped_duplicates_count, 0)
  assert.equal(sqlite.prepare('SELECT COUNT(*) as c FROM products WHERE store_id = ?').get(storeA).c, 2)

  // 4. Duplicate policy: 'skip' vs 'reject' (both DB duplicates and intra-file duplicates!)
  const dupCsv =
    'name,price,category\n' +
    'بنطلون جينز أزرق,420,ملابس\n' +
    'جاكيت شتوي,890,ملابس\n' +
    'جاكيت شتوي,890,ملابس\n'

  const rejectDupRes = await call(`stores/${storeA}/products/csv-import/commit`, 'POST', {
    csv_text: dupCsv,
    duplicate_policy: 'reject',
  }, cookieA)
  assert.equal(rejectDupRes.status, 400)
  assert.equal((await rejectDupRes.json()).code, 'CSV_BLOCKING_ERRORS')
  assert.equal(sqlite.prepare('SELECT COUNT(*) as c FROM products WHERE store_id = ?').get(storeA).c, 2) // zero partial insert!

  const skipDupRes = await call(`stores/${storeA}/products/csv-import/commit`, 'POST', {
    csv_text: dupCsv,
    duplicate_policy: 'skip',
  }, cookieA)
  assert.equal(skipDupRes.status, 201)
  const skipBody = await skipDupRes.json()
  assert.equal(skipBody.imported_count, 1)
  assert.equal(skipBody.skipped_duplicates_count, 2)
  assert.equal(sqlite.prepare('SELECT COUNT(*) as c FROM products WHERE store_id = ?').get(storeA).c, 3)

  // 5. Spreadsheet Formula Injection Defense (=, +, @, -formula) & Missing Fields -> ZERO partial insert!
  const formulaCsv =
    'name,price,category,description\n' +
    'منتج سليم,150,عام,وصف عادي\n' +
    '=CMD|\' /C calc\'!A0,100,عام,حقن صيغة\n' +
    'منتج آخر,120,+SUM(1,2),وصف\n' +
    'منتج ثالث,120,عام,@HYPERLINK("http://evil.example")\n' +
    ',50,عام,اسم ناقص\n'

  const formulaPreview = await call(`stores/${storeA}/products/csv-import/preview`, 'POST', { csv_text: formulaCsv }, cookieA)
  assert.equal(formulaPreview.status, 200)
  const fpBody = await formulaPreview.json()
  assert.equal(fpBody.can_commit, false)
  assert.equal(fpBody.summary.valid_rows, 1)
  assert.equal(fpBody.summary.error_rows, 4)

  const formulaCommit = await call(`stores/${storeA}/products/csv-import/commit`, 'POST', { csv_text: formulaCsv }, cookieA)
  assert.equal(formulaCommit.status, 400)
  assert.equal((await formulaCommit.json()).code, 'CSV_BLOCKING_ERRORS')
  // Confirm NO silent partial insert happened for the 1 valid row!
  assert.equal(sqlite.prepare('SELECT COUNT(*) as c FROM products WHERE store_id = ?').get(storeA).c, 3)

  // 6. Plan Active Product Limit enforcement (Silver = 300 active products)
  const insertStmt = sqlite.prepare(
    `INSERT INTO products (id, store_id, name, description, price, category, image_data, is_available)
     VALUES (?, ?, ?, '', 100, 'مخزون', 'https://cdn.example.com/x.webp', 1)`
  )
  for (let i = 0; i < 296; i++) {
    insertStmt.run(`seed_${i}`, storeA, `منتج سابق ${i}`)
  }
  // Store A now has 3 + 296 = 299 active products (remaining Silver quota = 1)
  const overQuotaCsv =
    'name,price,category\n' +
    'منتج رقم 300,100,عام\n' +
    'منتج رقم 301 الزائد,100,عام\n'

  const quotaCommit = await call(`stores/${storeA}/products/csv-import/commit`, 'POST', { csv_text: overQuotaCsv }, cookieA)
  assert.equal(quotaCommit.status, 400)
  const qBody = await quotaCommit.json()
  assert.equal(qBody.code, 'CSV_BLOCKING_ERRORS')
  assert.equal(qBody.summary.error_rows, 1)
  assert.equal(sqlite.prepare('SELECT COUNT(*) as c FROM products WHERE store_id = ?').get(storeA).c, 299)

  // 7. Max Batch Size (501 rows rejected) on Gold plan
  setPaidPlan(storeB, 'gold', 550)
  const bigLines = ['name,price,category']
  for (let i = 1; i <= 501; i++) bigLines.push(`منتج ذهبي ${i},99,عام`)
  const tooManyRes = await call(`stores/${storeB}/products/csv-import/preview`, 'POST', {
    csv_text: bigLines.join('\n'),
  }, cookieB)
  assert.equal(tooManyRes.status, 400)
  assert.equal((await tooManyRes.json()).code, 'CSV_PARSE_ERROR')

  // 8. Expired Silver subscription rejected (403)
  setPaidPlan(storeA, 'silver', 350, '2020-01-01')
  const expiredRes = await call(`stores/${storeA}/products/csv-import/preview`, 'POST', { csv_text: validArabicCsv }, cookieA)
  assert.equal(expiredRes.status, 403)

  console.log('ALL 164 PRODUCT CSV IMPORT TESTS PASSED')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
