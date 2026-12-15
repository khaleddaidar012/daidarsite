import type { Env } from './store'
import {
  classifyAttributionSource,
  containsSeoPii,
  isClientSeoConversionEvent,
  isValidSeoConversionEvent,
  normalizeDedupeKey,
  normalizePublicSeoPath,
  normalizeReferrerHost,
  normalizeServiceOrProduct,
  type SeoAttributionSourceType,
  type SeoConversionEventName,
} from '../../shared/seo-conversion-events'

export type SeoConversionRecordInput = {
  event_name: string
  dedupe_key: string
  path: string
  locale?: string
  source_type?: string
  referrer_host?: string
  has_utm_campaign?: boolean
  service_or_product?: string
  country?: string
}

export async function ensureSeoConversionEvents(env: Env): Promise<void> {
  if (!env.DB) return
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS seo_conversion_events (
      id TEXT PRIMARY KEY,
      event_name TEXT NOT NULL CHECK(event_name IN (
        'request_quote','contact_form_submit','whatsapp_click','phone_click','email_click',
        'start_free_trial','create_store','view_pricing','view_case_study','use_free_tool',
        'download_template','subscription_completed'
      )),
      event_source TEXT NOT NULL CHECK(event_source IN ('client','server')),
      dedupe_key TEXT NOT NULL,
      path TEXT NOT NULL,
      locale TEXT NOT NULL DEFAULT 'ar' CHECK(locale IN ('ar','en')),
      source_type TEXT NOT NULL DEFAULT 'direct' CHECK(source_type IN ('organic_search','direct','referral','social','campaign')),
      referrer_host TEXT NOT NULL DEFAULT '',
      service_or_product TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT 'EG',
      event_day TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE(event_name, dedupe_key)
    )`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_seo_conv_day ON seo_conversion_events(event_day, event_name)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_seo_conv_source ON seo_conversion_events(source_type, country, created_at)'),
  ])
}

function cairoEventDay(now: number): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(now))
}

export async function recordSeoConversionEvent(
  env: Env,
  input: SeoConversionRecordInput,
  options: { origin: 'client' | 'server' }
): Promise<
  | { ok: true; recorded: boolean; deduplicated: boolean; event_name: SeoConversionEventName }
  | { ok: false; status: number; error: string }
> {
  if (!env.DB) return { ok: false, status: 503, error: 'Database unavailable' }

  const rawEvent = typeof input.event_name === 'string' ? input.event_name.trim() : ''
  if (!isValidSeoConversionEvent(rawEvent)) {
    return { ok: false, status: 422, error: 'Unsupported SEO conversion event' }
  }

  if (options.origin === 'client' && !isClientSeoConversionEvent(rawEvent)) {
    return { ok: false, status: 403, error: 'Server-authoritative conversion event cannot be submitted from browser' }
  }

  // Strict PII check across all incoming string fields
  for (const field of [input.path, input.dedupe_key, input.referrer_host, input.service_or_product, input.source_type, input.country]) {
    if (typeof field === 'string' && containsSeoPii(field)) {
      return { ok: false, status: 422, error: 'Event rejected: personal or sensitive data is not permitted' }
    }
  }

  const cleanPath = normalizePublicSeoPath(input.path)
  if (!cleanPath) {
    return { ok: false, status: 422, error: 'Invalid or private path rejected' }
  }

  const cleanDedupeKey = normalizeDedupeKey(input.dedupe_key)
  if (!cleanDedupeKey) {
    return { ok: false, status: 422, error: 'Invalid dedupe_key' }
  }

  const locale: 'ar' | 'en' = input.locale === 'en' ? 'en' : 'ar'
  const referrerHost = normalizeReferrerHost(input.referrer_host)
  const sourceType: SeoAttributionSourceType = classifyAttributionSource(
    referrerHost,
    Boolean(input.has_utm_campaign),
    input.source_type
  )
  const serviceOrProduct = normalizeServiceOrProduct(input.service_or_product)
  const country = typeof input.country === 'string' && /^[A-Z]{2}$/.test(input.country.trim().toUpperCase())
    ? input.country.trim().toUpperCase()
    : 'EG'

  await ensureSeoConversionEvents(env)
  const now = Date.now()
  const day = cairoEventDay(now)

  const res = (await env.DB.prepare(
    `INSERT OR IGNORE INTO seo_conversion_events
     (id, event_name, event_source, dedupe_key, path, locale, source_type, referrer_host, service_or_product, country, event_day, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      crypto.randomUUID(),
      rawEvent,
      options.origin,
      cleanDedupeKey,
      cleanPath,
      locale,
      sourceType,
      referrerHost,
      serviceOrProduct,
      country,
      day,
      now
    )
    .run()) as { meta?: { changes?: number }; changes?: number }

  const inserted = (res.meta?.changes ?? res.changes ?? 0) === 1
  return {
    ok: true,
    recorded: inserted,
    deduplicated: !inserted,
    event_name: rawEvent,
  }
}

export async function getSeoConversionSummary(env: Env, days = 30) {
  await ensureSeoConversionEvents(env)
  const safeDays = [7, 30, 90, 365].includes(days) ? days : 30
  const since = Date.now() - safeDays * 86400000

  const [byEvent, bySource, topPaths, totals] = await Promise.all([
    env.DB!.prepare(
      `SELECT event_name, event_source, COUNT(*) AS total
       FROM seo_conversion_events
       WHERE created_at >= ?
       GROUP BY event_name, event_source
       ORDER BY total DESC`
    ).bind(since).all<{ event_name: string; event_source: string; total: number }>(),
    env.DB!.prepare(
      `SELECT source_type, country, COUNT(*) AS total
       FROM seo_conversion_events
       WHERE created_at >= ?
       GROUP BY source_type, country
       ORDER BY total DESC`
    ).bind(since).all<{ source_type: string; country: string; total: number }>(),
    env.DB!.prepare(
      `SELECT path, COUNT(*) AS total
       FROM seo_conversion_events
       WHERE created_at >= ?
       GROUP BY path
       ORDER BY total DESC
       LIMIT 15`
    ).bind(since).all<{ path: string; total: number }>(),
    env.DB!.prepare(
      `SELECT
         COUNT(*) AS all_events,
         SUM(CASE WHEN event_source = 'server' THEN 1 ELSE 0 END) AS confirmed_server_events,
         SUM(CASE WHEN source_type = 'organic_search' THEN 1 ELSE 0 END) AS organic_events,
         SUM(CASE WHEN country = 'EG' THEN 1 ELSE 0 END) AS egypt_events
       FROM seo_conversion_events
       WHERE created_at >= ?`
    ).bind(since).first<{
      all_events: number
      confirmed_server_events: number | null
      organic_events: number | null
      egypt_events: number | null
    }>(),
  ])

  return {
    period_days: safeDays,
    provider: 'first_party' as const,
    totals: {
      all_events: totals?.all_events || 0,
      confirmed_server_events: totals?.confirmed_server_events || 0,
      organic_events: totals?.organic_events || 0,
      egypt_events: totals?.egypt_events || 0,
    },
    by_event: byEvent.results || [],
    by_source: bySource.results || [],
    top_paths: topPaths.results || [],
  }
}
