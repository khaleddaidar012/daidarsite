const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { DatabaseSync } = require('node:sqlite')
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

function createMemoryD1() {
  const sqlite = new DatabaseSync(':memory:')
  const runStmt = (sql, params) => {
    const stmt = sqlite.prepare(sql)
    return {
      first: async () => stmt.get(...params) ?? null,
      all: async () => ({ results: stmt.all(...params) }),
      run: async () => ({ meta: stmt.run(...params) }),
    }
  }
  return {
    sqlite,
    DB: {
      prepare(sql) {
        return {
          bind: (...params) => runStmt(sql, params),
          ...runStmt(sql, []),
        }
      },
      async batch(stmts) {
        const out = []
        for (const s of stmts) out.push(await s.run())
        return out
      },
    },
  }
}

async function main() {
  const { sqlite, DB } = createMemoryD1()
  sqlite.exec(fs.readFileSync('migrations/0001_admin.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0006_admin_notifications.sql', 'utf8'))
  sqlite.exec('CREATE TABLE IF NOT EXISTS client_reviews (id TEXT PRIMARY KEY, client_name TEXT NOT NULL, client_role TEXT NOT NULL, rating INTEGER NOT NULL, comment TEXT NOT NULL, visible INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL)')
  sqlite.exec(fs.readFileSync('migrations/0033_portfolio_testimonials_showcase.sql', 'utf8'))

  const { onRequest: adminHandler } = loadTs('functions/api/admin/[[path]].ts')
  const { onRequestGet: publicProjects } = loadTs('functions/api/projects.ts')
  const { onRequestGet: publicReviews } = loadTs('functions/api/reviews.ts')
  const { projects: seedProjects, daidarProducts, resolveProjectSlug } = loadTs('src/data/projects.ts')
  const { migratedReviews } = loadTs('src/data/reviews.ts')

  // 1. Verify seed dataset integrity (8 client projects + 3 own products + 3 real reviews)
  assert.equal(seedProjects.length, 8, 'Expected 8 distinct client projects')
  assert.equal(daidarProducts.length, 3, 'Expected 3 separate Daidar own products')
  assert.equal(migratedReviews.length, 3, 'Expected 3 migrated real client reviews')

  const slugSet = new Set(seedProjects.map((p) => p.slug))
  assert.equal(slugSet.size, seedProjects.length, 'No duplicate project slugs allowed')
  assert.equal(resolveProjectSlug('nile-link-logistics'), 'nilelink-logistics')

  // Verify websites are separated from admin/desktop apps
  const alsahaWeb = seedProjects.find((p) => p.slug === 'al-saha-travel-web')
  const alsahaDesk = seedProjects.find((p) => p.slug === 'al-saha-travel-desktop')
  assert.ok(alsahaWeb && alsahaDesk)
  assert.equal(alsahaDesk.showcaseType, 'desktop_mock')
  assert.ok(alsahaWeb.relatedIds.includes('al-saha-travel-desktop'))
  assert.ok(alsahaDesk.relatedIds.includes('al-saha-travel-web'))

  const sparkWeb = seedProjects.find((p) => p.slug === 'spark-engineering-website')
  const sparkErp = seedProjects.find((p) => p.slug === 'spark-engineering-erp')
  assert.ok(sparkWeb && sparkErp)
  assert.equal(sparkErp.showcaseType, 'dashboard_mock')
  assert.ok(sparkWeb.relatedIds.includes('spark-engineering-erp'))

  const etqanWeb = seedProjects.find((p) => p.slug === 'etqan-website')
  const etqanSys = seedProjects.find((p) => p.slug === 'etqan-management-system')
  assert.ok(etqanWeb && etqanSys)

  // Verify every local portfolio WebP image referenced exists and is non-empty
  for (const p of [...seedProjects, ...daidarProducts]) {
    const paths = [p.image, ...(p.gallery || []).map((g) => g.url)].filter(Boolean)
    for (const imgPath of paths) {
      if (imgPath.startsWith('/portfolio/')) {
        const disk = path.resolve('public', imgPath.slice(1))
        assert.ok(fs.existsSync(disk), `Missing image on disk: ${disk}`)
        assert.ok(fs.statSync(disk).size > 2000, `Image too small/corrupt: ${disk}`)
      }
    }
  }

  // 2. Setup authenticated Admin session
  const password = 'showcase-admin-pass-2026'
  const salt = 'ab'.repeat(24)
  const hashHex = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('hex')
  const env = {
    DB,
    ADMIN_EMAIL: 'admin@daidar.test',
    ADMIN_PASSWORD_HASH: `${salt}:${hashHex}`,
  }

  const req = (subPath, method = 'GET', body, cookie, origin = 'https://test.example') =>
    new Request(`https://test.example/api/admin/${subPath}`, {
      method,
      headers: {
        ...(origin ? { Origin: origin } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })

  // Unauthenticated RBAC checks (must return 401)
  assert.equal((await adminHandler({ request: req('projects'), env })).status, 401)
  assert.equal((await adminHandler({ request: req('projects', 'POST', { title: 'x' }), env })).status, 401)
  assert.equal((await adminHandler({ request: req('reviews'), env })).status, 401)
  assert.equal((await adminHandler({ request: req('reviews', 'POST', { action: 'create' }), env })).status, 401)

  const loginRes = await adminHandler({
    request: req('login', 'POST', { email: env.ADMIN_EMAIL, password }),
    env,
  })
  assert.equal(loginRes.status, 200)
  const cookie = loginRes.headers.get('Set-Cookie').split(';')[0]

  // Cross-origin CSRF check (must return 403)
  assert.equal(
    (await adminHandler({ request: req('projects', 'POST', { title: 'csrf' }, cookie, 'https://evil.example'), env })).status,
    403
  )
  assert.equal(
    (await adminHandler({ request: req('reviews', 'POST', { action: 'create' }, cookie, 'https://evil.example'), env })).status,
    403
  )

  // 3. Full Project Admin CRUD + Gallery + Reorder + Slug Collision + Archive Masking
  const createRes = await adminHandler({
    request: req(
      'projects',
      'POST',
      {
        title: 'مشروع تجريبي متكامل',
        titleEn: 'Full Showcase Test Project',
        slug: 'custom-showcase-test',
        clientNameAr: 'شركة اختبار',
        category: 'desktop',
        showcaseType: 'desktop_mock',
        deliveryStatus: 'completed',
        status: 'published',
        featured: true,
        description: 'وصف تسويقي مختصر',
        challengeAr: 'تحدي حقيقي',
        solutionAr: 'حل برمجي منظم',
        businessValueAr: 'قيمة تشغيلية واضحة',
        featuresAr: ['ميزة ١', 'ميزة ٢'],
        technologiesAr: ['Windows', 'SQLite'],
        gallery: [
          { id: 'g1', url: '/portfolio/alsaha-web-desktop.webp', captionAr: 'لقطة ١', kind: 'windows' },
          { id: 'g2', url: '/portfolio/alsaha-web-mobile.webp', captionAr: 'لقطة ٢', kind: 'mobile' },
        ],
        relatedIds: ['al-saha-travel-web'],
        seoTitleAr: 'عنوان SEO مخصص',
      },
      cookie
    ),
    env,
  })
  assert.equal(createRes.status, 200)
  const created = (await createRes.json()).project
  assert.equal(created.slug, 'custom-showcase-test')
  assert.equal(created.gallery.length, 2)
  assert.equal(created.featured, true)

  // Duplicate slug guard -> 409
  const dupRes = await adminHandler({
    request: req('projects', 'POST', { title: 'مكرر', slug: 'custom-showcase-test', description: 'وصف', category: 'website' }, cookie),
    env,
  })
  assert.equal(dupRes.status, 409)

  // Reorder action
  const reorderRes = await adminHandler({
    request: req('projects', 'POST', { action: 'reorder', ids: [created.id, 'al-saha-travel-web'] }, cookie),
    env,
  })
  assert.equal(reorderRes.status, 200)

  // Archive hides full fields on public endpoint
  const archRes = await adminHandler({
    request: req('projects', 'POST', { id: created.id, title: created.titleAr, description: created.descriptionAr, status: 'archived' }, cookie),
    env,
  })
  assert.equal(archRes.status, 200)
  const pubProj = await (await publicProjects({ env })).json()
  const archivedPublic = pubProj.projects.find((p) => p.id === created.id)
  assert.equal(archivedPublic.status, 'archived')
  assert.equal(archivedPublic.challengeAr, undefined, 'Archived project details must not leak publicly')

  // 4. Full Reviews Admin CRUD + Project Linking + Logo Validation + Reorder + Archive
  const badLogoRes = await adminHandler({
    request: req(
      'reviews',
      'POST',
      {
        action: 'create',
        client_name: 'عميل اختبار',
        client_role: 'مدير',
        rating: 5,
        comment: 'تقييم اختباري جيد جدًا',
        company_logo: 'javascript:alert(1)',
      },
      cookie
    ),
    env,
  })
  assert.equal(badLogoRes.status, 422)

  const rev1Res = await adminHandler({
    request: req(
      'reviews',
      'POST',
      {
        action: 'create',
        client_name: 'عبدالله عبداللطيف',
        client_company: 'شركة الساحة ترافيل',
        client_role: 'مدير شركة الساحة ترافيل',
        rating: 5,
        comment: 'ممتاز جدا جدا الله يباركلك يارب علي الشغل والاهتمام',
        comment_en: 'Excellent work and attention to detail.',
        project_slug: 'al-saha-travel-web',
        featured: 1,
        status: 'published',
      },
      cookie
    ),
    env,
  })
  assert.ok([200, 201].includes(rev1Res.status))
  const rev1 = (await rev1Res.json()).review
  assert.equal(rev1.project_slug, 'al-saha-travel-web')

  const rev2Res = await adminHandler({
    request: req(
      'reviews',
      'POST',
      {
        action: 'create',
        client_name: 'عميل مخفي',
        client_role: 'مؤسس',
        rating: 4,
        comment: 'رأي مسودة غير منشور',
        status: 'hidden',
        visible: 0,
      },
      cookie
    ),
    env,
  })
  assert.ok([200, 201].includes(rev2Res.status))
  const rev2 = (await rev2Res.json()).review

  // Public reviews must return ONLY published/visible review (rev1) and never rev2
  const pubRevData = await (await publicReviews({ env })).json()
  assert.equal(pubRevData.reviews.length, 1)
  assert.equal(pubRevData.reviews[0].id, rev1.id)
  assert.equal(pubRevData.stats.count, 1)
  assert.equal(pubRevData.stats.average, 5)

  // Reorder reviews
  const revReorder = await adminHandler({
    request: req('reviews', 'POST', { action: 'reorder', ids: [rev2.id, rev1.id] }, cookie),
    env,
  })
  assert.equal(revReorder.status, 200)

  // Archive rev1 -> public reviews count drops to 0
  const revArchive = await adminHandler({
    request: req('reviews', 'POST', { action: 'archive', id: rev1.id }, cookie),
    env,
  })
  assert.equal(revArchive.status, 200)
  const pubRevAfter = await (await publicReviews({ env })).json()
  assert.equal(pubRevAfter.reviews.length, 0)

  console.log('PORTFOLIO_SHOWCASE_TESTS_OK: RBAC, CSRF, Projects CRUD/Gallery/Reorder/Archive, Reviews CRUD/Link/Reorder/Archive, Seed & WebP Media verified!')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
