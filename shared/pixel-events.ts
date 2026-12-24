// Task 307 (+ 142): Official Store Pixel & Conversion Events Contract
// Supports Meta Pixel, TikTok Pixel, GA4, GTM, Google Ads, and Snapchat Pixel via strict ID validation ONLY
// (ZERO arbitrary HTML/JS script injection!). Strictly enforces Cookie Consent, PII stripping,
// deterministic/unique event_id deduplication, and store-level tenant isolation.

export const PIXEL_STANDARD_EVENTS = [
  'PageView',
  'ViewContent',
  'AddToCart',
  'InitiateCheckout',
  'Purchase',
] as const;

export type PixelEventName = (typeof PIXEL_STANDARD_EVENTS)[number];

export interface StorePixelConfig {
  store_id: string;
  meta_pixel_id: string;
  tiktok_pixel_id: string;
  ga4_measurement_id: string;
  gtm_container_id: string;
  google_ads_id: string;
  snap_pixel_id: string;
  capi_configured: boolean; // Server-side CAPI status only (NEVER exposes raw secret tokens!)
  require_consent: boolean;
  updated_at?: string;
}

const PIXEL_ID_PATTERNS: Record<
  'meta_pixel_id' | 'tiktok_pixel_id' | 'ga4_measurement_id' | 'gtm_container_id' | 'google_ads_id' | 'snap_pixel_id',
  { regex: RegExp; example: string; labelAr: string; labelEn: string }
> = {
  meta_pixel_id: {
    regex: /^\d{8,20}$/,
    example: '123456789012345',
    labelAr: 'معرّف Meta Pixel',
    labelEn: 'Meta Pixel ID',
  },
  tiktok_pixel_id: {
    regex: /^[A-Z0-9]{10,32}$/i,
    example: 'C1A2B3C4D5E6F7G8H9',
    labelAr: 'معرّف TikTok Pixel',
    labelEn: 'TikTok Pixel ID',
  },
  ga4_measurement_id: {
    regex: /^G-[A-Z0-9]{6,16}$/i,
    example: 'G-XXXXXXXXXX',
    labelAr: 'معرّف Google Analytics 4',
    labelEn: 'GA4 Measurement ID',
  },
  gtm_container_id: {
    regex: /^GTM-[A-Z0-9]{5,12}$/i,
    example: 'GTM-XXXXXXX',
    labelAr: 'معرّف Google Tag Manager',
    labelEn: 'GTM Container ID',
  },
  google_ads_id: {
    regex: /^AW-\d{7,15}$/i,
    example: 'AW-123456789',
    labelAr: 'معرّف Google Ads',
    labelEn: 'Google Ads ID',
  },
  snap_pixel_id: {
    regex: /^[0-9a-f-]{16,40}$/i,
    example: '12345678-1234-1234-1234-1234567890ab',
    labelAr: 'معرّف Snapchat Pixel',
    labelEn: 'Snapchat Pixel ID',
  },
};

export function validatePixelIdField(
  field: keyof typeof PIXEL_ID_PATTERNS,
  raw: unknown
): { valid: boolean; value: string; errorAr?: string; errorEn?: string } {
  const val = typeof raw === 'string' ? raw.trim() : '';
  if (!val) return { valid: true, value: '' };
  const rule = PIXEL_ID_PATTERNS[field];
  if (!rule.regex.test(val)) {
    return {
      valid: false,
      value: '',
      errorAr: `صيغة ${rule.labelAr} غير صحيحة (مثال: ${rule.example}). يُسمح بالمعرّف الرسمي فقط دون أي أكواد سكربت.`,
      errorEn: `Invalid ${rule.labelEn} format (example: ${rule.example}). Official IDs only — no custom scripts.`,
    };
  }
  return { valid: true, value: val };
}

export function createPixelEventId(prefix: PixelEventName, refId?: string): string {
  const cleanRef = refId ? String(refId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) : '';
  if (cleanRef && prefix === 'Purchase') {
    // Deterministic purchase event_id for exact Browser + Server CAPI deduplication!
    return `ev_purchase_${cleanRef}`;
  }
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `ev_${prefix.toLowerCase()}_${Date.now().toString(36)}_${rand}`;
}

const FORBIDDEN_PII_KEYS = new Set([
  'phone',
  'customer_phone',
  'mobile',
  'email',
  'customer_email',
  'address',
  'customer_address',
  'password',
  'national_id',
  'full_name',
  'customer_name',
  'card_number',
]);

export function sanitizePixelEventMetadata(raw: Record<string, unknown> | null | undefined): {
  sanitized: Record<string, string | number | boolean>;
  strippedPiiKeys: string[];
} {
  const sanitized: Record<string, string | number | boolean> = {};
  const strippedPiiKeys: string[] = [];
  if (!raw || typeof raw !== 'object') return { sanitized, strippedPiiKeys };

  for (const [k, v] of Object.entries(raw)) {
    const lower = k.toLowerCase();
    if (
      FORBIDDEN_PII_KEYS.has(lower) ||
      lower.includes('phone') ||
      lower.includes('email') ||
      lower.includes('address') ||
      lower.includes('password') ||
      lower.includes('token') ||
      lower.includes('secret')
    ) {
      strippedPiiKeys.push(k);
      continue;
    }
    if (typeof v === 'string') {
      // Also guard against raw email or Egyptian phone embedded inside generic values
      if (/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(v) || /(?:\+?20\s*|0)1[0125][\s-]?\d{4}[\s-]?\d{4}\b/.test(v)) {
        strippedPiiKeys.push(k);
        continue;
      }
      sanitized[k.slice(0, 48)] = v.slice(0, 120);
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      sanitized[k.slice(0, 48)] = v;
    } else if (typeof v === 'boolean') {
      sanitized[k.slice(0, 48)] = v;
    }
  }
  return { sanitized, strippedPiiKeys };
}
