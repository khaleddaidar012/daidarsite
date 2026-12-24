// Task 297: D Analytics — Event & Metric Dictionary (Single Source of Truth)
// Strictly separates merchant store analytics from Super Admin platform telemetry.
// Strictly separates Orders vs Collected Revenue — NEVER labels revenue as Net Profit.

export const MERCHANT_ANALYTICS_EVENTS = [
  'store_visit',
  'product_view',
  'add_to_cart',
  'checkout_started',
] as const;

export type MerchantAnalyticsEventType = (typeof MERCHANT_ANALYTICS_EVENTS)[number];

export const ANALYTICS_TRAFFIC_SOURCES = [
  'direct',
  'facebook',
  'instagram',
  'tiktok',
  'google',
  'whatsapp',
  'referral',
  'other',
] as const;

export type AnalyticsTrafficSource = (typeof ANALYTICS_TRAFFIC_SOURCES)[number];

export interface AnalyticsMetricDefinition {
  id: string;
  owner: 'store_orders_ledger' | 'store_first_party_events' | 'd_ads_optional';
  labelAr: string;
  labelEn: string;
  noteAr: string;
  noteEn: string;
  isNetProfit: false;
}

export const D_ANALYTICS_METRIC_DICTIONARY: readonly AnalyticsMetricDefinition[] = [
  {
    id: 'gross_orders_amount',
    owner: 'store_orders_ledger',
    labelAr: 'إجمالي قيمة الطلبات',
    labelEn: 'Gross Orders Value',
    noteAr: 'مجموع الطلبات غير الملغاة خلال الفترة — لا يمثل ربحًا صافيًا ولا تحصيلًا نهائيًا.',
    noteEn: 'Sum of non-cancelled orders in period — not net profit or final cash collected.',
    isNetProfit: false,
  },
  {
    id: 'cancelled_or_returned_amount',
    owner: 'store_orders_ledger',
    labelAr: 'الطلبات الملغاة والمرتجعة',
    labelEn: 'Cancelled & Returned Value',
    noteAr: 'قيمة الطلبات الملغاة والمستبعدة من التحصيل الفعلي.',
    noteEn: 'Value of cancelled/returned orders excluded from collected revenue.',
    isNetProfit: false,
  },
  {
    id: 'net_collected_revenue',
    owner: 'store_orders_ledger',
    labelAr: 'صافي التحصيل الفعلي (بعد الملغي والمرتجع)',
    labelEn: 'Net Collected Revenue (After Returns)',
    noteAr: 'قيمة الطلبات المسلّمة فعليًا فقط (إيراد مُحصّل وليس صافي ربح بعد التكلفة).',
    noteEn: 'Delivered orders value only — collected revenue, NOT net profit after COGS/expenses.',
    isNetProfit: false,
  },
  {
    id: 'conversion_rate',
    owner: 'store_first_party_events',
    labelAr: 'معدل التحويل',
    labelEn: 'Conversion Rate',
    noteAr: 'نسبة الطلبات غير الملغاة إلى زيارات المتجر الفريدة.',
    noteEn: 'Non-cancelled orders divided by storefront visits.',
    isNetProfit: false,
  },
  {
    id: 'ad_spend_amount',
    owner: 'd_ads_optional',
    labelAr: 'إنفاق الإعلانات (عند ربط D Ads)',
    labelEn: 'Ad Spend (When D Ads Connected)',
    noteAr: 'غير متاح قبل ربط حساب إعلاني رسمي في D Ads (Task 291).',
    noteEn: 'Unavailable until an official D Ads provider account is linked (Task 291).',
    isNetProfit: false,
  },
] as const;

export function normalizeAnalyticsSource(rawSource?: string | null, rawReferrer?: string | null): AnalyticsTrafficSource {
  const combined = `${rawSource || ''} ${rawReferrer || ''}`.toLowerCase();
  if (!combined.trim()) return 'direct';
  if (combined.includes('fb') || combined.includes('facebook') || combined.includes('meta')) return 'facebook';
  if (combined.includes('ig') || combined.includes('instagram')) return 'instagram';
  if (combined.includes('tiktok')) return 'tiktok';
  if (combined.includes('google') || combined.includes('gclid')) return 'google';
  if (combined.includes('whatsapp') || combined.includes('wa.me')) return 'whatsapp';
  if (combined.includes('ref') || combined.includes('partner')) return 'referral';
  if (rawSource?.trim() === 'direct') return 'direct';
  return rawSource?.trim() ? 'other' : 'direct';
}

export function safePercentDelta(current: number, previous: number): number | null {
  if (!Number.isFinite(previous) || previous <= 0) return null;
  if (!Number.isFinite(current)) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export function safeConversionRate(orders: number, visits: number): number | null {
  if (!Number.isFinite(visits) || visits <= 0) return null;
  if (!Number.isFinite(orders) || orders < 0) return null;
  return Math.round((orders / visits) * 1000) / 10;
}
