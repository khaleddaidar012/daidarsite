import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Clock,
  Info,
  Layers,
  ShieldCheck,
  Sparkles,
  Store,
} from 'lucide-react'
import type { Locale } from '@/types'
import {
  CUSTOM_SOLUTIONS_PRICING,
  DAIDAR_FLOW_MANUAL_MONTHLY_EGP,
  MATJARI_ALLOWED_DURATIONS_MONTHS,
  MATJARI_CUSTOM_DOMAIN_SERVICE_MARGIN_EGP,
  MATJARI_PRICING_TIERS,
  MATJARI_TRIAL_DAYS,
  PRICING_FAQS,
  SYSTEM_MANAGEMENT_TIERS,
} from '@/data/pricing'
import {
  buildAlternates,
  buildFaqJsonLd,
  buildMatjariSoftwareJsonLd,
  buildPricingCatalogJsonLd,
} from '@/lib/seo'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { AeoAnswerBlock } from '@/components/seo/AeoAnswerBlock'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'

  return {
    title: isAr
      ? 'الأسعار الرسمية في مصر (جنيه مصري) — متجري والمواقع والأنظمة'
      : 'Official Egypt Pricing (EGP) — Matjari & Custom Builds',
    description: isAr
      ? 'الأسعار الرسمية المعتمدة في مصر بالجنيه المصري: باقات متجري من 200 ج.م/شهر بتجربة 14 يومًا، إدارة السيستم من 800 ج.م/شهر، والمواقع والأنظمة حسب النطاق.'
      : 'Authoritative Egypt pricing in EGP: Matjari stores from 200 EGP/mo with a 14-day trial, daily system management from 800 EGP/mo, and custom quotes.',
    alternates: buildAlternates(locale, '/pricing'),
  }
}

export default async function PricingPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const fmt = (n: number) => new Intl.NumberFormat(isAr ? 'ar-EG' : 'en-EG').format(n)

  const faqJsonLd = buildFaqJsonLd(
    PRICING_FAQS.map((f) => ({
      q: isAr ? f.qAr : f.qEn,
      a: isAr ? f.aAr : f.aEn,
    }))
  )
  const catalogJsonLd = buildPricingCatalogJsonLd(locale)
  const matjariJsonLd = buildMatjariSoftwareJsonLd(locale)

  return (
    <div className="pt-28 pb-24 bg-white dark:bg-[#081525]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([catalogJsonLd, matjariJsonLd, faqJsonLd]),
        }}
      />

      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10 space-y-20">
        {/* Breadcrumbs & Hero */}
        <section>
          <Breadcrumbs
            locale={locale}
            items={[
              { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
              { name: isAr ? 'الأسعار والباقات (مصر)' : 'Pricing (Egypt · EGP)', path: `/${locale}/pricing` },
            ]}
          />

          <header className="max-w-3xl">
            <div className="daidar-eyebrow mb-4">
              <span>{isAr ? 'الأسعار الرسمية المعتمدة · السوق المصري (EGP)' : 'Authoritative Pricing · Egypt (EGP)'}</span>
            </div>
            <h1 className="text-[32px] sm:text-[44px] font-extrabold text-[#11263c] dark:text-white leading-[1.28] tracking-[-1px] mb-4">
              {isAr
                ? 'أسعار واضحة بالجنيه المصري — بلا أرقام مخفية أو وعود غير منفّذة'
                : 'Clear Egypt Pricing in EGP — Zero Hidden Fees or Guesswork'}
            </h1>
            <p className="text-[15px] text-[#64768a] dark:text-[#96b0c7] leading-[1.95]">
              {isAr
                ? 'جميع الأسعار الثابتة هنا مربوطة مباشرة بنفس المصدر المعتمد في دعيدر هب ومنصة متجري، مع فصل واضح بين الاشتراكات الشهرية الثابتة والمشاريع المخصصة التي تُسعَّر بعرض سعر كتابي حسب النطاق.'
                : 'Every fixed price on this page comes directly from the live Daidar Hub & Matjari catalog, with a clear boundary between fixed monthly subscriptions and scoped custom quotes.'}
            </p>
          </header>

          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
            <div className="rounded-[16px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-5">
              <div className="text-[11px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1] mb-1">
                {isAr ? 'اشتراك شهري ثابت · متجري' : 'Fixed Monthly · Matjari'}
              </div>
              <div className="text-[22px] font-black text-[#081525] dark:text-white">
                {isAr ? `من ${fmt(200)} ج.م / شهر` : `From ${fmt(200)} EGP / mo`}
              </div>
              <p className="text-[12px] text-[#64768a] dark:text-[#96b0c7] mt-1">
                {isAr
                  ? `تجربة مجانية ${MATJARI_TRIAL_DAYS} يومًا · 0% عمولة على المبيعات`
                  : `${MATJARI_TRIAL_DAYS}-day free trial · 0% sales commission`}
              </p>
            </div>

            <div className="rounded-[16px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-5">
              <div className="text-[11px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1] mb-1">
                {isAr ? 'إدارة السيستم اليومية · دعيدر هب' : 'Daily System Management · Hub'}
              </div>
              <div className="text-[22px] font-black text-[#081525] dark:text-white">
                {isAr ? `من ${fmt(800)} ج.م / شهر` : `From ${fmt(800)} EGP / mo`}
              </div>
              <p className="text-[12px] text-[#64768a] dark:text-[#96b0c7] mt-1">
                {isAr ? '1 أو 2 أو 3 ساعات يوميًا بتوقيت القاهرة' : '1, 2, or 3 daily hours (Cairo time)'}
              </p>
            </div>

            <div className="rounded-[16px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-5">
              <div className="text-[11px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1] mb-1">
                {isAr ? 'المواقع والأنظمة المخصصة' : 'Websites, ERP & Custom Apps'}
              </div>
              <div className="text-[22px] font-black text-[#081525] dark:text-white">
                {isAr ? 'عرض سعر حسب النطاق' : 'Scoped Custom Quote'}
              </div>
              <p className="text-[12px] text-[#64768a] dark:text-[#96b0c7] mt-1">
                {isAr ? 'حاسبات تقديرية مجانية + عرض كتابي قبل البدء' : 'Free estimators + clear written quote'}
              </p>
            </div>
          </div>
        </section>

        {/* Section 1: Matjari Authoritative Monthly Plans */}
        <section id="matjari-plans" aria-labelledby="matjari-plans-heading" className="scroll-mt-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#edf8fc] dark:bg-[#103d50] px-3 py-1 text-[11px] font-extrabold text-[#08708c] dark:text-[#5bdcf1] mb-3">
                <Store size={13} />
                {isAr ? 'منصة متجري السحابية (اشتراك شهري ثابت)' : 'Matjari Cloud Stores (Fixed Monthly)'}
              </span>
              <h2
                id="matjari-plans-heading"
                className="text-[26px] sm:text-[34px] font-extrabold text-[#11263c] dark:text-white"
              >
                {isAr ? 'باقات متجري المعتمدة بالجنيه المصري' : 'Official Matjari Plans in EGP'}
              </h2>
              <p className="text-[14px] text-[#64768a] dark:text-[#96b0c7] mt-2 max-w-2xl">
                {isAr
                  ? `اختر مدة الاشتراك المناسبة (${MATJARI_ALLOWED_DURATIONS_MONTHS.join(' / ')} شهرًا). كل متجر جديد يحصل تلقائيًا على تجربة مجانية ${MATJARI_TRIAL_DAYS} يومًا دون إلزام بالدفع المسبق.`
                  : `Available for ${MATJARI_ALLOWED_DURATIONS_MONTHS.join(' / ')}-month billing terms. Every new store includes an automatic ${MATJARI_TRIAL_DAYS}-day free trial with no forced upfront charge.`}
              </p>
            </div>

            <Link
              href={`/${locale}/compare/ecommerce-platforms-egypt`}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] text-[12.5px] font-extrabold text-[#11263c] dark:text-white hover:border-[#08bde1] transition-colors shrink-0"
            >
              <span>{isAr ? 'مقارنة منصات المتاجر في مصر' : 'Compare Platforms'}</span>
            </Link>
            <Link
              href={`/${locale}/tools/online-store-cost-calculator`}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] text-[12.5px] font-extrabold text-[#11263c] dark:text-white hover:border-[#08bde1] transition-colors shrink-0"
            >
              <Calculator size={15} className="text-[#0088c2]" />
              <span>{isAr ? 'احسب إجمالي اشتراكك' : 'Calculate Subscription Total'}</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {MATJARI_PRICING_TIERS.map((tier) => (
              <article
                key={tier.id}
                className={`flex flex-col justify-between rounded-[22px] border p-7 transition-colors ${
                  tier.featured
                    ? 'border-[#08bde1] bg-[#f7fdff] dark:bg-[#0c233a] shadow-[0_14px_38px_rgba(8,189,225,0.1)]'
                    : 'border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-[20px] font-extrabold text-[#11263c] dark:text-white">
                      {isAr ? tier.nameAr : tier.nameEn}
                    </h3>
                    {tier.featured && (
                      <span className="rounded-full bg-[#08bde1]/15 border border-[#08bde1]/40 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1]">
                        {isAr ? 'الأكثر توازنًا' : 'Popular'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-1.5 mb-3">
                    <span className="text-[36px] font-black text-[#081525] dark:text-white tabular-nums">
                      {fmt(tier.monthlyEgp)}
                    </span>
                    <span className="text-[13px] font-bold text-[#64768a] dark:text-[#96b0c7]">
                      {isAr ? 'ج.م / شهر' : 'EGP / month'}
                    </span>
                  </div>

                  <p className="text-[13px] text-[#64768a] dark:text-[#96b0c7] leading-[1.85] mb-5">
                    {isAr ? tier.summaryAr : tier.summaryEn}
                  </p>

                  <div className="text-[11px] font-extrabold uppercase tracking-wide text-[#0088c2] dark:text-[#5bdcf1] mb-3">
                    {isAr ? 'متاح ويعمل فعليًا اليوم:' : 'Live & Enforced Today:'}
                  </div>
                  <ul className="space-y-2.5 mb-5">
                    {(isAr ? tier.liveFeaturesAr : tier.liveFeaturesEn).map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2.5 text-[13px] font-semibold text-[#11263c] dark:text-[#dbe9f6]"
                      >
                        <CheckCircle2 size={16} className="text-[#08bde1] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  {tier.roadmapNoteAr && (
                    <div className="rounded-[12px] bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-3.5 text-[11.5px] text-amber-900 dark:text-amber-200 leading-[1.75] mb-6 flex items-start gap-2">
                      <Info size={14} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-300" />
                      <span>{isAr ? tier.roadmapNoteAr : tier.roadmapNoteEn}</span>
                    </div>
                  )}
                </div>

                <Link
                  href={`/${locale}/hub/stores`}
                  className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-[10px] text-[13px] font-extrabold transition-colors ${
                    tier.featured
                      ? 'bg-[#081525] hover:bg-[#11263c] dark:bg-[#08bde1] dark:hover:bg-[#5adaee] text-white dark:text-[#081525]'
                      : 'border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#081525] hover:border-[#08bde1] text-[#11263c] dark:text-white'
                  }`}
                >
                  <span>{isAr ? 'ابدأ تجربتك المجانية (14 يومًا)' : 'Start 14-Day Free Trial'}</span>
                  <Arrow size={15} />
                </Link>
              </article>
            ))}
          </div>

          {/* Domain & Legacy Protection Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <div className="rounded-[16px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-5 text-[13px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.85]">
              <strong className="block text-[#11263c] dark:text-white mb-1">
                {isAr ? 'الدومين الخاص والاستضافة في متجري' : 'Hosting & Custom Domain in Matjari'}
              </strong>
              {isAr
                ? `الاستضافة السحابية ورابط المتجر ورمز QR مشمولة داخل الاشتراك الشهري. إذا أردت شراء دومين خاص (.com وغيرها) يُحتسب بسعره الرسمي + هامش خدمة ثابت ${fmt(MATJARI_CUSTOM_DOMAIN_SERVICE_MARGIN_EGP)} ج.م، أو يمكنك ربط دومين تمتلكه بالفعل.`
                : `Cloud hosting, your store link, and QR code are included in the monthly fee. Purchasing a new custom domain is quoted at actual registrar price + a fixed ${fmt(MATJARI_CUSTOM_DOMAIN_SERVICE_MARGIN_EGP)} EGP setup margin, or connect an existing domain.`}
            </div>
            <div className="rounded-[16px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-5 text-[13px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.85]">
              <strong className="block text-[#11263c] dark:text-white mb-1 flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-[#08bde1]" />
                {isAr ? 'حماية الاشتراكات القديمة' : 'Legacy Subscription Protection'}
              </strong>
              {isAr
                ? 'أي تاجر لديه اشتراك قائم يحتفظ بتاريخ انتهائه وشروطه المسجلة دون تعديل تلقائي أو فقدان للمزايا.'
                : 'Any existing merchant subscription retains its recorded expiry date and terms without retroactive downgrade.'}
            </div>
          </div>
        </section>

        {/* Section 2: Daidar Hub & Daily System Management + Daidar Flow */}
        <section id="hub-and-flow" aria-labelledby="hub-and-flow-heading" className="scroll-mt-24">
          <div className="mb-8">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#edf8fc] dark:bg-[#103d50] px-3 py-1 text-[11px] font-extrabold text-[#08708c] dark:text-[#5bdcf1] mb-3">
              <Layers size={13} />
              {isAr ? 'منظومة دعيدر هب وخدمة إدارة السيستم' : 'Daidar Hub & Daily System Management'}
            </span>
            <h2
              id="hub-and-flow-heading"
              className="text-[26px] sm:text-[34px] font-extrabold text-[#11263c] dark:text-white"
            >
              {isAr ? 'باقات إدارة السيستم اليومية وحالة دعيدر فلو' : 'Daily System Management & Daidar Flow Status'}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* System Management 3 Fixed Tiers */}
            <div className="lg:col-span-7 rounded-[22px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-7 space-y-5">
              <div>
                <h3 className="text-[20px] font-extrabold text-[#11263c] dark:text-white mb-1.5">
                  {isAr ? 'خدمة إدارة السيستم اليومية (داخل دعيدر هب)' : 'Daily System Management (via Daidar Hub)'}
                </h3>
                <p className="text-[13px] text-[#64768a] dark:text-[#96b0c7]">
                  {isAr
                    ? 'متابعة وتشغيل يومي لنظامك أو متجرك خلال الفترة 6:00 مساءً – 12:00 منتصف الليل بتوقيت القاهرة (ووقت الصلاة لا يُخصم من الساعة).'
                    : 'Dedicated daily system operations between 6:00 PM and 12:00 AM Cairo time (prayer breaks are never deducted).'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {SYSTEM_MANAGEMENT_TIERS.map((tier) => (
                  <div
                    key={tier.hoursPerDay}
                    className="rounded-[16px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#081525] p-4 space-y-1.5"
                  >
                    <div className="text-[12px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1]">
                      {isAr
                        ? `${tier.hoursPerDay} ${tier.hoursPerDay === 1 ? 'ساعة' : 'ساعات'} يوميًا`
                        : `${tier.hoursPerDay} ${tier.hoursPerDay === 1 ? 'Hour' : 'Hours'} / Day`}
                    </div>
                    <div className="text-[24px] font-black text-[#081525] dark:text-white tabular-nums">
                      {fmt(tier.monthlyEgp)}{' '}
                      <span className="text-[12px] font-bold text-[#64768a]">{isAr ? 'ج.م/شهر' : 'EGP/mo'}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={`/${locale}/hub`}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-[9px] bg-[#081525] hover:bg-[#11263c] dark:bg-[#08bde1] dark:text-[#081525] text-white text-[12.5px] font-extrabold transition-colors"
                >
                  <span>{isAr ? 'اطلب الخدمة من دعيدر هب' : 'Book via Daidar Hub'}</span>
                  <Arrow size={15} />
                </Link>
                <span className="text-[12px] text-[#64768a] dark:text-[#96b0c7]">
                  {isAr ? 'إنشاء حساب دعيدر هب مجاني (0 ج.م).' : 'Creating a Daidar Hub account is free (0 EGP).'}
                </span>
              </div>
            </div>

            {/* Daidar Flow Honest Status Card */}
            <div className="lg:col-span-5 rounded-[22px] border border-amber-200 dark:border-amber-800/60 bg-amber-50/40 dark:bg-[#0c1d31] p-7 flex flex-col justify-between space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-amber-100 dark:bg-amber-950/60 px-2.5 py-1 text-[11px] font-extrabold text-amber-800 dark:text-amber-300 mb-3">
                  <Clock size={13} />
                  {isAr ? 'دعيدر فلو · قيد استكمال الإصدار القياسي' : 'Daidar Flow · Standardized Release In Progress'}
                </span>
                <h3 className="text-[20px] font-extrabold text-[#11263c] dark:text-white mb-2">
                  {isAr ? 'دعيدر فلو — نظام المحل والمخزون لسطح المكتب' : 'Daidar Flow — Windows Desktop Shop & Inventory'}
                </h3>
                <p className="text-[13px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.9] mb-3">
                  {isAr
                    ? `التسعير الأساسي المبدئي لطلبات المراجعة اليدوية هو ${fmt(DAIDAR_FLOW_MANUAL_MONTHLY_EGP)} ج.م/شهر وفق مسار الطلب في دعيدر هب، ولا يوجد تفعيل ذاتي فوري قبل اكتمال وحدات البيع والمثبت (Installer).`
                    : `Manual-review intake references an introductory ${fmt(DAIDAR_FLOW_MANUAL_MONTHLY_EGP)} EGP/month tier in Daidar Hub; instant self-serve activation is paused until POS/sales screens and the Windows installer are complete.`}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href={`/${locale}/products/daidar-flow`}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[9px] bg-[#081525] text-white dark:bg-[#08bde1] dark:text-[#081525] text-[12.5px] font-extrabold"
                >
                  <span>{isAr ? 'اقرأ ورقة حقائق دعيدر فلو' : 'Read Daidar Flow Factsheet'}</span>
                  <Arrow size={14} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Custom Websites, E-Commerce, ERP/CRM & Booking Systems */}
        <section id="custom-quotes" aria-labelledby="custom-quotes-heading" className="scroll-mt-24">
          <div className="mb-8 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#edf8fc] dark:bg-[#103d50] px-3 py-1 text-[11px] font-extrabold text-[#08708c] dark:text-[#5bdcf1] mb-3">
              <Sparkles size={13} />
              {isAr ? 'التطوير المخصص حسب النطاق (عرض سعر كتابي)' : 'Custom Software (Scoped Written Quote)'}
            </span>
            <h2
              id="custom-quotes-heading"
              className="text-[26px] sm:text-[34px] font-extrabold text-[#11263c] dark:text-white mb-2"
            >
              {isAr
                ? 'المواقع الإلكترونية والمتاجر المخصصة وأنظمة ERP والحجوزات'
                : 'Websites, Custom Stores, ERP/CRM & Booking Systems'}
            </h2>
            <p className="text-[14px] text-[#64768a] dark:text-[#96b0c7] leading-[1.9]">
              {isAr
                ? 'لا نضع أسعارًا تخمينية ثابتة للمشاريع المخصصة؛ نحدد معك التكلفة بدقة وفق المتطلبات الفعلية، ونوفر حاسبات تقديرية مجانية للمساعدة في التخطيط المبدئي.'
                : 'We never invent arbitrary fixed stickers for custom builds. Pricing follows a clear written scope—supported by free indicative estimators to help you plan.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CUSTOM_SOLUTIONS_PRICING.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-[22px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-7 hover:border-[#08bde1] transition-colors"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#f6f8fa] dark:bg-[#081525] border border-[#dfe7ed] dark:border-[#1c334d] px-3 py-1 text-[11px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1] mb-4">
                    {isAr ? item.badgeAr : item.badgeEn}
                  </span>
                  <h3 className="text-[20px] font-extrabold text-[#11263c] dark:text-white mb-2.5">
                    {isAr ? item.titleAr : item.titleEn}
                  </h3>
                  <p className="text-[13.5px] text-[#64768a] dark:text-[#96b0c7] leading-[1.9] mb-4">
                    {isAr ? item.summaryAr : item.summaryEn}
                  </p>

                  <div className="text-[11.5px] font-extrabold text-[#11263c] dark:text-white mb-2">
                    {isAr ? 'العوامل المحدِّدة للسعر:' : 'Key Pricing Factors:'}
                  </div>
                  <ul className="space-y-2 mb-4">
                    {(isAr ? item.costDriversAr : item.costDriversEn).map((driver) => (
                      <li
                        key={driver}
                        className="flex items-start gap-2 text-[12.5px] text-[#4d677d] dark:text-[#a1b9c9]"
                      >
                        <CheckCircle2 size={14} className="text-[#08bde1] shrink-0 mt-1" />
                        <span>{driver}</span>
                      </li>
                    ))}
                  </ul>

                  <p className="rounded-[12px] bg-[#f6f8fa] dark:bg-[#081525] border border-[#dfe7ed] dark:border-[#1c334d] p-3.5 text-[12px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.8] mb-6">
                    {isAr ? item.recurringNoteAr : item.recurringNoteEn}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href={item.serviceHref(locale)}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[9px] bg-[#081525] hover:bg-[#11263c] dark:bg-[#08bde1] dark:text-[#081525] text-white text-[12.5px] font-extrabold transition-colors"
                  >
                    <span>{isAr ? 'تفاصيل الخدمة' : 'Service Details'}</span>
                    <Arrow size={14} />
                  </Link>
                  {item.calculatorHref && (
                    <Link
                      href={item.calculatorHref(locale)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] text-[12px] font-extrabold text-[#11263c] dark:text-white hover:border-[#08bde1] transition-colors"
                    >
                      <Calculator size={14} className="text-[#0088c2]" />
                      <span>{isAr ? item.calculatorLabelAr : item.calculatorLabelEn}</span>
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>

          <p className="mt-5 text-[12.5px] text-[#64768a] dark:text-[#96b0c7]">
            {isAr
              ? 'ملاحظة: جميع حاسبات التكلفة في قسم الأدوات المجانية تقدم نطاقًا تقديريًا استرشاديًا للتخطيط المبدئي، ولا تمثل عرض سعر نهائي ملزم قبل دراسة المتطلبات.'
              : 'Note: All calculators in our Free Tools section provide indicative planning ranges and do not constitute a binding final quotation before scope review.'}
          </p>
        </section>

        {/* Section 4: Pricing FAQ */}
        <section id="pricing-faq" aria-labelledby="pricing-faq-heading" className="scroll-mt-24">
          <h2
            id="pricing-faq-heading"
            className="text-[26px] sm:text-[32px] font-extrabold text-[#11263c] dark:text-white mb-6"
          >
            {isAr ? 'أسئلة شائعة حول الأسعار والاشتراكات' : 'Pricing & Billing FAQ'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PRICING_FAQS.map((faq) => (
              <article
                key={faq.qEn}
                className="rounded-[18px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-6"
              >
                <h3 className="text-[15.5px] font-extrabold text-[#11263c] dark:text-white mb-2">
                  {isAr ? faq.qAr : faq.qEn}
                </h3>
                <p className="text-[13.5px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.9]">
                  {isAr ? faq.aAr : faq.aEn}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* AEO Direct Answers (Pricing-specific) */}
        <AeoAnswerBlock locale={locale} group="pricing" />

        {/* Bottom CTA */}
        <section className="rounded-[24px] bg-[#081525] text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="text-[24px] sm:text-[30px] font-extrabold mb-2">
              {isAr ? 'تحتاج مساعدة في اختيار الباقة أو تسعير مشروعك؟' : 'Need help choosing a plan or scoping your project?'}
            </h2>
            <p className="text-[14px] text-[#a9bdcd] leading-[1.9]">
              {isAr
                ? 'أخبرنا بطبيعة نشاطك وميزانيتك المستهدفة، وسنرشح لك بصراحة الأنسب بين متجري الجاهز أو التطوير المخصص.'
                : 'Share your business context and goals—we will honestly advise whether Matjari or a custom build fits best.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href={`/${locale}/request`}
              className="inline-flex items-center gap-2 min-h-[48px] px-6 rounded-[10px] bg-[#08bde1] hover:bg-[#5adaee] text-[#081525] text-[13.5px] font-black transition-colors"
            >
              <span>{isAr ? 'اطلب عرض سعر واضح' : 'Request Written Quote'}</span>
              <Arrow size={16} />
            </Link>
            <Link
              href={`/${locale}/hub/stores`}
              className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-[10px] border border-white/25 hover:bg-white/10 text-white text-[13.5px] font-extrabold transition-colors"
            >
              <span>{isAr ? 'ابدأ تجربة متجري' : 'Try Matjari Free'}</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
