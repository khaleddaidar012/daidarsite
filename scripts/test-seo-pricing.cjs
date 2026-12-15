const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

function loadTs(filePath) {
  const full = path.resolve(filePath)
  const source = fs.readFileSync(full, 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const mod = { exports: {} }
  const customRequire = (spec) => {
    if (spec.startsWith('@/')) {
      const resolved = path.resolve('src', spec.slice(2))
      for (const cand of [resolved, `${resolved}.ts`, path.join(resolved, 'index.ts')]) {
        if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return loadTs(cand)
      }
    }
    if (spec.startsWith('.')) {
      const resolved = path.resolve(path.dirname(full), spec)
      for (const cand of [resolved, `${resolved}.ts`, path.join(resolved, 'index.ts')]) {
        if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return loadTs(cand)
      }
    }
    return require(spec)
  }
  new Function('require', 'module', 'exports', outputText)(customRequire, mod, mod.exports)
  return mod.exports
}

const { STORE_PLANS } = loadTs('matjari/lib/subscription-plans.ts')
const { systemManagementPlans } = loadTs('src/lib/system-management.ts')
const { MATJARI_PRICING_TIERS, SYSTEM_MANAGEMENT_TIERS, PRICING_FAQS } = loadTs('src/data/pricing.ts')
const { buildMatjariSoftwareJsonLd, buildPricingCatalogJsonLd } = loadTs('src/lib/seo.ts')
const { CANONICAL_URL_OWNERS } = loadTs('shared/seo-url-map.ts')

// 1. Verify exact parity between Matjari central plan catalog and pricing page data
assert.equal(MATJARI_PRICING_TIERS.length, Object.keys(STORE_PLANS).length)
for (const tier of MATJARI_PRICING_TIERS) {
  const src = STORE_PLANS[tier.id]
  assert.ok(src, `Unknown plan id: ${tier.id}`)
  assert.equal(tier.monthlyEgp, src.monthlyPrice, `Price mismatch for ${tier.id}`)
  assert.equal(tier.currency, src.currency, `Currency mismatch for ${tier.id}`)
  assert.equal(tier.activeProductLimit, src.activeProductLimit, `Product limit mismatch for ${tier.id}`)
  assert.equal(tier.themeLimit, src.themeLimit, `Theme limit mismatch for ${tier.id}`)
}

// 2. Verify exact parity for system management plans
assert.equal(SYSTEM_MANAGEMENT_TIERS.length, systemManagementPlans.length)
for (let i = 0; i < systemManagementPlans.length; i++) {
  assert.equal(SYSTEM_MANAGEMENT_TIERS[i].hoursPerDay, systemManagementPlans[i].hours)
  assert.equal(SYSTEM_MANAGEMENT_TIERS[i].monthlyEgp, systemManagementPlans[i].price)
}

// 3. Verify JSON-LD structured data matches exact source numbers
const swAr = buildMatjariSoftwareJsonLd('ar')
assert.equal(swAr.offers.priceCurrency, 'EGP')
assert.equal(swAr.offers.lowPrice, String(STORE_PLANS.basic.monthlyPrice))
assert.equal(swAr.offers.highPrice, String(STORE_PLANS.gold.monthlyPrice))
assert.equal(swAr.offers.offerCount, '3')
assert.equal(swAr.offers.offers.length, 3)

const catEn = buildPricingCatalogJsonLd('en')
assert.equal(catEn['@type'], 'OfferCatalog')
assert.equal(catEn.itemListElement.length, 3 + systemManagementPlans.length)
assert.deepEqual(
  catEn.itemListElement.map((o) => Number(o.price)),
  [
    STORE_PLANS.basic.monthlyPrice,
    STORE_PLANS.silver.monthlyPrice,
    STORE_PLANS.gold.monthlyPrice,
    ...systemManagementPlans.map((p) => p.price),
  ]
)

// 4. Verify SEO URL map & sitemap wiring
const pricingOwner = CANONICAL_URL_OWNERS.find((o) => o.subPath === '/pricing')
assert.ok(pricingOwner, '/pricing must exist in CANONICAL_URL_OWNERS')
assert.equal(pricingOwner.status, 'live', '/pricing must be marked live')

const sitemapSrc = fs.readFileSync(path.resolve('src/app/sitemap.xml/route.ts'), 'utf8')
assert.ok(sitemapSrc.includes("'/pricing'"), 'sitemap.xml must include /pricing')

assert.ok(PRICING_FAQS.length >= 4, 'Pricing FAQ should include clear answers')

console.log('SEO_PRICING_TESTS_OK: 100% parity across STORE_PLANS, systemManagementPlans, /pricing, JSON-LD, sitemap, and URL map!')
