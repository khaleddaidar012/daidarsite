import { FUNNEL_RANGE_DAYS, parseFunnelRange } from '../../shared/funnel-analytics'
import {
  ACCOUNT_CLASSIFICATIONS,
  DURATION_BUCKETS,
  MARKETING_CHANNELS,
  TECH_ERROR_TYPES,
  classifyDurationBucket,
  classifyTrialCrmStage,
  compute14StageFunnel,
  generateMarketingInsights,
  isValidTechErrorType,
  normalizeMarketingChannel,
  safeCostPerUnit,
  safeMetricRatio,
  safeRoas,
  sanitizeRoutePath,
  sanitizeTechErrorHint,
  type AccountClassification,
  type MarketingChannel,
  type TechErrorType,
  type TrialCrmSegment,
} from '../../shared/marketing-analytics'
import { getStorePlan } from './subscription-plans'
import { isPaidStoreSubscription, isTrialStoreSubscription, parseSubscriptionNotes, parseSubscriptionTimestamp } from './store-status'
import type { GrowthContext } from '../../shared/growth-context'

type DB = { prepare(sql: string): any }

export async function ensureMarketingAnalyticsTables(db: DB): Promise<void> {
  const statements = [
    `CREATE TABLE IF NOT EXISTS matjari_account_classifications (
      user_id TEXT PRIMARY KEY,
      classification TEXT NOT NULL CHECK(classification IN ('real_customer','employee','developer','test_account')),
      note TEXT NOT NULL DEFAULT '',
      updated_by TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS matjari_visitor_behavior (
      session_id TEXT PRIMARY KEY,
      visitor_id TEXT NOT NULL,
      source_channel TEXT NOT NULL DEFAULT 'unknown',
      utm_source TEXT,
      utm_medium TEXT,
      utm_campaign TEXT,
      device TEXT NOT NULL DEFAULT 'other',
      browser TEXT NOT NULL DEFAULT 'other',
      active_seconds INTEGER NOT NULL DEFAULT 0,
      pages_viewed INTEGER NOT NULL DEFAULT 1,
      max_scroll_pct INTEGER NOT NULL DEFAULT 0,
      watched_video INTEGER NOT NULL DEFAULT 0,
      viewed_pricing INTEGER NOT NULL DEFAULT 0,
      viewed_features INTEGER NOT NULL DEFAULT 0,
      viewed_reviews INTEGER NOT NULL DEFAULT 0,
      opened_demo INTEGER NOT NULL DEFAULT 0,
      clicked_start_free INTEGER NOT NULL DEFAULT 0,
      last_step TEXT NOT NULL DEFAULT 'landing',
      is_internal INTEGER NOT NULL DEFAULT 0,
      is_test INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS matjari_tech_errors (
      id TEXT PRIMARY KEY,
      dedupe_key TEXT UNIQUE,
      error_type TEXT NOT NULL,
      route_path TEXT NOT NULL DEFAULT '/',
      status_code INTEGER,
      load_ms INTEGER,
      code_hint TEXT NOT NULL DEFAULT '',
      visitor_id TEXT,
      session_id TEXT,
      store_id TEXT,
      device TEXT NOT NULL DEFAULT 'other',
      browser TEXT NOT NULL DEFAULT 'other',
      is_internal INTEGER NOT NULL DEFAULT 0,
      is_test INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS matjari_campaign_meta_stats (
      source TEXT NOT NULL,
      campaign TEXT NOT NULL,
      day TEXT NOT NULL,
      impressions INTEGER,
      clicks INTEGER,
      meta_leads INTEGER,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY(source, campaign, day)
    )`,
  ]
  for (const sql of statements) {
    try {
      await db.prepare(sql).run()
    } catch {
      // Ignore concurrent DDL races
    }
  }
}

export async function recordVisitorBehavior(
  db: DB,
  body: Record<string, unknown>,
  ctx: GrowthContext | null,
  flags: { isInternal?: boolean; isTest?: boolean } = {}
): Promise<{ ok: boolean }> {
  await ensureMarketingAnalyticsTables(db)
  const sessionId = typeof body.session_id === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(body.session_id)
    ? body.session_id
    : ctx?.session || null
  const visitorId = typeof body.visitor_id === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(body.visitor_id)
    ? body.visitor_id
    : ctx?.visitor || sessionId
  if (!sessionId || !visitorId) return { ok: false }

  const activeSeconds = Math.min(7200, Math.max(0, Math.round(Number(body.active_seconds) || 0)))
  const pagesViewed = Math.min(200, Math.max(1, Math.round(Number(body.pages_viewed) || 1)))
  const maxScrollPct = Math.min(100, Math.max(0, Math.round(Number(body.max_scroll_pct) || 0)))
  const watchedVideo = body.watched_video ? 1 : 0
  const viewedPricing = body.viewed_pricing ? 1 : 0
  const viewedFeatures = body.viewed_features ? 1 : 0
  const viewedReviews = body.viewed_reviews ? 1 : 0
  const openedDemo = body.opened_demo ? 1 : 0
  const clickedStartFree = body.clicked_start_free ? 1 : 0
  const allowedSteps = new Set([
    'landing', 'video', 'features', 'pricing', 'reviews', 'demo',
    'start_free', 'auth', 'store_setup', 'products', 'checkout',
  ])
  const lastStep = typeof body.last_step === 'string' && allowedSteps.has(body.last_step) ? body.last_step : 'landing'

  const utmSource = ctx?.last.utm_source || ctx?.first.utm_source || (typeof body.utm_source === 'string' ? body.utm_source.slice(0, 64) : null)
  const utmMedium = ctx?.last.utm_medium || ctx?.first.utm_medium || (typeof body.utm_medium === 'string' ? body.utm_medium.slice(0, 64) : null)
  const utmCampaign = ctx?.last.utm_campaign || ctx?.first.utm_campaign || (typeof body.utm_campaign === 'string' ? body.utm_campaign.slice(0, 80) : null)
  const channel = normalizeMarketingChannel({
    utm_source: utmSource,
    utm_medium: utmMedium,
    utm_campaign: utmCampaign,
    referrer: ctx?.referrer || (typeof body.referrer === 'string' ? body.referrer.slice(0, 80) : null),
    ref: typeof body.ref === 'string' ? body.ref.slice(0, 40) : null,
  })

  const device = ctx?.device || (typeof body.device === 'string' && ['mobile', 'tablet', 'desktop'].includes(body.device) ? body.device : 'other')
  const browser = ctx?.browser || 'other'
  const isInternal = flags.isInternal ? 1 : 0
  const isTest = flags.isTest || body.is_test ? 1 : 0

  await db.prepare(`
    INSERT INTO matjari_visitor_behavior (
      session_id, visitor_id, source_channel, utm_source, utm_medium, utm_campaign,
      device, browser, active_seconds, pages_viewed, max_scroll_pct,
      watched_video, viewed_pricing, viewed_features, viewed_reviews,
      opened_demo, clicked_start_free, last_step, is_internal, is_test,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    ON CONFLICT(session_id) DO UPDATE SET
      active_seconds = MAX(matjari_visitor_behavior.active_seconds, excluded.active_seconds),
      pages_viewed = MAX(matjari_visitor_behavior.pages_viewed, excluded.pages_viewed),
      max_scroll_pct = MAX(matjari_visitor_behavior.max_scroll_pct, excluded.max_scroll_pct),
      watched_video = MAX(matjari_visitor_behavior.watched_video, excluded.watched_video),
      viewed_pricing = MAX(matjari_visitor_behavior.viewed_pricing, excluded.viewed_pricing),
      viewed_features = MAX(matjari_visitor_behavior.viewed_features, excluded.viewed_features),
      viewed_reviews = MAX(matjari_visitor_behavior.viewed_reviews, excluded.viewed_reviews),
      opened_demo = MAX(matjari_visitor_behavior.opened_demo, excluded.opened_demo),
      clicked_start_free = MAX(matjari_visitor_behavior.clicked_start_free, excluded.clicked_start_free),
      last_step = excluded.last_step,
      is_internal = MAX(matjari_visitor_behavior.is_internal, excluded.is_internal),
      updated_at = datetime('now')
  `).bind(
    sessionId, visitorId, channel, utmSource, utmMedium, utmCampaign,
    device, browser, activeSeconds, pagesViewed, maxScrollPct,
    watchedVideo, viewedPricing, viewedFeatures, viewedReviews,
    openedDemo, clickedStartFree, lastStep, isInternal, isTest
  ).run()

  return { ok: true }
}

export async function recordTechError(
  db: DB,
  body: Record<string, unknown>,
  ctx: GrowthContext | null,
  flags: { isInternal?: boolean; isTest?: boolean; storeId?: string | null } = {}
): Promise<{ ok: boolean; error?: string }> {
  await ensureMarketingAnalyticsTables(db)
  if (!isValidTechErrorType(body.error_type)) {
    return { ok: false, error: 'نوع الخطأ التقني غير مدعوم' }
  }
  const errorType: TechErrorType = body.error_type
  const routePath = sanitizeRoutePath(body.route_path)
  const statusCode = typeof body.status_code === 'number' && Number.isInteger(body.status_code) && body.status_code >= 100 && body.status_code <= 599
    ? body.status_code : null
  const loadMs = typeof body.load_ms === 'number' && Number.isFinite(body.load_ms) && body.load_ms >= 0 && body.load_ms <= 300000
    ? Math.round(body.load_ms) : null
  const codeHint = sanitizeTechErrorHint(body.code_hint)
  const sessionId = ctx?.session || (typeof body.session_id === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(body.session_id) ? body.session_id : null)
  const visitorId = ctx?.visitor || (typeof body.visitor_id === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(body.visitor_id) ? body.visitor_id : null)
  const dedupeRaw = typeof body.dedupe_key === 'string' && /^[A-Za-z0-9:_-]{4,120}$/.test(body.dedupe_key)
    ? body.dedupe_key
    : `${errorType}:${sessionId || 'anon'}:${routePath}:${Math.floor(Date.now() / 60000)}`

  await db.prepare(`
    INSERT OR IGNORE INTO matjari_tech_errors (
      id, dedupe_key, error_type, route_path, status_code, load_ms, code_hint,
      visitor_id, session_id, store_id, device, browser, is_internal, is_test, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
  `).bind(
    crypto.randomUUID(),
    dedupeRaw.slice(0, 120),
    errorType,
    routePath,
    statusCode,
    loadMs,
    codeHint,
    visitorId,
    sessionId,
    flags.storeId || null,
    ctx?.device || 'other',
    ctx?.browser || 'other',
    flags.isInternal ? 1 : 0,
    flags.isTest || body.is_test ? 1 : 0
  ).run()

  return { ok: true }
}

export async function saveAccountClassification(
  db: DB,
  input: { userId: string; classification: AccountClassification; note?: string; adminId: string }
): Promise<{ ok: boolean; error?: string }> {
  await ensureMarketingAnalyticsTables(db)
  const valid = ACCOUNT_CLASSIFICATIONS.some((c) => c.id === input.classification)
  if (!input.userId || !valid) return { ok: false, error: 'بيانات تصنيف الحساب غير صالحة' }

  await db.prepare(`
    INSERT INTO matjari_account_classifications (user_id, classification, note, updated_by, updated_at)
    VALUES (?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id) DO UPDATE SET
      classification = excluded.classification,
      note = excluded.note,
      updated_by = excluded.updated_by,
      updated_at = datetime('now')
  `).bind(input.userId, input.classification, String(input.note || '').trim().slice(0, 160), input.adminId).run()

  return { ok: true }
}

export async function saveCampaignManualEntry(
  db: DB,
  input: {
    source: string
    campaign: string
    day: string
    spend_piasters: number
    impressions?: number | null
    clicks?: number | null
    meta_leads?: number | null
    notes?: string
  }
): Promise<{ ok: boolean; error?: string }> {
  await ensureMarketingAnalyticsTables(db)
  const source = String(input.source || '').trim().toLowerCase().slice(0, 80)
  const campaign = String(input.campaign || '').trim().slice(0, 80)
  const day = /^\d{4}-\d{2}-\d{2}$/.test(String(input.day || '')) ? String(input.day) : ''
  const spend = Number(input.spend_piasters)
  if (!source || !campaign || !day || !Number.isSafeInteger(spend) || spend < 0 || spend > 10_000_000_000) {
    return { ok: false, error: 'أدخل المصدر واسم الحملة والتاريخ والمصروف بشكل صحيح' }
  }

  await db.prepare(`
    INSERT INTO growth_campaign_spend(source, campaign, day, spend_piasters)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(source, campaign, day) DO UPDATE SET spend_piasters = excluded.spend_piasters
  `).bind(source, campaign, day, spend).run()

  const imp = input.impressions != null && Number.isFinite(Number(input.impressions)) && Number(input.impressions) >= 0 ? Math.round(Number(input.impressions)) : null
  const clk = input.clicks != null && Number.isFinite(Number(input.clicks)) && Number(input.clicks) >= 0 ? Math.round(Number(input.clicks)) : null
  const leads = input.meta_leads != null && Number.isFinite(Number(input.meta_leads)) && Number(input.meta_leads) >= 0 ? Math.round(Number(input.meta_leads)) : null
  const notes = String(input.notes || '').trim().slice(0, 240)

  if (imp !== null || clk !== null || leads !== null || notes) {
    await db.prepare(`
      INSERT INTO matjari_campaign_meta_stats(source, campaign, day, impressions, clicks, meta_leads, notes, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(source, campaign, day) DO UPDATE SET
        impressions = excluded.impressions,
        clicks = excluded.clicks,
        meta_leads = excluded.meta_leads,
        notes = excluded.notes,
        updated_at = datetime('now')
    `).bind(source, campaign, day, imp, clk, leads, notes).run()
  }

  return { ok: true }
}

export async function getAdvancedMarketingReport(
  db: DB,
  url: URL,
  clock = Date.now()
) {
  await ensureMarketingAnalyticsTables(db)

  const range = parseFunnelRange(url.searchParams.get('range'))
  const days = FUNNEL_RANGE_DAYS[range]
  const fromMs = days === null ? 0 : clock - days * 86_400_000
  const fromIso = new Date(fromMs).toISOString()
  const toIso = new Date(clock).toISOString()
  const fromDay = fromIso.slice(0, 10)

  const internalModeRaw = url.searchParams.get('internal') || 'exclude'
  const internalMode: 'exclude' | 'only' | 'include' =
    internalModeRaw === 'only' || internalModeRaw === 'include' ? internalModeRaw : 'exclude'
  const includeTest = url.searchParams.get('include_test') === '1' || internalMode !== 'exclude'
  const sourceFilter = (url.searchParams.get('source') || '').trim().toLowerCase()
  const campaignFilter = (url.searchParams.get('campaign') || '').trim()
  const deviceFilter = (url.searchParams.get('device') || '').trim().toLowerCase()

  // 1. Load account classifications (TASK-02)
  const [classRows, userRows, storeRows, eventRows, behaviorRows, errorRows, spendRows, metaRows] = await Promise.all([
    db.prepare(`SELECT user_id, classification, note, updated_at FROM matjari_account_classifications`).all().catch(() => ({ results: [] })),
    db.prepare(`SELECT id, name, email, role, store_id, is_active, created_at FROM users ORDER BY created_at DESC LIMIT 500`).all().catch(() => ({ results: [] })),
    db.prepare(`
      SELECT s.id, s.name, s.phone, s.whatsapp, s.is_active, s.created_at,
        u.id AS owner_user_id, u.name AS owner_name, u.email AS owner_email, u.role AS owner_role,
        b.status AS sub_status, b.start_date, b.end_date, b.price, b.notes AS sub_notes,
        EXISTS(SELECT 1 FROM products p WHERE p.store_id = s.id) AS has_product,
        EXISTS(SELECT 1 FROM orders o WHERE o.store_id = s.id) AS has_order,
        (SELECT MAX(c.created_at) FROM conversion_events c WHERE c.store_id = s.id) AS last_event_at,
        (SELECT c.utm_source FROM conversion_events c WHERE c.store_id = s.id AND c.utm_source IS NOT NULL AND c.utm_source != '' ORDER BY c.created_at ASC LIMIT 1) AS first_utm_source,
        (SELECT c.utm_campaign FROM conversion_events c WHERE c.store_id = s.id AND c.utm_campaign IS NOT NULL AND c.utm_campaign != '' ORDER BY c.created_at ASC LIMIT 1) AS first_utm_campaign
      FROM stores s
      LEFT JOIN users u ON u.store_id = s.id AND u.role = 'store_owner'
      LEFT JOIN subscriptions b ON b.id = (
        SELECT z.id FROM subscriptions z WHERE z.store_id = s.id
        ORDER BY CASE WHEN datetime(z.start_date) <= datetime('now') AND datetime(z.end_date) > datetime('now') THEN 0 ELSE 1 END,
                 z.created_at DESC, z.rowid DESC LIMIT 1
      )
      WHERE NOT EXISTS(SELECT 1 FROM deleted_stores d WHERE d.store_id = s.id AND d.restored_at IS NULL)
      ORDER BY s.created_at DESC
      LIMIT 500
    `).all().catch(() => ({ results: [] })),
    db.prepare(`
      SELECT e.id, e.dedupe_key, e.event_name, e.source, e.actor_id, e.store_id,
        e.utm_source, e.utm_medium, e.utm_campaign, e.meta_json, e.is_internal, e.is_demo, e.is_test, e.created_at,
        COALESCE(x.visitor_id, origin.visitor_id) AS visitor_id,
        x.session_id,
        COALESCE(x.first_touch, origin.first_touch) AS first_touch,
        COALESCE(x.last_touch, origin.last_touch) AS last_touch,
        COALESCE(x.referrer, origin.referrer) AS referrer,
        COALESCE(x.device, origin.device, 'other') AS device,
        COALESCE(x.browser, origin.browser, 'other') AS browser
      FROM conversion_events e
      LEFT JOIN growth_event_context x ON x.dedupe_key = e.dedupe_key
      LEFT JOIN growth_event_context origin ON origin.dedupe_key = 'store_created:' || e.store_id
      WHERE datetime(e.created_at) >= datetime(?) AND datetime(e.created_at) <= datetime(?)
      ORDER BY datetime(e.created_at) DESC
      LIMIT 15000
    `).bind(fromIso, toIso).all().catch(() => ({ results: [] })),
    db.prepare(`
      SELECT * FROM matjari_visitor_behavior
      WHERE datetime(created_at) >= datetime(?) AND datetime(created_at) <= datetime(?)
      ORDER BY datetime(updated_at) DESC
      LIMIT 5000
    `).bind(fromIso, toIso).all().catch(() => ({ results: [] })),
    db.prepare(`
      SELECT * FROM matjari_tech_errors
      WHERE datetime(created_at) >= datetime(?) AND datetime(created_at) <= datetime(?)
      ORDER BY datetime(created_at) DESC
      LIMIT 2000
    `).bind(fromIso, toIso).all().catch(() => ({ results: [] })),
    db.prepare(`
      SELECT source, campaign, SUM(spend_piasters) AS spend_piasters
      FROM growth_campaign_spend
      WHERE day >= ?
      GROUP BY source, campaign
    `).bind(fromDay).all().catch(() => ({ results: [] })),
    db.prepare(`
      SELECT source, campaign,
        SUM(COALESCE(impressions, 0)) AS impressions,
        SUM(COALESCE(clicks, 0)) AS clicks,
        SUM(COALESCE(meta_leads, 0)) AS meta_leads,
        MAX(notes) AS notes
      FROM matjari_campaign_meta_stats
      WHERE day >= ?
      GROUP BY source, campaign
    `).bind(fromDay).all().catch(() => ({ results: [] })),
  ])

  const classMap = new Map<string, { classification: AccountClassification; note: string; updated_at: string }>()
  for (const row of (classRows.results || []) as any[]) {
    classMap.set(row.user_id, {
      classification: row.classification as AccountClassification,
      note: row.note || '',
      updated_at: row.updated_at || '',
    })
  }

  // Classify every user (auto-classify admin/staff roles as 'employee' if not explicitly overridden)
  const excludedUserIds = new Set<string>()
  const excludedStoreIds = new Set<string>()
  const classCounts: Record<AccountClassification, number> = {
    real_customer: 0,
    employee: 0,
    developer: 0,
    test_account: 0,
  }

  const classificationsList = ((userRows.results || []) as any[]).map((u) => {
    const explicit = classMap.get(u.id)
    const effective: AccountClassification = explicit
      ? explicit.classification
      : u.role === 'super_admin' || u.role === 'admin' || u.role === 'employee'
        ? 'employee'
        : 'real_customer'
    classCounts[effective]++
    if (effective !== 'real_customer') {
      excludedUserIds.add(u.id)
      if (u.store_id) excludedStoreIds.add(u.store_id)
    }
    return {
      user_id: u.id,
      name: u.name || u.email || '—',
      email: u.email || '',
      role: u.role || 'store_owner',
      store_id: u.store_id || null,
      classification: effective,
      note: explicit?.note || '',
      created_at: u.created_at || '',
    }
  })

  // Helpers for filtering events/behavior/errors
  const isEventInternal = (e: any) =>
    Number(e.is_internal) === 1 ||
    (e.actor_id && excludedUserIds.has(e.actor_id)) ||
    (e.store_id && excludedStoreIds.has(e.store_id))

  const availableSources = new Set<MarketingChannel>()
  const availableCampaigns = new Set<string>()
  const availableDevices = new Set<string>()

  let excludedEventsCount = 0
  const filteredEvents: any[] = []

  for (const e of (eventRows.results || []) as any[]) {
    if (Number(e.is_demo) === 1 && e.event_name !== 'demo_opened') continue
    const internalFlag = isEventInternal(e)
    const testFlag = Number(e.is_test) === 1

    if (internalFlag) excludedEventsCount++

    if (internalMode === 'exclude' && (internalFlag || (!includeTest && testFlag))) continue
    if (internalMode === 'only' && !internalFlag && !testFlag) continue

    let lastTouch: Record<string, string> = {}
    let firstTouch: Record<string, string> = {}
    try { if (e.last_touch) lastTouch = JSON.parse(e.last_touch) } catch {}
    try { if (e.first_touch) firstTouch = JSON.parse(e.first_touch) } catch {}

    const channel = normalizeMarketingChannel({
      utm_source: lastTouch.utm_source || e.utm_source || firstTouch.utm_source,
      utm_medium: lastTouch.utm_medium || e.utm_medium || firstTouch.utm_medium,
      utm_campaign: lastTouch.utm_campaign || e.utm_campaign || firstTouch.utm_campaign,
      referrer: e.referrer,
    })
    const campaignName = lastTouch.utm_campaign || e.utm_campaign || firstTouch.utm_campaign || lastTouch.campaign_id || 'none'
    const device = String(e.device || 'other').toLowerCase()

    availableSources.add(channel)
    if (campaignName && campaignName !== 'none') availableCampaigns.add(campaignName)
    if (device) availableDevices.add(device)

    if (sourceFilter && channel !== sourceFilter) continue
    if (campaignFilter && campaignName !== campaignFilter) continue
    if (deviceFilter && device !== deviceFilter) continue

    filteredEvents.push({ ...e, _channel: channel, _campaign: campaignName, _device: device })
  }

  // Filter behavior sessions (TASK-04)
  let excludedBehaviorCount = 0
  const filteredBehavior: any[] = []
  for (const b of (behaviorRows.results || []) as any[]) {
    const internalFlag = Number(b.is_internal) === 1
    const testFlag = Number(b.is_test) === 1
    if (internalFlag) excludedBehaviorCount++
    if (internalMode === 'exclude' && (internalFlag || (!includeTest && testFlag))) continue
    if (internalMode === 'only' && !internalFlag && !testFlag) continue

    const channel = (b.source_channel as MarketingChannel) || 'unknown'
    const camp = b.utm_campaign || 'none'
    const dev = String(b.device || 'other').toLowerCase()
    availableSources.add(channel)
    if (camp && camp !== 'none') availableCampaigns.add(camp)
    if (dev) availableDevices.add(dev)

    if (sourceFilter && channel !== sourceFilter) continue
    if (campaignFilter && camp !== campaignFilter) continue
    if (deviceFilter && dev !== deviceFilter) continue
    filteredBehavior.push(b)
  }

  // Filter tech errors (TASK-06)
  const filteredErrors: any[] = []
  for (const err of (errorRows.results || []) as any[]) {
    const internalFlag = Number(err.is_internal) === 1 || (err.store_id && excludedStoreIds.has(err.store_id))
    const testFlag = Number(err.is_test) === 1
    if (internalMode === 'exclude' && (internalFlag || (!includeTest && testFlag))) continue
    if (internalMode === 'only' && !internalFlag && !testFlag) continue
    if (deviceFilter && String(err.device || 'other').toLowerCase() !== deviceFilter) continue
    filteredErrors.push(err)
  }

  // 2. Compute 14-Stage Funnel (TASK-05)
  const funnelSets = new Map<string, Set<string>>()
  const addFunnelEntity = (stage: string, entityKey: string) => {
    let set = funnelSets.get(stage)
    if (!set) { set = new Set(); funnelSets.set(stage, set) }
    set.add(entityKey)
  }

  for (const e of filteredEvents) {
    const entity =
      e.event_name === 'store_created' ||
      e.event_name === 'first_product_added' ||
      e.event_name === 'store_published' ||
      e.event_name === 'trial_published' ||
      e.event_name === 'first_real_order' ||
      e.event_name === 'paid_activated' ||
      e.event_name === 'subscription_renewed'
        ? e.store_id || e.dedupe_key
        : e.event_name === 'auth_succeeded' || e.event_name === 'registration_completed'
          ? e.actor_id || e.dedupe_key
          : e.visitor_id || e.session_id || e.dedupe_key
    addFunnelEntity(e.event_name, String(entity))
  }

  // Also enrich client behavior signals into pricing_viewed / demo_opened / start_clicked if not already counted
  for (const b of filteredBehavior) {
    const vid = b.visitor_id || b.session_id
    if (b.viewed_pricing) addFunnelEntity('pricing_viewed', vid)
    if (b.opened_demo) addFunnelEntity('demo_opened', vid)
    if (b.clicked_start_free) addFunnelEntity('start_clicked', vid)
  }

  const funnelCounts: Record<string, number> = {}
  for (const [k, s] of funnelSets.entries()) funnelCounts[k] = s.size
  const funnelResult = compute14StageFunnel(funnelCounts)

  // 3. Channel Breakdown (TASK-03)
  const channelMap = new Map<MarketingChannel, {
    channel: MarketingChannel
    label_ar: string
    label_en: string
    color: string
    visits: number
    visitors: Set<string>
    accounts: Set<string>
    stores: Set<string>
    trials: Set<string>
    paid: Set<string>
    revenue_egp: number
  }>()

  for (const ch of Object.keys(MARKETING_CHANNELS) as MarketingChannel[]) {
    channelMap.set(ch, {
      channel: ch,
      label_ar: MARKETING_CHANNELS[ch].labelAr,
      label_en: MARKETING_CHANNELS[ch].labelEn,
      color: MARKETING_CHANNELS[ch].color,
      visits: 0,
      visitors: new Set(),
      accounts: new Set(),
      stores: new Set(),
      trials: new Set(),
      paid: new Set(),
      revenue_egp: 0,
    })
  }

  // 4. Campaign Cards (TASK-07)
  type CampAgg = {
    source: string
    channel: MarketingChannel
    campaign: string
    visits: number
    visitors: Set<string>
    accounts: Set<string>
    stores: Set<string>
    trials: Set<string>
    paid: Set<string>
    revenue_egp: number
    spend_piasters: number | null
    meta_impressions: number | null
    meta_clicks: number | null
    meta_leads: number | null
    notes: string
  }
  const campaignMap = new Map<string, CampAgg>()
  const ensureCamp = (source: string, campaign: string, channel?: MarketingChannel): CampAgg => {
    const key = `${source}|${campaign}`
    let c = campaignMap.get(key)
    if (!c) {
      c = {
        source,
        channel: channel || normalizeMarketingChannel({ utm_source: source, utm_campaign: campaign }),
        campaign,
        visits: 0,
        visitors: new Set(),
        accounts: new Set(),
        stores: new Set(),
        trials: new Set(),
        paid: new Set(),
        revenue_egp: 0,
        spend_piasters: null,
        meta_impressions: null,
        meta_clicks: null,
        meta_leads: null,
        notes: '',
      }
      campaignMap.set(key, c)
    }
    return c
  }

  for (const e of filteredEvents) {
    const ch = channelMap.get(e._channel as MarketingChannel)!
    const srcKey = (e.utm_source || e._channel || 'direct').toLowerCase()
    const camp = ensureCamp(srcKey, e._campaign || 'none', e._channel)

    if (e.event_name === 'campaign_visit') {
      ch.visits++
      camp.visits++
      if (e.visitor_id) { ch.visitors.add(e.visitor_id); camp.visitors.add(e.visitor_id) }
    }
    if (e.event_name === 'registration_completed') {
      const k = e.actor_id || e.dedupe_key
      ch.accounts.add(k); camp.accounts.add(k)
    }
    if (e.event_name === 'store_created' && e.store_id) {
      ch.stores.add(e.store_id); camp.stores.add(e.store_id)
    }
    if (e.event_name === 'trial_published' && e.store_id) {
      ch.trials.add(e.store_id); camp.trials.add(e.store_id)
    }
    if (e.event_name === 'paid_activated' && e.store_id) {
      ch.paid.add(e.store_id); camp.paid.add(e.store_id)
    }
    if ((e.event_name === 'paid_activated' || e.event_name === 'subscription_renewed') && e.meta_json) {
      try {
        const meta = JSON.parse(e.meta_json)
        const val = Number(meta?.value_egp)
        if (Number.isFinite(val) && val > 0) {
          ch.revenue_egp += val
          camp.revenue_egp += val
        }
      } catch {}
    }
  }

  for (const s of (spendRows.results || []) as any[]) {
    const camp = ensureCamp(String(s.source || 'direct').toLowerCase(), String(s.campaign || 'none'))
    if (sourceFilter && camp.channel !== sourceFilter) continue
    if (campaignFilter && camp.campaign !== campaignFilter) continue
    camp.spend_piasters = (camp.spend_piasters || 0) + Number(s.spend_piasters || 0)
  }
  for (const m of (metaRows.results || []) as any[]) {
    const camp = ensureCamp(String(m.source || 'direct').toLowerCase(), String(m.campaign || 'none'))
    if (sourceFilter && camp.channel !== sourceFilter) continue
    if (campaignFilter && camp.campaign !== campaignFilter) continue
    camp.meta_impressions = Number(m.impressions || 0)
    camp.meta_clicks = Number(m.clicks || 0)
    camp.meta_leads = Number(m.meta_leads || 0)
    camp.notes = m.notes || ''
  }

  const campaignCards = [...campaignMap.values()]
    .filter((c) => c.visits > 0 || c.stores.size > 0 || c.paid.size > 0 || (c.spend_piasters !== null && c.spend_piasters > 0))
    .map((c) => {
      const visits = c.visits
      const accounts = c.accounts.size
      const trials = c.trials.size || c.stores.size
      const paid = c.paid.size
      const spendEgp = c.spend_piasters !== null ? Math.round(c.spend_piasters) / 100 : null
      return {
        id: `${c.source}|${c.campaign}`,
        source: c.source,
        channel: c.channel,
        channel_label_ar: MARKETING_CHANNELS[c.channel].labelAr,
        campaign: c.campaign,
        spend_egp: spendEgp,
        visits,
        visitors: c.visitors.size,
        new_accounts: accounts,
        trial_stores: trials,
        paid_subscribers: paid,
        revenue_egp: c.revenue_egp > 0 ? Math.round(c.revenue_egp * 100) / 100 : null,
        cost_per_visit: safeCostPerUnit(c.spend_piasters, visits),
        cost_per_trial: safeCostPerUnit(c.spend_piasters, trials),
        cost_per_paid: safeCostPerUnit(c.spend_piasters, paid),
        conversion_rate_pct: safeMetricRatio(paid, visits),
        trial_conversion_rate_pct: safeMetricRatio(trials, visits),
        roas: safeRoas(c.revenue_egp > 0 ? c.revenue_egp : null, c.spend_piasters),
        meta_impressions: c.meta_impressions,
        meta_clicks: c.meta_clicks,
        meta_leads: c.meta_leads,
        notes: c.notes,
      }
    })
    .sort((a, b) => (b.spend_egp || 0) - (a.spend_egp || 0) || b.visits - a.visits)
    .slice(0, 50)

  // 5. Visitor Behavior Aggregates (TASK-04)
  const durationCounts: Record<string, number> = {}
  for (const b of DURATION_BUCKETS) durationCounts[b.id] = 0
  const lastStepCounts = new Map<string, number>()

  let totalSec = 0, totalPages = 0, totalScroll = 0
  let watchedVideo = 0, viewedPricing = 0, viewedFeatures = 0, viewedReviews = 0, openedDemo = 0, clickedStart = 0

  for (const b of filteredBehavior) {
    const sec = Number(b.active_seconds || 0)
    durationCounts[classifyDurationBucket(sec)]++
    totalSec += sec
    totalPages += Number(b.pages_viewed || 1)
    totalScroll += Number(b.max_scroll_pct || 0)
    if (b.watched_video) watchedVideo++
    if (b.viewed_pricing) viewedPricing++
    if (b.viewed_features) viewedFeatures++
    if (b.viewed_reviews) viewedReviews++
    if (b.opened_demo) openedDemo++
    if (b.clicked_start_free) clickedStart++
    const step = String(b.last_step || 'landing')
    lastStepCounts.set(step, (lastStepCounts.get(step) || 0) + 1)
  }

  const behaviorTotal = filteredBehavior.length
  const behaviorSummary = {
    total_sessions: behaviorTotal,
    avg_active_seconds: behaviorTotal > 0 ? Math.round(totalSec / behaviorTotal) : null,
    avg_pages_viewed: behaviorTotal > 0 ? Math.round((totalPages / behaviorTotal) * 10) / 10 : null,
    avg_scroll_pct: behaviorTotal > 0 ? Math.round(totalScroll / behaviorTotal) : null,
    duration_buckets: DURATION_BUCKETS.map((b) => ({
      id: b.id,
      label_ar: b.labelAr,
      label_en: b.labelEn,
      count: durationCounts[b.id] || 0,
      pct: safeMetricRatio(durationCounts[b.id] || 0, behaviorTotal),
    })),
    interactions: {
      watched_video: watchedVideo,
      viewed_pricing: viewedPricing,
      viewed_features: viewedFeatures,
      viewed_reviews: viewedReviews,
      opened_demo: openedDemo,
      clicked_start_free: clickedStart,
    },
    last_steps: [...lastStepCounts.entries()]
      .map(([step, count]) => ({ step, count, pct: safeMetricRatio(count, behaviorTotal) }))
      .sort((a, b) => b.count - a.count),
  }

  // 6. Technical Errors Summary (TASK-06)
  const errCounts: Record<TechErrorType, number> = {
    google_login_failed: 0,
    login_cancelled: 0,
    store_create_error: 0,
    payment_error: 0,
    js_error: 0,
    api_error: 0,
    slow_page_load: 0,
  }
  const errorSessions = new Set<string>()
  for (const err of filteredErrors) {
    if (isValidTechErrorType(err.error_type)) {
      const errType: TechErrorType = err.error_type
      errCounts[errType]++
      if (err.session_id) errorSessions.add(err.session_id)
    }
  }
  // Merge server auth_failed events into google_login_failed / login_cancelled if not already in tech_errors
  for (const e of filteredEvents) {
    if (e.event_name === 'auth_failed') {
      try {
        const meta = e.meta_json ? JSON.parse(e.meta_json) : {}
        if (meta?.reason === 'cancelled') errCounts.login_cancelled++
        else errCounts.google_login_failed++
      } catch {
        errCounts.google_login_failed++
      }
    }
  }
  const totalTechErrors = Object.values(errCounts).reduce((a, b) => a + b, 0)
  const totalMeasuredSessions = Math.max(behaviorTotal, funnelCounts.campaign_visit || 0)

  const techErrorsSummary = {
    total_errors: totalTechErrors,
    affected_sessions: errorSessions.size,
    impact_rate_pct: safeMetricRatio(errorSessions.size, totalMeasuredSessions),
    by_type: (Object.keys(TECH_ERROR_TYPES) as TechErrorType[]).map((type) => ({
      type,
      label_ar: TECH_ERROR_TYPES[type].labelAr,
      label_en: TECH_ERROR_TYPES[type].labelEn,
      severity: TECH_ERROR_TYPES[type].severity,
      count: errCounts[type],
    })),
    recent: filteredErrors.slice(0, 30).map((r) => ({
      id: r.id,
      error_type: r.error_type,
      route_path: r.route_path,
      status_code: r.status_code,
      load_ms: r.load_ms,
      code_hint: r.code_hint,
      device: r.device,
      created_at: r.created_at,
    })),
  }

  // 7. Free-Trial CRM (TASK-08)
  const crmCounts: Record<TrialCrmSegment, number> = {
    registered_no_store: 0,
    store_no_products: 0,
    products_not_published: 0,
    active_store: 0,
    trial_expiring: 0,
    trial_expired: 0,
    paid_subscriber: 0,
  }
  const crmItems: Array<{
    id: string
    name: string
    store_name: string | null
    segment: TrialCrmSegment
    source_channel: MarketingChannel
    source_label_ar: string
    campaign: string | null
    last_activity_at: string | null
    trial_days_left: number | null
    whatsapp: string | null
    email: string | null
    classification: AccountClassification
  }> = []

  const storesByOwner = new Set<string>()
  let totalTrialsAll = 0, trialExpiredUnconverted = 0, paidSubscribersAll = 0

  for (const s of (storeRows.results || []) as any[]) {
    if (s.owner_user_id) storesByOwner.add(s.owner_user_id)
    const explicit = s.owner_user_id ? classMap.get(s.owner_user_id) : undefined
    const effectiveClass: AccountClassification = explicit
      ? explicit.classification
      : s.owner_role === 'super_admin' || s.owner_role === 'admin' || s.owner_role === 'employee'
        ? 'employee'
        : 'real_customer'

    if (internalMode === 'exclude' && effectiveClass !== 'real_customer') continue
    if (internalMode === 'only' && effectiveClass === 'real_customer') continue

    const subRow = { status: s.sub_status, start_date: s.start_date, end_date: s.end_date, price: s.price, notes: s.sub_notes }
    const endMs = parseSubscriptionTimestamp(s.end_date)
    const startMs = parseSubscriptionTimestamp(s.start_date)
    const isActiveSub = s.is_active === 1 && startMs <= clock && endMs > clock && ['active', 'trial'].includes(s.sub_status)
    const isPaid = isPaidStoreSubscription(subRow)
    const notes = parseSubscriptionNotes(s.sub_notes)
    const isPaidActive = isActiveSub && isPaid && notes.kashier_mode !== 'test'
    const isTrial = isTrialStoreSubscription(subRow)
    const trialDaysLeft = endMs > 0 ? Math.ceil((endMs - clock) / 86_400_000) : null

    const channel = normalizeMarketingChannel({
      utm_source: s.first_utm_source,
      utm_campaign: s.first_utm_campaign,
    })
    if (sourceFilter && channel !== sourceFilter) continue
    if (campaignFilter && (s.first_utm_campaign || 'none') !== campaignFilter) continue

    const segment = classifyTrialCrmStage({
      hasStore: true,
      isPaidActive,
      hasProducts: Boolean(s.has_product),
      isPublished: s.is_active === 1,
      trialDaysLeft: isPaidActive ? null : trialDaysLeft,
    })
    crmCounts[segment]++
    if (isTrial || !isPaidActive) totalTrialsAll++
    if (segment === 'trial_expired') trialExpiredUnconverted++
    if (segment === 'paid_subscriber') paidSubscribersAll++

    const phone = s.whatsapp || s.phone || null
    crmItems.push({
      id: s.id,
      name: s.owner_name || s.name || '—',
      store_name: s.name || null,
      segment,
      source_channel: channel,
      source_label_ar: MARKETING_CHANNELS[channel].labelAr,
      campaign: s.first_utm_campaign || null,
      last_activity_at: s.last_event_at || s.created_at || null,
      trial_days_left: isPaidActive ? null : trialDaysLeft,
      whatsapp: phone,
      email: s.owner_email || null,
      classification: effectiveClass,
    })
  }

  // Add users who registered without creating a store
  for (const u of classificationsList) {
    if (u.store_id || storesByOwner.has(u.user_id)) continue
    if (internalMode === 'exclude' && u.classification !== 'real_customer') continue
    if (internalMode === 'only' && u.classification === 'real_customer') continue
    crmCounts.registered_no_store++
    crmItems.push({
      id: u.user_id,
      name: u.name,
      store_name: null,
      segment: 'registered_no_store',
      source_channel: 'direct',
      source_label_ar: MARKETING_CHANNELS.direct.labelAr,
      campaign: null,
      last_activity_at: u.created_at || null,
      trial_days_left: null,
      whatsapp: null,
      email: u.email || null,
      classification: u.classification,
    })
  }

  // 8. Automated Insights & Recommendations (TASK-09)
  const fastBounceCount = (durationCounts.lt_5s || 0) + (durationCounts['5_15s'] || 0)
  const insights = generateMarketingInsights({
    totalVisitors: funnelCounts.campaign_visit || behaviorTotal,
    fastBounceCount,
    behaviorSessions: behaviorTotal,
    viewedPricing: Math.max(viewedPricing, funnelCounts.pricing_viewed || 0),
    startClicked: Math.max(clickedStart, funnelCounts.start_clicked || 0),
    authStarted: funnelCounts.auth_started || 0,
    authSucceeded: funnelCounts.auth_succeeded || 0,
    accountsCreated: funnelCounts.registration_completed || 0,
    storesCreated: funnelCounts.store_created || 0,
    trialExpiredUnconverted,
    paidSubscribers: paidSubscribersAll,
    totalTrials: totalTrialsAll,
    techErrorsTotal: totalTechErrors,
    slowLoadErrors: errCounts.slow_page_load,
    authErrors: errCounts.google_login_failed + errCounts.login_cancelled,
  })

  // Total paid MRR & active paid stores (from real non-test receipts)
  let totalRevenueEgp = 0
  for (const c of campaignCards) totalRevenueEgp += c.revenue_egp || 0
  const totalSpendEgp = campaignCards.reduce((acc, c) => acc + (c.spend_egp || 0), 0)

  return {
    window: { range, from: fromIso, to: toIso, timezone: 'Africa/Cairo' },
    filters_applied: {
      source: sourceFilter || 'all',
      campaign: campaignFilter || 'all',
      device: deviceFilter || 'all',
      internal: internalMode,
      include_test: includeTest,
    },
    filters_available: {
      sources: [...availableSources],
      campaigns: [...availableCampaigns].sort(),
      devices: [...availableDevices].sort(),
    },
    internal_summary: {
      mode: internalMode,
      account_counts: classCounts,
      excluded_events: excludedEventsCount,
      excluded_behavior_sessions: excludedBehaviorCount,
    },
    overview: {
      visits: funnelCounts.campaign_visit || 0,
      new_accounts: funnelCounts.registration_completed || 0,
      trial_stores: funnelCounts.store_created || 0,
      paid_subscribers: funnelCounts.paid_activated || 0,
      total_spend_egp: totalSpendEgp > 0 ? Math.round(totalSpendEgp * 100) / 100 : null,
      total_revenue_egp: totalRevenueEgp > 0 ? Math.round(totalRevenueEgp * 100) / 100 : null,
      overall_roas: safeRoas(totalRevenueEgp > 0 ? totalRevenueEgp : null, totalSpendEgp > 0 ? Math.round(totalSpendEgp * 100) : null),
      channels: [...channelMap.values()]
        .map((c) => ({
          channel: c.channel,
          label_ar: c.label_ar,
          label_en: c.label_en,
          color: c.color,
          visits: c.visits,
          visitors: c.visitors.size,
          accounts: c.accounts.size,
          stores: c.stores.size,
          trials: c.trials.size,
          paid: c.paid.size,
          revenue_egp: c.revenue_egp > 0 ? Math.round(c.revenue_egp * 100) / 100 : null,
        }))
        .sort((a, b) => b.visits - a.visits || b.stores - a.stores),
    },
    campaigns: campaignCards,
    funnel: funnelResult,
    behavior: behaviorSummary,
    trial_crm: {
      counts: crmCounts,
      items: crmItems.slice(0, 120),
    },
    tech_errors: techErrorsSummary,
    insights,
    classifications: classificationsList.slice(0, 150),
  }
}
