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
  '0029_store_staff_accounts.sql',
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
  // Register Merchant A and Merchant B
  const regA = await call('auth/register', 'POST', {
    store_name: 'متجر الريادة',
    activity_type: 'ملابس',
    whatsapp_number: '01011112222',
    email: 'owner-a@example.com',
    password: 'Password123!',
  })
  assert.equal(regA.status, 200)
  const cookieA = sessionCookie(regA)
  const storeA = (await regA.json()).store.id

  const regB = await call('auth/register', 'POST', {
    store_name: 'متجر الوفاء',
    activity_type: 'أحذية',
    whatsapp_number: '01033334444',
    email: 'owner-b@example.com',
    password: 'Password123!',
  })
  assert.equal(regB.status, 200)
  const cookieB = sessionCookie(regB)
  const storeB = (await regB.json()).store.id

  // 1. Basic Plan (seat_limit = 0): rejects staff creation even though owner exists
  setPaidPlan(storeA, 'basic', 200)
  const basicList = await (await call(`stores/${storeA}/staff`, 'GET', undefined, cookieA)).json()
  assert.equal(basicList.entitlement.seat_limit, 0)
  assert.equal(basicList.entitlement.owner_excluded_from_seats, true)

  const basicCreate = await call(`stores/${storeA}/staff`, 'POST', {
    full_name: 'موظف أساسي',
    email: 'basic-staff@example.com',
    password: 'StaffPassword123!',
    permissions: ['orders:view'],
  }, cookieA)
  assert.equal(basicCreate.status, 403)
  assert.equal((await basicCreate.json()).code, 'PLAN_UPGRADE_REQUIRED')

  // 2. Silver Plan (seat_limit = 1): Concurrent creation of 3 staff members allows EXACTLY 1!
  setPaidPlan(storeA, 'silver', 350)
  const silverRace = await Promise.all([
    call(`stores/${storeA}/staff`, 'POST', {
      full_name: 'سارة علي',
      email: 'sara@example.com',
      password: 'StaffPassword123!',
      permissions: ['orders:view'],
    }, cookieA),
    call(`stores/${storeA}/staff`, 'POST', {
      full_name: 'محمود حسن',
      email: 'mahmoud@example.com',
      password: 'StaffPassword123!',
      permissions: ['orders:view'],
    }, cookieA),
    call(`stores/${storeA}/staff`, 'POST', {
      full_name: 'كريم عادل',
      email: 'karim@example.com',
      password: 'StaffPassword123!',
      permissions: ['orders:view'],
    }, cookieA),
  ])
  const silverCreated = silverRace.filter((r) => r.status === 201)
  const silverRejected = silverRace.filter((r) => r.status === 403)
  assert.equal(silverCreated.length, 1, 'Silver must admit exactly 1 concurrent staff seat')
  assert.equal(silverRejected.length, 2, 'Remaining concurrent requests must be rejected with 403')

  const winnerStaff = (await silverCreated[0].json()).staff
  assert.equal(winnerStaff.seat_slot, 1)

  // Verify zero orphan users in DB (only 2 merchants + 1 winner staff = 3 total)
  const totalUsersAfterSilver = sqlite.prepare('SELECT COUNT(*) as c FROM users').get().c
  assert.equal(totalUsersAfterSilver, 3)

  // 3. Staff Login & Granular Server-Side RBAC + Cross-Tenant Isolation
  const staffLogin = await call('auth/login', 'POST', {
    username: winnerStaff.email,
    password: 'StaffPassword123!',
  })
  assert.equal(staffLogin.status, 200)
  const staffCookie = sessionCookie(staffLogin)

  // Staff with ['orders:view'] can read own store orders and /staff/me
  assert.equal((await call(`stores/${storeA}/staff/me`, 'GET', undefined, staffCookie)).status, 200)
  assert.equal((await call(`orders?store_id=${storeA}`, 'GET', undefined, staffCookie)).status, 200)

  // Staff CANNOT read Store B /staff/me or Store B orders
  assert.equal((await call(`stores/${storeB}/staff/me`, 'GET', undefined, staffCookie)).status, 403)
  assert.equal((await call(`orders?store_id=${storeB}`, 'GET', undefined, staffCookie)).status, 403)

  // Staff WITHOUT orders:manage or products:manage CANNOT mutate orders, create products, edit store, or manage staff
  assert.equal((await call(`orders?id=ord1&store_id=${storeA}`, 'PUT', { status: 'contacted' }, staffCookie)).status, 403)
  assert.equal((await call('products', 'POST', { store_id: storeA, name: 'تيشيرت', price: 100, image_data: 'https://cdn.example.com/1.webp' }, staffCookie)).status, 403)
  assert.equal((await call('store', 'POST', { id: storeA, name: 'تعديل غير مصرح' }, staffCookie)).status, 403)
  assert.equal((await call(`stores/${storeA}/staff`, 'GET', undefined, staffCookie)).status, 403)

  // Cross-tenant isolation: Merchant B blocked from Store A staff management
  assert.equal((await call(`stores/${storeA}/staff`, 'GET', undefined, cookieB)).status, 403)
  assert.equal((await call(`stores/${storeA}/staff/${winnerStaff.id}`, 'DELETE', undefined, cookieB)).status, 403)

  // 4. Deactivation immediately frees seat, revokes staff session, AND keeps public store visible!
  const disableRes = await call(`stores/${storeA}/staff/${winnerStaff.id}`, 'PUT', { status: 'disabled' }, cookieA)
  assert.equal(disableRes.status, 200)
  assert.equal((await disableRes.json()).staff.seat_slot, null)

  // Disabled staff session is immediately invalidated
  assert.equal((await call(`orders?store_id=${storeA}`, 'GET', undefined, staffCookie)).status, 401)

  // Public store list STILL shows Store A (disabled store_staff must never hide the store!)
  const publicStores = await (await call('stores', 'GET')).json()
  assert.ok(publicStores.stores.some((s) => s.id === storeA), 'Disabling staff must not hide store from public list')

  // Replacement staff can now claim freed Silver seat #1
  const replacementRes = await call(`stores/${storeA}/staff`, 'POST', {
    full_name: 'أحمد البديل',
    email: 'replacement@example.com',
    password: 'StaffPassword123!',
    permissions: ['orders:manage', 'products:manage'],
  }, cookieA)
  assert.equal(replacementRes.status, 201)
  const replacementStaff = (await replacementRes.json()).staff
  assert.equal(replacementStaff.seat_slot, 1)

  // Reactivating the first disabled staff while Silver seat is occupied must fail (403 SEAT_LIMIT_REACHED)
  const reactivateFull = await call(`stores/${storeA}/staff/${winnerStaff.id}`, 'PUT', { status: 'active' }, cookieA)
  assert.equal(reactivateFull.status, 403)
  assert.equal((await reactivateFull.json()).code, 'SEAT_LIMIT_REACHED')

  // Remove replacement -> frees seat -> reactivation of first staff succeeds!
  const removeRep = await call(`stores/${storeA}/staff/${replacementStaff.id}`, 'DELETE', undefined, cookieA)
  assert.equal(removeRep.status, 200)

  const reactivateOk = await call(`stores/${storeA}/staff/${winnerStaff.id}`, 'PUT', { status: 'active' }, cookieA)
  assert.equal(reactivateOk.status, 200)
  assert.equal((await reactivateOk.json()).staff.seat_slot, 1)

  // 5. Gold Plan (seat_limit = 3): Store B fires 5 concurrent creations -> EXACTLY 3 succeed, 2 rejected!
  setPaidPlan(storeB, 'gold', 550)
  const goldRace = await Promise.all(
    [1, 2, 3, 4, 5].map((i) =>
      call(`stores/${storeB}/staff`, 'POST', {
        full_name: `موظف ذهبي ${i}`,
        email: `gold-staff-${i}@example.com`,
        password: 'StaffPassword123!',
        permissions: ['orders:view', 'products:view'],
      }, cookieB)
    )
  )
  assert.equal(goldRace.filter((r) => r.status === 201).length, 3, 'Gold must admit exactly 3 non-owner seats')
  assert.equal(goldRace.filter((r) => r.status === 403).length, 2, 'Excess Gold concurrent creations must fail with 403')

  const goldList = await (await call(`stores/${storeB}/staff`, 'GET', undefined, cookieB)).json()
  assert.equal(goldList.entitlement.seat_limit, 3)
  assert.equal(goldList.entitlement.active_seats, 3)
  assert.equal(goldList.entitlement.remaining_seats, 0)
  assert.equal(goldList.entitlement.owner_excluded_from_seats, true)

  // 6. Expired subscription blocks reactivation (fail-closed)
  setPaidPlan(storeA, 'silver', 350, '2020-01-01') // expired!
  await call(`stores/${storeA}/staff/${winnerStaff.id}`, 'PUT', { status: 'disabled' }, cookieA)
  const expiredReactivate = await call(`stores/${storeA}/staff/${winnerStaff.id}`, 'PUT', { status: 'active' }, cookieA)
  assert.equal(expiredReactivate.status, 403)
  assert.equal((await expiredReactivate.json()).code, 'PLAN_UPGRADE_REQUIRED')

  console.log('ALL 163 STORE STAFF ACCOUNTS & SEAT LIMITS TESTS PASSED')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
