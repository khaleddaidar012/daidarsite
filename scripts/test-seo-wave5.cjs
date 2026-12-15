const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const { DatabaseSync } = require('node:sqlite')

const moduleCache = new Map()

function loadTs(filePath) {
  const abs = path.resolve(filePath)
  if (moduleCache.has(abs)) return moduleCache.get(abs).exports

  const src = fs.readFileSync(abs, 'utf8')
  const transpiled = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText

  const mod = { exports: {} }
  moduleCache.set(abs, mod)

  function localRequire(spec) {
    if (spec.startsWith('.')) {
      const base = path.resolve(path.dirname(abs), spec)
      for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return loadTs(candidate)
        }
      }
    }
    return require(spec)
  }

  new Function('require', 'module', 'exports', transpiled)(localRequire, mod, mod.exports)
  return mod.exports
}

function makeDb(sqlite) {
  return {
    prepare(sql) {
      let args = []
      return {
        bind(...values) {
          args = values
          return this
        },
        async run() {
          const res = sqlite.prepare(sql).run(...args)
          return { meta: { changes: Number(res.changes) }, changes: Number(res.changes) }
        },
        async first() {
          return sqlite.prepare(sql).get(...args) || null
        },
        async all() {
          return { results: sqlite.prepare(sql).all(...args) }
        },
      }
    },
    async batch(statements) {
      const out = []
      for (const s of statements) out.push(await s.run())
      return out
    },
  }
}

async function main() {
  const intentCta = loadTs('shared/seo-intent-cta.ts')
  const convShared = loadTs('shared/seo-conversion-events.ts')
  const convLib = loadTs('functions/lib/seo-conversion-events.ts')
  const seoEventsEndpoint = loadTs('functions/api/seo-events.ts')
  const contactEndpoint = loadTs('functions/api/contact.ts')
  const integrationsLib = loadTs('functions/lib/seo-integrations.ts')
  const seoAdminLib = loadTs('functions/lib/seo-admin.ts')

  // 1. SEO-053 (Task 141): Intent-to-CTA matrix coverage
  assert.equal(intentCta.SEO_INTENT_CTA_MATRIX.length, 10)
  for (const row of intentCta.SEO_INTENT_CTA_MATRIX) {
    const ar = intentCta.resolveIntentCta(row.pageType, 'ar')
    const en = intentCta.resolveIntentCta(row.pageType, 'en')
    assert.ok(ar.primary.href && ar.secondary.href, `Missing AR CTA hrefs for ${row.pageType}`)
    assert.ok(en.primary.href && en.secondary.href, `Missing EN CTA hrefs for ${row.pageType}`)
  }

  // Prepare isolated in-memory SQLite DB with existing + new migrations
  const sqlite = new DatabaseSync(':memory:')
  sqlite.exec('PRAGMA foreign_keys = ON;')
  sqlite.exec(fs.readFileSync('migrations/0001_admin.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0002_employees.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0006_admin_notifications.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0032_seo_foundation.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0034_seo_conversion_events.sql', 'utf8'))

  sqlite.prepare(
    "INSERT INTO employees (id, name, job_title, email, password_hash, active, created_at) VALUES ('emp-no-seo', 'علي', 'مبيعات', 'ali@example.com', 'hash', 1, 1764153600000)"
  ).run()

  const env = {
    DB: makeDb(sqlite),
    ADMIN_EMAIL: 'admin@daidarsoluations.com',
    HUB_GOOGLE_CLIENT_ID: 'customer-sso-id-must-never-be-used-by-seo',
    HUB_GOOGLE_CLIENT_SECRET: 'customer-sso-secret-must-never-be-used-by-seo',
  }
  const adminActor = { id: 'admin', admin: true, name: 'الإدارة' }
  const noSeoEmp = { id: 'emp-no-seo', admin: false, name: 'علي' }

  // 2. SEO-054 (Task 142, P0): Client vs Server events, PII rejection, private paths, deduplication
  assert.equal(convShared.ALL_SEO_CONVERSION_EVENTS.length, 12)

  // 2a. Valid client event works and deduplicates idempotently
  const req1 = new Request('https://daidarsoluations.com/api/seo-events', {
    method: 'POST',
    headers: { Origin: 'https://daidarsoluations.com', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      event_name: 'view_pricing',
      dedupe_key: 'sess1:view_pricing:pricing',
      path: '/ar/pricing',
      locale: 'ar',
      referrer_host: 'https://www.google.com/search?q=something',
      service_or_product: 'pricing',
    }),
  })
  const res1 = await seoEventsEndpoint.onRequestPost({ request: req1, env })
  assert.equal(res1.status, 200)
  const body1 = await res1.json()
  assert.equal(body1.ok, true)
  assert.equal(body1.recorded, true)
  assert.equal(body1.deduplicated, false)

  // Duplicate event does NOT double-count
  const req1Dup = new Request('https://daidarsoluations.com/api/seo-events', {
    method: 'POST',
    headers: { Origin: 'https://daidarsoluations.com', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      event_name: 'view_pricing',
      dedupe_key: 'sess1:view_pricing:pricing',
      path: '/ar/pricing',
      locale: 'ar',
      referrer_host: 'google.com',
      service_or_product: 'pricing',
    }),
  })
  const res1Dup = await seoEventsEndpoint.onRequestPost({ request: req1Dup, env })
  assert.equal(res1Dup.status, 200)
  const body1Dup = await res1Dup.json()
  assert.equal(body1Dup.recorded, false)
  assert.equal(body1Dup.deduplicated, true)

  // 2b. Server-authoritative events rejected from browser client (403)
  for (const serverEvt of convShared.SERVER_SEO_CONVERSION_EVENTS) {
    const reqSrv = new Request('https://daidarsoluations.com/api/seo-events', {
      method: 'POST',
      headers: { Origin: 'https://daidarsoluations.com', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_name: serverEvt,
        dedupe_key: `spoof:${serverEvt}`,
        path: '/ar/contact',
      }),
    })
    const resSrv = await seoEventsEndpoint.onRequestPost({ request: reqSrv, env })
    assert.equal(resSrv.status, 403, `Expected 403 for spoofed server event ${serverEvt}`)
  }

  // 2c. PII & private path payloads rejected (422)
  const badPayloads = [
    { event_name: 'whatsapp_click', dedupe_key: 'user@example.com:click', path: '/ar/pricing' },
    { event_name: 'whatsapp_click', dedupe_key: '01025673799:click', path: '/ar/pricing' },
    { event_name: 'whatsapp_click', dedupe_key: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0', path: '/ar/pricing' },
    { event_name: 'view_pricing', dedupe_key: 'sess2:admin', path: '/admin' },
    { event_name: 'view_pricing', dedupe_key: 'sess2:emp', path: '/employee/dashboard' },
    { event_name: 'view_pricing', dedupe_key: 'sess2:rev', path: '/share-review-dr9x4k' },
  ]
  for (const bad of badPayloads) {
    const reqBad = new Request('https://daidarsoluations.com/api/seo-events', {
      method: 'POST',
      headers: { Origin: 'https://daidarsoluations.com', 'Content-Type': 'application/json' },
      body: JSON.stringify(bad),
    })
    const resBad = await seoEventsEndpoint.onRequestPost({ request: reqBad, env })
    assert.equal(resBad.status, 422, `Expected 422 for bad payload ${JSON.stringify(bad)}`)
  }

  // 2d. Contact endpoint: failed validation does NOT create conversion; confirmed email DOES
  const badContactReq = new Request('https://daidarsoluations.com/api/contact', {
    method: 'POST',
    headers: { Origin: 'https://daidarsoluations.com', 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'A', phone: '123', email: 'bad', service: 'system', description: 'short' }),
  })
  const badContactRes = await contactEndpoint.onRequestPost({ request: badContactReq, env: { ...env, RESEND_API_KEY: 'test-key' } })
  assert.equal(badContactRes.status, 422)
  const countBefore = sqlite.prepare("SELECT COUNT(*) AS c FROM seo_conversion_events WHERE event_source = 'server'").get().c
  assert.equal(countBefore, 0, 'Validation failure must never record server conversion')

  const origFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({ id: 'resend-ok' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    const goodContactReq = new Request('https://daidarsoluations.com/api/contact', {
      method: 'POST',
      headers: {
        Origin: 'https://daidarsoluations.com',
        Referer: 'https://daidarsoluations.com/ar/request',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'خالد محمد',
        phone: '+201025673799',
        email: 'client@example.com',
        service: 'system',
        description: 'نحتاج نظام إدارة مخزون ومبيعات مخصص لفرعين في دمياط والقاهرة.',
      }),
    })
    const goodContactRes = await contactEndpoint.onRequestPost({ request: goodContactReq, env: { ...env, RESEND_API_KEY: 'test-key' } })
    assert.equal(goodContactRes.status, 200)
  } finally {
    global.fetch = origFetch
  }

  const serverEvents = sqlite.prepare("SELECT event_name, path, service_or_product, dedupe_key FROM seo_conversion_events WHERE event_source = 'server'").all()
  assert.equal(serverEvents.length, 2)
  assert.deepEqual(serverEvents.map((r) => r.event_name).sort(), ['contact_form_submit', 'request_quote'])
  for (const row of serverEvents) {
    assert.equal(convShared.containsSeoPii(JSON.stringify(row)), false, 'No PII allowed in server conversion rows')
  }

  // 3. SEO-055..060 (Tasks 143..148): Integrations honest Not Connected + mocked connectors + RBAC
  const initialList = await integrationsLib.listSeoIntegrations(env)
  assert.equal(initialList.length, 5)
  const gscInit = initialList.find((i) => i.provider === 'gsc')
  const ga4Init = initialList.find((i) => i.provider === 'ga4')
  const bingInit = initialList.find((i) => i.provider === 'bing')
  const clarityInit = initialList.find((i) => i.provider === 'clarity')
  assert.equal(gscInit.status, 'not_connected')
  assert.equal(gscInit.credentials_configured, false, 'Must NEVER reuse HUB_GOOGLE_* customer SSO secrets')
  assert.equal(ga4Init.status, 'not_connected')
  assert.equal(bingInit.status, 'not_connected')
  assert.equal(clarityInit.status, 'disabled')

  // Unconfigured sync returns honest not_connected without fake metrics
  const gscNoCreds = await integrationsLib.syncGscMetrics(env, adminActor)
  assert.equal(gscNoCreds.ok, false)
  assert.equal(gscNoCreds.integration_status, 'not_connected')
  assert.equal(gscNoCreds.requires_access, true)

  // Mocked GSC 200 OK (Egypt branded vs non-branded + PII query & private path scrub)
  const envWithSecrets = {
    ...env,
    SEO_GSC_ACCESS_TOKEN: 'mock-gsc-token-secret',
    SEO_GA4_PROPERTY_ID: '123456789',
    SEO_GA4_ACCESS_TOKEN: 'mock-ga4-token-secret',
    SEO_PSI_API_KEY: 'mock-psi-key-secret',
    SEO_BING_API_KEY: 'mock-bing-key-secret',
  }

  const gscSync = await integrationsLib.syncGscMetrics(envWithSecrets, adminActor, {
    baseDelayMs: 0,
    fetchFn: async () =>
      new Response(
        JSON.stringify({
          rows: [
            { keys: ['دعيدر للحلول البرمجية', 'https://daidarsoluations.com/ar', 'MOBILE'], clicks: 40, impressions: 200, ctr: 0.2, position: 1.5 },
            { keys: ['انشاء متجر الكتروني في مصر', 'https://daidarsoluations.com/ar/pricing', 'MOBILE'], clicks: 25, impressions: 500, ctr: 0.05, position: 6.2 },
            { keys: ['secret@example.com', 'https://daidarsoluations.com/ar', 'DESKTOP'], clicks: 1, impressions: 2, ctr: 0.5, position: 1 },
            { keys: ['admin login', 'https://daidarsoluations.com/admin', 'DESKTOP'], clicks: 2, impressions: 10, ctr: 0.2, position: 3 },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      ),
  })
  assert.equal(gscSync.ok, true)
  assert.equal(gscSync.snapshot.totals.branded_clicks, 40)
  assert.equal(gscSync.snapshot.totals.non_branded_clicks, 25)
  assert.equal(gscSync.snapshot.top_rows.length, 2, 'PII query and /admin path must be filtered out')

  // Mocked GSC 429 quota error records sanitized error state
  const gsc429 = await integrationsLib.syncGscMetrics(envWithSecrets, adminActor, {
    baseDelayMs: 0,
    fetchFn: async () => new Response('quota exceeded', { status: 429 }),
  })
  assert.equal(gsc429.ok, false)
  assert.equal(gsc429.status, 429)
  assert.equal(gsc429.integration_status, 'error')

  // Mocked GA4 200 OK (query string stripped, separated from first_party, organic_keywords_available: false)
  const ga4Sync = await integrationsLib.syncGa4Metrics(envWithSecrets, adminActor, {
    baseDelayMs: 0,
    fetchFn: async () =>
      new Response(
        JSON.stringify({
          rows: [
            { dimensionValues: [{ value: '/ar/pricing?utm_source=google&token=abc' }], metricValues: [{ value: '120' }, { value: '95' }, { value: '8' }] },
            { dimensionValues: [{ value: '/admin' }], metricValues: [{ value: '5' }, { value: '2' }, { value: '0' }] },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      ),
  })
  assert.equal(ga4Sync.ok, true)
  assert.equal(ga4Sync.snapshot.organic_keywords_available, false)
  assert.equal(ga4Sync.snapshot.landing_pages.length, 1)
  assert.equal(ga4Sync.snapshot.landing_pages[0].path, '/ar/pricing')

  // Mocked PSI 200 OK: separates Lab vs missing CrUX Field, enforces cache, rejects private path
  let psiHits = 0
  const psiRun1 = await integrationsLib.runPageSpeedAudit(envWithSecrets, adminActor, {
    path: '/ar/pricing',
    strategy: 'mobile',
    baseDelayMs: 0,
    fetchFn: async () => {
      psiHits++
      return new Response(
        JSON.stringify({
          lighthouseResult: {
            fetchTime: '2026-12-15T20:00:00Z',
            categories: {
              performance: { score: 0.91 },
              accessibility: { score: 0.96 },
              'best-practices': { score: 0.95 },
              seo: { score: 1.0 },
            },
            audits: {
              'largest-contentful-paint': { numericValue: 1840 },
              'cumulative-layout-shift': { numericValue: 0.021 },
              'total-blocking-time': { numericValue: 95 },
            },
          },
          loadingExperience: { metrics: {} },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    },
  })
  assert.equal(psiRun1.ok, true)
  assert.equal(psiRun1.cached, false)
  assert.equal(psiRun1.snapshot.lab_lighthouse.performance, 91)
  assert.equal(psiRun1.snapshot.field_crux.available, false)
  assert.equal(psiRun1.snapshot.field_crux.lcp_ms, null, 'Missing CrUX must be null, never 0')

  const psiRun2 = await integrationsLib.runPageSpeedAudit(envWithSecrets, adminActor, {
    path: '/ar/pricing',
    strategy: 'mobile',
    fetchFn: async () => {
      psiHits++
      throw new Error('Should have hit 60-minute cache')
    },
  })
  assert.equal(psiRun2.ok, true)
  assert.equal(psiRun2.cached, true)
  assert.equal(psiHits, 1)

  const psiPrivate = await integrationsLib.runPageSpeedAudit(envWithSecrets, adminActor, { path: '/admin' })
  assert.equal(psiPrivate.ok, false)
  assert.equal(psiPrivate.status, 422)

  // Mocked Bing 200 OK: isolated source label
  const bingSync = await integrationsLib.syncBingMetrics(envWithSecrets, adminActor, {
    baseDelayMs: 0,
    fetchFn: async () =>
      new Response(
        JSON.stringify({ d: [{ Query: 'متجري دعيدر', Clicks: 12, Impressions: 140, AvgClickPosition: 2.3 }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      ),
  })
  assert.equal(bingSync.ok, true)
  assert.equal(bingSync.snapshot.source, 'bing')
  assert.match(bingSync.snapshot.source_note, /never merged with Google Search Console/i)

  // 4. Admin SEO API RBAC & Clarity lock
  const deniedEmpRes = await seoAdminLib.handleAdminSeoRequest(
    new Request('https://daidarsoluations.com/api/admin/seo/overview'),
    env,
    'overview',
    noSeoEmp
  )
  assert.equal(deniedEmpRes.status, 403)

  const overviewRes = await seoAdminLib.handleAdminSeoRequest(
    new Request('https://daidarsoluations.com/api/admin/seo/overview'),
    env,
    'overview',
    adminActor
  )
  assert.equal(overviewRes.status, 200)
  const overviewData = await overviewRes.json()
  assert.equal(overviewData.conversions.provider, 'first_party')
  assert.equal(overviewData.conversions.totals.confirmed_server_events, 2)
  assert.equal(overviewData.conversions.totals.all_events, 3)
  assert.equal(JSON.stringify(overviewData).includes('mock-gsc-token-secret'), false, 'Secrets must never leak into API responses')

  const clarityBlockRes = await seoAdminLib.handleAdminSeoRequest(
    new Request('https://daidarsoluations.com/api/admin/seo/integrations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: 'clarity', status: 'connected' }),
    }),
    env,
    'integrations',
    adminActor
  )
  assert.equal(clarityBlockRes.status, 422)

  console.log('SEO Wave 5 (Tasks 141-148) tests PASSED')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
