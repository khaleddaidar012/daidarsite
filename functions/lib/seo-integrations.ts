import type { Env } from './store'
import {
  OFFICIAL_SEO_ORIGIN,
  ensureSeoFoundation,
  isPrivateSeoPath,
  recordSeoAuditLog,
  seoRights,
  type SeoActor,
} from './seo-foundation'
import { containsSeoPii, normalizePublicSeoPath } from '../../shared/seo-conversion-events'

export type SeoIntegrationProvider = 'gsc' | 'ga4' | 'pagespeed' | 'bing' | 'clarity'
export type SeoIntegrationStatus = 'not_connected' | 'connected' | 'error' | 'disabled'

export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>

export type SeoIntegrationSummary = {
  provider: SeoIntegrationProvider
  label_ar: string
  label_en: string
  status: SeoIntegrationStatus
  credentials_configured: boolean
  requires_access: boolean
  account_label: string
  property_uri: string
  last_sync_at: number | null
  last_error: string
  freshness_note: string
  oauth_isolated_from_customer_login: true
}

const BRAND_QUERY_REGEX = /(daidar|دعيدر|متجري|matjari|daidarsoluations|daidar\s*hub|daidar\s*flow)/i

const PROVIDER_META: Record<SeoIntegrationProvider, { label_ar: string; label_en: string; freshness_note: string }> = {
  gsc: {
    label_ar: 'Google Search Console (مصر)',
    label_en: 'Google Search Console (Egypt)',
    freshness_note: 'GSC search analytics typically lags 2–3 days and may omit rare queries for privacy.',
  },
  ga4: {
    label_ar: 'Google Analytics 4 (Data API)',
    label_en: 'Google Analytics 4 (Data API)',
    freshness_note: 'Stored separately from first_party events to prevent double-counting; does not supply individual search queries.',
  },
  pagespeed: {
    label_ar: 'PageSpeed Insights (Lab & Field)',
    label_en: 'PageSpeed Insights (Lab & Field)',
    freshness_note: 'Separates Lighthouse lab metrics from CrUX field data; missing CrUX is never treated as 0 or pass.',
  },
  bing: {
    label_ar: 'Bing Webmaster Tools',
    label_en: 'Bing Webmaster Tools',
    freshness_note: 'Bing data only; never merged with Google Search Console or treated as proof of Google indexing.',
  },
  clarity: {
    label_ar: 'Microsoft Clarity (اختياري — معطّل افتراضيًا)',
    label_en: 'Microsoft Clarity (Optional — Disabled by Default)',
    freshness_note: 'Disabled by privacy policy until explicit approval, consent banner, and strict field masking are configured.',
  },
}

function sanitizeErrorMessage(raw: string): string {
  const clean = raw
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/apikey=[^&\s]+/gi, 'apikey=[REDACTED]')
    .replace(/key=[^&\s]+/gi, 'key=[REDACTED]')
    .replace(/access_token["']?\s*[:=]\s*["']?[^"'\s,}]+/gi, 'access_token=[REDACTED]')
    .trim()
  return clean.slice(0, 240)
}

export function hasProviderCredentials(env: Env, provider: SeoIntegrationProvider): boolean {
  switch (provider) {
    case 'gsc':
      return Boolean(
        env.SEO_GSC_ACCESS_TOKEN?.trim() ||
        (env.SEO_GSC_CLIENT_ID?.trim() && env.SEO_GSC_CLIENT_SECRET?.trim() && env.SEO_GSC_REFRESH_TOKEN?.trim())
      )
    case 'ga4':
      return Boolean(
        env.SEO_GA4_PROPERTY_ID?.trim() &&
        (env.SEO_GA4_ACCESS_TOKEN?.trim() ||
          (env.SEO_GA4_CLIENT_ID?.trim() && env.SEO_GA4_CLIENT_SECRET?.trim() && env.SEO_GA4_REFRESH_TOKEN?.trim()))
      )
    case 'pagespeed':
      // PSI v5 works with optional server key; true when key is set, and on-demand public checks still respect quota
      return Boolean(env.SEO_PSI_API_KEY?.trim())
    case 'bing':
      return Boolean(env.SEO_BING_API_KEY?.trim())
    case 'clarity':
      return false // Intentionally disabled per SEO-060 privacy review
  }
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  options: { fetchFn?: FetchLike; maxRetries?: number; baseDelayMs?: number } = {}
): Promise<Response> {
  const fetchFn = options.fetchFn || fetch
  const maxRetries = options.maxRetries ?? 2
  const baseDelayMs = options.baseDelayMs ?? 150

  let lastResponse: Response | null = null
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await fetchFn(url, init)
    lastResponse = res
    if (res.status !== 429 && res.status !== 503 && res.status !== 502) {
      return res
    }
    if (attempt < maxRetries && baseDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, baseDelayMs * Math.pow(2, attempt)))
    }
  }
  return lastResponse!
}

async function updateIntegrationState(
  env: Env,
  actor: SeoActor,
  provider: SeoIntegrationProvider,
  patch: {
    status: SeoIntegrationStatus
    property_uri?: string
    account_label?: string
    last_sync_at?: number | null
    last_error?: string
  }
): Promise<void> {
  await ensureSeoFoundation(env)
  const existing = await env.DB!.prepare('SELECT account_label, property_uri, last_sync_at, config_json FROM seo_integrations WHERE provider = ?')
    .bind(provider)
    .first<{ account_label: string; property_uri: string; last_sync_at: number | null; config_json: string }>()

  const now = Date.now()
  await env.DB!.prepare(
    `INSERT INTO seo_integrations (provider, status, account_label, property_uri, last_sync_at, last_error, config_json, updated_by, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(provider) DO UPDATE SET
       status = excluded.status,
       account_label = excluded.account_label,
       property_uri = excluded.property_uri,
       last_sync_at = excluded.last_sync_at,
       last_error = excluded.last_error,
       updated_by = excluded.updated_by,
       updated_at = excluded.updated_at`
  )
    .bind(
      provider,
      patch.status,
      patch.account_label ?? existing?.account_label ?? '',
      patch.property_uri ?? existing?.property_uri ?? '',
      patch.last_sync_at !== undefined ? patch.last_sync_at : (existing?.last_sync_at ?? null),
      sanitizeErrorMessage(patch.last_error ?? ''),
      existing?.config_json ?? '{}',
      actor.id,
      now
    )
    .run()
}

async function resolveGoogleAccessToken(
  kind: 'gsc' | 'ga4',
  env: Env,
  fetchFn: FetchLike
): Promise<string | null> {
  // Strictly isolated from HUB_GOOGLE_CLIENT_ID / HUB_GOOGLE_CLIENT_SECRET (customer SSO)
  const direct = kind === 'gsc' ? env.SEO_GSC_ACCESS_TOKEN?.trim() : env.SEO_GA4_ACCESS_TOKEN?.trim()
  if (direct) return direct

  const clientId = kind === 'gsc' ? env.SEO_GSC_CLIENT_ID?.trim() : env.SEO_GA4_CLIENT_ID?.trim()
  const clientSecret = kind === 'gsc' ? env.SEO_GSC_CLIENT_SECRET?.trim() : env.SEO_GA4_CLIENT_SECRET?.trim()
  const refreshToken = kind === 'gsc' ? env.SEO_GSC_REFRESH_TOKEN?.trim() : env.SEO_GA4_REFRESH_TOKEN?.trim()
  if (!clientId || !clientSecret || !refreshToken) return null

  const res = await fetchFn('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }).toString(),
  })
  if (!res.ok) return null
  const data = (await res.json().catch(() => ({}))) as { access_token?: string }
  return typeof data.access_token === 'string' && data.access_token.trim() ? data.access_token.trim() : null
}

function isoDateDaysAgo(daysAgo: number): string {
  const dt = new Date(Date.now() - daysAgo * 86400000)
  return dt.toISOString().slice(0, 10)
}

export async function listSeoIntegrations(env: Env): Promise<SeoIntegrationSummary[]> {
  await ensureSeoFoundation(env)
  const rows = await env.DB!.prepare(
    'SELECT provider, status, account_label, property_uri, last_sync_at, last_error FROM seo_integrations'
  ).all<{
    provider: SeoIntegrationProvider
    status: SeoIntegrationStatus
    account_label: string
    property_uri: string
    last_sync_at: number | null
    last_error: string
  }>()

  const byProvider = new Map((rows.results || []).map((r) => [r.provider, r]))
  const providers: SeoIntegrationProvider[] = ['gsc', 'ga4', 'pagespeed', 'bing', 'clarity']

  return providers.map((provider) => {
    const row = byProvider.get(provider)
    const creds = hasProviderCredentials(env, provider)
    const defaultStatus: SeoIntegrationStatus = provider === 'clarity' ? 'disabled' : 'not_connected'
    const storedStatus = row?.status || defaultStatus
    // Never report connected for providers that lack credentials (except pagespeed which supports keyless quota)
    const effectiveStatus: SeoIntegrationStatus =
      provider === 'clarity'
        ? 'disabled'
        : provider !== 'pagespeed' && !creds && storedStatus === 'connected'
          ? 'not_connected'
          : storedStatus

    const propertyUri =
      row?.property_uri ||
      (provider === 'gsc' ? env.SEO_GSC_SITE_URL || `${OFFICIAL_SEO_ORIGIN}/` : '') ||
      (provider === 'ga4' ? (env.SEO_GA4_PROPERTY_ID ? `properties/${env.SEO_GA4_PROPERTY_ID}` : '') : '') ||
      (provider === 'bing' ? env.SEO_BING_SITE_URL || `${OFFICIAL_SEO_ORIGIN}/` : '')

    return {
      provider,
      label_ar: PROVIDER_META[provider].label_ar,
      label_en: PROVIDER_META[provider].label_en,
      status: effectiveStatus,
      credentials_configured: creds,
      requires_access: provider === 'clarity' ? false : provider === 'pagespeed' ? false : !creds,
      account_label: row?.account_label || '',
      property_uri: propertyUri,
      last_sync_at: row?.last_sync_at ?? null,
      last_error: row?.last_error || '',
      freshness_note: PROVIDER_META[provider].freshness_note,
      oauth_isolated_from_customer_login: true,
    }
  })
}

export async function syncGscMetrics(
  env: Env,
  actor: SeoActor,
  options: { days?: number; fetchFn?: FetchLike; baseDelayMs?: number } = {}
) {
  const rights = await seoRights(env, actor)
  if (!rights.seo_manage_integrations) return { ok: false as const, status: 403, error: 'ليس لديك صلاحية مزامنة Google Search Console' }

  const fetchFn = options.fetchFn || fetch
  const token = await resolveGoogleAccessToken('gsc', env, fetchFn)
  const siteUrl = (env.SEO_GSC_SITE_URL || `${OFFICIAL_SEO_ORIGIN}/`).trim()

  if (!token) {
    await updateIntegrationState(env, actor, 'gsc', {
      status: 'not_connected',
      property_uri: siteUrl,
      last_error: 'Requires Access: SEO_GSC_ACCESS_TOKEN or SEO_GSC_REFRESH_TOKEN not configured on server',
    })
    return {
      ok: false as const,
      status: 200,
      integration_status: 'not_connected' as const,
      requires_access: true,
      error: 'Google Search Console غير متصل — أضف أسرار SEO_GSC_* في إعدادات الخادم أولًا.',
    }
  }

  const days = Math.min(Math.max(options.days || 28, 7), 90)
  // Account for 2-day GSC data lag
  const endDate = isoDateDaysAgo(2)
  const startDate = isoDateDaysAgo(days + 2)
  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`

  const res = await fetchWithRetry(
    endpoint,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        startDate,
        endDate,
        dimensions: ['query', 'page', 'device'],
        dimensionFilterGroups: [
          {
            filters: [{ dimension: 'country', operator: 'equals', expression: 'egy' }],
          },
        ],
        rowLimit: 250,
      }),
    },
    { fetchFn, baseDelayMs: options.baseDelayMs }
  )

  if (!res.ok) {
    const code = res.status
    const reason =
      code === 401 || code === 403
        ? `GSC authorization/scope error (${code})`
        : code === 429
          ? 'GSC API quota exceeded (429)'
          : `GSC upstream error (${code})`
    await updateIntegrationState(env, actor, 'gsc', {
      status: 'error',
      property_uri: siteUrl,
      last_error: reason,
    })
    return { ok: false as const, status: code === 429 ? 429 : 502, integration_status: 'error' as const, error: reason }
  }

  const data = (await res.json().catch(() => ({}))) as {
    rows?: Array<{ keys?: string[]; clicks?: number; impressions?: number; ctr?: number; position?: number }>
  }

  let brandedClicks = 0
  let brandedImpressions = 0
  let nonBrandedClicks = 0
  let nonBrandedImpressions = 0
  const safeRows: Array<{
    query: string
    path: string
    device: string
    brand_type: 'branded' | 'non_branded'
    clicks: number
    impressions: number
    ctr: number
    position: number
  }> = []

  for (const row of data.rows || []) {
    const query = (row.keys?.[0] || '').trim().slice(0, 120)
    const rawPage = (row.keys?.[1] || '').trim()
    const device = (row.keys?.[2] || 'all').toLowerCase()
    if (!query || containsSeoPii(query)) continue

    let rawPath = rawPage
    try {
      rawPath = new URL(rawPage).pathname
    } catch {
      rawPath = rawPage
    }
    if (isPrivateSeoPath(rawPath)) continue
    const pagePath = normalizePublicSeoPath(rawPath)
    if (!pagePath) continue

    const clicks = Number(row.clicks || 0)
    const impressions = Number(row.impressions || 0)
    const ctr = Number(row.ctr || 0)
    const position = Number(row.position || 0)
    const isBranded = BRAND_QUERY_REGEX.test(query)

    if (isBranded) {
      brandedClicks += clicks
      brandedImpressions += impressions
    } else {
      nonBrandedClicks += clicks
      nonBrandedImpressions += impressions
    }

    safeRows.push({
      query,
      path: pagePath,
      device,
      brand_type: isBranded ? 'branded' : 'non_branded',
      clicks,
      impressions,
      ctr,
      position,
    })
  }

  const now = Date.now()
  const snapshotPayload = {
    source: 'gsc',
    property_uri: siteUrl,
    country: 'EG',
    period: { startDate, endDate, days },
    caveat: 'Average position is not a fixed guaranteed rank; GSC omits rare queries for privacy.',
    totals: {
      clicks: brandedClicks + nonBrandedClicks,
      impressions: brandedImpressions + nonBrandedImpressions,
      branded_clicks: brandedClicks,
      branded_impressions: brandedImpressions,
      non_branded_clicks: nonBrandedClicks,
      non_branded_impressions: nonBrandedImpressions,
    },
    top_rows: safeRows.slice(0, 50),
  }

  await ensureSeoFoundation(env)
  await env.DB!.prepare(
    `INSERT INTO seo_metric_snapshots (id, provider, metric_date, country, locale, device, path, query_type, metrics_json, created_at)
     VALUES (?, 'gsc', ?, 'EG', 'all', 'all', '', 'all', ?, ?)`
  )
    .bind(crypto.randomUUID(), endDate, JSON.stringify(snapshotPayload), now)
    .run()

  await updateIntegrationState(env, actor, 'gsc', {
    status: 'connected',
    property_uri: siteUrl,
    last_sync_at: now,
    last_error: '',
  })
  await recordSeoAuditLog(env, actor, 'seo_gsc_synced', 'seo_integration', 'gsc', {
    rows: safeRows.length,
    days,
  })

  return { ok: true as const, integration_status: 'connected' as const, snapshot: snapshotPayload }
}

export async function syncGa4Metrics(
  env: Env,
  actor: SeoActor,
  options: { days?: number; fetchFn?: FetchLike; baseDelayMs?: number } = {}
) {
  const rights = await seoRights(env, actor)
  if (!rights.seo_manage_integrations) return { ok: false as const, status: 403, error: 'ليس لديك صلاحية مزامنة GA4' }

  const propertyId = (env.SEO_GA4_PROPERTY_ID || '').trim().replace(/^properties\//, '')
  const fetchFn = options.fetchFn || fetch
  const token = propertyId ? await resolveGoogleAccessToken('ga4', env, fetchFn) : null

  if (!propertyId || !token) {
    await updateIntegrationState(env, actor, 'ga4', {
      status: 'not_connected',
      property_uri: propertyId ? `properties/${propertyId}` : '',
      last_error: 'Requires Access: SEO_GA4_PROPERTY_ID and SEO_GA4_ACCESS_TOKEN/REFRESH_TOKEN not configured on server',
    })
    return {
      ok: false as const,
      status: 200,
      integration_status: 'not_connected' as const,
      requires_access: true,
      error: 'Google Analytics 4 غير متصل — أضف أسرار SEO_GA4_* في إعدادات الخادم أولًا.',
    }
  }

  const days = Math.min(Math.max(options.days || 28, 7), 90)
  const startDate = `${days}daysAgo`
  const endDate = 'yesterday'
  const endpoint = `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:runReport`

  const res = await fetchWithRetry(
    endpoint,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        dateRanges: [{ startDate, endDate }],
        dimensions: [{ name: 'landingPagePlusQueryString' }],
        metrics: [{ name: 'sessions' }, { name: 'totalUsers' }, { name: 'keyEvents' }],
        dimensionFilter: {
          andGroup: {
            expressions: [
              { filter: { fieldName: 'sessionDefaultChannelGroup', stringFilter: { value: 'Organic Search' } } },
              { filter: { fieldName: 'country', stringFilter: { value: 'Egypt' } } },
            ],
          },
        },
        limit: 100,
      }),
    },
    { fetchFn, baseDelayMs: options.baseDelayMs }
  )

  if (!res.ok) {
    const code = res.status
    const reason =
      code === 401 || code === 403
        ? `GA4 Data API authorization error (${code})`
        : code === 429
          ? 'GA4 Data API quota exceeded (429)'
          : `GA4 Data API upstream error (${code})`
    await updateIntegrationState(env, actor, 'ga4', {
      status: 'error',
      property_uri: `properties/${propertyId}`,
      last_error: reason,
    })
    return { ok: false as const, status: code === 429 ? 429 : 502, integration_status: 'error' as const, error: reason }
  }

  const data = (await res.json().catch(() => ({}))) as {
    rows?: Array<{
      dimensionValues?: Array<{ value?: string }>
      metricValues?: Array<{ value?: string }>
    }>
  }

  let totalSessions = 0
  let totalUsers = 0
  let totalKeyEvents = 0
  const landingPages: Array<{ path: string; sessions: number; users: number; key_events: number }> = []

  for (const row of data.rows || []) {
    const rawLanding = row.dimensionValues?.[0]?.value || ''
    const cleanPath = normalizePublicSeoPath(rawLanding)
    if (!cleanPath || isPrivateSeoPath(cleanPath)) continue

    const sessions = Number(row.metricValues?.[0]?.value || 0)
    const users = Number(row.metricValues?.[1]?.value || 0)
    const keyEvents = Number(row.metricValues?.[2]?.value || 0)

    totalSessions += sessions
    totalUsers += users
    totalKeyEvents += keyEvents
    landingPages.push({ path: cleanPath, sessions, users, key_events: keyEvents })
  }

  const now = Date.now()
  const metricDate = isoDateDaysAgo(1)
  const snapshotPayload = {
    source: 'ga4',
    property_uri: `properties/${propertyId}`,
    country: 'EG',
    channel: 'Organic Search',
    period: { startDate, endDate, days },
    organic_keywords_available: false,
    dedupe_policy: 'Kept separate from first_party seo_conversion_events; never summed together.',
    totals: {
      sessions: totalSessions,
      users: totalUsers,
      key_events: totalKeyEvents,
    },
    landing_pages: landingPages.slice(0, 50),
  }

  await ensureSeoFoundation(env)
  await env.DB!.prepare(
    `INSERT INTO seo_metric_snapshots (id, provider, metric_date, country, locale, device, path, query_type, metrics_json, created_at)
     VALUES (?, 'ga4', ?, 'EG', 'all', 'all', '', 'all', ?, ?)`
  )
    .bind(crypto.randomUUID(), metricDate, JSON.stringify(snapshotPayload), now)
    .run()

  await updateIntegrationState(env, actor, 'ga4', {
    status: 'connected',
    property_uri: `properties/${propertyId}`,
    last_sync_at: now,
    last_error: '',
  })
  await recordSeoAuditLog(env, actor, 'seo_ga4_synced', 'seo_integration', 'ga4', {
    pages: landingPages.length,
    days,
  })

  return { ok: true as const, integration_status: 'connected' as const, snapshot: snapshotPayload }
}

export async function runPageSpeedAudit(
  env: Env,
  actor: SeoActor,
  options: {
    path?: string
    strategy?: 'mobile' | 'desktop'
    cacheMinutes?: number
    fetchFn?: FetchLike
    baseDelayMs?: number
  } = {}
) {
  const rights = await seoRights(env, actor)
  if (!rights.seo_manage_audits && !rights.seo_manage_integrations) {
    return { ok: false as const, status: 403, error: 'ليس لديك صلاحية تشغيل فحص PageSpeed Insights' }
  }

  const cleanPath = normalizePublicSeoPath(options.path || '/ar')
  if (!cleanPath || isPrivateSeoPath(cleanPath)) {
    return { ok: false as const, status: 422, error: 'يُسمح بفحص المسارات العامة على النطاق الرسمي فقط' }
  }

  const strategy: 'mobile' | 'desktop' = options.strategy === 'desktop' ? 'desktop' : 'mobile'
  const cacheMinutes = options.cacheMinutes ?? 60
  await ensureSeoFoundation(env)

  if (cacheMinutes > 0) {
    const cached = await env.DB!.prepare(
      `SELECT metrics_json, created_at FROM seo_metric_snapshots
       WHERE provider = 'pagespeed' AND path = ? AND device = ? AND created_at >= ?
       ORDER BY created_at DESC LIMIT 1`
    )
      .bind(cleanPath, strategy, Date.now() - cacheMinutes * 60000)
      .first<{ metrics_json: string; created_at: number }>()
    if (cached) {
      return {
        ok: true as const,
        cached: true,
        integration_status: 'connected' as const,
        snapshot: JSON.parse(cached.metrics_json),
      }
    }
  }

  const targetUrl = `${OFFICIAL_SEO_ORIGIN}${cleanPath === '/' ? '' : cleanPath}`
  const params = new URLSearchParams({
    url: targetUrl,
    strategy,
  })
  params.append('category', 'performance')
  params.append('category', 'accessibility')
  params.append('category', 'best-practices')
  params.append('category', 'seo')
  if (env.SEO_PSI_API_KEY?.trim()) {
    params.set('key', env.SEO_PSI_API_KEY.trim())
  }

  const endpoint = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params.toString()}`
  const res = await fetchWithRetry(endpoint, { method: 'GET' }, { fetchFn: options.fetchFn, baseDelayMs: options.baseDelayMs })

  if (!res.ok) {
    const code = res.status
    const reason =
      code === 429
        ? 'PageSpeed Insights quota exceeded (429) — configure SEO_PSI_API_KEY or retry later'
        : `PageSpeed Insights request failed (${code})`
    await updateIntegrationState(env, actor, 'pagespeed', {
      status: 'error',
      property_uri: OFFICIAL_SEO_ORIGIN,
      last_error: reason,
    })
    return { ok: false as const, status: code === 429 ? 429 : 502, integration_status: 'error' as const, error: reason }
  }

  const data = (await res.json().catch(() => ({}))) as {
    lighthouseResult?: {
      categories?: Record<string, { score?: number | null }>
      audits?: Record<string, { numericValue?: number | null }>
      fetchTime?: string
    }
    loadingExperience?: {
      overall_category?: string
      metrics?: Record<string, { percentile?: number; category?: string }>
    }
  }

  const categories = data.lighthouseResult?.categories || {}
  const audits = data.lighthouseResult?.audits || {}
  const fieldMetrics = data.loadingExperience?.metrics || {}
  const fieldDataAvailable = Object.keys(fieldMetrics).length > 0

  const scoreTo100 = (val?: number | null) => (typeof val === 'number' ? Math.round(val * 100) : null)

  const snapshotPayload = {
    source: 'pagespeed',
    url: targetUrl,
    path: cleanPath,
    strategy,
    measured_at: data.lighthouseResult?.fetchTime || new Date().toISOString(),
    lab_lighthouse: {
      performance: scoreTo100(categories.performance?.score),
      accessibility: scoreTo100(categories.accessibility?.score),
      best_practices: scoreTo100(categories['best-practices']?.score),
      seo_audit_score: scoreTo100(categories.seo?.score),
      lcp_ms: typeof audits['largest-contentful-paint']?.numericValue === 'number' ? Math.round(audits['largest-contentful-paint'].numericValue) : null,
      cls: typeof audits['cumulative-layout-shift']?.numericValue === 'number' ? Number(audits['cumulative-layout-shift'].numericValue.toFixed(3)) : null,
      tbt_ms: typeof audits['total-blocking-time']?.numericValue === 'number' ? Math.round(audits['total-blocking-time'].numericValue) : null,
      note: 'Lighthouse SEO score is a technical check only, not proof of Google ranking or indexing.',
    },
    field_crux: {
      available: fieldDataAvailable,
      overall_category: fieldDataAvailable ? (data.loadingExperience?.overall_category || null) : null,
      lcp_ms: fieldDataAvailable ? (fieldMetrics.LARGEST_CONTENTFUL_PAINT_MS?.percentile ?? null) : null,
      inp_ms: fieldDataAvailable ? (fieldMetrics.INTERACTION_TO_NEXT_PAINT?.percentile ?? null) : null,
      cls: fieldDataAvailable && typeof fieldMetrics.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile === 'number'
        ? Number((fieldMetrics.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100).toFixed(2))
        : null,
      note: fieldDataAvailable ? 'Real-user Chrome UX Report (CrUX) field data.' : 'CrUX field data unavailable for this URL (never treated as 0 or pass).',
    },
  }

  const now = Date.now()
  const locale = cleanPath.startsWith('/en') ? 'en' : 'ar'
  await env.DB!.prepare(
    `INSERT INTO seo_metric_snapshots (id, provider, metric_date, country, locale, device, path, query_type, metrics_json, created_at)
     VALUES (?, 'pagespeed', ?, 'EG', ?, ?, ?, 'all', ?, ?)`
  )
    .bind(crypto.randomUUID(), isoDateDaysAgo(0), locale, strategy, cleanPath, JSON.stringify(snapshotPayload), now)
    .run()

  await updateIntegrationState(env, actor, 'pagespeed', {
    status: 'connected',
    property_uri: OFFICIAL_SEO_ORIGIN,
    last_sync_at: now,
    last_error: '',
  })
  await recordSeoAuditLog(env, actor, 'seo_psi_measured', 'seo_integration', 'pagespeed', {
    path: cleanPath,
    strategy,
    perf: snapshotPayload.lab_lighthouse.performance,
  })

  return { ok: true as const, cached: false, integration_status: 'connected' as const, snapshot: snapshotPayload }
}

export async function syncBingMetrics(
  env: Env,
  actor: SeoActor,
  options: { fetchFn?: FetchLike; baseDelayMs?: number } = {}
) {
  const rights = await seoRights(env, actor)
  if (!rights.seo_manage_integrations) return { ok: false as const, status: 403, error: 'ليس لديك صلاحية مزامنة Bing Webmaster' }

  const apiKey = env.SEO_BING_API_KEY?.trim()
  const siteUrl = (env.SEO_BING_SITE_URL || `${OFFICIAL_SEO_ORIGIN}/`).trim()
  if (!apiKey) {
    await updateIntegrationState(env, actor, 'bing', {
      status: 'not_connected',
      property_uri: siteUrl,
      last_error: 'Requires Access: SEO_BING_API_KEY not configured on server',
    })
    return {
      ok: false as const,
      status: 200,
      integration_status: 'not_connected' as const,
      requires_access: true,
      error: 'Bing Webmaster Tools غير متصل — أضف SEO_BING_API_KEY في إعدادات الخادم أولًا.',
    }
  }

  const endpoint = `https://ssl.bing.com/webmaster/api.svc/json/GetQueryStats?apikey=${encodeURIComponent(apiKey)}&siteUrl=${encodeURIComponent(siteUrl)}`
  const res = await fetchWithRetry(endpoint, { method: 'GET' }, { fetchFn: options.fetchFn, baseDelayMs: options.baseDelayMs })

  if (!res.ok) {
    const code = res.status
    const reason = code === 401 || code === 403 ? `Bing API key rejected (${code})` : `Bing API error (${code})`
    await updateIntegrationState(env, actor, 'bing', {
      status: 'error',
      property_uri: siteUrl,
      last_error: reason,
    })
    return { ok: false as const, status: 502, integration_status: 'error' as const, error: reason }
  }

  const data = (await res.json().catch(() => ({}))) as {
    d?: Array<{ Query?: string; Clicks?: number; Impressions?: number; AvgClickPosition?: number }>
  }

  const queries = (data.d || [])
    .filter((item) => item.Query && !containsSeoPii(item.Query))
    .slice(0, 50)
    .map((item) => ({
      query: String(item.Query).slice(0, 120),
      clicks: Number(item.Clicks || 0),
      impressions: Number(item.Impressions || 0),
      avg_position: Number(item.AvgClickPosition || 0),
    }))

  const now = Date.now()
  const snapshotPayload = {
    source: 'bing',
    property_uri: siteUrl,
    source_note: 'Bing Webmaster Tools data only — never merged with Google Search Console or treated as proof of Google indexing.',
    totals: {
      queries_count: queries.length,
      clicks: queries.reduce((s, q) => s + q.clicks, 0),
      impressions: queries.reduce((s, q) => s + q.impressions, 0),
    },
    top_queries: queries,
  }

  await ensureSeoFoundation(env)
  await env.DB!.prepare(
    `INSERT INTO seo_metric_snapshots (id, provider, metric_date, country, locale, device, path, query_type, metrics_json, created_at)
     VALUES (?, 'bing', ?, 'EG', 'all', 'all', '', 'all', ?, ?)`
  )
    .bind(crypto.randomUUID(), isoDateDaysAgo(0), JSON.stringify(snapshotPayload), now)
    .run()

  await updateIntegrationState(env, actor, 'bing', {
    status: 'connected',
    property_uri: siteUrl,
    last_sync_at: now,
    last_error: '',
  })
  await recordSeoAuditLog(env, actor, 'seo_bing_synced', 'seo_integration', 'bing', { queries: queries.length })

  return { ok: true as const, integration_status: 'connected' as const, snapshot: snapshotPayload }
}
