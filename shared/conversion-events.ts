import { ALLOWED_UTM_KEYS, sanitizeUtmValue, type UtmParams } from './utm';

/**
 * M15 Conversion Event Contract
 * - Strict event allowlist (no arbitrary strings).
 * - Strict separation between client-reportable UI events and server-authoritative milestone events.
 * - Strict PII scrubber: never stores emails, phones, customer names, passwords, tokens, or raw URLs.
 */

export const CLIENT_ALLOWED_EVENTS = [
  'campaign_visit',
  'pricing_viewed',
  'features_viewed',
  'reviews_viewed',
  'video_watched',
  'start_clicked',
  'demo_opened',
  'auth_started',
  'store_previewed',
  'share_used',
  'subscription_started',
] as const;

export const SERVER_AUTHORITATIVE_EVENTS = [
  'auth_succeeded',
  'auth_failed',
  'registration_completed',
  'theme_selected',
  'store_published',
  'subscription_renewed',
  'subscription_checkout_started',
  'store_created',
  'first_product_added',
  'order_contact_ready',
  'trial_published',
  'first_real_order',
  'payment_proof_submitted',
  'paid_activated',
] as const;

export const ALL_CONVERSION_EVENTS = [
  ...CLIENT_ALLOWED_EVENTS,
  ...SERVER_AUTHORITATIVE_EVENTS,
] as const;

export type ClientEventName = (typeof CLIENT_ALLOWED_EVENTS)[number];
export type ServerEventName = (typeof SERVER_AUTHORITATIVE_EVENTS)[number];
export type ConversionEventName = (typeof ALL_CONVERSION_EVENTS)[number];

export const FUNNEL_STAGE_ORDER: readonly {
  event: ConversionEventName;
  labelAr: string;
  labelEn: string;
  authoritative: 'client' | 'server';
}[] = [
  { event: 'campaign_visit', labelAr: 'زيارة صفحة الحملة', labelEn: 'Campaign visit', authoritative: 'client' },
  { event: 'pricing_viewed', labelAr: 'مشاهدة الأسعار', labelEn: 'Pricing viewed', authoritative: 'client' },
  { event: 'features_viewed', labelAr: 'مشاهدة المميزات', labelEn: 'Features viewed', authoritative: 'client' },
  { event: 'reviews_viewed', labelAr: 'مشاهدة تقييمات العملاء', labelEn: 'Reviews viewed', authoritative: 'client' },
  { event: 'video_watched', labelAr: 'مشاهدة الفيديو', labelEn: 'Video watched', authoritative: 'client' },
  { event: 'start_clicked', labelAr: 'ضغط زر البدء', labelEn: 'Start clicked', authoritative: 'client' },
  { event: 'demo_opened', labelAr: 'فتح المتجر التجريبي', labelEn: 'Demo store opened', authoritative: 'client' },
  { event: 'auth_started', labelAr: 'بدء الدخول / التسجيل', labelEn: 'Auth started', authoritative: 'client' },
  { event: 'auth_succeeded', labelAr: 'إتمام الدخول الموثق', labelEn: 'Verified sign-in', authoritative: 'server' },
  { event: 'auth_failed', labelAr: 'تعذر الدخول', labelEn: 'Sign-in failed', authoritative: 'server' },
  { event: 'registration_completed', labelAr: 'إنشاء الحساب', labelEn: 'Account created', authoritative: 'server' },
  { event: 'store_created', labelAr: 'إنشاء متجر', labelEn: 'Store created', authoritative: 'server' },
  { event: 'first_product_added', labelAr: 'إضافة أول منتج', labelEn: 'First product added', authoritative: 'server' },
  { event: 'theme_selected', labelAr: 'اختيار التصميم', labelEn: 'Theme selected', authoritative: 'server' },
  { event: 'order_contact_ready', labelAr: 'تجهيز استقبال الطلبات', labelEn: 'Order contact ready', authoritative: 'server' },
  { event: 'store_previewed', labelAr: 'معاينة المتجر', labelEn: 'Store previewed', authoritative: 'client' },
  { event: 'store_published', labelAr: 'نشر المتجر', labelEn: 'Store published', authoritative: 'server' },
  { event: 'trial_published', labelAr: 'بدء التجربة', labelEn: 'Trial started', authoritative: 'server' },
  { event: 'share_used', labelAr: 'استخدام المشاركة (نسخ/واجهة)', labelEn: 'Share UI used (copy/QR)', authoritative: 'client' },
  { event: 'first_real_order', labelAr: 'أول طلب حقيقي', labelEn: 'First real order', authoritative: 'server' },
  { event: 'subscription_started', labelAr: 'بدء شاشة الاشتراك', labelEn: 'Subscription started', authoritative: 'client' },
  { event: 'subscription_checkout_started', labelAr: 'بدء دفع الاشتراك', labelEn: 'Payment checkout started', authoritative: 'server' },
  { event: 'payment_proof_submitted', labelAr: 'تقديم إيصال دفع (قيد المراجعة)', labelEn: 'Payment proof submitted (pending)', authoritative: 'server' },
  { event: 'subscription_renewed', labelAr: 'تجديد الاشتراك المدفوع', labelEn: 'Paid renewal', authoritative: 'server' },
  { event: 'paid_activated', labelAr: 'اعتماد الدفع وتفعيل المدفوع', labelEn: 'Paid subscription activated', authoritative: 'server' },
];

export function isClientAllowedEvent(name: unknown): name is ClientEventName {
  return typeof name === 'string' && (CLIENT_ALLOWED_EVENTS as readonly string[]).includes(name);
}

export function isServerAuthoritativeEvent(name: unknown): name is ServerEventName {
  return typeof name === 'string' && (SERVER_AUTHORITATIVE_EVENTS as readonly string[]).includes(name);
}

const ALLOWED_META_KEYS = new Set([
  'locale',
  'theme_id',
  'source_cta',
  'channel',
  'plan_tier',
  'trial_source',
  'months',
  'value_egp',
]);

const PII_VALUE_PATTERN = /@|:\/\/|bearer\s+|eyJ[A-Za-z0-9_-]{8,}|\+?\d[\d\s-]{6,}\d/i;

export function sanitizeEventMeta(raw: unknown): Record<string, string | number | boolean> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string | number | boolean> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!ALLOWED_META_KEYS.has(key)) continue;
    if (typeof val === 'boolean') {
      out[key] = val;
    } else if (typeof val === 'number' && Number.isFinite(val)) {
      out[key] = Math.round(val * 100) / 100;
    } else if (typeof val === 'string') {
      const trimmed = val.trim().slice(0, 64);
      if (!trimmed || PII_VALUE_PATTERN.test(trimmed)) continue;
      const cleaned = trimmed.replace(/[^A-Za-z0-9._\-\u0600-\u06FF ]+/g, '').trim();
      if (cleaned) out[key] = cleaned;
    }
  }
  return out;
}

export function sanitizeEventUtm(raw: unknown): UtmParams {
  const out: UtmParams = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const key of ALLOWED_UTM_KEYS) {
    const cleaned = sanitizeUtmValue((raw as Record<string, unknown>)[key]);
    if (cleaned) out[key] = cleaned;
  }
  return out;
}

export function sanitizeDedupeKey(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().slice(0, 120);
  if (!trimmed || PII_VALUE_PATTERN.test(trimmed)) return null;
  if (!/^[A-Za-z0-9:_-]{4,120}$/.test(trimmed)) return null;
  return trimmed;
}
