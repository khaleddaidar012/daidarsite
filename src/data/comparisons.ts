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
