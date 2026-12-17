const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

function loadTsModule(relPath) {
  const fullPath = path.resolve(__dirname, '..', relPath)
  const source = fs.readFileSync(fullPath, 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: fullPath,
  })
  const mod = { exports: {} }
  const fn = new Function('require', 'module', 'exports', outputText)
  fn(require, mod, mod.exports)
  return mod.exports
}

const mkt = loadTsModule('shared/marketing-analytics.ts')

// 1. TASK-03: Channel Attribution Normalization
assert.equal(mkt.normalizeMarketingChannel({ utm_source: 'facebook', utm_medium: 'cpc' }), 'facebook_ads')
assert.equal(mkt.normalizeMarketingChannel({ utm_source: 'fb_ads' }), 'facebook_ads')
assert.equal(mkt.normalizeMarketingChannel({ utm_source: 'instagram' }), 'instagram_ads')
assert.equal(mkt.normalizeMarketingChannel({ utm_source: 'google', utm_medium: 'cpc' }), 'google_ads')
assert.equal(mkt.normalizeMarketingChannel({ utm_source: 'google', utm_medium: 'organic' }), 'google_search')
assert.equal(mkt.normalizeMarketingChannel({ referrer: 'www.google.com' }), 'google_search')
assert.equal(mkt.normalizeMarketingChannel({ utm_source: 'whatsapp' }), 'whatsapp')
assert.equal(mkt.normalizeMarketingChannel({ ref: 'partner_123', utm_source: 'facebook' }), 'affiliate')
assert.equal(mkt.normalizeMarketingChannel({}), 'direct')
assert.equal(mkt.normalizeMarketingChannel({ utm_source: 'some_random_blog' }), 'unknown')

// 2. TASK-04: Engagement Duration Buckets (6 tiers)
assert.equal(mkt.classifyDurationBucket(0), 'lt_5s')
assert.equal(mkt.classifyDurationBucket(4.9), 'lt_5s')
assert.equal(mkt.classifyDurationBucket(5), '5_15s')
assert.equal(mkt.classifyDurationBucket(14), '5_15s')
assert.equal(mkt.classifyDurationBucket(15), '15_30s')
assert.equal(mkt.classifyDurationBucket(45), '30_60s')
assert.equal(mkt.classifyDurationBucket(120), '1_3m')
assert.equal(mkt.classifyDurationBucket(250), 'gt_3m')

// 3. TASK-05: 14-Stage Conversion Funnel & Biggest Drop-off Detection
const funnel = mkt.compute14StageFunnel({
  campaign_visit: 100,
  pricing_viewed: 60, // optional
  demo_opened: 12,    // optional
  start_clicked: 40,  // 60% drop from 100
  auth_started: 35,   // 12.5% drop from 40
  auth_succeeded: 10, // 71.4% drop from 35 -> BIGGEST DROP-OFF!
  registration_completed: 9,
  store_created: 7,
  first_product_added: 5,
  store_published: 4,
  trial_published: 4,
  first_real_order: 2,
  paid_activated: 1,
  subscription_renewed: 1,
})
assert.equal(funnel.stages.length, 14)
assert.equal(funnel.biggestDropoffStageId, 'auth_succeeded')
assert.equal(funnel.biggestDropoffPct, 71.4)
const startStage = funnel.stages.find((s) => s.id === 'start_clicked')
assert.equal(startStage.prev_stage_id, 'campaign_visit', 'Optional stages must not distort start_clicked denominator')
assert.equal(startStage.conversion_from_prev_pct, 40)

// 4. TASK-06: Technical Error PII Scrubbing
assert.equal(mkt.sanitizeTechErrorHint('user@example.com failed'), 'redacted')
assert.equal(mkt.sanitizeTechErrorHint('Bearer eyJhbGciOiJIUzI1NiJ9.abc'), 'redacted')
assert.equal(mkt.sanitizeTechErrorHint('call +201061532875'), 'redacted')
assert.equal(mkt.sanitizeTechErrorHint('ERR_GOOGLE_POPUP_CLOSED'), 'ERR_GOOGLE_POPUP_CLOSED')
assert.equal(mkt.sanitizeRoutePath('/ar/hub/stores?token=secret@x.com'), '/ar/hub/stores')

// 5. TASK-07: Null-Safe Campaign Economics (No Fake Metrics)
assert.equal(mkt.safeRoas(500, null), null)
assert.equal(mkt.safeRoas(500, 0), null)
assert.equal(mkt.safeRoas(null, 10000), null)
assert.equal(mkt.safeRoas(600, 20000), 3) // 600 EGP / 200 EGP = 3x
assert.equal(mkt.safeCostPerUnit(null, 10), null)
assert.equal(mkt.safeCostPerUnit(10000, 0), null)
assert.equal(mkt.safeCostPerUnit(10000, 4), 25) // 100 EGP / 4 = 25 EGP

// 6. TASK-08: 7-Segment Free-Trial CRM Classification
assert.equal(mkt.classifyTrialCrmStage({ hasStore: false, isPaidActive: false, hasProducts: false, isPublished: false, trialDaysLeft: null }), 'registered_no_store')
assert.equal(mkt.classifyTrialCrmStage({ hasStore: true, isPaidActive: false, hasProducts: false, isPublished: true, trialDaysLeft: 10 }), 'store_no_products')
assert.equal(mkt.classifyTrialCrmStage({ hasStore: true, isPaidActive: false, hasProducts: true, isPublished: false, trialDaysLeft: 10 }), 'products_not_published')
assert.equal(mkt.classifyTrialCrmStage({ hasStore: true, isPaidActive: false, hasProducts: true, isPublished: true, trialDaysLeft: 10 }), 'active_store')
assert.equal(mkt.classifyTrialCrmStage({ hasStore: true, isPaidActive: false, hasProducts: true, isPublished: true, trialDaysLeft: 2 }), 'trial_expiring')
assert.equal(mkt.classifyTrialCrmStage({ hasStore: true, isPaidActive: false, hasProducts: true, isPublished: true, trialDaysLeft: 0 }), 'trial_expired')
assert.equal(mkt.classifyTrialCrmStage({ hasStore: true, isPaidActive: true, hasProducts: true, isPublished: true, trialDaysLeft: 0 }), 'paid_subscriber')

// 7. TASK-09: Deterministic Recommendations Engine + Small-Sample Guardrail
const smallSampleInsights = mkt.generateMarketingInsights({
  totalVisitors: 8,
  fastBounceCount: 6,
  behaviorSessions: 8,
  viewedPricing: 3,
  startClicked: 2,
  authStarted: 1,
  authSucceeded: 1,
  accountsCreated: 1,
  storesCreated: 1,
  trialExpiredUnconverted: 0,
  paidSubscribers: 0,
  totalTrials: 1,
  techErrorsTotal: 0,
  slowLoadErrors: 0,
  authErrors: 0,
})
assert.ok(smallSampleInsights.some((i) => i.id === 'small_sample_guard' && i.confidence === 'low'))

const fullInsights = mkt.generateMarketingInsights({
  totalVisitors: 150,
  fastBounceCount: 85,
  behaviorSessions: 120,
  viewedPricing: 50,
  startClicked: 30,
  authStarted: 25,
  authSucceeded: 10,
  accountsCreated: 5,
  storesCreated: 2,
  trialExpiredUnconverted: 8,
  paidSubscribers: 0,
  totalTrials: 10,
  techErrorsTotal: 12,
  slowLoadErrors: 7,
  authErrors: 6,
})
const ids = new Set(fullInsights.map((i) => i.id))
assert.ok(ids.has('fast_bounce'))
assert.ok(ids.has('pricing_friction'))
assert.ok(ids.has('auth_friction'))
assert.ok(ids.has('store_creation_dropoff'))
assert.ok(ids.has('trial_conversion_gap'))
assert.ok(ids.has('technical_errors_alert'))
assert.ok(!ids.has('small_sample_guard'))

console.log('ALL MATJARI ADVANCED MARKETING ANALYTICS TESTS PASSED (7/7 suites)')
