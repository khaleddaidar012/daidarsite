const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const { DatabaseSync } = require('node:sqlite')

function loadTs(filePath) {
  const src = fs.readFileSync(filePath, 'utf8')
  const transpiled = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const mod = { exports: {} }
  new Function('require', 'module', 'exports', transpiled)(require, mod, mod.exports)
  return mod.exports
}

const seoLib = loadTs('functions/lib/seo-foundation.ts')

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
  const sqlite = new DatabaseSync(':memory:')
  sqlite.exec('PRAGMA foreign_keys = ON;')
  // 1. Apply existing core migrations first to verify zero impact on existing tables
  sqlite.exec(fs.readFileSync('migrations/0001_admin.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0002_employees.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0024_articles_and_permissions.sql', 'utf8'))

  sqlite.prepare(
    "INSERT INTO employees (id, name, job_title, email, password_hash, active, created_at) VALUES ('emp-1', 'أحمد', 'مطور', 'emp1@example.com', 'hash', 1, 1764153600000)"
  ).run()
  sqlite.prepare(
    "INSERT INTO employees (id, name, job_title, email, password_hash, active, created_at) VALUES ('emp-2', 'سارة', 'محتوى', 'emp2@example.com', 'hash', 1, 1764153600000)"
  ).run()

  const env = { DB: makeDb(sqlite) }
  const adminActor = { id: 'admin', admin: true, name: 'الإدارة' }
  const emp1 = { id: 'emp-1', admin: false, name: 'أحمد' }
  const emp2 = { id: 'emp-2', admin: false, name: 'سارة' }

  // 2. Deny-by-default before migration is applied
  assert.deepEqual(await seoLib.seoRights(env, emp1), {
    seo_view: 0,
    seo_edit_meta: 0,
    seo_manage_keywords: 0,
    seo_manage_audits: 0,
    seo_manage_integrations: 0,
  })

  // 3. Apply 0032 migration and confirm idempotent ensureSeoFoundation
  sqlite.exec(fs.readFileSync('migrations/0032_seo_foundation.sql', 'utf8'))
  await seoLib.ensureSeoFoundation(env)

  // Existing tables remain untouched
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM employees').get().n, 2)
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM article_categories').get().n, 5)

  // 4. RBAC enforcement & least-privilege tests
  assert.equal((await seoLib.setSeoPermissions(env, emp1, { employee_id: 'emp-2', can_view: 1 })).status, 403)
  assert.equal((await seoLib.setSeoPermissions(env, adminActor, { employee_id: 'emp-1', can_view: 0, can_edit_meta: 1 })).status, 422)
  assert.equal((await seoLib.setSeoPermissions(env, adminActor, { employee_id: 'emp-1', can_view: 1, can_edit_meta: 0 })).ok, true)
  assert.equal((await seoLib.setSeoPermissions(env, adminActor, { employee_id: 'emp-2', can_view: 1, can_edit_meta: 1 })).ok, true)

  // View-only employee cannot create/edit pages
  const deniedCreate = await seoLib.upsertSeoPageWithRevision(env, emp1, {
    locale: 'ar',
    path: '/ar/services/websites',
    page_type: 'service',
    title: 'تصميم مواقع إلكترونية في مصر',
    description: 'تصميم وبرمجة مواقع إلكترونية سريعة للشركات في مصر مع دعم كامل لمحركات البحث.',
  })
  assert.equal(deniedCreate.ok, false)
  assert.equal(deniedCreate.status, 403)

  // Private path and wrong domain canonical rejected
  assert.equal(
    (
      await seoLib.upsertSeoPageWithRevision(env, emp2, {
        locale: 'ar',
        path: '/admin',
        page_type: 'pillar',
        title: 'لوحة الإدارة',
        description: 'وصف لا يجب السماح به لمسار خاص وإداري داخل النظام.',
      })
    ).status,
    422
  )
  assert.equal(
    (
      await seoLib.upsertSeoPageWithRevision(env, emp2, {
        locale: 'ar',
        path: '/ar/services/websites',
        page_type: 'service',
        title: 'تصميم مواقع إلكترونية في مصر',
        description: 'وصف صالح لاختبار رفض النطاق الخاطئ في الرابط الأساسي.',
        canonical_url: 'https://daidarsolutions.com/ar/services/websites',
      })
    ).status,
    422
  )

  // 5. Create, uniqueness, optimistic lock, and restorable revisions
  const created = await seoLib.upsertSeoPageWithRevision(env, emp2, {
    locale: 'ar',
    path: '/ar/services/websites',
    page_type: 'service',
    title: 'تصميم مواقع إلكترونية في مصر — نسخة 1',
    description: 'النسخة الأولى من وصف صفحة تصميم المواقع الإلكترونية للشركات في مصر.',
  })
  assert.equal(created.ok, true)
  assert.equal(created.revision, 1)

  // Duplicate (locale, path) blocked
  const dup = await seoLib.upsertSeoPageWithRevision(env, emp2, {
    locale: 'ar',
    path: '/ar/services/websites',
    page_type: 'service',
    title: 'عنوان مكرر لنفس الصفحة',
    description: 'محاولة إنشاء سجل مكرر لنفس المسار واللغة يجب أن تُرفض بـ 409.',
  })
  assert.equal(dup.ok, false)
  assert.equal(dup.status, 409)

  // Update with stale revision blocked (409)
  const stale = await seoLib.upsertSeoPageWithRevision(env, emp2, {
    id: created.id,
    locale: 'ar',
    path: '/ar/services/websites',
    page_type: 'service',
    title: 'نسخة متضاربة قديمة',
    description: 'تعديل برقم مراجعة قديم يجب أن يرجع تعارض 409 فورًا.',
    expected_revision: 99,
  })
  assert.equal(stale.ok, false)
  assert.equal(stale.status, 409)

  // Valid update creates revision 2
  const updated = await seoLib.upsertSeoPageWithRevision(env, emp2, {
    id: created.id,
    locale: 'ar',
    path: '/ar/services/websites',
    page_type: 'service',
    title: 'تصميم مواقع إلكترونية في مصر — نسخة 2',
    description: 'النسخة الثانية المحدثة من وصف صفحة تصميم المواقع الإلكترونية في مصر.',
    expected_revision: 1,
    change_note: 'تحسين العنوان',
  })
  assert.equal(updated.ok, true)
  assert.equal(updated.revision, 2)

  // Restore revision 1 creates revision 3 with revision 1's title
  const restored = await seoLib.restoreSeoPageRevision(env, emp2, created.id, 1)
  assert.equal(restored.ok, true)
  assert.equal(restored.revision, 3)
  const pageNow = sqlite.prepare('SELECT title, revision FROM seo_pages WHERE id = ?').get(created.id)
  assert.equal(pageNow.title, 'تصميم مواقع إلكترونية في مصر — نسخة 1')
  assert.equal(pageNow.revision, 3)
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM seo_revisions WHERE entity_id = ?").get(created.id).n, 3)

  // 6. Redirect loop & self-redirect guard
  assert.equal((await seoLib.upsertSeoRedirect(env, emp2, { from_path: '/old', to_path: '/old' })).status, 422)
  assert.equal((await seoLib.upsertSeoRedirect(env, emp2, { from_path: '/old-a', to_path: '/new-b' })).ok, true)
  assert.equal((await seoLib.upsertSeoRedirect(env, emp2, { from_path: '/new-b', to_path: '/old-a' })).status, 422)

  // 7. Keyword uniqueness & NULL unmeasured volumes
  sqlite.prepare(
    "INSERT INTO seo_clusters (id, name_ar, name_en, pillar_path, primary_intent, funnel_stage, priority, created_at, updated_at) VALUES ('CL-TEST', 'اختبار', 'Test', '/ar/hub/stores', 'transactional', 'Purchase', 'P0', 1, 1)"
  ).run()
  sqlite.prepare(
    "INSERT INTO seo_keywords (id, keyword, normalized_key, locale, register, brand_type, keyword_role, cluster_id, search_intent, funnel_stage, target_url, updated_at) VALUES ('KW-1', 'إنشاء متجر إلكتروني', 'انشاء متجر الكتروني', 'ar', 'msa', 'non_branded', 'primary', 'CL-TEST', 'transactional', 'Purchase', '/ar/hub/stores', 1)"
  ).run()
  const kwRow = sqlite.prepare("SELECT search_volume, keyword_difficulty FROM seo_keywords WHERE id = 'KW-1'").get()
  assert.equal(kwRow.search_volume, null, 'Unmeasured search_volume must stay NULL, never 0')
  assert.equal(kwRow.keyword_difficulty, null, 'Unmeasured keyword_difficulty must stay NULL, never 0')
  assert.throws(() => {
    sqlite.prepare(
      "INSERT INTO seo_keywords (id, keyword, normalized_key, locale, register, brand_type, keyword_role, cluster_id, search_intent, funnel_stage, target_url, updated_at) VALUES ('KW-2', 'انشاء متجر الكتروني', 'انشاء متجر الكتروني', 'ar', 'variant', 'non_branded', 'secondary', 'CL-TEST', 'transactional', 'Purchase', '/ar/hub/stores', 1)"
    ).run()
  }, /UNIQUE constraint failed/)

  // 8. Integration table rejects plaintext secrets and enforces RBAC
  assert.equal((await seoLib.saveSeoIntegrationMetadata(env, emp2, { provider: 'gsc', status: 'not_connected' })).status, 403)
  assert.equal(
    (
      await seoLib.saveSeoIntegrationMetadata(env, adminActor, {
        provider: 'gsc',
        status: 'connected',
        config: { access_token: 'secret-value' },
      })
    ).status,
    422
  )
  assert.equal(
    (
      await seoLib.saveSeoIntegrationMetadata(env, adminActor, {
        provider: 'gsc',
        status: 'not_connected',
        property_uri: 'sc-domain:daidarsoluations.com',
        config: { country: 'EG' },
      })
    ).ok,
    true
  )

  // 9. Audit log recorded actions
  assert.ok(sqlite.prepare('SELECT COUNT(*) AS n FROM seo_audit_log').get().n >= 6)

  // 10. Clean rollback verification (dropping seo_* leaves core tables intact)
  for (const tbl of [
    'seo_audit_log',
    'seo_metric_snapshots',
    'seo_integrations',
    'seo_internal_links',
    'seo_redirects',
    'seo_recommendations',
    'seo_audit_issues',
    'seo_audit_runs',
    'seo_revisions',
    'seo_keywords',
    'seo_pages',
    'seo_clusters',
    'seo_permissions',
  ]) {
    sqlite.exec(`DROP TABLE IF EXISTS ${tbl};`)
  }
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM employees').get().n, 2)
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM article_categories').get().n, 5)
  sqlite.close()

  console.log('Passed: SEO-007 D1 schema, RBAC isolation, restorable revisions, redirect loop guard, secret blocking, and clean rollback.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
