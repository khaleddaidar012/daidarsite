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

const { INDUSTRY_SOLUTIONS } = loadTs('src/data/industries.ts')
const { CANONICAL_URL_OWNERS } = loadTs('shared/seo-url-map.ts')
const { getProjectBySlug } = loadTs('src/data/projects.ts')
const { getServiceBySlug } = loadTs('src/data/services.ts')
const { getFreeToolBySlug } = loadTs('src/data/tools.ts')

assert.equal(INDUSTRY_SOLUTIONS.length, 7, 'Expected 7 original industry solution pages')

const slugs = new Set()
const tokenSets = []

function tokenize(text) {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  )
}

for (const ind of INDUSTRY_SOLUTIONS) {
  assert.ok(!slugs.has(ind.slug), `Duplicate industry slug: ${ind.slug}`)
  slugs.add(ind.slug)

  // Verify URL map ownership & live status
  const owner = CANONICAL_URL_OWNERS.find((o) => o.subPath === `/industries/${ind.slug}`)
  assert.ok(owner, `Missing URL map owner for /industries/${ind.slug}`)
  assert.equal(owner.status, 'live', `URL map owner must be live for /industries/${ind.slug}`)
  assert.ok(owner.owningClusters.includes(ind.clusterId), `Cluster mismatch for ${ind.slug}`)

  // Verify SEO title fits cleanly under 70 chars when template suffix is added
  assert.ok(ind.seoTitleAr.length <= 52, `AR SEO title too long (${ind.seoTitleAr.length}): ${ind.seoTitleAr}`)
  assert.ok(ind.seoTitleEn.length <= 54, `EN SEO title too long (${ind.seoTitleEn.length}): ${ind.seoTitleEn}`)
  assert.ok(ind.seoDescAr.length >= 90 && ind.seoDescAr.length <= 175, `AR meta desc length out of range (${ind.seoDescAr.length}) for ${ind.slug}`)
  assert.ok(ind.seoDescEn.length >= 90 && ind.seoDescEn.length <= 175, `EN meta desc length out of range (${ind.seoDescEn.length}) for ${ind.slug}`)

  // Verify all referenced services, projects, and tools actually exist
  assert.ok(getServiceBySlug(ind.relatedServiceSlug), `Missing service ${ind.relatedServiceSlug} for ${ind.slug}`)
  for (const ps of ind.relatedPortfolioSlugs) {
    assert.ok(getProjectBySlug(ps), `Missing portfolio project ${ps} for ${ind.slug}`)
  }
  for (const tsSlug of ind.relatedToolSlugs) {
    assert.ok(getFreeToolBySlug(tsSlug), `Missing free tool ${tsSlug} for ${ind.slug}`)
  }

  // Ensure custom_only sectors do not route primary CTA to /hub/stores
  if (ind.deliveryPath === 'custom_only') {
    assert.ok(!ind.primaryHref('ar').includes('/hub/stores'), `Custom-only sector ${ind.slug} must not route primary CTA to Matjari`)
  }

  // Collect Arabic content tokens for anti-boilerplate Jaccard check
  const corpusAr = [
    ind.heroLeadAr,
    ...ind.painPointsAr.map((p) => `${p.title} ${p.detail}`),
    ind.readyVsCustomAr.readyOption,
    ind.readyVsCustomAr.customOption,
    ...ind.workflowStepsAr,
    ...ind.capabilitiesAr,
    ...ind.faqs.map((f) => `${f.qAr} ${f.aAr}`),
  ].join(' ')
  tokenSets.push({ slug: ind.slug, tokens: tokenize(corpusAr) })
}

// Anti-boilerplate pairwise Jaccard check (< 0.30 across every pair of industries)
let maxSim = 0
for (let i = 0; i < tokenSets.length; i++) {
  for (let j = i + 1; j < tokenSets.length; j++) {
    const a = tokenSets[i].tokens
    const b = tokenSets[j].tokens
    let inter = 0
    for (const tok of a) if (b.has(tok)) inter++
    const union = a.size + b.size - inter
    const sim = inter / Math.max(1, union)
    if (sim > maxSim) maxSim = sim
    assert.ok(
      sim < 0.3,
      `Boilerplate similarity too high (${sim.toFixed(2)}) between ${tokenSets[i].slug} and ${tokenSets[j].slug}`
    )
  }
}

const sitemapSrc = fs.readFileSync(path.resolve('src/app/sitemap.xml/route.ts'), 'utf8')
assert.ok(sitemapSrc.includes("'/industries'"), 'sitemap.xml must include /industries')
assert.ok(sitemapSrc.includes('INDUSTRY_SOLUTIONS'), 'sitemap.xml must include INDUSTRY_SOLUTIONS')

console.log(`SEO_INDUSTRIES_TESTS_OK: 7 original industry pages verified (max pairwise Jaccard similarity = ${maxSim.toFixed(3)} < 0.30)!`)
