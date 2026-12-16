export const OFFICIAL_TRACKING_ORIGIN = 'https://daidarsoluations.com'

const SHARE_TOKEN_REGEX = /^[a-f0-9-]{72}$/

export function isValidProjectShareToken(token: unknown): boolean {
  return typeof token === 'string' && SHARE_TOKEN_REGEX.test(token.trim())
}

export function normalizeTrustedOrigin(rawOrigin?: string | null): string {
  if (!rawOrigin || typeof rawOrigin !== 'string') return OFFICIAL_TRACKING_ORIGIN
  try {
    const parsed = new URL(rawOrigin)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return OFFICIAL_TRACKING_ORIGIN
    }
    return parsed.origin
  } catch {
    return OFFICIAL_TRACKING_ORIGIN
  }
}

export function buildProjectClientTrackPath(shareToken: unknown): string | null {
  if (typeof shareToken !== 'string' || !isValidProjectShareToken(shareToken)) return null
  return `/track?token=${encodeURIComponent(shareToken.trim())}`
}

export function buildProjectClientTrackUrl(shareToken: unknown, origin?: string | null): string | null {
  const path = buildProjectClientTrackPath(shareToken)
  if (!path) return null
  return `${normalizeTrustedOrigin(origin)}${path}`
}

/**
 * Extracts a valid 72-character share token from either:
 * - a full client tracking URL (e.g. https://daidarsoluations.com/track?token=...)
 * - or a raw token pasted by the client
 * Never allows external redirect URLs.
 */
export function extractTrackTokenFromInput(rawInput: string): string | null {
  const trimmed = rawInput.trim()
  if (!trimmed) return null
  if (isValidProjectShareToken(trimmed)) return trimmed
  try {
    const parsed = trimmed.includes('://') ? new URL(trimmed) : new URL(trimmed, OFFICIAL_TRACKING_ORIGIN)
    const token = parsed.searchParams.get('token')?.trim() || ''
    return isValidProjectShareToken(token) ? token : null
  } catch {
    return null
  }
}
