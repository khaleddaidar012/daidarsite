const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')

function loadTs(filePath) {
  const src = fs.readFileSync(filePath, 'utf8')
  const transpiled = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const mod = { exports: {} }
  new Function('require', 'module', 'exports', transpiled)(require, mod, mod.exports)
  return mod.exports
}

const kpi = loadTs('shared/seo-kpi-contract.ts')

// 1. Market scope & origin integrity
assert.equal(kpi.SEO_MARKET_SCOPE.origin, 'https://daidarsoluations.com')
assert.equal(kpi.SEO_MARKET_SCOPE.primaryCountry, 'EG')
assert.equal(kpi.SEO_MARKET_SCOPE.timezone, 'Africa/Cairo')
assert.deepEqual([...kpi.SEO_MARKET_SCOPE.locales], ['ar', 'en'])

// 2. Branded vs Non-Branded classification (AR + EN + Arabic normalization)
for (const q of [
  'دعيدر للحلول البرمجية',
  'شركة دعيدر',
  'دُعيدر هب',
  'منصة متجري',
  'daidar solutions',
  'daidarsoluations.com',
  'daidarsolutions',
  'Matjari Egypt',
  'Daidar Flow POS',
]) {
  assert.equal(kpi.classifySearchQuery(q), 'branded', `expected branded: ${q}`)
}

for (const q of [
  'انشاء متجر الكتروني في مصر',
  'شركة برمجة مواقع في مصر',
  'حاسبة هامش الربح',
  'نموذج اكسل للمخزون',
  'ecommerce website cost in egypt',
  'custom ERP system Cairo',
  '',
  '   ',
]) {
  assert.equal(kpi.classifySearchQuery(q), 'non_branded', `expected non_branded: ${q}`)
}

// 3. KPI dictionary integrity & honest source status
assert.equal(kpi.SEO_KPI_DICTIONARY.length, 12)
const ids = new Set(kpi.SEO_KPI_DICTIONARY.map((item) => item.id))
assert.equal(ids.size, kpi.SEO_KPI_DICTIONARY.length, 'KPI IDs must be unique')

const gscKpis = kpi.SEO_KPI_DICTIONARY.filter((item) => item.authoritativeSource === 'gsc')
assert.ok(gscKpis.length >= 4)
for (const item of gscKpis) {
  assert.equal(item.sourceStatus, 'not_connected_requires_access', `GSC KPI ${item.id} must not claim connected`)
}

const paidKpi = kpi.SEO_KPI_DICTIONARY.find((item) => item.id === 'organic_paid_subscriptions')
assert.equal(paidKpi.layer, 'business_outcome')
assert.equal(paidKpi.authoritativeSource, 'd1_first_party')

// 4. Period comparison safety (never fabricate 0% or Infinity on missing/zero baseline)
const missing = kpi.safePeriodDelta(120, null)
assert.equal(missing.status, 'missing_baseline')
assert.equal(missing.percentChange, null)
assert.equal(missing.absoluteChange, null)

const zeroBase = kpi.safePeriodDelta(15, 0)
assert.equal(zeroBase.status, 'zero_baseline')
assert.equal(zeroBase.absoluteChange, 15)
assert.equal(zeroBase.percentChange, null)

const up = kpi.safePeriodDelta(150, 100)
assert.equal(up.status, 'comparable')
assert.equal(up.absoluteChange, 50)
assert.equal(up.percentChange, 50)

const down = kpi.safePeriodDelta(80, 100)
assert.equal(down.status, 'comparable')
assert.equal(down.absoluteChange, -20)
assert.equal(down.percentChange, -20)

console.log('Passed: SEO-003 KPI contract, branded/non-branded classifier, source statuses, and period delta safety.')
