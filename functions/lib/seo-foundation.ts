import type { Env } from './store'

export const OFFICIAL_SEO_ORIGIN = 'https://daidarsoluations.com'

export type SeoRights = {
  seo_view: number
  seo_edit_meta: number
  seo_manage_keywords: number
  seo_manage_audits: number
  seo_manage_integrations: number
}

export type SeoActor = {
  id: string
  admin: boolean
  name?: string
}

const DENY_ALL_SEO: SeoRights = {
  seo_view: 0,
  seo_edit_meta: 0,
  seo_manage_keywords: 0,
  seo_manage_audits: 0,
  seo_manage_integrations: 0,
}

const ADMIN_ALL_SEO: SeoRights = {
  seo_view: 1,
  seo_edit_meta: 1,
  seo_manage_keywords: 1,
  seo_manage_audits: 1,
  seo_manage_integrations: 1,
}

const PRIVATE_PATH_PREFIXES = [
  '/admin',
  '/employee',
  '/api/',
  '/track',
  '/store-login',
  '/share-review-dr9x4k',
  '/ar/hub/admin',
  '/en/hub/admin',
  '/ar/hub/dashboard',
  '/en/hub/dashboard',
  '/ar/hub/account',
  '/en/hub/account',
  '/ar/hub/login',
  '/en/hub/login',
]

const FORBIDDEN_SECRET_KEYS = /(token|secret|password|api_key|apikey|private_key|client_secret|authorization|cookie)/i

export async function ensureSeoFoundation(env: Env): Promise<void> {
  const db = env.DB!
  const statements = [
    `CREATE TABLE IF NOT EXISTS seo_permissions (
      employee_id TEXT PRIMARY KEY REFERENCES employees(id),
      can_view INTEGER NOT NULL DEFAULT 0 CHECK(can_view IN (0, 1)),
      can_edit_meta INTEGER NOT NULL DEFAULT 0 CHECK(can_edit_meta IN (0, 1) AND can_edit_meta <= can_view),
      can_manage_keywords INTEGER NOT NULL DEFAULT 0 CHECK(can_manage_keywords IN (0, 1) AND can_manage_keywords <= can_view),
      can_manage_audits INTEGER NOT NULL DEFAULT 0 CHECK(can_manage_audits IN (0, 1) AND can_manage_audits <= can_view),
      can_manage_integrations INTEGER NOT NULL DEFAULT 0 CHECK(can_manage_integrations IN (0, 1) AND can_manage_integrations <= can_view),
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS seo_clusters (
      id TEXT PRIMARY KEY,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      pillar_path TEXT NOT NULL,
      primary_intent TEXT NOT NULL CHECK(primary_intent IN ('informational','commercial','transactional','navigational','local')),
      funnel_stage TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'P1' CHECK(priority IN ('P0','P1','P2')),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS seo_pages (
      id TEXT PRIMARY KEY,
      locale TEXT NOT NULL CHECK(locale IN ('ar','en')),
      path TEXT NOT NULL,
      page_type TEXT NOT NULL CHECK(page_type IN ('pillar','support','service','product','tool','industry','local','article','comparison')),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      canonical_url TEXT NOT NULL,
      robots TEXT NOT NULL DEFAULT 'index, follow',
      h1 TEXT NOT NULL DEFAULT '',
      schema_type TEXT NOT NULL DEFAULT 'WebPage',
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','draft','archived')),
      revision INTEGER NOT NULL DEFAULT 1,
      updated_by TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      UNIQUE(locale, path)
    )`,
    `CREATE TABLE IF NOT EXISTS seo_keywords (
      id TEXT PRIMARY KEY,
      keyword TEXT NOT NULL,
      normalized_key TEXT NOT NULL,
      locale TEXT NOT NULL CHECK(locale IN ('ar','en')),
      register TEXT NOT NULL CHECK(register IN ('colloquial_eg','msa','english','mixed','variant')),
      brand_type TEXT NOT NULL CHECK(brand_type IN ('branded','non_branded')),
      keyword_role TEXT NOT NULL CHECK(keyword_role IN ('primary','secondary','long_tail','semantic')),
      cluster_id TEXT NOT NULL REFERENCES seo_clusters(id),
      search_intent TEXT NOT NULL CHECK(search_intent IN ('informational','commercial','transactional','navigational','local')),
      funnel_stage TEXT NOT NULL,
      target_industry TEXT NOT NULL DEFAULT 'general_sme',
      target_location TEXT NOT NULL DEFAULT 'Egypt',
      target_url TEXT NOT NULL,
      business_value TEXT NOT NULL DEFAULT 'medium' CHECK(business_value IN ('high','medium','low')),
      priority TEXT NOT NULL DEFAULT 'P1' CHECK(priority IN ('P0','P1','P2')),
      search_volume INTEGER,
      keyword_difficulty INTEGER CHECK(keyword_difficulty IS NULL OR (keyword_difficulty >= 0 AND keyword_difficulty <= 100)),
      volume_source TEXT NOT NULL DEFAULT 'unverified_pending_gsc_kwp',
      updated_at INTEGER NOT NULL,
      UNIQUE(normalized_key, locale)
    )`,
    `CREATE TABLE IF NOT EXISTS seo_revisions (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL CHECK(entity_type IN ('seo_page','article','seo_redirect','seo_cluster')),
      entity_id TEXT NOT NULL,
      revision_number INTEGER NOT NULL CHECK(revision_number >= 1),
      snapshot_json TEXT NOT NULL,
      change_note TEXT NOT NULL DEFAULT '',
      actor_id TEXT NOT NULL,
      actor_name TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      UNIQUE(entity_type, entity_id, revision_number)
    )`,
    `CREATE TABLE IF NOT EXISTS seo_audit_runs (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL CHECK(source IN ('crawl_audit','pagespeed','gsc','manual')),
      commit_sha TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK(status IN ('passed','warning','failed')),
      summary_json TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS seo_audit_issues (
      id TEXT PRIMARY KEY,
      run_id TEXT NOT NULL REFERENCES seo_audit_runs(id) ON DELETE CASCADE,
      severity TEXT NOT NULL CHECK(severity IN ('Critical','High','Medium','Low')),
      category TEXT NOT NULL,
      path TEXT NOT NULL,
      summary TEXT NOT NULL,
      evidence TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_progress','resolved','wont_fix')),
      resolved_at INTEGER,
      resolved_by TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS seo_recommendations (
      id TEXT PRIMARY KEY,
      path TEXT NOT NULL,
      source TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'P1' CHECK(priority IN ('P0','P1','P2')),
      title TEXT NOT NULL,
      evidence_json TEXT NOT NULL,
      action_plan TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','implemented','dismissed')),
      reviewed_by TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS seo_redirects (
      id TEXT PRIMARY KEY,
      from_path TEXT NOT NULL UNIQUE,
      to_path TEXT NOT NULL,
      status_code INTEGER NOT NULL DEFAULT 301 CHECK(status_code IN (301, 302, 410)),
      note TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1)),
      updated_by TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      CHECK(from_path <> to_path)
    )`,
    `CREATE TABLE IF NOT EXISTS seo_internal_links (
      id TEXT PRIMARY KEY,
      from_path TEXT NOT NULL,
      to_path TEXT NOT NULL,
      anchor_text TEXT NOT NULL,
      cluster_id TEXT REFERENCES seo_clusters(id),
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','planned','removed')),
      created_at INTEGER NOT NULL,
      UNIQUE(from_path, to_path, anchor_text),
      CHECK(from_path <> to_path)
    )`,
    `CREATE TABLE IF NOT EXISTS seo_integrations (
      provider TEXT PRIMARY KEY CHECK(provider IN ('gsc','ga4','pagespeed','bing','clarity')),
      status TEXT NOT NULL DEFAULT 'not_connected' CHECK(status IN ('not_connected','connected','error','disabled')),
      account_label TEXT NOT NULL DEFAULT '',
      property_uri TEXT NOT NULL DEFAULT '',
      last_sync_at INTEGER,
      last_error TEXT NOT NULL DEFAULT '',
      config_json TEXT NOT NULL DEFAULT '{}',
      updated_by TEXT NOT NULL DEFAULT 'system',
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS seo_metric_snapshots (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL CHECK(provider IN ('gsc','ga4','pagespeed','bing','first_party','competitor')),
      metric_date TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'EG',
      locale TEXT NOT NULL DEFAULT 'all' CHECK(locale IN ('ar','en','all')),
      device TEXT NOT NULL DEFAULT 'all' CHECK(device IN ('mobile','desktop','tablet','all')),
      path TEXT NOT NULL DEFAULT '',
      query_type TEXT NOT NULL DEFAULT 'all' CHECK(query_type IN ('branded','non_branded','all')),
      metrics_json TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS seo_audit_log (
      id TEXT PRIMARY KEY,
      actor_id TEXT NOT NULL,
      actor_type TEXT NOT NULL CHECK(actor_type IN ('admin','employee','system')),
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      detail_json TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL
    )`,
  ]
  await db.batch(statements.map((sql) => db.prepare(sql)))
}

export async function seoRights(env: Env, actor: SeoActor): Promise<SeoRights> {
  if (actor.admin) return { ...ADMIN_ALL_SEO }
  try {
    const row = await env.DB!.prepare(
      'SELECT can_view, can_edit_meta, can_manage_keywords, can_manage_audits, can_manage_integrations FROM seo_permissions WHERE employee_id = ?'
    )
      .bind(actor.id)
      .first<{
        can_view: number
        can_edit_meta: number
        can_manage_keywords: number
        can_manage_audits: number
        can_manage_integrations: number
      }>()
    if (!row || row.can_view !== 1) return { ...DENY_ALL_SEO }
    return {
      seo_view: 1,
      seo_edit_meta: row.can_edit_meta === 1 ? 1 : 0,
      seo_manage_keywords: row.can_manage_keywords === 1 ? 1 : 0,
      seo_manage_audits: row.can_manage_audits === 1 ? 1 : 0,
      seo_manage_integrations: row.can_manage_integrations === 1 ? 1 : 0,
    }
  } catch (error) {
    if (error instanceof Error && /no such table:.*seo_permissions/i.test(error.message)) {
      return { ...DENY_ALL_SEO }
    }
    throw error
  }
}

export async function recordSeoAuditLog(
  env: Env,
  actor: SeoActor,
  action: string,
  entityType: string,
  entityId: string,
  detail: Record<string, string | number | boolean | null> = {}
): Promise<void> {
  await env.DB!.prepare(
    'INSERT INTO seo_audit_log (id, actor_id, actor_type, action, entity_type, entity_id, detail_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(
      crypto.randomUUID(),
      actor.id,
      actor.admin ? 'admin' : 'employee',
      action,
      entityType,
      entityId,
      JSON.stringify(detail),
      Date.now()
    )
    .run()
}

export async function setSeoPermissions(
  env: Env,
  actor: SeoActor,
  payload: {
    employee_id: string
    can_view: number
    can_edit_meta?: number
    can_manage_keywords?: number
    can_manage_audits?: number
    can_manage_integrations?: number
  }
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (!actor.admin) return { ok: false, status: 403, error: 'إدارة صلاحيات SEO للإدارة فقط' }
  const canView = payload.can_view
  const canEditMeta = payload.can_edit_meta ?? 0
  const canKeywords = payload.can_manage_keywords ?? 0
  const canAudits = payload.can_manage_audits ?? 0
  const canIntegrations = payload.can_manage_integrations ?? 0

  for (const flag of [canView, canEditMeta, canKeywords, canAudits, canIntegrations]) {
    if (flag !== 0 && flag !== 1) return { ok: false, status: 422, error: 'قيم الصلاحيات يجب أن تكون 0 أو 1' }
  }
  if (!canView && (canEditMeta || canKeywords || canAudits || canIntegrations)) {
    return { ok: false, status: 422, error: 'كل صلاحيات SEO الفرعية تستلزم صلاحية العرض أولًا' }
  }

  const emp = await env.DB!.prepare('SELECT id FROM employees WHERE id = ?').bind(payload.employee_id).first()
  if (!emp) return { ok: false, status: 404, error: 'الموظف غير موجود' }

  const now = Date.now()
  await env.DB!.prepare(
    `INSERT INTO seo_permissions (employee_id, can_view, can_edit_meta, can_manage_keywords, can_manage_audits, can_manage_integrations, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(employee_id) DO UPDATE SET
       can_view = excluded.can_view,
       can_edit_meta = excluded.can_edit_meta,
       can_manage_keywords = excluded.can_manage_keywords,
       can_manage_audits = excluded.can_manage_audits,
       can_manage_integrations = excluded.can_manage_integrations,
       updated_at = excluded.updated_at`
  )
    .bind(payload.employee_id, canView, canEditMeta, canKeywords, canAudits, canIntegrations, now)
    .run()

  await recordSeoAuditLog(env, actor, 'seo_permissions_updated', 'seo_permissions', payload.employee_id, {
    can_view: canView,
    can_edit_meta: canEditMeta,
    can_manage_keywords: canKeywords,
    can_manage_audits: canAudits,
    can_manage_integrations: canIntegrations,
  })
  return { ok: true }
}

export function isPrivateSeoPath(rawPath: string): boolean {
  const clean = rawPath.trim().toLowerCase()
  return PRIVATE_PATH_PREFIXES.some((prefix) => clean === prefix || clean.startsWith(prefix + '/') || clean.startsWith(prefix))
}

export type SeoPageInput = {
  id?: string
  locale: 'ar' | 'en'
  path: string
  page_type: 'pillar' | 'support' | 'service' | 'product' | 'tool' | 'industry' | 'local' | 'article' | 'comparison'
  title: string
  description: string
  canonical_url?: string
  robots?: string
  h1?: string
  schema_type?: string
  status?: 'active' | 'draft' | 'archived'
  expected_revision?: number
  change_note?: string
}

export async function upsertSeoPageWithRevision(
  env: Env,
  actor: SeoActor,
  input: SeoPageInput
): Promise<{ ok: true; id: string; revision: number } | { ok: false; status: number; error: string }> {
  const rights = await seoRights(env, actor)
  if (!rights.seo_edit_meta) return { ok: false, status: 403, error: 'ليس لديك صلاحية تعديل بيانات SEO للصفحات' }

  const cleanPath = '/' + input.path.trim().replace(/^\/+/, '').replace(/\/+$/, '')
  if (isPrivateSeoPath(cleanPath)) {
    return { ok: false, status: 422, error: 'لا يُسمح بتسجيل مسار خاص أو إداري كصفحة SEO عامة' }
  }
  const canonicalUrl = (input.canonical_url || `${OFFICIAL_SEO_ORIGIN}${cleanPath === '/' ? '' : cleanPath}`).trim()
  if (!canonicalUrl.startsWith(OFFICIAL_SEO_ORIGIN)) {
    return { ok: false, status: 422, error: 'الرابط الأساسي canonical يجب أن يكون على النطاق الرسمي https://daidarsoluations.com' }
  }
  const title = input.title.trim()
  const description = input.description.trim()
  if (title.length < 5 || title.length > 120) return { ok: false, status: 422, error: 'طول العنوان غير صالح (5–120 حرفًا)' }
  if (description.length < 20 || description.length > 260) return { ok: false, status: 422, error: 'طول الوصف غير صالح (20–260 حرفًا)' }

  const now = Date.now()
  const robots = (input.robots || 'index, follow').trim()
  const h1 = (input.h1 || '').trim()
  const schemaType = (input.schema_type || 'WebPage').trim()
  const status = input.status || 'active'
  const changeNote = (input.change_note || '').trim().slice(0, 240)
  const actorName = (actor.name || (actor.admin ? 'الإدارة' : actor.id)).trim().slice(0, 120)

  if (!input.id) {
    const id = crypto.randomUUID()
    const snapshot = { id, locale: input.locale, path: cleanPath, page_type: input.page_type, title, description, canonical_url: canonicalUrl, robots, h1, schema_type: schemaType, status }
    try {
      await env.DB!.batch([
        env.DB!.prepare(
          `INSERT INTO seo_pages (id, locale, path, page_type, title, description, canonical_url, robots, h1, schema_type, status, revision, updated_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
        ).bind(id, input.locale, cleanPath, input.page_type, title, description, canonicalUrl, robots, h1, schemaType, status, actor.id, now, now),
        env.DB!.prepare(
          `INSERT INTO seo_revisions (id, entity_type, entity_id, revision_number, snapshot_json, change_note, actor_id, actor_name, created_at)
           VALUES (?, 'seo_page', ?, 1, ?, ?, ?, ?, ?)`
        ).bind(crypto.randomUUID(), id, JSON.stringify(snapshot), changeNote || 'إنشاء أولي', actor.id, actorName, now),
      ])
    } catch (err) {
      if (err instanceof Error && /UNIQUE constraint failed/i.test(err.message)) {
        return { ok: false, status: 409, error: 'يوجد سجل SEO مسجّل بالفعل لهذا المسار واللغة' }
      }
      throw err
    }
    await recordSeoAuditLog(env, actor, 'seo_page_created', 'seo_page', id, { locale: input.locale, path: cleanPath, revision: 1 })
    return { ok: true, id, revision: 1 }
  }

  const existing = await env.DB!.prepare('SELECT * FROM seo_pages WHERE id = ?').bind(input.id).first<{ id: string; revision: number }>()
  if (!existing) return { ok: false, status: 404, error: 'سجل الصفحة غير موجود' }
  if (typeof input.expected_revision === 'number' && input.expected_revision !== existing.revision) {
    return { ok: false, status: 409, error: 'تم تعديل الصفحة بواسطة مستخدم آخر؛ أعد التحميل قبل الحفظ' }
  }

  const nextRev = existing.revision + 1
  const snapshot = { id: existing.id, locale: input.locale, path: cleanPath, page_type: input.page_type, title, description, canonical_url: canonicalUrl, robots, h1, schema_type: schemaType, status }
  const updateRes = (await env.DB!.prepare(
    `UPDATE seo_pages
     SET locale = ?, path = ?, page_type = ?, title = ?, description = ?, canonical_url = ?, robots = ?, h1 = ?, schema_type = ?, status = ?, revision = ?, updated_by = ?, updated_at = ?
     WHERE id = ? AND revision = ?`
  )
    .bind(input.locale, cleanPath, input.page_type, title, description, canonicalUrl, robots, h1, schemaType, status, nextRev, actor.id, now, existing.id, existing.revision)
    .run()) as { meta?: { changes?: number }; changes?: number }

  if ((updateRes.meta?.changes ?? updateRes.changes ?? 0) !== 1) {
    return { ok: false, status: 409, error: 'تعارض في النسخة أثناء الحفظ؛ أعد المحاولة' }
  }

  await env.DB!.prepare(
    `INSERT INTO seo_revisions (id, entity_type, entity_id, revision_number, snapshot_json, change_note, actor_id, actor_name, created_at)
     VALUES (?, 'seo_page', ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(crypto.randomUUID(), existing.id, nextRev, JSON.stringify(snapshot), changeNote || 'تحديث بيانات SEO', actor.id, actorName, now)
    .run()

  await recordSeoAuditLog(env, actor, 'seo_page_updated', 'seo_page', existing.id, { locale: input.locale, path: cleanPath, revision: nextRev })
  return { ok: true, id: existing.id, revision: nextRev }
}

export async function restoreSeoPageRevision(
  env: Env,
  actor: SeoActor,
  pageId: string,
  targetRevisionNumber: number
): Promise<{ ok: true; id: string; revision: number } | { ok: false; status: number; error: string }> {
  const rights = await seoRights(env, actor)
  if (!rights.seo_edit_meta) return { ok: false, status: 403, error: 'ليس لديك صلاحية استرجاع نسخ SEO' }

  const revRow = await env.DB!.prepare(
    "SELECT snapshot_json FROM seo_revisions WHERE entity_type = 'seo_page' AND entity_id = ? AND revision_number = ?"
  )
    .bind(pageId, targetRevisionNumber)
    .first<{ snapshot_json: string }>()
  if (!revRow) return { ok: false, status: 404, error: 'النسخة المطلوبة غير موجودة' }

  const current = await env.DB!.prepare('SELECT revision FROM seo_pages WHERE id = ?').bind(pageId).first<{ revision: number }>()
  if (!current) return { ok: false, status: 404, error: 'الصفحة غير موجودة' }

  const snap = JSON.parse(revRow.snapshot_json) as SeoPageInput
  return upsertSeoPageWithRevision(env, actor, {
    ...snap,
    id: pageId,
    expected_revision: current.revision,
    change_note: `استرجاع النسخة رقم ${targetRevisionNumber}`,
  })
}

export async function upsertSeoRedirect(
  env: Env,
  actor: SeoActor,
  payload: { from_path: string; to_path: string; status_code?: 301 | 302 | 410; note?: string }
): Promise<{ ok: true; id: string } | { ok: false; status: number; error: string }> {
  const rights = await seoRights(env, actor)
  if (!rights.seo_edit_meta) return { ok: false, status: 403, error: 'ليس لديك صلاحية إدارة التحويلات' }

  const fromPath = '/' + payload.from_path.trim().replace(/^\/+/, '').replace(/\/+$/, '')
  const toPath = '/' + payload.to_path.trim().replace(/^\/+/, '').replace(/\/+$/, '')
  if (fromPath === toPath) return { ok: false, status: 422, error: 'لا يُسمح بتحويل المسار إلى نفسه' }

  // Prevent direct 2-hop redirect loop (toPath -> fromPath)
  const reverse = await env.DB!.prepare('SELECT id FROM seo_redirects WHERE from_path = ? AND to_path = ? AND active = 1')
    .bind(toPath, fromPath)
    .first()
  if (reverse) return { ok: false, status: 422, error: 'تم رصد حلقة تحويل مزدوجة (Redirect Loop)' }

  const id = crypto.randomUUID()
  const now = Date.now()
  const statusCode = payload.status_code || 301
  const note = (payload.note || '').trim().slice(0, 240)
  await env.DB!.prepare(
    `INSERT INTO seo_redirects (id, from_path, to_path, status_code, note, active, updated_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)
     ON CONFLICT(from_path) DO UPDATE SET
       to_path = excluded.to_path,
       status_code = excluded.status_code,
       note = excluded.note,
       active = 1,
       updated_by = excluded.updated_by,
       updated_at = excluded.updated_at`
  )
    .bind(id, fromPath, toPath, statusCode, note, actor.id, now, now)
    .run()

  await recordSeoAuditLog(env, actor, 'seo_redirect_saved', 'seo_redirect', fromPath, { to_path: toPath, status_code: statusCode })
  return { ok: true, id }
}

export async function saveSeoIntegrationMetadata(
  env: Env,
  actor: SeoActor,
  payload: {
    provider: 'gsc' | 'ga4' | 'pagespeed' | 'bing' | 'clarity'
    status: 'not_connected' | 'connected' | 'error' | 'disabled'
    account_label?: string
    property_uri?: string
    config?: Record<string, string | number | boolean>
  }
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const rights = await seoRights(env, actor)
  if (!rights.seo_manage_integrations) return { ok: false, status: 403, error: 'ليس لديك صلاحية تعديل تكاملات SEO' }

  const config = payload.config || {}
  for (const key of Object.keys(config)) {
    if (FORBIDDEN_SECRET_KEYS.test(key)) {
      return { ok: false, status: 422, error: 'يُمنع حفظ أي أسرار أو توكنات داخل جدول التكاملات؛ تُحفظ في أسرار الخادم فقط' }
    }
  }

  const now = Date.now()
  await env.DB!.prepare(
    `INSERT INTO seo_integrations (provider, status, account_label, property_uri, config_json, updated_by, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(provider) DO UPDATE SET
       status = excluded.status,
       account_label = excluded.account_label,
       property_uri = excluded.property_uri,
       config_json = excluded.config_json,
       updated_by = excluded.updated_by,
       updated_at = excluded.updated_at`
  )
    .bind(
      payload.provider,
      payload.status,
      (payload.account_label || '').trim().slice(0, 120),
      (payload.property_uri || '').trim().slice(0, 240),
      JSON.stringify(config),
      actor.id,
      now
    )
    .run()

  await recordSeoAuditLog(env, actor, 'seo_integration_updated', 'seo_integration', payload.provider, { status: payload.status })
  return { ok: true }
}
