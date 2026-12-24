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
  '0028_merchant_crm_pipeline.sql',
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
const { merchantCrmRoutes } = load('matjari/lib/merchant-crm.ts')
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
  // 1. Register Merchant A and Merchant B
  const regA = await call('auth/register', 'POST', {
    store_name: 'متجر النور',
    activity_type: 'ملابس',
    whatsapp_number: '01011112222',
    email: 'crm-a@example.com',
    password: 'Password123!',
  })
  assert.equal(regA.status, 200)
  const cookieA = sessionCookie(regA)
  const storeA = (await regA.json()).store.id

  const regB = await call('auth/register', 'POST', {
    store_name: 'متجر الأمل',
    activity_type: 'أحذية',
    whatsapp_number: '01033334444',
    email: 'crm-b@example.com',
    password: 'Password123!',
  })
  assert.equal(regB.status, 200)
  const cookieB = sessionCookie(regB)
  const storeB = (await regB.json()).store.id

  // 2. Same customer phone allowed in TWO DIFFERENT stores (isolated tenant CRM!)
  const createCA = await call(`stores/${storeA}/crm/contacts`, 'POST', {
    full_name: 'أحمد <b>سالم</b>',
    phone: '01099887766',
    source: 'whatsapp',
    consent_contact: true,
    notes: 'عميل جملة محتمل',
  }, cookieA)
  assert.equal(createCA.status, 201)
  const contactA = (await createCA.json()).contact
  assert.equal(contactA.full_name, 'أحمد سالم') // HTML sanitized
  assert.equal(contactA.phone_normalized, '01099887766')
  assert.equal(contactA.consent_contact, 1)

  const createCB = await call(`stores/${storeB}/crm/contacts`, 'POST', {
    full_name: 'أحمد سالم',
    phone: '+20 109 988 7766',
    source: 'storefront',
    consent_contact: false,
  }, cookieB)
  assert.equal(createCB.status, 201)
  const contactB = (await createCB.json()).contact
  assert.equal(contactB.store_id, storeB)
  assert.notEqual(contactB.id, contactA.id)

  // 3. Duplicate phone in SAME store returns 409 manual merge suggestion (NO auto-merge!)
  const dupRes = await call(`stores/${storeA}/crm/contacts`, 'POST', {
    full_name: 'أحمد سالم مكرر',
    phone: '+201099887766',
    source: 'manual',
  }, cookieA)
  assert.equal(dupRes.status, 409)
  const dupData = await dupRes.json()
  assert.equal(dupData.code, 'DUPLICATE_CONTACT_SUGGESTION')
  assert.equal(dupData.requires_manual_merge, true)
  assert.equal(dupData.duplicate_suggestion.existing_contact_id, contactA.id)

  // Verify count in storeA is still 1 (no auto-merge and no silent overwrite)
  const listA = await call(`stores/${storeA}/crm/contacts`, 'GET', undefined, cookieA)
  assert.equal(listA.status, 200)
  assert.equal((await listA.json()).contacts.length, 1)

  // 4. Cross-tenant isolation: Merchant B blocked with 403 on Store A endpoints
  assert.equal((await call(`stores/${storeA}/crm/contacts`, 'GET', undefined, cookieB)).status, 403)
  assert.equal((await call(`stores/${storeA}/crm/contacts/export`, 'GET', undefined, cookieB)).status, 403)
  assert.equal((await call(`stores/${storeA}/crm/deals`, 'GET', undefined, cookieB)).status, 403)
  assert.equal((await call(`stores/${storeA}/crm/followups`, 'GET', undefined, cookieB)).status, 403)

  // 5. Export permission: Staff without crm:export gets 403, Merchant owner gets 200
  const staffActorNoExport = { id: 'staff_1', role: 'staff', store_id: storeA, permissions: ['crm:read'] }
  const staffExportRes = await merchantCrmRoutes(
    new Request(`https://test.example/api/stores/${storeA}/crm/contacts/export`, { method: 'GET' }),
    DB,
    staffActorNoExport,
    `stores/${storeA}/crm/contacts/export`,
    { 'Content-Type': 'application/json' }
  )
  assert.equal(staffExportRes.status, 403)

  const staffActorWithExport = { id: 'staff_2', role: 'staff', store_id: storeA, permissions: ['crm:export'] }
  const staffExportOk = await merchantCrmRoutes(
    new Request(`https://test.example/api/stores/${storeA}/crm/contacts/export`, { method: 'GET' }),
    DB,
    staffActorWithExport,
    `stores/${storeA}/crm/contacts/export`,
    { 'Content-Type': 'application/json' }
  )
  assert.equal(staffExportOk.status, 200)

  const ownerExportRes = await call(`stores/${storeA}/crm/contacts/export`, 'GET', undefined, cookieA)
  assert.equal(ownerExportRes.status, 200)
  const ownerExportJson = await ownerExportRes.json()
  assert.equal(ownerExportJson.count, 1)

  // 6. Deal pipeline: create 2 deals (1 open, 1 won with confirmed paid revenue) — strictly separate totals!
  const openDealRes = await call(`stores/${storeA}/crm/deals`, 'POST', {
    contact_id: contactA.id,
    title: 'طلبية ملابس شتوي جملة',
    stage: 'proposal',
    expected_value: 15000,
    next_action: 'إرسال كتالوج الأسعار',
    due_at: '2026-12-30',
  }, cookieA)
  assert.equal(openDealRes.status, 201)
  const openDeal = (await openDealRes.json()).deal

  const wonDealRes = await call(`stores/${storeA}/crm/deals`, 'POST', {
    contact_id: contactA.id,
    title: 'طلبية أولية مدفوعة',
    stage: 'qualified',
    expected_value: 4000,
  }, cookieA)
  assert.equal(wonDealRes.status, 201)
  const wonDeal = (await wonDealRes.json()).deal

  const markWon = await call(`stores/${storeA}/crm/deals/${wonDeal.id}`, 'PUT', {
    stage: 'won',
    paid_revenue: 3800,
  }, cookieA)
  assert.equal(markWon.status, 200)

  const dealsList = await call(`stores/${storeA}/crm/deals`, 'GET', undefined, cookieA)
  assert.equal(dealsList.status, 200)
  const dealsBody = await dealsList.json()
  assert.equal(dealsBody.summary.total_deals, 2)
  assert.equal(dealsBody.summary.pipeline_expected_value, 15000) // ONLY open deal expected value!
  assert.equal(dealsBody.summary.confirmed_paid_revenue, 3800)   // ONLY won deal paid revenue!

  // 7. Follow-up creation with idempotency_key deduplicates without creating duplicate records
  const fup1 = await call(`stores/${storeA}/crm/followups`, 'POST', {
    deal_id: openDeal.id,
    title: 'مكالمة تأكيد الكمية',
    due_at: '2026-12-28',
    idempotency_key: 'confirm-qty-001',
  }, cookieA)
  assert.equal(fup1.status, 201)
  const fup1Body = await fup1.json()
  assert.equal(fup1Body.followup.status, 'pending')

  const fupDup = await call(`stores/${storeA}/crm/followups`, 'POST', {
    deal_id: openDeal.id,
    title: 'مكالمة تأكيد الكمية',
    due_at: '2026-12-28',
    idempotency_key: 'confirm-qty-001',
  }, cookieA)
  assert.equal(fupDup.status, 200)
  const fupDupBody = await fupDup.json()
  assert.equal(fupDupBody.deduplicated, true)
  assert.equal(fupDupBody.followup.id, fup1Body.followup.id)

  // 8. Owner reassignment logs owner_change AND transfers pending follow-ups to new owner
  const reassign = await call(`stores/${storeA}/crm/deals/${openDeal.id}`, 'PUT', {
    owner_id: 'sales_rep_omar',
  }, cookieA)
  assert.equal(reassign.status, 200)

  const followupsAfterReassign = await (await call(`stores/${storeA}/crm/followups`, 'GET', undefined, cookieA)).json()
  assert.equal(followupsAfterReassign.followups.length, 1)
  assert.equal(followupsAfterReassign.followups[0].owner_id, 'sales_rep_omar')

  // 9. Closing deal as lost requires loss_reason (400 without it), then auto-cancels pending reminders!
  const lostNoReason = await call(`stores/${storeA}/crm/deals/${openDeal.id}`, 'PUT', {
    stage: 'lost',
  }, cookieA)
  assert.equal(lostNoReason.status, 400)

  const lostOk = await call(`stores/${storeA}/crm/deals/${openDeal.id}`, 'PUT', {
    stage: 'lost',
    loss_reason: 'العميل فضّل تأجيل الطلبية للشهر القادم',
  }, cookieA)
  assert.equal(lostOk.status, 200)
  const lostOkBody = await lostOk.json()
  assert.equal(lostOkBody.cancelled_reminders, 1)
  assert.equal(lostOkBody.deal.stage, 'lost')

  const followupsAfterClose = await (await call(`stores/${storeA}/crm/followups`, 'GET', undefined, cookieA)).json()
  assert.equal(followupsAfterClose.followups[0].status, 'cancelled')

  // Adding a follow-up to a closed deal must be blocked (409)
  const closedFupRes = await call(`stores/${storeA}/crm/followups`, 'POST', {
    deal_id: openDeal.id,
    title: 'تذكير متأخر',
    due_at: '2027-01-05',
  }, cookieA)
  assert.equal(closedFupRes.status, 409)

  // 10. Audit logs contain created, owner_change, and stage_change
  const logsRes = await call(`stores/${storeA}/crm/deals/${openDeal.id}/logs`, 'GET', undefined, cookieA)
  assert.equal(logsRes.status, 200)
  const logTypes = (await logsRes.json()).logs.map((l) => l.event_type)
  assert.ok(logTypes.includes('created'))
  assert.ok(logTypes.includes('owner_change'))
  assert.ok(logTypes.includes('stage_change'))

  // Cross-tenant logs check
  assert.equal((await call(`stores/${storeA}/crm/deals/${openDeal.id}/logs`, 'GET', undefined, cookieB)).status, 403)

  console.log('ALL 293+294 MERCHANT CRM & PIPELINE TESTS PASSED')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
