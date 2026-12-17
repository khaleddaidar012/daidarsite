/**
 * Daidar Matgary – Advanced Marketing Analytics Shared Engine
 * Pure, deterministic helpers shared across Cloudflare Workers, Next.js Admin UI, and tests.
 * Zero paid AI APIs. Zero fake metrics. Strict PII protection.
 */

export type AccountClassification = 'real_customer' | 'employee' | 'developer' | 'test_account'

export const ACCOUNT_CLASSIFICATIONS: readonly {
  id: AccountClassification
  labelAr: string
  labelEn: string
  excludeByDefault: boolean
}[] = [
  { id: 'real_customer', labelAr: 'عميل حقيقي', labelEn: 'Real customer', excludeByDefault: false },
  { id: 'employee', labelAr: 'موظف دعيدر', labelEn: 'Daidar employee', excludeByDefault: true },
  { id: 'developer', labelAr: 'مطور', labelEn: 'Developer', excludeByDefault: true },
  { id: 'test_account', labelAr: 'حساب تجريبي / اختبار', labelEn: 'Test account', excludeByDefault: true },
]

export type MarketingChannel =
  | 'facebook_ads'
  | 'instagram_ads'
  | 'google_ads'
  | 'google_search'
  | 'whatsapp'
  | 'affiliate'
  | 'direct'
  | 'unknown'

export const MARKETING_CHANNELS: Record<MarketingChannel, { labelAr: string; labelEn: string; color: string }> = {
  facebook_ads: { labelAr: 'إعلانات فيسبوك (Facebook Ads)', labelEn: 'Facebook Ads', color: '#1877F2' },
  instagram_ads: { labelAr: 'إعلانات إنستجرام (Instagram Ads)', labelEn: 'Instagram Ads', color: '#E1306C' },
  google_ads: { labelAr: 'إعلانات جوجل (Google Ads)', labelEn: 'Google Ads', color: '#EA4335' },
  google_search: { labelAr: 'بحث جوجل (Google Search)', labelEn: 'Google Search', color: '#34A853' },
  whatsapp: { labelAr: 'واتساب (WhatsApp)', labelEn: 'WhatsApp', color: '#25D366' },
  affiliate: { labelAr: 'التسويق بالعمولة (Affiliate)', labelEn: 'Affiliate', color: '#8B5CF6' },
  direct: { labelAr: 'زيارات مباشرة (Direct)', labelEn: 'Direct', color: '#0088C2' },
  unknown: { labelAr: 'مصادر غير معروفة', labelEn: 'Unknown', color: '#64748B' },
}

export function normalizeMarketingChannel(input: {
  utm_source?: string | null
  utm_medium?: string | null
  utm_campaign?: string | null
  referrer?: string | null
  ref?: string | null
}): MarketingChannel {
  const src = String(input.utm_source || '').trim().toLowerCase()
  const med = String(input.utm_medium || '').trim().toLowerCase()
  const ref = String(input.referrer || '').trim().toLowerCase()
  const aff = String(input.ref || '').trim()

  if (aff || src.includes('affiliate') || src === 'partner' || src === 'ref' || med.includes('affiliate') || med === 'referral_partner') {
    return 'affiliate'
  }
  if (src.includes('instagram') || src === 'ig' || src === 'ig_ads' || ref.includes('instagram.com') || ref.includes('l.instagram.com')) {
    return 'instagram_ads'
  }
  if (
    src.includes('facebook') ||
    src === 'fb' ||
    src === 'fb_ads' ||
    src === 'meta' ||
    src === 'meta_ads' ||
    med === 'paid_social' ||
    ref.includes('facebook.com') ||
    ref.includes('fb.com') ||
    ref.includes('m.facebook.com')
  ) {
    return 'facebook_ads'
  }
  if (
    src === 'google_ads' ||
    src === 'adwords' ||
    src === 'gads' ||
    (src === 'google' && (med === 'cpc' || med === 'ppc' || med === 'paid' || med === 'paid_search' || med === 'ads'))
  ) {
    return 'google_ads'
  }
  if (src === 'google' || src === 'google_search' || ref.includes('google.')) {
    return 'google_search'
  }
  if (src.includes('whatsapp') || src === 'wa' || ref.includes('whatsapp.com') || ref.includes('wa.me')) {
    return 'whatsapp'
  }
  if (src === 'direct' || (!src && !med && !ref)) {
    return 'direct'
  }
  return 'unknown'
}

export type DurationBucketId = 'lt_5s' | '5_15s' | '15_30s' | '30_60s' | '1_3m' | 'gt_3m'

export const DURATION_BUCKETS: readonly {
  id: DurationBucketId
  labelAr: string
  labelEn: string
  minSec: number
  maxSec: number | null
}[] = [
  { id: 'lt_5s', labelAr: 'أقل من 5 ثوانٍ', labelEn: '< 5 sec', minSec: 0, maxSec: 5 },
  { id: '5_15s', labelAr: '5 – 15 ثانية', labelEn: '5 – 15 sec', minSec: 5, maxSec: 15 },
  { id: '15_30s', labelAr: '15 – 30 ثانية', labelEn: '15 – 30 sec', minSec: 15, maxSec: 30 },
  { id: '30_60s', labelAr: '30 – 60 ثانية', labelEn: '30 – 60 sec', minSec: 30, maxSec: 60 },
  { id: '1_3m', labelAr: '1 – 3 دقائق', labelEn: '1 – 3 min', minSec: 60, maxSec: 180 },
  { id: 'gt_3m', labelAr: 'أكثر من 3 دقائق', labelEn: '3+ min', minSec: 180, maxSec: null },
]

export function classifyDurationBucket(seconds: number): DurationBucketId {
  const s = Math.max(0, Number.isFinite(seconds) ? seconds : 0)
  if (s < 5) return 'lt_5s'
  if (s < 15) return '5_15s'
  if (s < 30) return '15_30s'
  if (s < 60) return '30_60s'
  if (s < 180) return '1_3m'
  return 'gt_3m'
}

export type TechErrorType =
  | 'google_login_failed'
  | 'login_cancelled'
  | 'store_create_error'
  | 'payment_error'
  | 'js_error'
  | 'api_error'
  | 'slow_page_load'

export const TECH_ERROR_TYPES: Record<TechErrorType, { labelAr: string; labelEn: string; severity: 'high' | 'medium' }> = {
  google_login_failed: { labelAr: 'فشل تسجيل الدخول بجوجل', labelEn: 'Google login failed', severity: 'high' },
  login_cancelled: { labelAr: 'إلغاء تسجيل الدخول', labelEn: 'Login cancelled', severity: 'medium' },
  store_create_error: { labelAr: 'أخطاء إنشاء المتجر', labelEn: 'Store creation error', severity: 'high' },
  payment_error: { labelAr: 'أخطاء الدفع والاشتراك', labelEn: 'Payment error', severity: 'high' },
  js_error: { labelAr: 'أخطاء JavaScript في المتصفح', labelEn: 'JavaScript runtime error', severity: 'medium' },
  api_error: { labelAr: 'أخطاء APIs والخادم', labelEn: 'API error', severity: 'high' },
  slow_page_load: { labelAr: 'بطء تحميل الصفحة (>3.5ث)', labelEn: 'Slow page load (>3.5s)', severity: 'medium' },
}

export function isValidTechErrorType(value: unknown): value is TechErrorType {
  return typeof value === 'string' && value in TECH_ERROR_TYPES
}

const PII_REGEX = /@|:\/\/|bearer\s+|eyJ[A-Za-z0-9_-]{8,}|\+?\d[\d\s-]{6,}\d/i

export function sanitizeTechErrorHint(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim().slice(0, 80)
  if (!trimmed || PII_REGEX.test(trimmed)) return 'redacted'
  return trimmed.replace(/[^A-Za-z0-9._:/\- ]+/g, '').trim().slice(0, 64)
}

export function sanitizeRoutePath(raw: unknown): string {
  if (typeof raw !== 'string') return '/'
  const clean = raw.split('?')[0].split('#')[0].trim().slice(0, 80)
  if (!clean.startsWith('/') || PII_REGEX.test(clean)) return '/'
  return clean.replace(/[^A-Za-z0-9/_\-]+/g, '') || '/'
}

export interface FunnelStageSpec {
  id: string
  labelAr: string
  labelEn: string
  authoritative: 'client' | 'server'
  optional?: boolean
}

export const MATJARI_14_FUNNEL_STAGES: readonly FunnelStageSpec[] = [
  { id: 'campaign_visit', labelAr: '1. زيارة صفحة الإعلان', labelEn: '1. Ad Landing Visit', authoritative: 'client' },
  { id: 'pricing_viewed', labelAr: '2. مشاهدة الأسعار', labelEn: '2. Viewed Pricing', authoritative: 'client', optional: true },
  { id: 'demo_opened', labelAr: '3. فتح المتجر التجريبي', labelEn: '3. Opened Demo Store', authoritative: 'client', optional: true },
  { id: 'start_clicked', labelAr: '4. الضغط على ابدأ مجانًا', labelEn: '4. Clicked Start Free', authoritative: 'client' },
  { id: 'auth_started', labelAr: '5. بدء تسجيل الدخول', labelEn: '5. Started Sign-In', authoritative: 'client' },
  { id: 'auth_succeeded', labelAr: '6. نجاح تسجيل الدخول', labelEn: '6. Sign-In Succeeded', authoritative: 'server' },
  { id: 'registration_completed', labelAr: '7. إنشاء الحساب', labelEn: '7. Account Created', authoritative: 'server' },
  { id: 'store_created', labelAr: '8. إنشاء المتجر', labelEn: '8. Store Created', authoritative: 'server' },
  { id: 'first_product_added', labelAr: '9. إضافة المنتجات', labelEn: '9. Products Added', authoritative: 'server' },
  { id: 'store_published', labelAr: '10. نشر المتجر', labelEn: '10. Store Published', authoritative: 'server' },
  { id: 'trial_published', labelAr: '11. بدء التجربة المجانية', labelEn: '11. Free Trial Started', authoritative: 'server' },
  { id: 'first_real_order', labelAr: '12. استقبال أول طلب', labelEn: '12. First Real Order', authoritative: 'server' },
  { id: 'paid_activated', labelAr: '13. الاشتراك المدفوع', labelEn: '13. Paid Subscription', authoritative: 'server' },
  { id: 'subscription_renewed', labelAr: '14. تجديد الاشتراك', labelEn: '14. Subscription Renewed', authoritative: 'server' },
]

export interface ComputedFunnelStage extends FunnelStageSpec {
  count: number
  prev_stage_id: string | null
  prev_count: number | null
  conversion_from_prev_pct: number | null
  dropoff_from_prev_pct: number | null
  dropoff_count: number | null
  conversion_from_top_pct: number | null
  is_biggest_dropoff: boolean
}

export function compute14StageFunnel(counts: Record<string, number>): {
  stages: ComputedFunnelStage[]
  biggestDropoffStageId: string | null
  biggestDropoffPct: number | null
} {
  const topCount = Math.max(0, counts.campaign_visit || 0)
  let lastCoreId: string | null = null
  let lastCoreCount = 0

  const computed: ComputedFunnelStage[] = MATJARI_14_FUNNEL_STAGES.map((spec) => {
    const count = Math.max(0, counts[spec.id] || 0)
    const prevId = lastCoreId
    const prevCount = prevId ? lastCoreCount : null

    let convPrev: number | null = null
    let dropPrev: number | null = null
    let dropCount: number | null = null

    if (prevCount !== null && prevCount > 0) {
      const bounded = Math.min(count, prevCount)
      convPrev = Math.round((bounded / prevCount) * 1000) / 10
      dropCount = Math.max(0, prevCount - count)
      dropPrev = Math.round((dropCount / prevCount) * 1000) / 10
    }

    const convTop = topCount > 0 ? Math.round((Math.min(count, topCount) / topCount) * 1000) / 10 : null

    // Only advance the sequential denominator for core (non-optional) stages so optional views don't distort later steps.
    if (!spec.optional) {
      lastCoreId = spec.id
      lastCoreCount = count
    }

    return {
      ...spec,
      count,
      prev_stage_id: prevId,
      prev_count: prevCount,
      conversion_from_prev_pct: convPrev,
      dropoff_from_prev_pct: dropPrev,
      dropoff_count: dropCount,
      conversion_from_top_pct: convTop,
      is_biggest_dropoff: false,
    }
  })

  // Identify biggest drop-off strictly among core transitions with >= 1 user in previous stage
  let biggestIdx = -1
  let biggestPct = -1
  let biggestDropCount = -1
  for (let i = 1; i < computed.length; i++) {
    const st = computed[i]
    if (st.optional) continue
    if (st.prev_count === null || st.prev_count <= 0 || st.dropoff_from_prev_pct === null) continue
    const dropCnt = st.dropoff_count || 0
    if (
      st.dropoff_from_prev_pct > biggestPct ||
      (st.dropoff_from_prev_pct === biggestPct && dropCnt > biggestDropCount)
    ) {
      biggestPct = st.dropoff_from_prev_pct
      biggestDropCount = dropCnt
      biggestIdx = i
    }
  }

  if (biggestIdx >= 0 && biggestPct > 0) {
    computed[biggestIdx].is_biggest_dropoff = true
  }

  return {
    stages: computed,
    biggestDropoffStageId: biggestIdx >= 0 && biggestPct > 0 ? computed[biggestIdx].id : null,
    biggestDropoffPct: biggestIdx >= 0 && biggestPct > 0 ? biggestPct : null,
  }
}

export type TrialCrmSegment =
  | 'registered_no_store'
  | 'store_no_products'
  | 'products_not_published'
  | 'active_store'
  | 'trial_expiring'
  | 'trial_expired'
  | 'paid_subscriber'

export const TRIAL_CRM_SEGMENTS: Record<
  TrialCrmSegment,
  { labelAr: string; labelEn: string; tone: 'sky' | 'amber' | 'rose' | 'emerald' | 'slate' }
> = {
  registered_no_store: { labelAr: 'سجل ولم ينشئ متجرًا', labelEn: 'Registered, no store', tone: 'amber' },
  store_no_products: { labelAr: 'أنشأ متجرًا ولم يضف منتجات', labelEn: 'Store without products', tone: 'amber' },
  products_not_published: { labelAr: 'أضاف منتجات ولم ينشر المتجر', labelEn: 'Products added, unpublished', tone: 'sky' },
  active_store: { labelAr: 'متجر نشط (تجربة)', labelEn: 'Active trial store', tone: 'sky' },
  trial_expiring: { labelAr: 'تجربة قاربت على الانتهاء', labelEn: 'Trial expiring soon', tone: 'amber' },
  trial_expired: { labelAr: 'تجربة منتهية', labelEn: 'Trial expired', tone: 'rose' },
  paid_subscriber: { labelAr: 'مشترك مدفوع', labelEn: 'Paid subscriber', tone: 'emerald' },
}

export function classifyTrialCrmStage(input: {
  hasStore: boolean
  isPaidActive: boolean
  hasProducts: boolean
  isPublished: boolean
  trialDaysLeft: number | null
}): TrialCrmSegment {
  if (input.isPaidActive) return 'paid_subscriber'
  if (!input.hasStore) return 'registered_no_store'
  if (input.trialDaysLeft !== null && input.trialDaysLeft <= 0) return 'trial_expired'
  if (input.trialDaysLeft !== null && input.trialDaysLeft <= 3) return 'trial_expiring'
  if (!input.hasProducts) return 'store_no_products'
  if (!input.isPublished) return 'products_not_published'
  return 'active_store'
}

export type InsightConfidence = 'low' | 'medium' | 'high'
export type InsightSeverity = 'critical' | 'warning' | 'info' | 'positive'

export interface MarketingInsight {
  id: string
  area: 'landing' | 'pricing' | 'auth' | 'onboarding' | 'trial' | 'technical' | 'sample'
  severity: InsightSeverity
  confidence: InsightConfidence
  sampleSize: number
  titleAr: string
  titleEn: string
  evidenceAr: string
  evidenceEn: string
  actionAr: string
  actionEn: string
}

function confidenceFromSample(n: number): InsightConfidence {
  if (n >= 100) return 'high'
  if (n >= 30) return 'medium'
  return 'low'
}

export function generateMarketingInsights(input: {
  totalVisitors: number
  fastBounceCount: number // < 15s
  behaviorSessions: number
  viewedPricing: number
  startClicked: number
  authStarted: number
  authSucceeded: number
  accountsCreated: number
  storesCreated: number
  trialExpiredUnconverted: number
  paidSubscribers: number
  totalTrials: number
  techErrorsTotal: number
  slowLoadErrors: number
  authErrors: number
}): MarketingInsight[] {
  const out: MarketingInsight[] = []
  const visitors = Math.max(0, input.totalVisitors)

  if (visitors < 20) {
    out.push({
      id: 'small_sample_guard',
      area: 'sample',
      severity: 'info',
      confidence: 'low',
      sampleSize: visitors,
      titleAr: 'حجم العينة ما زال صغيرًا للاستنتاجات القاطعة',
      titleEn: 'Sample size is still too small for firm conclusions',
      evidenceAr: `تم رصد ${visitors} زيارة مؤهلة فقط في الفترة المختارة (الحد الموصى به للثقة المتوسطة هو 30 زيارة فأكثر).`,
      evidenceEn: `Only ${visitors} eligible visits were recorded in this window (30+ recommended for medium confidence).`,
      actionAr: 'لا توقف الحملة أو تغيّر التسعير بناءً على عينة صغيرة؛ راقب الأخطاء التقنية أولًا واجمع 30–100 زيارة حقيقية.',
      actionEn: 'Avoid major pricing or campaign pivots on a tiny sample; check technical errors first and collect 30–100 real visits.',
    })
  }

  // 1. Fast bounce (<15s)
  if (input.behaviorSessions >= 10) {
    const fastPct = Math.round((input.fastBounceCount / input.behaviorSessions) * 100)
    if (fastPct >= 50) {
      out.push({
        id: 'fast_bounce',
        area: 'landing',
        severity: fastPct >= 65 ? 'critical' : 'warning',
        confidence: confidenceFromSample(input.behaviorSessions),
        sampleSize: input.behaviorSessions,
        titleAr: 'الزوار يغادرون الصفحة بسرعة كبيرة',
        titleEn: 'Visitors are bouncing very quickly',
        evidenceAr: `${fastPct}% من الجلسات المقاسة (${input.fastBounceCount} من ${input.behaviorSessions}) غادرت خلال أقل من 15 ثانية.`,
        evidenceEn: `${fastPct}% of measured sessions (${input.fastBounceCount}/${input.behaviorSessions}) left within 15 seconds.`,
        actionAr: 'راجع سرعة تحميل الصفحة على الموبايل ومدى تطابق عنوان الإعلان مع أول شاشة (Above the Fold) في صفحة متجري.',
        actionEn: 'Audit mobile load speed and verify ad copy matches the above-the-fold headline on the Matjari landing page.',
      })
    }
  }

  // 2. Pricing viewed without registration
  if (input.viewedPricing >= 10) {
    const regFromPricingPct = Math.round((input.accountsCreated / input.viewedPricing) * 100)
    if (regFromPricingPct < 15) {
      out.push({
        id: 'pricing_friction',
        area: 'pricing',
        severity: 'warning',
        confidence: confidenceFromSample(input.viewedPricing),
        sampleSize: input.viewedPricing,
        titleAr: 'الزوار يشاهدون الأسعار ولا يُكملون التسجيل',
        titleEn: 'Visitors view pricing but do not sign up',
        evidenceAr: `شاهد ${input.viewedPricing} زائر قسم الأسعار بينما اكتمل ${input.accountsCreated} حساب فقط (${regFromPricingPct}%).`,
        evidenceEn: `${input.viewedPricing} visitors viewed pricing while only ${input.accountsCreated} accounts completed (${regFromPricingPct}%).`,
        actionAr: 'راجع وضوح العرض المجاني لمدة 14 يومًا بدون كارت بنكي، وأبرز القيمة مقابل 200 ج.م/شهر بوضوح أعلى كروت الباقات.',
        actionEn: 'Highlight the 14-day free no-card trial and clarify value per EGP 200/mo directly above pricing cards.',
      })
    }
  }

  // 3. Auth drop-off or Google login failures
  if (input.authStarted >= 8 || input.authErrors >= 3) {
    const authRate = input.authStarted > 0 ? Math.round((input.authSucceeded / input.authStarted) * 100) : 0
    if ((input.authStarted >= 8 && authRate < 60) || input.authErrors >= 3) {
      out.push({
        id: 'auth_friction',
        area: 'auth',
        severity: 'critical',
        confidence: confidenceFromSample(Math.max(input.authStarted, input.authErrors)),
        sampleSize: Math.max(input.authStarted, input.authErrors),
        titleAr: 'تعثر ملحوظ في خطوة تسجيل الدخول',
        titleEn: 'Significant friction during sign-in',
        evidenceAr: `بدأ ${input.authStarted} محاولة دخول ونجح منها ${input.authSucceeded} (${authRate}%) مع رصد ${input.authErrors} خطأ/إلغاء دخول.`,
        evidenceEn: `${input.authStarted} sign-in attempts yielded ${input.authSucceeded} successes (${authRate}%) with ${input.authErrors} login errors/cancellations.`,
        actionAr: 'افحص تسجيل الدخول بجوجل داخل متصفح فيسبوك/إنستجرام الداخلي (In-App Browser) وتأكد من وضوح خيار الدخول بالبريد.',
        actionEn: 'Test Google Sign-In inside Facebook/Instagram in-app browsers and ensure email fallback is prominent.',
      })
    }
  }

  // 4. Registered but did not create a store
  if (input.accountsCreated >= 5) {
    const storeRate = Math.round((input.storesCreated / input.accountsCreated) * 100)
    if (storeRate < 65) {
      out.push({
        id: 'store_creation_dropoff',
        area: 'onboarding',
        severity: 'warning',
        confidence: confidenceFromSample(input.accountsCreated),
        sampleSize: input.accountsCreated,
        titleAr: 'عملاء يسجلون حسابات دون إنشاء متجر',
        titleEn: 'Users register accounts without creating a store',
        evidenceAr: `تم إنشاء ${input.accountsCreated} حسابًا بينما أنشأ ${input.storesCreated} منهم متجرًا فقط (${storeRate}%).`,
        evidenceEn: `${input.accountsCreated} accounts registered, but only ${input.storesCreated} created a store (${storeRate}%).`,
        actionAr: 'بسّط خطوات إنشاء المتجر (اسم المتجر + رقم الواتساب فقط في الخطوة الأولى) وتواصل مع المسجلين بلا متجر من تبويب متابعة العملاء.',
        actionEn: 'Simplify store setup to name + WhatsApp first, and follow up with registered-no-store users in the CRM tab.',
      })
    }
  }

  // 5. Trials ending without paid subscription
  if (input.totalTrials >= 5 && input.trialExpiredUnconverted >= 3) {
    const paidRate = Math.round((input.paidSubscribers / input.totalTrials) * 100)
    if (paidRate < 15) {
      out.push({
        id: 'trial_conversion_gap',
        area: 'trial',
        severity: 'warning',
        confidence: confidenceFromSample(input.totalTrials),
        sampleSize: input.totalTrials,
        titleAr: 'التجارب المجانية تنتهي دون تحول لاشتراك مدفوع',
        titleEn: 'Free trials are expiring without paid conversion',
        evidenceAr: `انتهت ${input.trialExpiredUnconverted} تجربة دون اشتراك من أصل ${input.totalTrials} تجربة (معدل التحويل المدفوع ${paidRate}%).`,
        evidenceEn: `${input.trialExpiredUnconverted} trials expired unconverted out of ${input.totalTrials} trials (${paidRate}% paid rate).`,
        actionAr: 'فعّل متابعة واتساب شخصية قبل انتهاء التجربة بـ 3 أيام وساعد التاجر على رفع أول 5 منتجات ومشاركة رابط متجره.',
        actionEn: 'Run WhatsApp follow-up 3 days before expiry and help merchants upload their first 5 products and share their link.',
      })
    }
  }

  // 6. Slow load or technical errors
  if (input.techErrorsTotal >= 5 || input.slowLoadErrors >= 5) {
    out.push({
      id: 'technical_errors_alert',
      area: 'technical',
      severity: 'critical',
      confidence: confidenceFromSample(input.techErrorsTotal),
      sampleSize: input.techErrorsTotal,
      titleAr: 'أخطاء تقنية أو بطء تحميل تؤثر على الزوار',
      titleEn: 'Technical errors or slow page loads are impacting visitors',
      evidenceAr: `تم تسجيل ${input.techErrorsTotal} مشكلة تقنية (منها ${input.slowLoadErrors} حالة بطء تحميل).`,
      evidenceEn: `${input.techErrorsTotal} technical issues recorded (including ${input.slowLoadErrors} slow page loads).`,
      actionAr: 'راجع تبويب «الأخطاء التقنية» وأصلح الأخطاء الأعلى تكرارًا قبل زيادة ميزانية الإعلانات.',
      actionEn: 'Review the Technical Errors tab and resolve top blockers before scaling ad spend.',
    })
  }

  if (out.length === 0) {
    out.push({
      id: 'healthy_baseline',
      area: 'sample',
      severity: 'positive',
      confidence: confidenceFromSample(visitors),
      sampleSize: visitors,
      titleAr: 'لا توجد نقاط خلل حادة مرصودة في هذه الفترة',
      titleEn: 'No severe bottlenecks detected in this window',
      evidenceAr: `بناءً على ${visitors} زيارة مؤهلة، المؤشرات ضمن النطاق الطبيعي بدون اختناق حاد.`,
      evidenceEn: `Across ${visitors} eligible visits, tracked metrics show no severe bottleneck.`,
      actionAr: 'واصل مراقبة أكبر نقطة تسرب في تبويب «رحلة العميل» وتكلفة الاكتساب في «الحملات الإعلانية».',
      actionEn: 'Continue monitoring the top drop-off in Customer Journey and CAC in Campaigns.',
    })
  }

  return out
}

export function safeMetricRatio(numerator: number, denominator: number | null | undefined): number | null {
  if (!denominator || denominator <= 0) return null
  return Math.round((numerator / denominator) * 10000) / 100
}

export function safeCostPerUnit(spendPiasters: number | null | undefined, units: number): number | null {
  if (spendPiasters === null || spendPiasters === undefined || spendPiasters <= 0 || units <= 0) return null
  return Math.round(spendPiasters / units) / 100
}

export function safeRoas(revenueEgp: number | null | undefined, spendPiasters: number | null | undefined): number | null {
  if (
    revenueEgp === null ||
    revenueEgp === undefined ||
    spendPiasters === null ||
    spendPiasters === undefined ||
    spendPiasters <= 0
  ) {
    return null
  }
  const spendEgp = spendPiasters / 100
  if (spendEgp <= 0) return null
  return Math.round((revenueEgp / spendEgp) * 100) / 100
}
