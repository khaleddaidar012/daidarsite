export const CLIENT_SEO_CONVERSION_EVENTS = [
  'whatsapp_click',
  'phone_click',
  'email_click',
  'view_pricing',
  'view_case_study',
  'use_free_tool',
  'download_template',
] as const

export const SERVER_SEO_CONVERSION_EVENTS = [
  'request_quote',
  'contact_form_submit',
  'start_free_trial',
  'create_store',
  'subscription_completed',
] as const

export const ALL_SEO_CONVERSION_EVENTS = [
  ...CLIENT_SEO_CONVERSION_EVENTS,
  ...SERVER_SEO_CONVERSION_EVENTS,
] as const

export type ClientSeoConversionEvent = (typeof CLIENT_SEO_CONVERSION_EVENTS)[number]
export type ServerSeoConversionEvent = (typeof SERVER_SEO_CONVERSION_EVENTS)[number]
export type SeoConversionEventName = (typeof ALL_SEO_CONVERSION_EVENTS)[number]

export type SeoAttributionSourceType =
  | 'organic_search'
  | 'direct'
  | 'referral'
  | 'social'
  | 'campaign'

export const SEO_EVENT_RETENTION_DAYS = 365

const CLIENT_EVENT_SET = new Set<string>(CLIENT_SEO_CONVERSION_EVENTS)
const SERVER_EVENT_SET = new Set<string>(SERVER_SEO_CONVERSION_EVENTS)
const SOURCE_TYPE_SET = new Set<string>(['organic_search', 'direct', 'referral', 'social', 'campaign'])

const PRIVATE_PATH_PREFIXES = [
  '/admin',
  '/employee',
  '/api/',
  '/track',
  '/store-login',
  '/share-review-dr9x4k',
  '/task_tracker',
  '/ar/hub/admin',
  '/en/hub/admin',
  '/ar/hub/dashboard',
  '/en/hub/dashboard',
  '/ar/hub/account',
  '/en/hub/account',
  '/ar/hub/login',
  '/en/hub/login',
]

// Strict PII / secret patterns that must NEVER enter first-party SEO analytics
export const SEO_PII_PATTERNS: RegExp[] = [
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, // Email
  /(?:\+?20|0020)?0?1[0125]\d{8}/, // Egyptian mobile phone
  /\+?\d[\d\s\-().]{7,18}\d/, // General phone number
  /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/, // JWT token
  /\b(bearer|password|passwd|secret|token|apikey|api_key|session_id|daidar_session|daidar_employee)\b/i,
]

export function isClientSeoConversionEvent(name: string): name is ClientSeoConversionEvent {
  return CLIENT_EVENT_SET.has(name)
}

export function isServerSeoConversionEvent(name: string): name is ServerSeoConversionEvent {
  return SERVER_EVENT_SET.has(name)
}

export function isValidSeoConversionEvent(name: string): name is SeoConversionEventName {
  return CLIENT_EVENT_SET.has(name) || SERVER_EVENT_SET.has(name)
}

const UUID_PATTERN = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi

export function containsSeoPii(value: string): boolean {
  if (!value) return false
  // Strip standard UUIDs before phone-digit detection so random UUID segments never false-positive as phone numbers
  const withoutUuids = value.replace(UUID_PATTERN, '')
  return SEO_PII_PATTERNS.some((pattern) => pattern.test(withoutUuids))
}

export function isPrivateConversionPath(rawPath: string): boolean {
  const clean = rawPath.split('?')[0].split('#')[0].trim().toLowerCase()
  if (!clean) return false
  return PRIVATE_PATH_PREFIXES.some((prefix) => clean === prefix || clean.startsWith(prefix + '/') || clean.startsWith(prefix))
}

export function normalizePublicSeoPath(rawPath: string): string | null {
  if (typeof rawPath !== 'string') return null
  const withoutQuery = rawPath.split('?')[0].split('#')[0].trim()
  if (!withoutQuery || withoutQuery.length > 200) return null
  const normalized = '/' + withoutQuery.replace(/^\/+/, '').replace(/\/+$/, '')
  if (containsSeoPii(normalized)) return null
  if (isPrivateConversionPath(normalized)) return null
  if (!/^\/[a-zA-Z0-9/_-]*$/.test(normalized)) return null
  return normalized
}

export function normalizeReferrerHost(rawReferrer?: string | null): string {
  if (!rawReferrer || typeof rawReferrer !== 'string') return ''
  const trimmed = rawReferrer.trim()
  if (!trimmed) return ''
  try {
    const parsed = trimmed.includes('://') ? new URL(trimmed) : new URL(`https://${trimmed}`)
    const host = parsed.hostname.toLowerCase().slice(0, 120)
    if (!host || containsSeoPii(host)) return ''
    return host
  } catch {
    return ''
  }
}

export function classifyAttributionSource(
  referrerHost: string,
  hasUtmCampaign = false,
  explicitSource?: string
): SeoAttributionSourceType {
  if (explicitSource && SOURCE_TYPE_SET.has(explicitSource)) {
    return explicitSource as SeoAttributionSourceType
  }
  if (hasUtmCampaign) return 'campaign'
  if (!referrerHost) return 'direct'
  if (/(^|\.)(google\.|bing\.com|duckduckgo\.com|yahoo\.com|yandex\.)/i.test(referrerHost)) {
    return 'organic_search'
  }
  if (/(^|\.)(facebook\.com|fb\.com|instagram\.com|linkedin\.com|t\.co|x\.com|twitter\.com|tiktok\.com|youtube\.com|wa\.me|whatsapp\.com)/i.test(referrerHost)) {
    return 'social'
  }
  if (/(^|\.)daidarsoluations\.com$/i.test(referrerHost)) {
    return 'direct'
  }
  return 'referral'
}

export function normalizeDedupeKey(rawKey: unknown): string | null {
  if (typeof rawKey !== 'string') return null
  const clean = rawKey.trim()
  if (clean.length < 4 || clean.length > 120) return null
  if (containsSeoPii(clean)) return null
  if (!/^[a-zA-Z0-9:_-]+$/.test(clean)) return null
  return clean
}

export function normalizeServiceOrProduct(raw?: unknown): string {
  if (typeof raw !== 'string') return ''
  const clean = raw.trim().toLowerCase().slice(0, 64)
  if (!clean || containsSeoPii(clean)) return ''
  if (!/^[a-z0-9_-]+$/.test(clean)) return ''
  return clean
}
