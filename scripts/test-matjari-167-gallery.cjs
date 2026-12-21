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

const PNG_1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
const IMG_1 = 'https://cdn.example.com/p1.webp'
const IMG_2 = 'https://cdn.example.com/p2.webp'
const IMG_3 = 'https://cdn.example.com/p3.webp'
const IMG_4 = 'https://cdn.example.com/p4.webp'

async function main() {
  // Register merchant A and merchant B
  const regA = await call('auth/register', 'POST', {
    store_name: 'متجر ألف',
    activity_type: 'ملابس',
    whatsapp_number: '01011112222',
    email: 'a@example.com',
    password: 'Password123!',
  })
  assert.equal(regA.status, 200)
  const cookieA = sessionCookie(regA)
  const storeA = (await regA.json()).store.id

  const regB = await call('auth/register', 'POST', {
    store_name: 'متجر باء',
    activity_type: 'أحذية',
    whatsapp_number: '01033334444',
    email: 'b@example.com',
    password: 'Password123!',
  })
  assert.equal(regB.status, 200)
  const cookieB = sessionCookie(regB)

  // 1. Create product with 0 images (explicit images: [])
  const res0 = await call('products', 'POST', { store_id: storeA, name: 'منتج بلا صور', price: 120, images: [] }, cookieA)
  assert.equal(res0.status, 200)
  const p0 = (await res0.json()).product
  assert.deepEqual(p0.images, [])
  assert.equal(p0.image_data, '')

  // 2. Create product with 1 image (data URI)
  const res1 = await call('products', 'POST', { store_id: storeA, name: 'منتج بصورة', price: 200, images: [PNG_1] }, cookieA)
  assert.equal(res1.status, 200)
  const p1 = (await res1.json()).product
  assert.deepEqual(p1.images, [PNG_1])
  assert.equal(p1.image_data, PNG_1)

  // 3. Create product with 3 images
  const res3 = await call('products', 'POST', { store_id: storeA, name: 'منتج ٣ صور', price: 350, images: [IMG_1, IMG_2, IMG_3] }, cookieA)
  assert.equal(res3.status, 200)
  const p3 = (await res3.json()).product
  assert.deepEqual(p3.images, [IMG_1, IMG_2, IMG_3])
  assert.equal(p3.image_data, IMG_1)

  // 4. Reject 4 images via direct API call (exceeds plan imagesPerProduct=3)
  const res4 = await call('products', 'POST', { store_id: storeA, name: 'منتج ٤ صور', price: 400, images: [IMG_1, IMG_2, IMG_3, IMG_4] }, cookieA)
  assert.equal(res4.status, 400)

  // 5. Reject unsafe/invalid image formats (SVG, HTTP, JS, oversize)
  for (const bad of [
    'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    'http://insecure.example.com/a.png',
    'javascript:alert(1)',
    'data:application/pdf;base64,AAAA',
    'https://cdn.example.com/' + 'a'.repeat(1_000_005),
  ]) {
    const r = await call('products', 'POST', { store_id: storeA, name: 'ملف مرفوض', price: 50, images: [bad] }, cookieA)
    assert.equal(r.status, 400, `Expected 400 for invalid image: ${bad.slice(0, 40)}`)
  }

  // 6. Reorder images via PUT & verify primary image_data mirrors index 0
  const reorderRes = await call(
    `products/${p3.id}`,
    'PUT',
    { name: 'منتج ٣ صور', price: 350, images: [IMG_3, IMG_1, IMG_2] },
    cookieA
  )
  assert.equal(reorderRes.status, 200)
  const reordered = (await reorderRes.json()).product
  assert.deepEqual(reordered.images, [IMG_3, IMG_1, IMG_2])
  assert.equal(reordered.image_data, IMG_3)

  // 7. Failed PUT (4 images) preserves existing product data and 3 images intact!
  const badPut = await call(
    `products/${p3.id}`,
    'PUT',
    { name: 'محاولة فاشلة', price: 999, images: [IMG_1, IMG_2, IMG_3, IMG_4] },
    cookieA
  )
  assert.equal(badPut.status, 400)
  const afterBadPut = await (await call(`products?store_id=${storeA}`, 'GET', undefined, cookieA)).json()
  const preserved = afterBadPut.products.find((x) => x.id === p3.id)
  assert.equal(preserved.name, 'منتج ٣ صور')
  assert.equal(preserved.price, 350)
  assert.deepEqual(preserved.images, [IMG_3, IMG_1, IMG_2])

  // 8. Legacy single-image row (images_json IS NULL) serializes cleanly as 1-image array
  sqlite
    .prepare("INSERT INTO products (id, store_id, name, description, price, category, image_data, images_json, is_available) VALUES ('legacy-p', ?, 'منتج قديم', '', 150, 'عام', ?, NULL, 1)")
    .run(storeA, IMG_2)
  const listWithLegacy = await (await call(`products?store_id=${storeA}`, 'GET', undefined, cookieA)).json()
  const legacyProd = listWithLegacy.products.find((x) => x.id === 'legacy-p')
  assert.deepEqual(legacyProd.images, [IMG_2])
  assert.equal(legacyProd.image_data, IMG_2)

  // 9. Historical order snapshot remains untouched when product images are edited or cleared
  sqlite
    .prepare("INSERT INTO orders (id, store_id, customer_name, customer_phone, items_json, total_price, status) VALUES ('ord-1', ?, 'عميل', '01055556666', ?, 350, 'new')")
    .run(storeA, JSON.stringify([{ product_id: p3.id, name: p3.name, price: 350, qty: 1, image_data: IMG_3 }]))
  const clearImgRes = await call(`products/${p3.id}`, 'PUT', { name: p3.name, price: 350, images: [] }, cookieA)
  assert.equal(clearImgRes.status, 200)
  const ordRow = sqlite.prepare("SELECT items_json FROM orders WHERE id='ord-1'").get()
  assert.equal(JSON.parse(ordRow.items_json)[0].image_data, IMG_3, 'Order snapshot must remain intact')

  // 10. Cross-tenant isolation: Merchant B cannot update Merchant A product images
  const crossRes = await call(`products/${p3.id}`, 'PUT', { name: 'اختراق', price: 1, images: [IMG_1] }, cookieB)
  assert.equal(crossRes.status, 403)

  console.log('Task 167 (Matjari 3-image product gallery & plan limits) tests PASSED')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
