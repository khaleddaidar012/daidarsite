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
  '0032_d_booking.sql',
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
const { localDateTimeToUtcMs } = load('matjari/lib/d-booking.ts', { './auth': auth })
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

async function main() {
  // 0. Verify DST-safe Cairo timezone conversion (Winter UTC+2 vs Summer DST UTC+3)
  const winterUtc = localDateTimeToUtcMs('2026-01-15', '10:00', 'Africa/Cairo')
  const summerUtc = localDateTimeToUtcMs('2026-07-15', '10:00', 'Africa/Cairo')
  assert.equal(new Date(winterUtc).toISOString(), '2026-01-15T08:00:00.000Z', 'Cairo winter 10:00 must be 08:00Z (UTC+2)')
  assert.equal(new Date(summerUtc).toISOString(), '2026-07-15T07:00:00.000Z', 'Cairo summer DST 10:00 must be 07:00Z (UTC+3)')

  // Register Merchant A and Merchant B
  const regA = await call('auth/register', 'POST', {
    store_name: 'عيادة ومركز النور',
    activity_type: 'خدمات',
    whatsapp_number: '01011112222',
    email: 'book-a@example.com',
    password: 'Password123!',
  })
  const cookieA = sessionCookie(regA)
  const storeA = (await regA.json()).store.id

  const regB = await call('auth/register', 'POST', {
    store_name: 'مركز آخر',
    activity_type: 'خدمات',
    whatsapp_number: '01033334444',
    email: 'book-b@example.com',
    password: 'Password123!',
  })
  const cookieB = sessionCookie(regB)

  // 1. Create a 30-min service with 15-min buffer & configure a holiday
  const svcRes = await call(`stores/${storeA}/booking/services`, 'POST', {
    title: 'استشارة ومعاينة',
    duration_minutes: 30,
    buffer_minutes: 15,
    price: 0,
    staff_name: 'م. طارق',
    branch_name: 'فرع مدينة نصر',
    timezone: 'Africa/Cairo',
  }, cookieA)
  assert.equal(svcRes.status, 201)
  const service = (await svcRes.json()).service

  // Cross-tenant isolation check
  assert.equal((await call(`stores/${storeA}/booking/services`, 'GET', undefined, cookieB)).status, 403)
  assert.equal((await call(`stores/${storeA}/booking/appointments`, 'GET', undefined, cookieB)).status, 403)

  // Set holiday on 2026-12-25
  const holRes = await call(`stores/${storeA}/booking/services/${service.id}/availability`, 'PUT', {
    holidays: [{ holiday_date: '2026-12-25', reason: 'إجازة رسمية' }],
  }, cookieA)
  assert.equal(holRes.status, 200)

  const holidayAvail = await (await call(`public/stores/${storeA}/booking/availability?service_id=${service.id}&date=2026-12-25`)).json()
  assert.equal(holidayAvail.closed, true)
  assert.equal(holidayAvail.slots.length, 0)

  // 2. Concurrent booking from TWO devices for the EXACT same 10:00 slot on 2026-12-27 -> EXACTLY 1 succeeds!
  const race = await Promise.all([
    call(`public/stores/${storeA}/booking/appointments`, 'POST', {
      service_id: service.id,
      date: '2026-12-27',
      start_time: '10:00',
      customer_name: 'أحمد السري',
      customer_phone: '01099887766',
      notes: 'ملاحظة خاصة جدًا',
    }),
    call(`public/stores/${storeA}/booking/appointments`, 'POST', {
      service_id: service.id,
      date: '2026-12-27',
      start_time: '10:00',
      customer_name: 'خالد المنافس',
      customer_phone: '01011223344',
    }),
  ])
  const won = race.filter((r) => r.status === 201)
  const lost = race.filter((r) => r.status === 409)
  assert.equal(won.length, 1, 'Exactly one concurrent device must win the slot')
  assert.equal(lost.length, 1, 'Second concurrent device must receive 409 SLOT_CONFLICT')
  const booking1Payload = await won[0].json()
  const appt1 = booking1Payload.appointment
  const token1 = booking1Payload.manage_token
  assert.ok(token1 && token1.length >= 32)

  // 3. Public availability privacy check: ZERO customer names/phones/notes leaked!
  const pubAvailText = await (await call(`public/stores/${storeA}/booking/availability?service_id=${service.id}&date=2026-12-27`)).text()
  assert.ok(!pubAvailText.includes('أحمد السري'), 'Public availability must never leak customer name')
  assert.ok(!pubAvailText.includes('01099887766'), 'Public availability must never leak customer phone')
  assert.ok(!pubAvailText.includes('ملاحظة خاصة'), 'Public availability must never leak notes')

  // 4. Partial overlap (10:15) AND buffer overlap (10:30) MUST fail with 409; 10:45 succeeds!
  const overlap1 = await call(`public/stores/${storeA}/booking/appointments`, 'POST', {
    service_id: service.id,
    date: '2026-12-27',
    start_time: '10:15',
    customer_name: 'عميل متداخل',
    customer_phone: '01022223333',
  })
  assert.equal(overlap1.status, 409)

  const overlapBuffer = await call(`public/stores/${storeA}/booking/appointments`, 'POST', {
    service_id: service.id,
    date: '2026-12-27',
    start_time: '10:30',
    customer_name: 'عميل داخل الفاصل',
    customer_phone: '01022223333',
  })
  assert.equal(overlapBuffer.status, 409)

  const booking2Res = await call(`public/stores/${storeA}/booking/appointments`, 'POST', {
    service_id: service.id,
    date: '2026-12-27',
    start_time: '10:45',
    customer_name: 'سلمى حسام',
    customer_phone: '01044445555',
  })
  assert.equal(booking2Res.status, 201)

  // 5. Atomic reschedule into an OCCUPIED slot (10:45) MUST fail AND preserve original 10:00 slot & locks!
  const conflictResched = await call(`public/booking/manage/${token1}/reschedule`, 'POST', {
    date: '2026-12-27',
    start_time: '10:45',
  })
  assert.equal(conflictResched.status, 409)
  const conflictBody = await conflictResched.json()
  assert.equal(conflictBody.code, 'RESCHEDULE_CONFLICT')
  assert.equal(conflictBody.preserved_original, true)

  // Verify original appointment stayed at 10:00 AND its locks stayed intact!
  const appt1AfterFail = await (await call(`public/booking/manage/${token1}`, 'GET')).json()
  assert.equal(appt1AfterFail.appointment.start_time_local, '10:00')
  const origLocksCount = sqlite.prepare('SELECT COUNT(*) as c FROM booking_slot_locks WHERE appointment_id = ?').get(appt1.id).c
  assert.equal(origLocksCount, 3) // 30m duration + 15m buffer = 3 x 15m buckets!

  // 6. Reschedule to free slot (12:00) succeeds & releases 10:00
  const okResched = await call(`public/booking/manage/${token1}/reschedule`, 'POST', {
    date: '2026-12-27',
    start_time: '12:00',
  })
  assert.equal(okResched.status, 200)
  assert.equal((await okResched.json()).appointment.start_time_local, '12:00')

  // Merchant confirms appointment
  const confirmRes = await call(`stores/${storeA}/booking/appointments/${appt1.id}`, 'PUT', {
    status: 'confirmed',
    note: 'تم التأكيد هاتفيًا',
  }, cookieA)
  assert.equal(confirmRes.status, 200)
  assert.equal((await confirmRes.json()).appointment.status, 'confirmed')

  // 7. Cancel via manage link -> stops ALL pending reminders & releases slot locks!
  const cancelRes = await call(`public/booking/manage/${token1}/cancel`, 'POST')
  assert.equal(cancelRes.status, 200)

  const logsAndRem = await (await call(`stores/${storeA}/booking/appointments/${appt1.id}/logs`, 'GET', undefined, cookieA)).json()
  assert.ok(logsAndRem.reminders.every((r) => r.status === 'cancelled'), 'All pending reminders must be cancelled on booking cancel')
  assert.equal(sqlite.prepare('SELECT COUNT(*) as c FROM booking_slot_locks WHERE appointment_id = ?').get(appt1.id).c, 0)

  // 12:00 is immediately bookable again after cancellation!
  const rebook12 = await call(`public/stores/${storeA}/booking/appointments`, 'POST', {
    service_id: service.id,
    date: '2026-12-27',
    start_time: '12:00',
    customer_name: 'عميل جديد',
    customer_phone: '01077778888',
  })
  assert.equal(rebook12.status, 201)

  // 8. Expired manage token returns 410 TOKEN_EXPIRED
  sqlite.prepare('UPDATE booking_appointments SET manage_token_expires_at = ? WHERE id = ?').run(Date.now() - 1000, appt1.id)
  const expiredTok = await call(`public/booking/manage/${token1}`, 'GET')
  assert.equal(expiredTok.status, 410)

  console.log('ALL 295+296 D BOOKING AVAILABILITY & LIFECYCLE TESTS PASSED')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
