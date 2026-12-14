/**
 * DAIDAR SEO-003 — Measurement Contract, KPI Dictionary & Branded/Non-Branded Classifier
 *
 * Shared contract consumed by:
 * - Wave 1 (92–95): Research, URL Map & D1 SEO Data Model
 * - Wave 3 (142): First-Party Conversion Events
 * - Wave 5 (143–146): GSC, GA4 & PageSpeed Connectors
 * - Wave 6 (149–156): DAIDAR SEO Center Dashboards
 * - Wave 7 (162): Ongoing Phase Reporting
 *
 * Guardrails:
 * - Missing external data is ALWAYS `null` / `not_connected_requires_access`, never `0`.
 * - No user-level attribution between search queries and individual identities.
 * - Engineering & commercial targets are internal benchmarks, never marketing guarantees.
 */

export const SEO_MARKET_SCOPE = {
  origin: 'https://daidarsoluations.com',
  primaryCountry: 'EG',
  primaryCountryLabelAr: 'مصر',
  timezone: 'Africa/Cairo',
  locales: ['ar', 'en'] as const,
  devices: ['mobile', 'desktop', 'tablet'] as const,
} as const

export type SourceConnectionStatus =
  | 'connected'
  | 'partial_first_party'
  | 'not_connected_requires_access'
  | 'optional_unconfigured'

export type KpiLayer = 'visibility' | 'technical' | 'engagement' | 'business_outcome'

export type KpiDefinition = {
  id: string
  layer: KpiLayer
  nameAr: string
  nameEn: string
  unit: 'count' | 'percent' | 'ratio' | 'egp'
  authoritativeSource:
    | 'gsc'
    | 'ga4'
    | 'psi_crux'
    | 'd1_first_party'
    | 'static_crawl_audit'
  sourceStatus: SourceConnectionStatus
  requiresConsent: boolean
  brandedSplitApplicable: boolean
  definitionAr: string
  caveatAr: string
}

export const SEO_DATA_SOURCES: readonly {
  id: KpiDefinition['authoritativeSource']
  name: string
  status: SourceConnectionStatus
  currentEvidence: string
  plannedTask: string
}[] = [
  {
    id: 'static_crawl_audit',
    name: 'Local Static Crawl Audit (scripts/audit-seo-crawl.mjs)',
    status: 'connected',
    currentEvidence: '70 public indexable pages, 70 sitemap URLs, 0 Critical/High/Medium issues (commit 4becffb).',
    plannedTask: '90 (Completed) -> 160 (Automated CI Gates)',
  },
  {
    id: 'd1_first_party',
    name: 'First-Party D1 Telemetry (visits, messages, conversion_events, stores, subscriptions)',
    status: 'partial_first_party',
    currentEvidence:
      'Active for Matjari conversion funnel (21 allowlisted events) and contact messages; main site /api/visit currently stores daily UUID without page path or organic source.',
    plannedTask: '142 (SEO First-Party Conversion Events) & 95 (SEO Data Model)',
  },
  {
    id: 'gsc',
    name: 'Google Search Console API (Egypt queries, impressions, clicks, CTR, index coverage)',
    status: 'not_connected_requires_access',
    currentEvidence: 'No GSC OAuth/service account secrets configured in repository.',
    plannedTask: '143 & 144 (Wave 5)',
  },
  {
    id: 'ga4',
    name: 'Google Analytics 4 / Data API (organic sessions & landing page engagement)',
    status: 'not_connected_requires_access',
    currentEvidence: 'No GA4 Measurement ID or Data API credentials configured.',
    plannedTask: '143 & 145 (Wave 5)',
  },
  {
    id: 'psi_crux',
    name: 'PageSpeed Insights API & CrUX 28-Day Field CWV',
    status: 'not_connected_requires_access',
    currentEvidence: 'No PSI_API_KEY or scheduled historical CWV log configured.',
    plannedTask: '143 & 146 (Wave 5)',
  },
] as const

export const SEO_KPI_DICTIONARY: readonly KpiDefinition[] = [
  {
    id: 'organic_impressions',
    layer: 'visibility',
    nameAr: 'مرات الظهور العضوي (مصر)',
    nameEn: 'Organic Search Impressions (Egypt)',
    unit: 'count',
    authoritativeSource: 'gsc',
    sourceStatus: 'not_connected_requires_access',
    requiresConsent: false,
    brandedSplitApplicable: true,
    definitionAr: 'إجمالي مرات ظهور صفحات daidarsoluations.com في نتائج بحث Google داخل مصر.',
    caveatAr: 'مصدره Google Search Console فقط؛ غياب الربط يعني غير متاح وليس صفرًا.',
  },
  {
    id: 'organic_clicks',
    layer: 'visibility',
    nameAr: 'النقرات العضوية (مصر)',
    nameEn: 'Organic Search Clicks (Egypt)',
    unit: 'count',
    authoritativeSource: 'gsc',
    sourceStatus: 'not_connected_requires_access',
    requiresConsent: false,
    brandedSplitApplicable: true,
    definitionAr: 'عدد النقرات الفعلية من نتائج بحث Google في مصر إلى الصفحات العامة.',
    caveatAr: 'النقرة ليست عميلًا مؤهلًا ولا اشتراكًا؛ تُفصل دائمًا عن التحويلات التجارية.',
  },
  {
    id: 'organic_ctr',
    layer: 'visibility',
    nameAr: 'معدل النقر العضوي (CTR)',
    nameEn: 'Organic Click-Through Rate (CTR)',
    unit: 'percent',
    authoritativeSource: 'gsc',
    sourceStatus: 'not_connected_requires_access',
    requiresConsent: false,
    brandedSplitApplicable: true,
    definitionAr: 'نسبة النقرات إلى مرات الظهور العضوي لكل صفحة أو مجموعة كلمات.',
    caveatAr: 'لا يُحسب إلا عند توفر مرات ظهور فعلية أكبر من صفر في نفس الفترة.',
  },
  {
    id: 'non_branded_click_share',
    layer: 'visibility',
    nameAr: 'حصة النقرات غير المرتبطة بالاسم التجاري',
    nameEn: 'Non-Branded Organic Click Share',
    unit: 'percent',
    authoritativeSource: 'gsc',
    sourceStatus: 'not_connected_requires_access',
    requiresConsent: false,
    brandedSplitApplicable: false,
    definitionAr: 'نسبة النقرات القادمة من استعلامات بحث تجارية/تعليمية لا تحتوي على اسم دعيدر أو منتجاتها.',
    caveatAr: 'يقيس اكتساب عملاء جدد خارج الدائرة التي تعرف البراند مسبقًا.',
  },
  {
    id: 'indexed_public_pages',
    layer: 'technical',
    nameAr: 'الصفحات العامة المفهرسة فعليًا',
    nameEn: 'Indexed Public Pages Ratio',
    unit: 'ratio',
    authoritativeSource: 'gsc',
    sourceStatus: 'not_connected_requires_access',
    requiresConsent: false,
    brandedSplitApplicable: false,
    definitionAr: 'نسبة الصفحات المفهرسة في Google إلى إجمالي الصفحات العامة المعتمدة في sitemap.xml (حاليًا 70 صفحة).',
    caveatAr: 'الفحص المحلي يؤكد قابلية الفهرسة فقط؛ الفهرسة الفعلية تُؤكد من GSC.',
  },
  {
    id: 'crawl_critical_high_issues',
    layer: 'technical',
    nameAr: 'مشكلات الزحف الحرجة والعالية',
    nameEn: 'Critical & High Technical Crawl Issues',
    unit: 'count',
    authoritativeSource: 'static_crawl_audit',
    sourceStatus: 'connected',
    requiresConsent: false,
    brandedSplitApplicable: false,
    definitionAr: 'عدد المشكلات المصنّفة Critical أو High في فحص الزحف الآلي (scripts/audit-seo-crawl.mjs).',
    caveatAr: 'يُفحص في البناء الثابت؛ الفحص الميداني يتكامل معه في الموجة 5.',
  },
  {
    id: 'mobile_cwv_pass_rate',
    layer: 'technical',
    nameAr: 'نسبة اجتياز Core Web Vitals على الموبايل',
    nameEn: 'Mobile Core Web Vitals Pass Rate',
    unit: 'percent',
    authoritativeSource: 'psi_crux',
    sourceStatus: 'not_connected_requires_access',
    requiresConsent: false,
    brandedSplitApplicable: false,
    definitionAr: 'نسبة الصفحات العامة التي تحقق LCP ≤ 2.5s وINP ≤ 200ms وCLS ≤ 0.1 على الموبايل.',
    caveatAr: 'يجب التمييز الصريح بين قياس المعمل (Lighthouse) وبيانات المستخدمين الحقيقيين (CrUX).',
  },
  {
    id: 'tool_completions',
    layer: 'engagement',
    nameAr: 'إتمام استخدام الأدوات المجانية',
    nameEn: 'Free Tool Completions',
    unit: 'count',
    authoritativeSource: 'd1_first_party',
    sourceStatus: 'partial_first_party',
    requiresConsent: true,
    brandedSplitApplicable: false,
    definitionAr: 'عدد مرات إتمام الحساب أو التوليد أو التصدير داخل الـ 20 أداة مجانية (/tools/*).',
    caveatAr: 'يتطلب إضافة أحداث First-Party غير مكررة في تاسك 142 بدون تسجيل مدخلات المستخدم الحساسة.',
  },
  {
    id: 'service_to_cta_clicks',
    layer: 'engagement',
    nameAr: 'نقرات التحويل من الصفحات العامة',
    nameEn: 'Public Page High-Intent CTA Clicks',
    unit: 'count',
    authoritativeSource: 'd1_first_party',
    sourceStatus: 'partial_first_party',
    requiresConsent: true,
    brandedSplitApplicable: false,
    definitionAr: 'النقرات على أزرار «اطلب مشروعك» أو «ابدأ متجرك» أو «واتساب» من صفحات الخدمات والأدوات والمقالات.',
    caveatAr: 'ضغط زر واتساب لا يثبت إرسال رسالة فعلية من العميل.',
  },
  {
    id: 'organic_qualified_leads',
    layer: 'business_outcome',
    nameAr: 'العملاء المحتملون المؤهلون (Qualified Leads)',
    nameEn: 'Organic Qualified Leads',
    unit: 'count',
    authoritativeSource: 'd1_first_party',
    sourceStatus: 'partial_first_party',
    requiresConsent: false,
    brandedSplitApplicable: false,
    definitionAr: 'طلبات المشاريع الحقيقية المرسلة عبر /request أو المسجلة في CRM مع مصدر عضوي/صفحة هبوط صالحة بعد استبعاد الاختبارات والسبام.',
    caveatAr: 'لا يُربط استعلام بحث فردي بشخص محدد؛ الإسناد على مستوى قناة/صفحة الهبوط فقط.',
  },
  {
    id: 'organic_matjari_trials',
    layer: 'business_outcome',
    nameAr: 'تجارب متجري المجانية (14 يومًا) العضوية',
    nameEn: 'Organic Matjari 14-Day Trials',
    unit: 'count',
    authoritativeSource: 'd1_first_party',
    sourceStatus: 'partial_first_party',
    requiresConsent: false,
    brandedSplitApplicable: false,
    definitionAr: 'حسابات المتاجر الحقيقية التي وصلت لحدث السيرفر الموثّق trial_published أو store_created من زيارات عضوية (باستبعاد حسابات الاختبار والديمو).',
    caveatAr: 'يعتمد على أحداث الخادم الموثّقة فقط في جدول conversion_events.',
  },
  {
    id: 'organic_paid_subscriptions',
    layer: 'business_outcome',
    nameAr: 'الاشتراكات المدفوعة المعتمدة (الهدف الأعلى)',
    nameEn: 'Approved Paid Subscriptions (North Star)',
    unit: 'count',
    authoritativeSource: 'd1_first_party',
    sourceStatus: 'partial_first_party',
    requiresConsent: false,
    brandedSplitApplicable: false,
    definitionAr: 'الاشتراكات المدفوعة المعتمدة فعليًا (حدث الخادم paid_activated عبر Kashier Live أو اعتماد إداري مؤكّد) المنسوبة لقنوات عضوية.',
    caveatAr: 'تقديم إيصال دفع قيد المراجعة أو تجربة Kashier Sandbox لا يُحسب اشتراكًا مدفوعًا.',
  },
] as const

export const COMPARISON_WINDOWS = ['30d', '60d', '90d', 'yoy'] as const
export type ComparisonWindow = (typeof COMPARISON_WINDOWS)[number]

/**
 * Normalize Arabic and Latin text for deterministic branded/non-branded classification.
 */
export function normalizeQueryForBrandCheck(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // strip Arabic diacritics & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
}

const BRAND_PATTERNS: readonly RegExp[] = [
  /\bdaidar\b/i,
  /daidarsolu/i,
  /\bmatjari\b/i,
  /دعيدر/,
  /متجري/,
]

export function classifySearchQuery(rawQuery: string): 'branded' | 'non_branded' {
  const normalized = normalizeQueryForBrandCheck(rawQuery)
  if (!normalized) return 'non_branded'
  return BRAND_PATTERNS.some((pattern) => pattern.test(normalized)) ? 'branded' : 'non_branded'
}

export type PeriodDelta = {
  current: number | null
  previous: number | null
  absoluteChange: number | null
  percentChange: number | null
  status: 'comparable' | 'missing_baseline' | 'zero_baseline'
}

/**
 * Compute honest period-over-period comparisons without fabricating 0% or Infinity
 * when baseline data is missing (`null`) or `0`.
 */
export function safePeriodDelta(
  current: number | null | undefined,
  previous: number | null | undefined
): PeriodDelta {
  if (typeof current !== 'number' || !Number.isFinite(current) || typeof previous !== 'number' || !Number.isFinite(previous)) {
    return {
      current: typeof current === 'number' && Number.isFinite(current) ? current : null,
      previous: typeof previous === 'number' && Number.isFinite(previous) ? previous : null,
      absoluteChange: null,
      percentChange: null,
      status: 'missing_baseline',
    }
  }
  const absoluteChange = Math.round((current - previous) * 100) / 100
  if (previous === 0) {
    return {
      current,
      previous,
      absoluteChange,
      percentChange: null,
      status: 'zero_baseline',
    }
  }
  const percentChange = Math.round(((current - previous) / Math.abs(previous)) * 10000) / 100
  return {
    current,
    previous,
    absoluteChange,
    percentChange,
    status: 'comparable',
  }
}
