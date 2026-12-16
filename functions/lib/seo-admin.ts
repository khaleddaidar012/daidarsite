import { json, type Env } from './store'
import {
  ensureSeoFoundation,
  recordSeoAuditLog,
  restoreSeoPageRevision,
  saveSeoIntegrationMetadata,
  seoRights,
  setSeoPermissions,
  upsertSeoPageWithRevision,
  upsertSeoRedirect,
  type SeoActor,
  type SeoPageInput,
} from './seo-foundation'
import { getSeoConversionSummary } from './seo-conversion-events'
import {
  listSeoIntegrations,
  runPageSpeedAudit,
  syncBingMetrics,
  syncGa4Metrics,
  syncGscMetrics,
  type SeoIntegrationProvider,
} from './seo-integrations'
import { CANONICAL_URL_OWNERS } from '../../shared/seo-url-map'
import { SEO_INTENT_CTA_MATRIX } from '../../shared/seo-intent-cta'

async function parseJsonBody(request: Request, maxBytes = 65536): Promise<Record<string, unknown> | null> {
  const raw = await request.text()
  if (!raw || raw.length > maxBytes) return null
  try {
    return JSON.parse(raw) as Record<string, unknown>
  } catch {
    return null
  }
}

export async function handleAdminSeoRequest(
  request: Request,
  env: Env,
  subpath: string,
  actor: SeoActor
): Promise<Response> {
  await ensureSeoFoundation(env)
  const rights = await seoRights(env, actor)
  if (!rights.seo_view) {
    return json({ error: 'ليس لديك صلاحية الوصول إلى مركز SEO' }, 403)
  }

  const url = new URL(request.url)
  const method = request.method

  // 1. Overview (DAIDAR SEO Center home)
  if ((subpath === '' || subpath === 'overview') && method === 'GET') {
    const days = Number(url.searchParams.get('days') || 30)
    const [
      integrations,
      conversions,
      pagesCount,
      keywordsCount,
      clustersCount,
      openIssuesCount,
      pendingRecsCount,
      latestSnapshots,
      recentAudits,
      articlesStats,
    ] = await Promise.all([
      listSeoIntegrations(env),
      getSeoConversionSummary(env, days),
      env.DB!.prepare('SELECT COUNT(*) AS count FROM seo_pages').first<{ count: number }>(),
      env.DB!.prepare('SELECT COUNT(*) AS count FROM seo_keywords').first<{ count: number }>(),
      env.DB!.prepare('SELECT COUNT(*) AS count FROM seo_clusters').first<{ count: number }>(),
      env.DB!.prepare("SELECT COUNT(*) AS count FROM seo_audit_issues WHERE status IN ('open','in_progress')").first<{ count: number }>(),
      env.DB!.prepare("SELECT COUNT(*) AS count FROM seo_recommendations WHERE status = 'pending'").first<{ count: number }>(),
      env.DB!.prepare(
        `SELECT provider, metric_date, device, path, metrics_json, created_at
         FROM seo_metric_snapshots
         ORDER BY created_at DESC LIMIT 12`
      ).all<{ provider: string; metric_date: string; device: string; path: string; metrics_json: string; created_at: number }>(),
      env.DB!.prepare('SELECT id, source, status, summary_json, created_at FROM seo_audit_runs ORDER BY created_at DESC LIMIT 5').all<{
        id: string
        source: string
        status: string
        summary_json: string
        created_at: number
      }>(),
      env.DB!.prepare(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published,
           SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) AS draft
         FROM articles`
      ).first<{ total: number; published: number | null; draft: number | null }>().catch(() => ({ total: 0, published: 0, draft: 0 })),
    ])

    return json({
      rights,
      integrations,
      conversions,
      inventory: {
        seo_pages: pagesCount?.count || 0,
        seo_keywords: keywordsCount?.count || 0,
        seo_clusters: clustersCount?.count || 0,
        mapped_public_owners: CANONICAL_URL_OWNERS.length,
        open_audit_issues: openIssuesCount?.count || 0,
        pending_recommendations: pendingRecsCount?.count || 0,
        articles_total: articlesStats?.total || 0,
        articles_published: articlesStats?.published || 0,
        articles_draft: articlesStats?.draft || 0,
      },
      latest_snapshots: (latestSnapshots.results || []).map((row) => ({
        ...row,
        metrics: JSON.parse(row.metrics_json),
      })),
      recent_audits: (recentAudits.results || []).map((row) => ({
        ...row,
        summary: JSON.parse(row.summary_json),
      })),
      intent_cta_matrix: SEO_INTENT_CTA_MATRIX,
      data_honesty_notice: 'البيانات المعروضة تعتمد على المصادر المتصلة فعليًا فقط؛ أي تكامل غير مربوط يظهر بوضوح كـ Not Connected بدون أرقام تجريبية.',
    })
  }

  // 2. Integrations list, metadata update & live sync triggers
  if (subpath === 'integrations' && method === 'GET') {
    const integrations = await listSeoIntegrations(env)
    return json({ integrations })
  }
  if (subpath === 'integrations' && method === 'POST') {
    const body = await parseJsonBody(request)
    if (!body) return json({ error: 'بيانات الطلب غير صالحة' }, 400)

    const action = typeof body.action === 'string' ? body.action : 'save_metadata'
    if (action === 'sync_gsc') {
      const result = await syncGscMetrics(env, actor, { days: Number(body.days || 28) })
      return json(result, result.ok ? 200 : result.status)
    }
    if (action === 'sync_ga4') {
      const result = await syncGa4Metrics(env, actor, { days: Number(body.days || 28) })
      return json(result, result.ok ? 200 : result.status)
    }
    if (action === 'run_psi') {
      const result = await runPageSpeedAudit(env, actor, {
        path: typeof body.path === 'string' ? body.path : '/ar',
        strategy: body.strategy === 'desktop' ? 'desktop' : 'mobile',
      })
      return json(result, result.ok ? 200 : result.status)
    }
    if (action === 'sync_bing') {
      const result = await syncBingMetrics(env, actor)
      return json(result, result.ok ? 200 : result.status)
    }

    const provider = body.provider as SeoIntegrationProvider
    if (!['gsc', 'ga4', 'pagespeed', 'bing', 'clarity'].includes(provider)) {
      return json({ error: 'مزود تكامل غير معروف' }, 422)
    }
    if (provider === 'clarity' && body.status === 'connected') {
      return json({ error: 'Microsoft Clarity معطّل وفق مراجعة الخصوصية (SEO-060) ويتطلب اعتمادًا صريحًا وموافقة مستخدمين قبل التفعيل.' }, 422)
    }

    const res = await saveSeoIntegrationMetadata(env, actor, {
      provider,
      status: (body.status as 'not_connected' | 'connected' | 'error' | 'disabled') || 'not_connected',
      account_label: typeof body.account_label === 'string' ? body.account_label : '',
      property_uri: typeof body.property_uri === 'string' ? body.property_uri : '',
      config: typeof body.config === 'object' && body.config !== null ? (body.config as Record<string, string | number | boolean>) : {},
    })
    return json(res, res.ok ? 200 : res.status)
  }

  // 3. SEO Pages + Revision History & Restore
  if (subpath === 'pages' && method === 'GET') {
    const [pages, revisions] = await Promise.all([
      env.DB!.prepare('SELECT * FROM seo_pages ORDER BY updated_at DESC LIMIT 200').all(),
      env.DB!.prepare(
        "SELECT id, entity_id, revision_number, change_note, actor_name, created_at FROM seo_revisions WHERE entity_type = 'seo_page' ORDER BY created_at DESC LIMIT 100"
      ).all(),
    ])
    return json({
      pages: pages.results || [],
      revisions: revisions.results || [],
      url_map: CANONICAL_URL_OWNERS,
    })
  }
  if (subpath === 'pages' && method === 'POST') {
    const body = await parseJsonBody(request)
    if (!body) return json({ error: 'بيانات الصفحة غير صالحة' }, 400)
    const res = await upsertSeoPageWithRevision(env, actor, body as unknown as SeoPageInput)
    return json(res, res.ok ? 200 : res.status)
  }
  if (subpath === 'pages/restore' && method === 'POST') {
    const body = await parseJsonBody(request)
    if (!body || typeof body.page_id !== 'string' || typeof body.revision_number !== 'number') {
      return json({ error: 'يلزم تحديد page_id و revision_number' }, 422)
    }
    const res = await restoreSeoPageRevision(env, actor, body.page_id, body.revision_number)
    return json(res, res.ok ? 200 : res.status)
  }

  // 4. Keywords & Clusters
  if (subpath === 'keywords' && method === 'GET') {
    const [clusters, keywords] = await Promise.all([
      env.DB!.prepare('SELECT * FROM seo_clusters ORDER BY priority ASC, updated_at DESC').all(),
      env.DB!.prepare('SELECT * FROM seo_keywords ORDER BY priority ASC, updated_at DESC LIMIT 500').all(),
    ])
    return json({ clusters: clusters.results || [], keywords: keywords.results || [] })
  }
  if (subpath === 'keywords' && method === 'POST') {
    if (!rights.seo_manage_keywords) return json({ error: 'ليس لديك صلاحية إدارة الكلمات المفتاحية' }, 403)
    const body = await parseJsonBody(request)
    if (!body) return json({ error: 'بيانات غير صالحة' }, 400)

    const now = Date.now()
    if (body.kind === 'cluster') {
      const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : crypto.randomUUID()
      const nameAr = typeof body.name_ar === 'string' ? body.name_ar.trim() : ''
      const nameEn = typeof body.name_en === 'string' ? body.name_en.trim() : nameAr
      const pillarPath = typeof body.pillar_path === 'string' ? body.pillar_path.trim() : ''
      if (!nameAr || !pillarPath) return json({ error: 'اسم المجموعة ومسار الصفحة الرئيسية مطلوبان' }, 422)
      await env.DB!.prepare(
        `INSERT INTO seo_clusters (id, name_ar, name_en, pillar_path, primary_intent, funnel_stage, priority, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name_ar = excluded.name_ar, name_en = excluded.name_en, pillar_path = excluded.pillar_path,
           primary_intent = excluded.primary_intent, funnel_stage = excluded.funnel_stage, priority = excluded.priority, updated_at = excluded.updated_at`
      )
        .bind(
          id,
          nameAr,
          nameEn,
          pillarPath,
          typeof body.primary_intent === 'string' ? body.primary_intent : 'commercial',
          typeof body.funnel_stage === 'string' ? body.funnel_stage : 'consideration',
          typeof body.priority === 'string' ? body.priority : 'P1',
          now,
          now
        )
        .run()
      await recordSeoAuditLog(env, actor, 'seo_cluster_saved', 'seo_cluster', id, { pillar_path: pillarPath })
      return json({ ok: true, id })
    }

    const keyword = typeof body.keyword === 'string' ? body.keyword.trim() : ''
    const locale = body.locale === 'en' ? 'en' : 'ar'
    const clusterId = typeof body.cluster_id === 'string' ? body.cluster_id.trim() : ''
    const targetUrl = typeof body.target_url === 'string' ? body.target_url.trim() : ''
    if (!keyword || !clusterId || !targetUrl) {
      return json({ error: 'الكلمة المفتاحية والمجموعة والرابط المستهدف مطلوبون' }, 422)
    }
    const normalizedKey = keyword.toLowerCase().replace(/\s+/g, ' ')
    const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : crypto.randomUUID()
    await env.DB!.prepare(
      `INSERT INTO seo_keywords (
         id, keyword, normalized_key, locale, register, brand_type, keyword_role, cluster_id,
         search_intent, funnel_stage, target_industry, target_location, target_url,
         business_value, priority, search_volume, keyword_difficulty, volume_source, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(normalized_key, locale) DO UPDATE SET
         keyword = excluded.keyword, cluster_id = excluded.cluster_id, target_url = excluded.target_url,
         priority = excluded.priority, business_value = excluded.business_value, updated_at = excluded.updated_at`
    )
      .bind(
        id,
        keyword,
        normalizedKey,
        locale,
        typeof body.register === 'string' ? body.register : (locale === 'ar' ? 'colloquial_eg' : 'english'),
        body.brand_type === 'branded' ? 'branded' : 'non_branded',
        typeof body.keyword_role === 'string' ? body.keyword_role : 'secondary',
        clusterId,
        typeof body.search_intent === 'string' ? body.search_intent : 'commercial',
        typeof body.funnel_stage === 'string' ? body.funnel_stage : 'consideration',
        typeof body.target_industry === 'string' ? body.target_industry : 'general_sme',
        typeof body.target_location === 'string' ? body.target_location : 'Egypt',
        targetUrl,
        typeof body.business_value === 'string' ? body.business_value : 'high',
        typeof body.priority === 'string' ? body.priority : 'P1',
        typeof body.search_volume === 'number' ? body.search_volume : null,
        typeof body.keyword_difficulty === 'number' ? body.keyword_difficulty : null,
        typeof body.volume_source === 'string' ? body.volume_source : 'unverified_pending_gsc_kwp',
        now
      )
      .run()
    await recordSeoAuditLog(env, actor, 'seo_keyword_saved', 'seo_keyword', id, { locale, target_url: targetUrl })
    return json({ ok: true, id })
  }

  // 5. Audits & Issues
  if (subpath === 'audits' && method === 'GET') {
    const [runs, issues] = await Promise.all([
      env.DB!.prepare('SELECT * FROM seo_audit_runs ORDER BY created_at DESC LIMIT 20').all(),
      env.DB!.prepare('SELECT * FROM seo_audit_issues ORDER BY status ASC, severity ASC LIMIT 200').all(),
    ])
    return json({ runs: runs.results || [], issues: issues.results || [] })
  }
  if (subpath === 'audits' && method === 'POST') {
    if (!rights.seo_manage_audits) return json({ error: 'ليس لديك صلاحية إدارة الفحوصات التقنية' }, 403)
    const body = await parseJsonBody(request)
    if (!body) return json({ error: 'بيانات غير صالحة' }, 400)

    if (typeof body.issue_id === 'string' && typeof body.status === 'string') {
      if (!['open', 'in_progress', 'resolved', 'wont_fix'].includes(body.status)) {
        return json({ error: 'حالة غير صالحة' }, 422)
      }
      await env.DB!.prepare('UPDATE seo_audit_issues SET status = ?, resolved_at = ?, resolved_by = ? WHERE id = ?')
        .bind(body.status, body.status === 'resolved' ? Date.now() : null, actor.id, body.issue_id)
        .run()
      await recordSeoAuditLog(env, actor, 'seo_issue_updated', 'seo_audit_issue', body.issue_id, { status: body.status })
      return json({ ok: true })
    }

    const runId = crypto.randomUUID()
    const now = Date.now()
    await env.DB!.prepare(
      'INSERT INTO seo_audit_runs (id, source, commit_sha, status, summary_json, actor_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(
        runId,
        typeof body.source === 'string' ? body.source : 'manual',
        typeof body.commit_sha === 'string' ? body.commit_sha.slice(0, 40) : '',
        typeof body.status === 'string' ? body.status : 'passed',
        JSON.stringify(body.summary || {}),
        actor.id,
        now
      )
      .run()
    await recordSeoAuditLog(env, actor, 'seo_audit_recorded', 'seo_audit_run', runId, {})
    return json({ ok: true, id: runId })
  }

  // 6. Evidence-Based Recommendations
  if (subpath === 'recommendations' && method === 'GET') {
    const rows = await env.DB!.prepare('SELECT * FROM seo_recommendations ORDER BY priority ASC, updated_at DESC LIMIT 100').all()
    return json({ recommendations: rows.results || [] })
  }
  if (subpath === 'recommendations' && method === 'POST') {
    if (!rights.seo_manage_audits && !rights.seo_edit_meta) {
      return json({ error: 'ليس لديك صلاحية إدارة التوصيات' }, 403)
    }
    const body = await parseJsonBody(request)
    if (!body) return json({ error: 'بيانات غير صالحة' }, 400)
    const now = Date.now()

    if (typeof body.id === 'string' && typeof body.status === 'string') {
      if (!['pending', 'approved', 'implemented', 'dismissed'].includes(body.status)) {
        return json({ error: 'حالة توصية غير صالحة' }, 422)
      }
      await env.DB!.prepare('UPDATE seo_recommendations SET status = ?, reviewed_by = ?, updated_at = ? WHERE id = ?')
        .bind(body.status, actor.id, now, body.id)
        .run()
      await recordSeoAuditLog(env, actor, 'seo_recommendation_reviewed', 'seo_recommendation', body.id, { status: body.status })
      return json({ ok: true })
    }

    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const path = typeof body.path === 'string' ? body.path.trim() : '/ar'
    const actionPlan = typeof body.action_plan === 'string' ? body.action_plan.trim() : ''
    if (!title || !actionPlan) return json({ error: 'عنوان التوصية وخطة التنفيذ مطلوبان' }, 422)

    const id = crypto.randomUUID()
    await env.DB!.prepare(
      `INSERT INTO seo_recommendations (id, path, source, priority, title, evidence_json, action_plan, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
    )
      .bind(
        id,
        path,
        typeof body.source === 'string' ? body.source : 'manual_evidence',
        typeof body.priority === 'string' ? body.priority : 'P1',
        title,
        JSON.stringify(body.evidence || {}),
        actionPlan,
        now,
        now
      )
      .run()
    await recordSeoAuditLog(env, actor, 'seo_recommendation_created', 'seo_recommendation', id, { path })
    return json({ ok: true, id })
  }

  // 7. Redirects
  if (subpath === 'redirects' && method === 'GET') {
    const rows = await env.DB!.prepare('SELECT * FROM seo_redirects ORDER BY updated_at DESC LIMIT 200').all()
    return json({ redirects: rows.results || [] })
  }
  if (subpath === 'redirects' && method === 'POST') {
    const body = await parseJsonBody(request)
    if (!body || typeof body.from_path !== 'string' || typeof body.to_path !== 'string') {
      return json({ error: 'مسار المصدر والوجهة مطلوبان' }, 422)
    }
    const res = await upsertSeoRedirect(env, actor, {
      from_path: body.from_path,
      to_path: body.to_path,
      status_code: body.status_code === 302 ? 302 : body.status_code === 410 ? 410 : 301,
      note: typeof body.note === 'string' ? body.note : '',
    })
    return json(res, res.ok ? 200 : res.status)
  }

  // 7b. Verified Competitor & Content Gap Observations (SEO-067)
  if (subpath === 'competitors' && method === 'GET') {
    const rows = await env.DB!.prepare(
      "SELECT id, metric_date, country, locale, path, metrics_json, created_at FROM seo_metric_snapshots WHERE provider = 'competitor' ORDER BY created_at DESC LIMIT 60"
    ).all<{ id: string; metric_date: string; country: string; locale: string; path: string; metrics_json: string; created_at: number }>()
    return json({
      observations: (rows.results || []).map((row) => ({
        id: row.id,
        observed_date: row.metric_date,
        country: row.country,
        locale: row.locale,
        target_daidar_path: row.path,
        created_at: row.created_at,
        ...(JSON.parse(row.metrics_json) as Record<string, unknown>),
      })),
    })
  }
  if (subpath === 'competitors' && method === 'POST') {
    if (!rights.seo_manage_keywords && !rights.seo_manage_audits) {
      return json({ error: 'ليس لديك صلاحية تسجيل ملاحظات المنافسين' }, 403)
    }
    const body = await parseJsonBody(request)
    if (!body) return json({ error: 'بيانات غير صالحة' }, 400)
    const competitorName = typeof body.competitor_name === 'string' ? body.competitor_name.trim().slice(0, 120) : ''
    const sourceUrl = typeof body.source_url === 'string' ? body.source_url.trim().slice(0, 240) : ''
    const gapSummary = typeof body.gap_summary === 'string' ? body.gap_summary.trim().slice(0, 500) : ''
    const targetPath = typeof body.target_daidar_path === 'string' ? body.target_daidar_path.trim().slice(0, 160) : '/ar'
    if (!competitorName || !gapSummary) {
      return json({ error: 'اسم المنافس وملخص الفجوة الموثّقة مطلوبان' }, 422)
    }
    if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) {
      return json({ error: 'رابط المصدر يجب أن يبدأ بـ http:// أو https://' }, 422)
    }
    const id = crypto.randomUUID()
    const now = Date.now()
    const metricDate = new Date(now).toISOString().slice(0, 10)
    const payload = {
      competitor_name: competitorName,
      source_url: sourceUrl,
      gap_summary: gapSummary,
      opportunity_type: typeof body.opportunity_type === 'string' ? body.opportunity_type.slice(0, 48) : 'content_gap',
      evidence_note: 'ملاحظة عامة موثّقة يدويًا بدون تخمين زيارات أو أسعار غير منشورة',
    }
    await env.DB!.prepare(
      `INSERT INTO seo_metric_snapshots (id, provider, metric_date, country, locale, device, path, query_type, metrics_json, created_at)
       VALUES (?, 'competitor', ?, 'EG', ?, 'all', ?, 'all', ?, ?)`
    )
      .bind(id, metricDate, body.locale === 'en' ? 'en' : 'ar', targetPath, JSON.stringify(payload), now)
      .run()
    await recordSeoAuditLog(env, actor, 'seo_competitor_observation_added', 'seo_metric_snapshot', id, {
      competitor_name: competitorName,
    })
    return json({ ok: true, id })
  }

  // 8. Employee SEO Permissions (Admin-only)
  if (subpath === 'permissions' && method === 'GET') {
    if (!actor.admin) return json({ error: 'للإدارة فقط' }, 403)
    const rows = await env.DB!.prepare('SELECT * FROM seo_permissions ORDER BY updated_at DESC').all()
    return json({ permissions: rows.results || [] })
  }
  if (subpath === 'permissions' && method === 'POST') {
    const body = await parseJsonBody(request)
    if (!body || typeof body.employee_id !== 'string') return json({ error: 'معرّف الموظف مطلوب' }, 422)
    const res = await setSeoPermissions(env, actor, {
      employee_id: body.employee_id,
      can_view: Number(body.can_view || 0),
      can_edit_meta: Number(body.can_edit_meta || 0),
      can_manage_keywords: Number(body.can_manage_keywords || 0),
      can_manage_audits: Number(body.can_manage_audits || 0),
      can_manage_integrations: Number(body.can_manage_integrations || 0),
    })
    return json(res, res.ok ? 200 : res.status)
  }

  return json({ error: 'مسار SEO غير موجود' }, 404)
}
