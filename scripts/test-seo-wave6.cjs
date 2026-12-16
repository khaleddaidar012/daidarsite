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
  const seoAdmin = loadTs('functions/lib/seo-admin.ts')
  const sqlite = new DatabaseSync(':memory:')
  sqlite.exec('PRAGMA foreign_keys = ON;')
  sqlite.exec(fs.readFileSync('migrations/0001_admin.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0002_employees.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0024_articles_and_permissions.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0032_seo_foundation.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0034_seo_conversion_events.sql', 'utf8'))

  const env = { DB: makeDb(sqlite), ADMIN_EMAIL: 'admin@daidarsoluations.com' }
  const admin = { id: 'admin', admin: true, name: 'الإدارة' }

  const call = (subpath, method = 'GET', body) =>
    seoAdmin.handleAdminSeoRequest(
      new Request(`https://daidarsoluations.com/api/admin/seo/${subpath}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      env,
      subpath,
      admin
    )

  // 1. Cluster & Keyword Manager (SEO-062)
  const clusterRes = await call('keywords', 'POST', {
    kind: 'cluster',
    id: 'cluster-store-eg',
    name_ar: 'متاجر إلكترونية مصر',
    name_en: 'Egypt E-Commerce Stores',
    pillar_path: '/ar/products/matjari',
    primary_intent: 'transactional',
    priority: 'P0',
  })
  assert.equal(clusterRes.status, 200)

  const kwRes = await call('keywords', 'POST', {
    keyword: 'انشاء متجر الكتروني في مصر',
    locale: 'ar',
    cluster_id: 'cluster-store-eg',
    target_url: '/ar/products/matjari',
    priority: 'P0',
  })
  assert.equal(kwRes.status, 200)

  const kwList = await (await call('keywords')).json()
  assert.equal(kwList.clusters.length, 1)
  assert.equal(kwList.keywords.length, 1)
  assert.equal(kwList.keywords[0].volume_source, 'unverified_pending_gsc_kwp')

  // 2. Page SEO Manager + Revision Restore (SEO-063)
  const pageCreate = await (await call('pages', 'POST', {
    locale: 'ar',
    path: '/ar/pricing',
    page_type: 'pillar',
    title: 'أسعار متجري الرسمية بالجنيه المصري | دعيدر',
    description: 'باقات إنشاء متجر إلكتروني والأنظمة المخصصة في مصر بالجنيه المصري بدون مصاريف خفية.',
    change_note: 'نسخة أولى',
  })).json()
  assert.equal(pageCreate.ok, true)
  assert.equal(pageCreate.revision, 1)

  const pageUpdate = await (await call('pages', 'POST', {
    id: pageCreate.id,
    expected_revision: 1,
    locale: 'ar',
    path: '/ar/pricing',
    page_type: 'pillar',
    title: 'باقات وأسعار دعيدر الرسمية في مصر (EGP)',
    description: 'قارن باقات متجري الرسمية وتكلفة تطوير المواقع والأنظمة المخصصة في مصر بوضوح.',
    change_note: 'تحديث العنوان',
  })).json()
  assert.equal(pageUpdate.ok, true)
  assert.equal(pageUpdate.revision, 2)

  const pageRestore = await (await call('pages/restore', 'POST', {
    page_id: pageCreate.id,
    revision_number: 1,
  })).json()
  assert.equal(pageRestore.ok, true)
  assert.equal(pageRestore.revision, 3)

  // 3. Redirects + Loop Guard (SEO-065)
  const redirOk = await call('redirects', 'POST', { from_path: '/old-pricing', to_path: '/ar/pricing', status_code: 301 })
  assert.equal(redirOk.status, 200)
  const redirLoop = await call('redirects', 'POST', { from_path: '/ar/pricing', to_path: '/old-pricing', status_code: 301 })
  assert.equal(redirLoop.status, 422)

  // 4. Competitor & Content Gap Registry (SEO-067)
  const compBadUrl = await call('competitors', 'POST', {
    competitor_name: 'منافس اختبار',
    source_url: 'javascript:alert(1)',
    gap_summary: 'فجوة اختبار',
  })
  assert.equal(compBadUrl.status, 422)

  const compOk = await call('competitors', 'POST', {
    competitor_name: 'منصة متاجر عامة',
    source_url: 'https://example.com/pricing',
    target_daidar_path: '/ar/compare/ecommerce-platforms-egypt',
    gap_summary: 'عدم وضوح التسعير بالجنيه المصري والتجربة المجانية بدون بطاقة',
  })
  assert.equal(compOk.status, 200)
  const compList = await (await call('competitors')).json()
  assert.equal(compList.observations.length, 1)

  // 5. Evidence-Based Recommendations Workflow (SEO-068)
  const recCreate = await (await call('recommendations', 'POST', {
    title: 'إضافة رابط داخلي من صفحة الأدوات إلى الأسعار',
    path: '/ar/tools',
    priority: 'P1',
    source: 'crawl_audit',
    action_plan: 'ربط أداة حاسبة التكلفة مباشرة بصفحة /ar/pricing',
  })).json()
  assert.equal(recCreate.ok, true)

  const recApprove = await call('recommendations', 'POST', { id: recCreate.id, status: 'approved' })
  assert.equal(recApprove.status, 200)

  // 6. Overview summarizes real counts & honest statuses (SEO-061)
  const overview = await (await call('overview')).json()
  assert.equal(overview.inventory.seo_pages, 1)
  assert.equal(overview.inventory.seo_keywords, 1)
  assert.equal(overview.inventory.seo_clusters, 1)
  assert.equal(overview.inventory.articles_total, 0)
  assert.equal(overview.integrations.find((i) => i.provider === 'clarity').status, 'disabled')

  // 7. Verify AdminDashboard mounts SeoCenterManager
  const dashSrc = fs.readFileSync('src/components/admin/AdminDashboard.tsx', 'utf8')
  assert.match(dashSrc, /SeoCenterManager/)
  assert.match(dashSrc, /id:\s*'seo'/)

  console.log('SEO Wave 6 (Tasks 149-156 — DAIDAR SEO Center) tests PASSED')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
