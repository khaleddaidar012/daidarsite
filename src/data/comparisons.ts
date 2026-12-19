import { STORE_PLANS } from '../../matjari/lib/subscription-plans'
import { MATJARI_TRIAL_DAYS } from '@/data/pricing'

export const COMPARISON_REVIEW_DATE = '2026-12-15'

export interface ComparisonOption {
  id: string
  nameAr: string
  nameEn: string
  pricingModelAr: string
  pricingModelEn: string
  commissionAr: string
  commissionEn: string
  launchSpeedAr: string
  launchSpeedEn: string
  bestForAr: string
  bestForEn: string
  tradeoffsAr: string
  tradeoffsEn: string
  sourceNoteAr: string
  sourceNoteEn: string
}

export const ECOMMERCE_COMPARISON_OPTIONS: ComparisonOption[] = [
  {
    id: 'matjari',
    nameAr: 'منصة متجري (Matjari من دعيدر)',
    nameEn: 'Matjari (by Daidar Solutions)',
    pricingModelAr: `اشتراك شهري ثابت بالجنيه المصري: ${STORE_PLANS.basic.monthlyPrice} / ${STORE_PLANS.silver.monthlyPrice} / ${STORE_PLANS.gold.monthlyPrice} ج.م/شهر (تجربة ${MATJARI_TRIAL_DAYS} يومًا)`,
    pricingModelEn: `Fixed EGP monthly plans: ${STORE_PLANS.basic.monthlyPrice} / ${STORE_PLANS.silver.monthlyPrice} / ${STORE_PLANS.gold.monthlyPrice} EGP/mo (${MATJARI_TRIAL_DAYS}-day trial)`,
    commissionAr: '0% عمولة على المبيعات',
    commissionEn: '0% sales commission',
    launchSpeedAr: 'خلال دقائق — 5 ثيمات جاهزة + PWA + QR',
    launchSpeedEn: 'Minutes — 5 curated themes + PWA + QR',
    bestForAr: 'المحلات والبراندات المصرية التي تريد إطلاقًا سريعًا وتكلفة واضحة بالجنيه المصري (حتى 100 / 300 / 500 منتج نشط).',
    bestForEn: 'Egyptian shops and brands wanting fast launch and predictable EGP pricing (up to 100 / 300 / 500 active products).',
    tradeoffsAr: 'تطبيق ويب سحابي (PWA) وليس تطبيقًا على Google Play؛ بعض مزايا Silver/Gold المتقدمة (مقاعد الموظفين/CSV/التقارير) قيد الاستكمال المجدول.',
    tradeoffsEn: 'Cloud PWA rather than a native Google Play app; selected Silver/Gold team & CSV features are still in scheduled rollout.',
    sourceNoteAr: 'المصدر: الكتالوج المركزي المعتمد داخل دعيدر هب (تم التحقق منه في الكود).',
    sourceNoteEn: 'Source: Verified live Daidar Hub central plan catalog.',
  },
  {
    id: 'global-saas',
    nameAr: 'منصات SaaS العالمية (مثل Shopify)',
    nameEn: 'Global SaaS Platforms (e.g., Shopify)',
    pricingModelAr: 'اشتراك شهري بالدولار الأمريكي + رسوم تطبيقات إضافية مدفوعة (تتغير حسب خططهم المعلنة)',
    pricingModelEn: 'USD monthly subscription + paid third-party app fees (per vendor’s current published plans)',
    commissionAr: 'رسوم بوابات/معاملات إضافية حسب بوابة الدفع والباقة',
    commissionEn: 'Additional payment/transaction fees depending on gateway and tier',
    launchSpeedAr: 'سريع مع متجر تطبيقات عالمي ضخم',
    launchSpeedEn: 'Fast with a massive global app marketplace',
    bestForAr: 'المتاجر التي تبيع دوليًا بالدولار وتحتاج إضافات تسويق عالمية متعددة وميزانية تشغيل شهرية بالدولار.',
    bestForEn: 'International cross-border stores earning in USD and relying on global app ecosystems.',
    tradeoffsAr: 'التكلفة الشهرية تتأثر بسعر الصرف وتراكم اشتراكات التطبيقات، كما أن دعم RTL العربي الدقيق وتجربة الدفع/الواتساب المحلية يتطلبان إعدادًا إضافيًا.',
    tradeoffsEn: 'USD billing fluctuates with FX rates, paid app fees stack up quickly, and tailored Egyptian Arabic/WhatsApp UX often needs extra setup.',
    sourceNoteAr: 'المصدر: المعايير العامة المعلنة في وثائق المنصات العالمية (تُراجع أسعارها الحالية مباشرة على مواقعها الرسمية).',
    sourceNoteEn: 'Source: Publicly published vendor documentation (always verify live USD pricing on vendor sites).',
  },
  {
    id: 'self-hosted-oss',
    nameAr: 'متاجر مفتوحة المصدر مستضافة ذاتيًا (مثل WooCommerce)',
    nameEn: 'Self-Hosted Open Source (e.g., WooCommerce)',
    pricingModelAr: 'الإضافة الأساسية مجانية، لكنك تدفع سنويًا للاستضافة والدومين وأي قوالب أو إضافات مدفوعة + صيانة تقنية',
    pricingModelEn: 'Core plugin is free, but you pay for hosting, domain, premium plugins/themes, and technical upkeep',
    commissionAr: '0% عمولة للمنصة (رسوم بوابة الدفع فقط إن وُجدت)',
    commissionEn: '0% platform commission (payment gateway fees only)',
    launchSpeedAr: 'متوسط (يحتاج إعداد استضافة وأمان وتحديثات)',
    launchSpeedEn: 'Moderate (requires hosting, security & plugin setup)',
    bestForAr: 'الأنشطة التي تملك فريقًا أو مطورًا متفرغًا للصيانة والتحديثات وتحتاج إضافات WordPress معينة.',
    bestForEn: 'Teams with dedicated technical support needing specific WordPress ecosystem plugins.',
    tradeoffsAr: 'مسؤولية الأمان والنسخ الاحتياطي وتعارض الإضافات وبطء الأداء على الاستضافات الرخيصة تقع بالكامل على صاحب المتجر.',
    tradeoffsEn: 'Security patching, backups, plugin conflicts, and speed optimization become the store owner’s responsibility.',
    sourceNoteAr: 'المصدر: طبيعة تشغيل WordPress/WooCommerce المفتوحة المصدر المعلنة رسميًا.',
    sourceNoteEn: 'Source: Standard self-hosted WordPress/WooCommerce operating model.',
  },
  {
    id: 'custom-daidar',
    nameAr: 'متجر إلكتروني مخصص بالكامل (تطوير خاص من دعيدر)',
    nameEn: 'Custom E-Commerce Build (by Daidar Solutions)',
    pricingModelAr: 'دفعة تأسيس وتطوير حسب النطاق (عرض سعر كتابي) + تجديد سنوي للاستضافة والدومين عند الطلب',
    pricingModelEn: 'Scoped one-time development fee (written quote) + optional annual hosting/domain renewal',
    commissionAr: '0% عمولة على المبيعات',
    commissionEn: '0% sales commission',
    launchSpeedAr: 'أطول (تأسيس على مراحل من التصميم للاختبار)',
    launchSpeedEn: 'Longer (milestone-based design, build & QA)',
    bestForAr: 'الشركات والبراندات الكبرى التي تحتاج تصميمًا فريدًا أو بوابة جملة B2B أو ربطًا مباشرًا مع ERP وشركات الشحن.',
    bestForEn: 'Scaling brands & B2B operations needing bespoke UX, wholesale tiers, or direct ERP/courier integrations.',
    tradeoffsAr: 'تكلفة بداية أعلى ووقت إطلاق أطول مقارنة بـ«متجري» — لذا لا نرشحه للمحل الذي يريد اختبار السوق بسرعة بميزانية صغيرة.',
    tradeoffsEn: 'Higher upfront investment and longer delivery timeline than Matjari—not ideal for a quick low-budget market test.',
    sourceNoteAr: 'المصدر: نموذج عمل التطوير المخصص المعتمد في دعيدر (/pricing).',
    sourceNoteEn: 'Source: Daidar Solutions custom delivery scope (/pricing).',
  },
]

export interface CompetitorComparisonPage {
  slug: 'matjari-vs-easyorders' | 'matjari-vs-salla-egypt' | 'matjari-vs-shopify-egypt'
  competitorNameAr: string
  competitorNameEn: string
  reviewedAt: string
  seoTitleAr: string
  seoTitleEn: string
  seoDescAr: string
  seoDescEn: string
  h1Ar: string
  h1En: string
  directAnswerAr: string
  directAnswerEn: string
  rows: Array<{
    criterionAr: string
    criterionEn: string
    matjariAr: string
    matjariEn: string
    competitorAr: string
    competitorEn: string
  }>
  chooseMatjariAr: string[]
  chooseMatjariEn: string[]
  chooseCompetitorAr: string[]
  chooseCompetitorEn: string[]
  faqs: Array<{ qAr: string; aAr: string; qEn: string; aEn: string }>
}

export const COMPETITOR_COMPARISONS: CompetitorComparisonPage[] = [
  {
    slug: 'matjari-vs-easyorders',
    competitorNameAr: 'EasyOrders',
    competitorNameEn: 'EasyOrders',
    reviewedAt: '2026-12-19',
    seoTitleAr: 'بديل EasyOrders في مصر 2026 — مقارنة متجري مقابل EasyOrders',
    seoTitleEn: 'EasyOrders Alternative in Egypt 2026 — Matjari vs EasyOrders',
    seoDescAr: 'مقارنة عملية وشفافة بين متجري من دعيدر وEasyOrders للتاجر المصري: الاشتراك الثابت بالجنيه (200 ج.م، 0% عمولة) مقابل نظام الدفع بالطلب أو الاشتراك الدولاري.',
    seoDescEn: 'Transparent comparison between Matjari by Daidar and EasyOrders for Egypt: flat EGP plans (200 EGP/mo, 0% commission) vs per-order or USD tiers.',
    h1Ar: 'متجري من دعيدر مقابل EasyOrders: أي منصة أنسب للتاجر في مصر؟',
    h1En: 'Matjari vs EasyOrders: Which Store Platform Fits Egyptian Merchants Best?',
    directAnswerAr: 'إذا كنت تبحث عن بديل EasyOrders في مصر باشتراك شهري ثابت ومنخفض بالجنيه المصري (200 / 350 / 550 ج.م) و0% عمولة على الطلبات مع تجربة مجانية 14 يومًا وفريق هندسي مصري متاح للتخصيص المستقبلي، فإن منصة متجري من دعيدر توفر لك تكلفة ثابتة واضحة. بينما يناسب EasyOrders أكثر من يفضلون نموذج الدفع لكل طلب في بداية اختبار صفحات الهبوط الفردية (يُرجى دائمًا مراجعة أسعار EasyOrders الحالية على موقعهم الرسمي).',
    directAnswerEn: 'If you want an EasyOrders alternative in Egypt with predictable low EGP monthly pricing (200 / 350 / 550 EGP), 0% per-order commission, a 14-day free trial, and local engineering support for future custom scaling, Matjari is built for you. EasyOrders fits pay-per-order single-product landing funnels (always verify live pricing on their official website).',
    rows: [
      {
        criterionAr: 'نموذج التسعير والعملة',
        criterionEn: 'Pricing Model & Currency',
        matjariAr: 'اشتراك شهري ثابت بالجنيه المصري: 200 / 350 / 550 ج.م + 14 يومًا مجانًا بدون دفع مقدم',
        matjariEn: 'Fixed EGP monthly plans: 200 / 350 / 550 EGP + 14-day free trial (no upfront card)',
        competitorAr: 'نموذج الدفع لكل طلب أو باقة احترافية شهرية (راجع الأسعار المحدثة على موقعهم الرسمي)',
        competitorEn: 'Pay-per-order credits or monthly pro tier (check live official pricing)',
      },
      {
        criterionAr: 'العمولة على المبيعات / الطلبات',
        criterionEn: 'Commission per Order',
        matjariAr: '0% عمولة على جميع الطلبات والمبيعات',
        matjariEn: '0% commission on all orders and sales',
        competitorAr: 'رسوم لكل طلب في خطة Pay-as-you-go، وبدون عمولة في الباقة الشهرية العليا',
        competitorEn: 'Per-order fee on pay-as-you-go; zero fee on higher monthly tier',
      },
      {
        criterionAr: 'التركيز الأساسي للمنصة',
        criterionEn: 'Primary Focus',
        matjariAr: 'متاجر إلكترونية متكاملة للمحلات والبراندات (5 ثيمات + رابط مختصر + QR + PWA) + أدوات مجانية',
        matjariEn: 'Full brand storefronts (5 themes + short link + QR + PWA) + 23 free business tools',
        competitorAr: 'صفحات الهبوط السريعة لإعلانات الدفع عند الاستلام (COD) ومميزات منع الطلبات الوهمية',
        competitorEn: 'Fast COD landing funnels and ad-driven single-product checkout',
      },
      {
        criterionAr: 'مسار التخصيص البرمجي (Custom / ERP)',
        criterionEn: 'Custom Engineering Path',
        matjariAr: 'فريق دعيدر الهندسي متاح لتطوير متجر مخصص أو ربط ERP/CRM عند التوسع',
        matjariEn: 'Direct Daidar engineering team available for custom stores or ERP/CRM scaling',
        competitorAr: 'منصة SaaS قياسية عبر الإضافات والـ API/Webhooks',
        competitorEn: 'Standard SaaS workflow via integrations and API/Webhooks',
      },
    ],
    chooseMatjariAr: [
      'تريد اشتراكًا ثابتًا واقتصاديًا بالجنيه المصري (يبدأ من 200 ج.م) بدون رسوم على كل طلب.',
      'لديك محل أو براند بعدة أقسام ومنتجات وتحتاج متجرًا أنيقًا بـ 5 ثيمات ورابط QR وتثبيت PWA.',
      'تريد إمكانية الانتقال مستقبلًا إلى متجر مخصص أو نظام إدارة أعمال مع نفس الشركة المصرية.',
    ],
    chooseMatjariEn: [
      'You want flat, predictable EGP pricing (from 200 EGP/month) with 0% order fees.',
      'You sell a multi-category retail catalog and need 5 clean themes, QR codes, and PWA installability.',
      'You value having a local Egyptian software team ready when you outgrow templates.',
    ],
    chooseCompetitorAr: [
      'تعمل فقط بنظام منتج واحد (Single-product COD Funnel) وتفضل الدفع بالطلب بدون التزام شهري.',
      'تعتمد على أدواتهم المدمجة المخصصة لصفحات هبوط الدروبشيبنج السريعة.',
    ],
    chooseCompetitorEn: [
      'You run single-product COD ad funnels exclusively and prefer pay-per-order credits.',
      'You specifically rely on their built-in COD funnel upsell/downsell workflow.',
    ],
    faqs: [
      {
        qAr: 'هل تكلفة متجري أوفر من الدفع لكل طلب؟',
        aAr: 'بمجرد استقبال مبيعات شهرية منتظمة، يوفر الاشتراك الشهري الثابت (200 ج.م في متجري بـ 0% عمولة) تكلفة أقل واستقرارًا أكبر مقارنة بدفع رسوم متراكمة على كل طلب.',
        qEn: 'Is Matjari cheaper than pay-per-order models?',
        aEn: 'Once you receive steady monthly orders, a flat 200 EGP/month plan with 0% commission is more predictable and cost-effective than per-order charges.',
      },
    ],
  },
  {
    slug: 'matjari-vs-salla-egypt',
    competitorNameAr: 'سلة (Salla)',
    competitorNameEn: 'Salla',
    reviewedAt: '2026-12-19',
    seoTitleAr: 'بديل سلة في مصر 2026 — مقارنة متجري مقابل Salla بالجنيه المصري',
    seoTitleEn: 'Salla Alternative in Egypt 2026 — Matjari vs Salla in EGP',
    seoDescAr: 'هل سلة مناسبة للتاجر المصري أم متجري أوفر؟ مقارنة شفافة بين متجري (200 ج.م شهريًا) وسلة من حيث العملة، التوطين المصري، والأدوات المجانية.',
    seoDescEn: 'Objective comparison between Matjari (200 EGP/month) and Salla for Egyptian merchants covering currency, local workflows, and free business tools.',
    h1Ar: 'بديل سلة في مصر: مقارنة متجري من دعيدر مقابل منصة سلة (Salla)',
    h1En: 'Salla Alternative in Egypt: Matjari vs Salla Compared Objectively',
    directAnswerAr: 'منصة سلة ممتازة جدًا للتجار داخل السعودية والخليج بفضل ربطها العميق مع مدى وتمارا وتابي وزاتكا والتسعير بالريال السعودي. أما إذا كان مشروعك وعملاؤك داخل مصر وتبحث عن بديل سلة بالجنيه المصري بتكلفة اقتصادية تبدأ من 200 ج.م شهريًا و0% عمولة وتجربة 14 يومًا مجانًا + 23 أداة مجانية للتاجر المصري، فإن منصة متجري من دعيدر مصممة خصيصًا لواقع السوق المصري.',
    directAnswerEn: 'Salla excels inside Saudi Arabia and the GCC with SAR billing and local Saudi integrations (Mada, Tabby, Tamara, ZATCA). For merchants operating inside Egypt who want EGP pricing from 200 EGP/month, 0% commission, a 14-day free trial, and 23 free Egyptian merchant tools, Matjari is tailored specifically for Egypt.',
    rows: [
      {
        criterionAr: 'السوق المستهدف والعملة',
        criterionEn: 'Primary Market & Currency',
        matjariAr: 'مصر أولًا — تسعير واضح بالجنيه المصري (200 / 350 / 550 ج.م/شهر)',
        matjariEn: 'Egypt-first — transparent EGP billing (200 / 350 / 550 EGP/month)',
        competitorAr: 'السعودية والخليج بالأساس — الباقات المدفوعة مسعّرة بالريال السعودي (راجع موقعهم الرسمي)',
        competitorEn: 'Saudi Arabia & GCC primary focus — paid tiers billed in SAR (verify on salla.sa)',
      },
      {
        criterionAr: 'العمولة على المبيعات',
        criterionEn: 'Sales Commission',
        matjariAr: '0% عمولة على المبيعات في كل الباقات',
        matjariEn: '0% commission across all plans',
        competitorAr: '0% عمولة منصة في الباقات المدفوعة (مع رسوم بوابات الدفع)',
        competitorEn: '0% platform commission on paid tiers (payment gateway fees apply)',
      },
      {
        criterionAr: 'الأدوات المجانية المساعدة للتاجر',
        criterionEn: 'Free Merchant Tools',
        matjariAr: '23 أداة وحاسبة مجانية بدون تسجيل مصممة بالسوق والجنيه المصري (أرباح، مصروفات، فواتير، كتالوج، QR)',
        matjariEn: '23 free no-signup tools tailored for Egypt in EGP (profit, budget, invoices, catalog, QR)',
        competitorAr: 'حزمة أدوات وحاسبات مجانية قوية موجهة أساسًا للسوق السعودي والخليجي',
        competitorEn: 'Strong suite of free calculators primarily tailored to KSA/GCC merchants',
      },
      {
        criterionAr: 'الدعم الفني والتطوير المخصص في مصر',
        criterionEn: 'Local Support & Custom Builds',
        matjariAr: 'فريق مصري مباشر (واتساب وإدارة) مع إمكانية التطوير المخصص والـ ERP',
        matjariEn: 'Direct Egyptian engineering & support team with custom ERP/store upgrades',
        competitorAr: 'منظومة تطبيقات وقوالب ضخمة مناسبة للتشغيل داخل الخليج',
        competitorEn: 'Large app & theme marketplace optimized for GCC operations',
      },
    ],
    chooseMatjariAr: [
      'مبيعاتك الأساسية داخل مصر وتفضل الدفع بالجنيه المصري بدل الريال السعودي.',
      'تريد بداية اقتصادية بـ 200 ج.م شهريًا بعد 14 يومًا مجانًا بدون دفع مقدم.',
      'تريد شريكًا تقنيًا مصريًا يمكنك الرجوع له لخدمات المواقع أو الأنظمة المخصصة لاحقًا.',
    ],
    chooseMatjariEn: [
      'Your primary buyers are in Egypt and you prefer EGP over SAR billing.',
      'You want an affordable 200 EGP/month plan after a 14-day free trial with no card upfront.',
      'You want a local Egyptian partner who can also deliver custom systems when needed.',
    ],
    chooseCompetitorAr: [
      'متجرك مسجل في السعودية وتحتاج تكاملات مدى وتابي وتمارا والفوترة الإلكترونية السعودية (ZATCA).',
      'تستهدف السوق الخليجي بالأساس وتعتمد على سوق تطبيقات سلة الخليجي.',
    ],
    chooseCompetitorEn: [
      'Your business is registered in Saudi Arabia and requires Mada, Tabby, Tamara, and ZATCA.',
      'Your core market is the GCC and you rely on Salla’s Saudi app ecosystem.',
    ],
    faqs: [
      {
        qAr: 'هل أحتاج سجلًا تجاريًا سعوديًا أو بطاقة دولية للاشتراك في متجري؟',
        aAr: 'لا إطلاقًا؛ متجري موجه للسوق المصري بالكامل وتدفع بالجنيه المصري بسهولة بعد تجربة 14 يومًا مجانًا.',
        qEn: 'Do I need a Saudi CR or international card to subscribe to Matjari?',
        aEn: 'Not at all — Matjari is built for Egypt with local EGP billing after a 14-day free trial.',
      },
    ],
  },
  {
    slug: 'matjari-vs-shopify-egypt',
    competitorNameAr: 'Shopify',
    competitorNameEn: 'Shopify',
    reviewedAt: '2026-12-19',
    seoTitleAr: 'بديل Shopify في مصر 2026 — مقارنة متجري مقابل شوبيفاي بالجنيه المصري',
    seoTitleEn: 'Shopify Alternative in Egypt 2026 — Matjari vs Shopify in EGP',
    seoDescAr: 'مقارنة شاملة بين متجري وShopify في مصر: التكلفة بالجنيه مقابل الدولار وتطبيقات شوبيفاي المدفوعة، دعم العربية RTL، وسرعة الإطلاق.',
    seoDescEn: 'Balanced comparison between Matjari and Shopify for Egypt: predictable EGP plans vs USD subscriptions and paid apps, Arabic RTL readiness, and setup speed.',
    h1Ar: 'بديل Shopify في مصر: متى تختار متجري ومتى تختار شوبيفاي؟',
    h1En: 'Shopify Alternative in Egypt: Matjari vs Shopify Compared',
    directAnswerAr: 'Shopify منصة عالمية ممتازة للمتاجر التي تبيع دوليًا بالدولار وتمتلك ميزانية شهرية للاشتراك الدولاري والإضافات المدفوعة. أما للتاجر داخل مصر الذي يبيع بالجنيه المصري، فإن منصة متجري من دعيدر توفر بديلًا عمليًا وأوفر بكثير: اشتراك شهري ثابت بالجنيه يبدأ من 200 ج.م، 0% عمولة، واجهة عربية RTL أصيلة، تجربة 14 يومًا مجانًا بدون كارت بنكي، وبدون الحاجة لشراء عشرات التطبيقات الإضافية.',
    directAnswerEn: 'Shopify is great for global cross-border brands earning in USD with budget for USD plans and paid apps. For Egypt-focused merchants earning in EGP, Matjari provides a far more practical alternative: flat EGP pricing from 200 EGP/month, 0% commission, native Arabic RTL UX, and a 14-day no-card free trial.',
    rows: [
      {
        criterionAr: 'التكلفة الشهرية وسعر الصرف',
        criterionEn: 'Monthly Cost & FX Exposure',
        matjariAr: 'ثابتة بالجنيه المصري (200 / 350 / 550 ج.م) — لا تتأثر بتقلبات الدولار',
        matjariEn: 'Fixed in EGP (200 / 350 / 550 EGP) — zero USD exchange-rate exposure',
        competitorAr: 'اشتراك شهري بالدولار + رسوم تطبيقات إضافية بالدولار (راجع shopify.com)',
        competitorEn: 'USD monthly subscription + recurring USD app fees (check shopify.com)',
      },
      {
        criterionAr: 'الحاجة لبطاقة دولية للتجربة',
        criterionEn: 'International Card for Trial',
        matjariAr: 'تجربة 14 يومًا مجانًا بدون كارت بنكي وبدون خصم تلقائي',
        matjariEn: '14-day free trial with zero card required and no auto-charge',
        competitorAr: 'يتطلب بطاقة دولية مقبولة عالميًا لاستمرار التشغيل وشراء القوالب/التطبيقات',
        competitorEn: 'Requires internationally accepted card for plans, themes, and apps',
      },
      {
        criterionAr: 'دعم اللغة العربية وتجربة RTL',
        criterionEn: 'Arabic RTL Readiness',
        matjariAr: 'مصمم بالعربي والإنجليزي أصليًا (RTL كامل في المتجر ولوحة التحكم)',
        matjariEn: 'Built natively for Arabic RTL & English across storefront and dashboard',
        competitorAr: 'تحتاج اختيار قوالب متوافقة مع RTL وأحيانًا تعديلات CSS أو تطبيقات ترجمة',
        competitorEn: 'Often requires RTL-specific themes or translation apps for polished Arabic UX',
      },
      {
        criterionAr: 'الأنسب لمن؟',
        criterionEn: 'Best Fit',
        matjariAr: 'المحلات والبراندات والمشروعات المصرية الساعية لإطلاق سريع وتكلفة اقتصادية واضحة',
        matjariEn: 'Egyptian retail shops, local brands, and startups needing fast launch & low EGP cost',
        competitorAr: 'البراندات المصدرة لأوروبا وأمريكا التي تبيع بالدولار وتحتاج آلاف التطبيقات العالمية',
        competitorEn: 'Cross-border international brands selling in USD/EUR needing global app ecosystems',
      },
    ],
    chooseMatjariAr: [
      'عملاؤك داخل مصر وتبيع بالجنيه المصري وتريد حماية أرباحك من تكاليف الدولار.',
      'تريد متجرًا عربيًا/إنجليزيًا جاهزًا في دقائق بدون الحاجة لبطاقة دولية أو تطبيقات مدفوعة.',
      'تحتاج تجربة مجانية حقيقية لمدة 14 يومًا بدون دفع مقدم أو خصم تلقائي.',
    ],
    chooseMatjariEn: [
      'Your sales are in Egypt (EGP) and you want to avoid recurring USD fees.',
      'You want native Arabic RTL & English out of the box without stacking paid apps.',
      'You want a genuine 14-day free trial with no credit card or surprise billing.',
    ],
    chooseCompetitorAr: [
      'تبيع بالأساس لعملاء في أمريكا أو أوروبا بالدولار واليورو وتستخدم Stripe أو Shopify Payments.',
      'تعتمد على تطبيقات متخصصة جدًا موجودة حصريًا في Shopify App Store.',
    ],
    chooseCompetitorEn: [
      'You sell primarily to US/EU shoppers in USD/EUR using Stripe/Shopify Payments.',
      'Your operations depend on niche integrations exclusive to the Shopify App Store.',
    ],
    faqs: [
      {
        qAr: 'هل أحتاج تطبيقات مدفوعة إضافية في متجري للحصول على رابط مختصر أو QR أو PWA؟',
        aAr: 'لا، الرابط المختصر وQR Code وتثبيت المتجر كتطبيق PWA والـ 5 تصميمات كلها مدمجة تلقائيًا ضمن باقة متجري بدون رسوم إضافية.',
        qEn: 'Do I need paid add-ons in Matjari for QR codes, short links, or PWA?',
        aEn: 'No — short links, QR codes, PWA installation, and all 5 themes are built in with zero extra app fees.',
      },
    ],
  },
]

export function getCompetitorComparisonBySlug(slug: string): CompetitorComparisonPage | undefined {
  return COMPETITOR_COMPARISONS.find((item) => item.slug === slug)
}

export const COMPARE_FAQS = [
  {
    qAr: 'ما هو أفضل بديل اقتصادي لـ Shopify للتاجر داخل مصر؟',
    aAr: 'إذا كان أغلب عملائك في مصر وتبيع بالجنيه المصري وتريد إطلاقًا سريعًا بدون اشتراكات دولارية متراكمة، فإن منصة متجري تبدأ من 200 ج.م/شهر مع تجربة 14 يومًا و0% عمولة. أما إذا كان نشاطك يستهدف البيع الدولي بالدولار ويعتمد على تطبيقات Shopify العالمية، فقد يظل Shopify أنسب لك.',
    qEn: 'What is a practical EGP alternative to Shopify for Egypt-focused merchants?',
    aEn: 'If your customers are in Egypt and you want predictable EGP pricing without stacking USD app fees, Matjari starts at 200 EGP/month with a 14-day trial and 0% commission. For cross-border USD retail reliant on global Shopify apps, Shopify may still fit better.',
  },
  {
    qAr: 'متى أترك شيت Excel وأنتقل لنظام مخصص أو متجر إلكتروني؟',
    aAr: 'يبقى Excel ممتازًا في البداية (ونوفّر لك نماذج Excel مجانية للمخزون والمبيعات والمصروفات). لكن بمجرد تكرار الأخطاء بين أكثر من موظف أو ضياع طلبات الرسائل أو الحاجة لعرض كتالوج محدث للعملاء 24/7، يصبح الانتقال لمتجر سحابي أو نظام مخصص أوفر وقتًا ومالًا.',
    qEn: 'When should a business move from Excel to a store or custom system?',
    aEn: 'Excel works well early on (we even provide free Excel templates). Once multi-staff edits cause errors, chat orders slip through, or buyers need an always-updated catalog, moving to a storefront or custom system pays off quickly.',
  },
  {
    qAr: 'هل أستطيع البدء بـ متجري اليوم ثم الانتقال لاحقًا لمتجر مخصص؟',
    aAr: 'نعم، كثير من البراندات تبدأ على متجري لاختبار المنتجات والإعلانات بتكلفة منخفضة، وعندما تكبر وتحتاج تكاملات ERP أو B2B خاصة ننتقل معها بسلاسة لتطوير مخصص مع الحفاظ على ملكية بياناتها.',
    qEn: 'Can I start on Matjari today and upgrade to a custom build later?',
    aEn: 'Yes. Many brands validate products and ads on Matjari first, then transition cleanly to a custom build when they require B2B pricing or ERP integration—keeping full ownership of their data.',
  },
] as const
