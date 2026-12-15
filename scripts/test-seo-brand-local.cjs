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

const { DAIDAR_BRAND_ENTITY } = loadTs('src/data/brand-entity.ts')
const { buildOrganizationJsonLd } = loadTs('src/lib/seo.ts')
const { CANONICAL_URL_OWNERS } = loadTs('shared/seo-url-map.ts')

// 1. Official domain preserved verbatim
assert.equal(DAIDAR_BRAND_ENTITY.canonicalUrl, 'https://daidarsoluations.com')

// 2. Organization JSON-LD parity with Brand Entity Registry
const orgAr = buildOrganizationJsonLd('ar')
assert.equal(orgAr['@id'], DAIDAR_BRAND_ENTITY.entityId)
assert.equal(orgAr.name, DAIDAR_BRAND_ENTITY.nameAr)
assert.equal(orgAr.contactPoint.telephone, DAIDAR_BRAND_ENTITY.contact.phoneE164)
assert.equal(orgAr.contactPoint.email, DAIDAR_BRAND_ENTITY.contact.email)
assert.deepEqual(orgAr.sameAs, [...DAIDAR_BRAND_ENTITY.sameAs])
// Never fabricate a street address
assert.equal(orgAr.address, undefined, 'Must not fabricate unverified street address in Organization schema')

// 3. Footer contact parity
const footerSrc = fs.readFileSync(path.resolve('src/components/layout/Footer.tsx'), 'utf8')
assert.ok(footerSrc.includes(DAIDAR_BRAND_ENTITY.contact.email), 'Footer email must match Brand Entity')
assert.ok(footerSrc.includes(DAIDAR_BRAND_ENTITY.contact.whatsappUrl), 'Footer WhatsApp must match Brand Entity')
assert.ok(footerSrc.includes('/local/damietta'), 'Footer must link to /local/damietta')

// 4. Local Damietta URL map & sitemap parity
const damiettaOwner = CANONICAL_URL_OWNERS.find((o) => o.subPath === '/local/damietta')
assert.ok(damiettaOwner, '/local/damietta must exist in CANONICAL_URL_OWNERS')
assert.equal(damiettaOwner.status, 'live', '/local/damietta must be live')

const sitemapSrc = fs.readFileSync(path.resolve('src/app/sitemap.xml/route.ts'), 'utf8')
assert.ok(sitemapSrc.includes("'/local/damietta'"), 'sitemap.xml must include /local/damietta')

// 5. Required docs exist
for (const doc of [
  'docs/SEO_022_BRAND_ENTITY_REGISTRY.md',
  'docs/SEO_023_LOCAL_SEO_NAP_STRATEGY.md',
  'docs/SEO_024_LOCAL_PAGES_POLICY.md',
  'docs/SEO_025_GBP_BING_READINESS_PACK.md',
]) {
  assert.ok(fs.existsSync(path.resolve(doc)), `Missing required doc: ${doc}`)
}

console.log('SEO_BRAND_LOCAL_TESTS_OK: Brand Entity, NAP parity, /local/damietta, sitemap, URL map, and GBP/Bing docs verified!')
