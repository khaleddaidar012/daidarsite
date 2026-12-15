import { STORE_PLANS, type StorePlanId } from '../../matjari/lib/subscription-plans'
import { systemManagementPlans } from '@/lib/system-management'
import { BASIC_MONTHLY_PRICE } from '@/lib/hub-basic'

export type PricingModel = 'fixed_monthly' | 'starting_from' | 'custom_quote' | 'free'

export interface MatjariPricingTier {
  id: StorePlanId
  nameAr: string
  nameEn: string
  monthlyEgp: number
  currency: 'EGP'
  activeProductLimit: number
  themeLimit: number
  featured: boolean
  summaryAr: string
  summaryEn: string
  liveFeaturesAr: string[]
  liveFeaturesEn: string[]
  roadmapNoteAr?: string
  roadmapNoteEn?: string
}

export interface CustomSolutionPricing {
  id: string
  titleAr: string
  titleEn: string
  pricingModel: PricingModel
  badgeAr: string
  badgeEn: string
  summaryAr: string
  summaryEn: string
  costDriversAr: string[]
  costDriversEn: string[]
  recurringNoteAr: string
  recurringNoteEn: string
  serviceHref: (locale: 'ar' | 'en') => string
  calculatorHref?: (locale: 'ar' | 'en') => string
  calculatorLabelAr?: string
  calculatorLabelEn?: string
}

export const MATJARI_TRIAL_DAYS = 14
export const MATJARI_ALLOWED_DURATIONS_MONTHS = [1, 3, 6, 12] as const
export const MATJARI_CUSTOM_DOMAIN_SERVICE_MARGIN_EGP = 150
export const DAIDAR_FLOW_MANUAL_MONTHLY_EGP = Math.round(BASIC_MONTHLY_PRICE / 100) // 350 EGP

/**
 * Authoritative Matjari cloud store pricing derived directly from
 * `matjari/lib/subscription-plans.ts` (`STORE_PLANS`) and audited against
 * `docs/MATJARI_PLAN_FEATURE_READINESS.md` so live capabilities are clearly
 * distinguished from roadmap items.
 */
export const MATJARI_PRICING_TIERS: MatjariPricingTier[] = [
  {
    id: 'basic',
    nameAr: `الباقة الأساسية (${STORE_PLANS.basic.nameAr})`,
    nameEn: `${STORE_PLANS.basic.nameEn} Plan`,
    monthlyEgp: STORE_PLANS.basic.monthlyPrice,
    currency: STORE_PLANS.basic.currency,
    activeProductLimit: STORE_PLANS.basic.activeProductLimit,
    themeLimit: STORE_PLANS.basic.themeLimit,
    featured: false,
    summaryAr: 'بداية سريعة وعملية لعرض منتجاتك واستقبال الطلبات مباشرة بدون عمولة على المبيعات.',
    summaryEn: 'Fast, practical launch to showcase products and receive orders with zero sales commission.',
    liveFeaturesAr: [
      `حتى ${STORE_PLANS.basic.activeProductLimit} منتج نشط مع إدارة التصنيفات والأسعار`,
      `${STORE_PLANS.basic.themeLimit} تصميمات (ثيمات) احترافية قابلة للتبديل في أي وقت`,
      'تخصيص اللوجو والألوان ورابط متجر خاص ورمز QR قابل للطباعة',
      'تطبيق PWA قابل للتثبيت على الهاتف والكمبيوتر + ربط واتساب المباشر',
      'إدارة المتجر لصاحب الحساب (بدون مقاعد موظفين إضافيين)',
    ],
    liveFeaturesEn: [
      `Up to ${STORE_PLANS.basic.activeProductLimit} active products with categories and pricing`,
      `${STORE_PLANS.basic.themeLimit} curated storefront themes switchable anytime`,
      'Custom logo, brand colors, dedicated store link, and printable QR code',
      'Installable PWA on mobile & desktop + direct WhatsApp order flow',
      'Store owner access (no additional staff seats)',
    ],
  },
  {
    id: 'silver',
    nameAr: `الباقة الفضية (${STORE_PLANS.silver.nameAr})`,
    nameEn: `${STORE_PLANS.silver.nameEn} Plan`,
    monthlyEgp: STORE_PLANS.silver.monthlyPrice,
    currency: STORE_PLANS.silver.currency,
    activeProductLimit: STORE_PLANS.silver.activeProductLimit,
    themeLimit: STORE_PLANS.silver.themeLimit,
    featured: true,
    summaryAr: 'مصممة للمتاجر النامية التي تحتاج سعة منتجات أكبر وتوسّعًا منظمًا في الكتالوج.',
    summaryEn: 'Built for growing stores needing larger active product capacity and smoother scaling.',
    liveFeaturesAr: [
      `حتى ${STORE_PLANS.silver.activeProductLimit} منتج نشط مُطبّق تلقائيًا على الخادم`,
      `جميع مزايا الباقة الأساسية + ${STORE_PLANS.silver.themeLimit} تصميمات احترافية`,
      'دعم ربط دومينك الخاص بمتجرك عبر دعيدر هب',
      'إحصائيات الزيارات اليومية ومصادر الدخول من لوحة التاجر',
    ],
    liveFeaturesEn: [
      `Up to ${STORE_PLANS.silver.activeProductLimit} active products enforced server-side`,
      `Everything in Basic + all ${STORE_PLANS.silver.themeLimit} curated storefront themes`,
      'Custom domain linking supported via Daidar Hub',
      'Daily visit & device traffic stats inside the merchant dashboard',
    ],
    roadmapNoteAr:
      'مزايا مقعد الموظف الإضافي (1 موظف) واستيراد CSV معرّفة ضمن خطة الباقة الفضية وجارٍ استكمال تفعيلها برمجيًا (تاسكات 163–164).',
    roadmapNoteEn:
      '1 non-owner staff seat and CSV product import are defined for Silver and currently scheduled for rollout (Tasks 163–164).',
  },
  {
    id: 'gold',
    nameAr: `الباقة الذهبية (${STORE_PLANS.gold.nameAr})`,
    nameEn: `${STORE_PLANS.gold.nameEn} Plan`,
    monthlyEgp: STORE_PLANS.gold.monthlyPrice,
    currency: STORE_PLANS.gold.currency,
    activeProductLimit: STORE_PLANS.gold.activeProductLimit,
    themeLimit: STORE_PLANS.gold.themeLimit,
    featured: false,
    summaryAr: 'أعلى سعة منتجات في منصة متجري مع أولوية دعم فني للأنشطة التجارية عالية الحركة.',
    summaryEn: 'Highest active catalog capacity on Matjari with priority support for busy brands.',
    liveFeaturesAr: [
      `حتى ${STORE_PLANS.gold.activeProductLimit} منتج نشط مُطبّق تلقائيًا على الخادم`,
      `جميع مزايا الباقة الفضية + ${STORE_PLANS.gold.themeLimit} تصميمات احترافية`,
      'أولوية في الدعم الفني والمتابعة لحسابات الباقة الذهبية',
      'دعم ربط الدومين الخاص والرابط القصير المخصص لاسم متجرك',
    ],
    liveFeaturesEn: [
      `Up to ${STORE_PLANS.gold.activeProductLimit} active products enforced server-side`,
      `Everything in Silver + all ${STORE_PLANS.gold.themeLimit} curated storefront themes`,
      'Priority technical support for Gold tier stores',
      'Custom domain connection and branded short store link',
    ],
    roadmapNoteAr:
      'مزايا 3 مقاعد للموظفين واستيراد CSV وتقارير المبيعات وتصدير الطلبات معرّفة ضمن الباقة الذهبية وجارٍ استكمال تنفيذها برمجيًا (تاسكات 163–166).',
    roadmapNoteEn:
      'Up to 3 staff seats, CSV import, store sales reports, and CSV order export are scoped to Gold and currently in staged rollout (Tasks 163–166).',
  },
]

export const SYSTEM_MANAGEMENT_TIERS = systemManagementPlans.map((plan) => ({
  hoursPerDay: plan.hours,
  monthlyEgp: plan.price,
  currency: 'EGP' as const,
  windowAr: 'يوميًا بين 6:00 مساءً و12:00 منتصف الليل بتوقيت القاهرة (وقت الصلاة لا يُخصم)',
  windowEn: 'Daily between 6:00 PM and 12:00 AM Cairo time (prayer time is not deducted)',
}))

export const CUSTOM_SOLUTIONS_PRICING: CustomSolutionPricing[] = [
  {
    id: 'websites',
    titleAr: 'المواقع الإلكترونية للشركات والخدمات',
    titleEn: 'Corporate & Service Websites',
    pricingModel: 'custom_quote',
    badgeAr: 'عرض سعر حسب النطاق (دفعة تأسيس)',
    badgeEn: 'Custom Quote (One-time Build)',
    summaryAr:
      'مواقع سريعة متجاوبة (عربي/إنجليزي) بصفحات خدمات ومعرض أعمال ونماذج تواصل وبنية SEO تقنية سليمة.',
    summaryEn:
      'Fast responsive Arabic/English websites with service pages, portfolio, lead forms, and technical SEO.',
    costDriversAr: [
      'عدد الصفحات ونوع المحتوى (تعريفي، بوابة خدمات، لوحة إدارة محتوى)',
      'دعم اللغتين العربية والإنجليزية (RTL / LTR)',
      'التكاملات الخاصة (واتساب، بريد إلكتروني، خرائط، نماذج حجز)',
    ],
    costDriversEn: [
      'Page count and content structure (company profile, portal, CMS)',
      'Bilingual Arabic & English support (RTL / LTR)',
      'Integrations (WhatsApp, email, forms, analytics)',
    ],
    recurringNoteAr:
      'التطوير يُدفع لمرة واحدة حسب العقد، بينما الدومين وأي استضافة مدفوعة تُجدَّد سنويًا بوضوح حسب اختيارك.',
    recurringNoteEn:
      'Development is a one-time scoped fee; domain registration and any paid hosting renew annually per your choice.',
    serviceHref: (locale) => `/${locale}/services/websites`,
    calculatorHref: (locale) => `/${locale}/tools/website-cost-calculator`,
    calculatorLabelAr: 'حاسبة التكلفة التقديرية للمواقع',
    calculatorLabelEn: 'Website Cost Estimator',
  },
  {
    id: 'ecommerce-custom',
    titleAr: 'المتاجر الإلكترونية المخصصة (Custom E-Commerce)',
    titleEn: 'Custom E-Commerce Development',
    pricingModel: 'custom_quote',
    badgeAr: 'عرض سعر حسب النطاق',
    badgeEn: 'Custom Quote',
    summaryAr:
      'برمجة متجر إلكتروني خاص بالكامل عندما يحتاج نشاطك تصميمًا فريدًا، B2B، تسعير جملة، أو ربطًا خاصًا مع شحن وERP.',
    summaryEn:
      'Bespoke online store engineering when your brand needs custom UX, B2B/wholesale rules, or ERP/shipping integrations.',
    costDriversAr: [
      'تصميم واجهة مخصصة للعلامة التجارية ومسار الشراء',
      'تكاملات بوابات الدفع الإلكتروني وشركات الشحن المصرية',
      'الربط مع المخزون أو نظام المحاسبة أو تعدد التجار',
    ],
    costDriversEn: [
      'Bespoke storefront UX and tailored checkout flow',
      'Egyptian payment gateway and shipping courier integrations',
      'Inventory/ERP syncing or multi-vendor capabilities',
    ],
    recurringNoteAr:
      'إذا كنت تريد إطلاقًا سريعًا بتكلفة شهرية ثابتة من 200 ج.م/شهر بدون تأسيس مرتفع، فـ«متجري» هو الخيار الأسرع.',
    recurringNoteEn:
      'If you want a fast launch at a predictable monthly fee from 200 EGP/month, Matjari is the quicker path.',
    serviceHref: (locale) => `/${locale}/services/ecommerce-stores`,
    calculatorHref: (locale) => `/${locale}/tools/ready-vs-custom-cost-comparison-tool`,
    calculatorLabelAr: 'قارن الجاهز مقابل المخصص',
    calculatorLabelEn: 'Compare Ready vs Custom',
  },
  {
    id: 'erp-crm-desktop',
    titleAr: 'أنظمة ERP و CRM وتطبيقات سطح المكتب (Windows)',
    titleEn: 'Custom ERP, CRM & Windows Desktop Systems',
    pricingModel: 'custom_quote',
    badgeAr: 'عرض سعر حسب الوحدات والصلاحيات',
    badgeEn: 'Custom Quote per Modules',
    summaryAr:
      'أنظمة إدارة شركات ومقاولات وأكاديميات وشركات سياحة (ويب سحابي أو تطبيق Windows مستقل يعمل محليًا عند الطلب).',
    summaryEn:
      'Tailored ERP, CRM, academy, contracting, or travel systems delivered as cloud web apps or standalone Windows software.',
    costDriversAr: [
      'عدد الوحدات (مشاريع، موردون، عملاء، فواتير، أقساط، تقارير، تسكين)',
      'عدد الأدوار والصلاحيات والتقارير المخصصة',
      'بيئة التشغيل: سحابي (Cloud) أم سطح مكتب Windows مع تشغيل محلي Offline',
    ],
    costDriversEn: [
      'Required modules (projects, suppliers, CRM, invoices, installments, reporting)',
      'Role-based permissions and custom management reports',
      'Deployment model: Cloud Web vs. Offline-capable Windows Desktop',
    ],
    recurringNoteAr:
      'يُسلَّم النطاق على مراحل متفق عليها؛ ويمكن إضافة باقة صيانة أو خدمة إدارة السيستم اليومية اختياريًا.',
    recurringNoteEn:
      'Delivered in clear agreed milestones, with optional ongoing support or daily system management.',
    serviceHref: (locale) => `/${locale}/services/erp-crm-systems`,
    calculatorHref: (locale) => `/${locale}/tools/custom-system-cost-calculator`,
    calculatorLabelAr: 'حاسبة التكلفة التقديرية للأنظمة',
    calculatorLabelEn: 'Custom System Estimator',
  },
  {
    id: 'booking-systems',
    titleAr: 'أنظمة الحجوزات والرحلات والمواعيد',
    titleEn: 'Online Booking & Reservation Systems',
    pricingModel: 'custom_quote',
    badgeAr: 'عرض سعر حسب النطاق',
    badgeEn: 'Custom Quote',
    summaryAr:
      'منصات حجز برامج سياحة وحج وعمرة ومواعيد عيادات ومراكز مع متابعة المقاعد والإيصالات ولوحة إدارة.',
    summaryEn:
      'Booking platforms for travel agencies, Hajj & Umrah programs, clinics, and service centers with seat/slot control.',
    costDriversAr: [
      'قواعد المقاعد والمواعيد والحجز المؤقت ومنع التضارب',
      'حسابات العملاء ومتابعة الحالة ورفع إيصالات الدفع',
      'التكامل مع الدفع الإلكتروني أو التنبيهات حسب الحاجة',
    ],
    costDriversEn: [
      'Seat/slot availability, temporary holds, and conflict prevention',
      'Customer accounts, status tracking, and payment receipt review',
      'Optional online payment gateway or notification integrations',
    ],
    recurringNoteAr:
      'تكلفة التأسيس تُحدَّد بعد دراسة مسار الحجز الخاص بنشاطك دون أرقام مفترضة.',
    recurringNoteEn:
      'Build cost is scoped after reviewing your exact reservation workflow—never guessed.',
    serviceHref: (locale) => `/${locale}/services/booking-systems`,
    calculatorHref: (locale) => `/${locale}/tools/software-needs-assessment-tool`,
    calculatorLabelAr: 'أداة تحديد الاحتياج البرمجي',
    calculatorLabelEn: 'Software Needs Assessment',
  },
]

export const PRICING_FAQS = [
  {
    qAr: 'هل أسعار باقات منصة متجري المعروضة هنا مطابقة لصفحة الاشتراك داخل دعيدر هب؟',
    aAr: 'نعم، هذه الصفحة وبيانات Schema وحاسبة تكلفة المتجر تقرأ جميعها من نفس تعريف الباقات المركزي في متجري: الأساسي 200 ج.م/شهر، الفضي 350 ج.م/شهر، والذهبي 550 ج.م/شهر بدون عمولة على مبيعاتك.',
    qEn: 'Do the Matjari prices shown here match the checkout inside Daidar Hub?',
    aEn: 'Yes. This page, structured data, and the store cost calculator all read directly from Matjari’s central plan catalog: Basic 200 EGP/mo, Silver 350 EGP/mo, and Gold 550 EGP/mo with zero sales commission.',
  },
  {
    qAr: 'كيف تعمل التجربة المجانية لمدة 14 يومًا في متجري؟',
    aAr: 'عند إنشاء متجر جديد داخل دعيدر هب، تحصل تلقائيًا على فترة تجربة لمدة 14 يومًا لتجربة لوحة التحكم ورفع منتجاتك واختيار الثيم. ولا يُفرض أي خصم تلقائي؛ بعد انتهاء التجربة تختار الباقة المناسبة لك بنفسك.',
    qEn: 'How does the 14-day free trial work on Matjari?',
    aEn: 'When you create a new store inside Daidar Hub, a 14-day trial activates automatically so you can test the dashboard, products, and themes. There is no forced auto-charge; you explicitly choose a paid plan when ready.',
  },
  {
    qAr: 'هل تشمل باقات متجري الدومين الخاص (مثل .com)؟',
    aAr: 'كل متجر يحصل مجانًا على رابط مخصص على منصة دعيدر ورمز QR. أما شراء دومين خاص مثل .com فيُحتسب حسب التكلفة الفعلية للدومين مع هامش خدمة ربط ثابت 150 ج.م، وإذا كنت تمتلك دومينًا بالفعل يمكنك طلب ربطه مباشرة.',
    qEn: 'Is a custom domain (.com) included in Matjari plans?',
    aEn: 'Every store includes a dedicated Daidar link and QR code at no extra cost. Purchasing a new custom domain is quoted at actual registrar cost plus a fixed 150 EGP setup margin, or you can connect a domain you already own.',
  },
  {
    qAr: 'لماذا تُسعَّر المواقع والأنظمة المخصصة بعرض سعر وليس برقم ثابت؟',
    aAr: 'لأن تكلفة المشروع المخصص تتغير فعليًا حسب عدد الشاشات واللغات والصلاحيات والتكاملات (مثل الدفع أو الشحن أو تطبيق Windows محلي). نوفر حاسبات مجانية لإعطائك نطاقًا تقديريًا مبدئيًا، ثم نقدم عرض سعر كتابيًا واضحًا قبل البدء.',
    qEn: 'Why are custom websites and ERP systems priced via custom quote?',
    aEn: 'Custom software cost depends directly on screens, languages, roles, and integrations (payments, shipping, or offline Windows builds). Our free calculators give an indicative range first, followed by a clear written quote before work begins.',
  },
  {
    qAr: 'ماذا عن الاشتراكات القديمة في متجري أو دعيدر هب؟',
    aAr: 'تحديثات باقات الأسعار لا تغيّر أو تلغي مدة أو شروط أي اشتراك قائم بالفعل؛ يحتفظ كل عميل بشروط اشتراكه المسجّل حتى انتهاء مدته.',
    qEn: 'Are existing Matjari or Daidar Hub subscriptions affected by plan updates?',
    aEn: 'No. Existing paid subscriptions retain their recorded dates, price, and entitlements without retroactive changes.',
  },
] as const
