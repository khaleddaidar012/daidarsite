export const ALLOWED_UTM_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
] as const;

export type UtmKey = (typeof ALLOWED_UTM_KEYS)[number];
export type UtmParams = Partial<Record<UtmKey, string>>;

const STORAGE_KEY = 'daidar:utm:v1';
const ALLOWED_INTERNAL_PATH = /^\/(?:(?:ar|en)(?:\/(?:hub(?:\/[a-z0-9-]+)*|request|portfolio(?:\/[a-z0-9-]+)?|articles(?:\/[a-z0-9-]+)?))?\/?|store-login\/?|track\/?)(?:\?[^#]*)?(?:#[A-Za-z0-9_-]+)?$/;

export function sanitizeUtmValue(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().slice(0, 80);
  if (!trimmed) return null;
  // Reject values that look like emails, URLs, credentials, or phone numbers.
  if (/@|:\/\/|\d{7,}/.test(trimmed)) return null;
  const cleaned = trimmed.replace(/[^A-Za-z0-9._\-\u0600-\u06FF ]+/g, '').trim();
  return cleaned || null;
}

export function extractAllowedUtm(search: string): UtmParams {
  const out: UtmParams = {};
  if (!search) return out;
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  for (const key of ALLOWED_UTM_KEYS) {
    const val = sanitizeUtmValue(params.get(key));
    if (val) out[key] = val;
  }
  return out;
}

export function captureUtmFromSearch(search: string): UtmParams {
  const fromUrl = extractAllowedUtm(search);
  if (typeof window === 'undefined') return fromUrl;
  try {
    const storedRaw = window.sessionStorage.getItem(STORAGE_KEY);
    const stored: UtmParams = storedRaw ? JSON.parse(storedRaw) : {};
    const merged: UtmParams = {};
    for (const key of ALLOWED_UTM_KEYS) {
      const val = sanitizeUtmValue(fromUrl[key] ?? stored[key]);
      if (val) merged[key] = val;
    }
    if (Object.keys(merged).length > 0) {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    }
    return merged;
  } catch {
    return fromUrl;
  }
}

export function readStoredUtm(): UtmParams {
  if (typeof window === 'undefined') return {};
  return captureUtmFromSearch(window.location.search);
}

export function isAllowedInternalPath(path: string): boolean {
  if (!path || typeof path !== 'string') return false;
  if (path.startsWith('//') || path.includes('\\')) return false;
  return ALLOWED_INTERNAL_PATH.test(path);
}

export function appendAllowedUtm(internalPath: string, utm?: UtmParams): string {
  if (!isAllowedInternalPath(internalPath)) return '/ar/hub/stores';
  const entries = Object.entries(utm || {}).filter(
    ([k, v]) => (ALLOWED_UTM_KEYS as readonly string[]).includes(k) && Boolean(sanitizeUtmValue(v))
  );
  if (entries.length === 0) return internalPath;
  const [pathAndQuery, hash = ''] = internalPath.split('#');
  const [pathname, existingQuery = ''] = pathAndQuery.split('?');
  const params = new URLSearchParams(existingQuery);
  for (const [key, rawVal] of entries) {
    const val = sanitizeUtmValue(rawVal);
    if (val && !params.has(key)) params.set(key, val);
  }
  const qs = params.toString();
  return `${pathname}${qs ? `?${qs}` : ''}${hash ? `#${hash}` : ''}`;
}
