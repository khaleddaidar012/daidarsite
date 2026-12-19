import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  CheckCircle2,
  FileSpreadsheet,
  Info,
  Scale,
  Store,
} from 'lucide-react'
import type { Locale } from '@/types'
import {
  COMPARE_FAQS,
  COMPARISON_REVIEW_DATE,
  COMPETITOR_COMPARISONS,
  ECOMMERCE_COMPARISON_OPTIONS,
} from '@/data/comparisons'
import { buildAlternates, buildFaqJsonLd } from '@/lib/seo'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'

  return {
    title: isAr
      ? 'مقارنة منصات المتاجر الإلكترونية في مصر (جاهز مقابل مخصص)'
      : 'E-Commerce Platforms in Egypt: Ready vs Custom Guide',
    description: isAr
      ? 'مقارنة موضوعية للتاجر المصري بين متجري ومنصات SaaS العالمية وWooCommerce والمتجر المخصص: التكلفة بالجنيه، العمولات، الصيانة، ومتى تختار كل مسار.'
      : 'Objective guide for Egyptian merchants comparing Matjari, global SaaS platforms, WooCommerce, and custom builds on EGP cost, maintenance, and fit.',
    alternates: buildAlternates(locale, '/compare/ecommerce-platforms-egypt'),
  }
}

export default async function EcommerceComparisonPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight

  const faqJsonLd = buildFaqJsonLd(
    COMPARE_FAQS.map((f) => ({ q: isAr ? f.qAr : f.qEn, a: isAr ? f.aAr : f.aEn }))
  )

  return (
    <div className="pt-28 pb-24 bg-white dark:bg-[#081525]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-10 space-y-16">
        {/* Breadcrumbs + Hero */}
        <section>
          <Breadcrumbs
            locale={locale}
            items={[
              { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
              { name: isAr ? 'منصة متجري' : 'Matjari', path: `/${locale}/hub/stores` },
              {
                name: isAr ? 'مقارنة منصات المتاجر في مصر' : 'E-Commerce Platforms Comparison',
                path: `/${locale}/compare/ecommerce-platforms-egypt`,
              },
            ]}
          />

          <header className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#edf8fc] dark:bg-[#103d50] px-3 py-1 text-[11.5px] font-extrabold text-[#08708c] dark:text-[#5bdcf1] mb-4">
              <Scale size={13} />
              <span>
                {isAr
                  ? `دليل مقارنة موضوعي · آخر مراجعة: ${COMPARISON_REVIEW_DATE}`
                  : `Objective Decision Guide · Reviewed: ${COMPARISON_REVIEW_DATE}`}
              </span>
            </span>

            <h1 className="text-[30px] sm:text-[42px] font-extrabold text-[#11263c] dark:text-white leading-[1.28] tracking-[-1px] mb-4">
              {isAr
                ? 'كيف تختار منصة متجرك الإلكتروني في مصر؟ (متجري، SaaS عالمي، WooCommerce، أم مخصص؟)'
                : 'Choosing an E-Commerce Platform in Egypt: Matjari, Global SaaS, WooCommerce, or Custom?'}
            </h1>

            <p className="text-[15px] text-[#64768a] dark:text-[#96b0c7] leading-[1.95]">
              {isAr
                ? 'لا يوجد حل واحد «أفضل مطلقًا» لكل نشاط. هذه المقارنة المتوازنة توضح المزايا والقيود الفعلية لكل مسار في السوق المصري لمساعدتك على اختيار الأنسب لحجم عملك وميزانيتك.'
                : 'No single platform is universally best for every merchant. This balanced guide lays out the real strengths and trade-offs of each path in Egypt so you can choose confidently.'}
            </p>
          </header>
        </section>

        {/* Comparison Cards / Matrix */}
        <section aria-labelledby="matrix-heading" className="space-y-6">
          <h2 id="matrix-heading" className="text-[24px] sm:text-[30px] font-extrabold text-[#11263c] dark:text-white">
            {isAr ? 'مقارنة المسارات الأربعة المتاحة للتاجر المصري' : 'Comparing the Four Real Paths for Egyptian Merchants'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {ECOMMERCE_COMPARISON_OPTIONS.map((opt) => {
              const highlight = opt.id === 'matjari'
              return (
                <article
                  key={opt.id}
                  className={`rounded-[22px] border p-7 flex flex-col justify-between space-y-5 ${
                    highlight
                      ? 'border-[#08bde1] bg-[#f7fdff] dark:bg-[#0c233a]'
                      : 'border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31]'
                  }`}
                >
                  <div className="space-y-3.5">
                    <h3 className="text-[20px] font-extrabold text-[#11263c] dark:text-white">
                      {isAr ? opt.nameAr : opt.nameEn}
                    </h3>

                    <div className="space-y-2 text-[13px]">
                      <div className="rounded-[12px] bg-[#f6f8fa] dark:bg-[#081525] border border-[#dfe7ed] dark:border-[#1c334d] p-3.5">
                        <strong className="text-[#11263c] dark:text-white block mb-0.5">
                          {isAr ? 'نموذج التكلفة:' : 'Pricing Model:'}
                        </strong>
                        <span className="text-[#4d677d] dark:text-[#a1b9c9]">
                          {isAr ? opt.pricingModelAr : opt.pricingModelEn}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="rounded-[12px] bg-[#f6f8fa] dark:bg-[#081525] border border-[#dfe7ed] dark:border-[#1c334d] p-3">
                          <strong className="text-[#11263c] dark:text-white block text-[11.5px]">
                            {isAr ? 'العمولات:' : 'Commissions:'}
                          </strong>
                          <span className="text-[#4d677d] dark:text-[#a1b9c9] text-[12px]">
                            {isAr ? opt.commissionAr : opt.commissionEn}
                          </span>
                        </div>
                        <div className="rounded-[12px] bg-[#f6f8fa] dark:bg-[#081525] border border-[#dfe7ed] dark:border-[#1c334d] p-3">
                          <strong className="text-[#11263c] dark:text-white block text-[11.5px]">
                            {isAr ? 'سرعة الإطلاق:' : 'Time to Launch:'}
                          </strong>
                          <span className="text-[#4d677d] dark:text-[#a1b9c9] text-[12px]">
                            {isAr ? opt.launchSpeedAr : opt.launchSpeedEn}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 text-[13px]">
                      <p className="flex items-start gap-2 text-[#11263c] dark:text-[#dbe9f6]">
                        <CheckCircle2 size={15} className="text-[#08bde1] shrink-0 mt-1" />
                        <span>
                          <strong>{isAr ? 'الأنسب لـ: ' : 'Best for: '}</strong>
                          {isAr ? opt.bestForAr : opt.bestForEn}
                        </span>
                      </p>
                      <p className="flex items-start gap-2 text-[#4d677d] dark:text-[#a1b9c9]">
                        <Info size={15} className="text-amber-500 shrink-0 mt-1" />
                        <span>
                          <strong>{isAr ? 'القيود والاعتبارات: ' : 'Trade-offs: '}</strong>
                          {isAr ? opt.tradeoffsAr : opt.tradeoffsEn}
                        </span>
                      </p>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#64768a] dark:text-[#89a5bc] pt-3 border-t border-[#dfe7ed] dark:border-[#1c334d]">
                    {isAr ? opt.sourceNoteAr : opt.sourceNoteEn}
                  </p>
                </article>
              )
            })}
          </div>
        </section>

        {/* Secondary Decision: Excel vs Dedicated System */}
        <section className="rounded-[24px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-7 sm:p-9 space-y-5">
          <div className="inline-flex items-center gap-2 text-[12px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1]">
            <FileSpreadsheet size={15} />
            <span>{isAr ? 'مقارنة مساعدة: شيت Excel مقابل نظام إدارة أو متجر' : 'Companion Decision: Excel vs. Software'}</span>
          </div>
          <h2 className="text-[22px] sm:text-[26px] font-extrabold text-[#11263c] dark:text-white">
            {isAr ? 'متى يكفي شيت Excel ومتى تحتاج برنامجًا أو متجرًا؟' : 'When Is Excel Enough vs. Moving to Dedicated Software?'}
          </h2>
          <p className="text-[14px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.9] max-w-3xl">
            {isAr
              ? 'إذا كنت في أول شهر لمشروعك وتدير الحسابات بمفردك، فشيت Excel المنظم كافٍ ومجاني تمامًا. أما عند تعدد الموظفين أو زيادة الطلبات اليومية أو الحاجة لصلاحيات وتقارير لحظية، فالانتقال إلى متجري (للبيع أونلاين) أو نظام مخصص (للعمليات الداخلية) يمنع الأخطاء وتضارب الملفات.'
              : 'If you are just starting out solo, a clean Excel sheet is completely sufficient and free. Once multiple staff touch records or daily order volume grows, moving to Matjari or a custom system prevents costly spreadsheet errors.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={`/${locale}/tools/ready-vs-custom-cost-comparison-tool`}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-[9px] bg-[#081525] dark:bg-[#08bde1] text-white dark:text-[#081525] text-[12.5px] font-extrabold"
            >
              <Calculator size={15} />
              <span>{isAr ? 'احسب الفرق لـ 1–3 سنوات بالأداة التفاعلية' : 'Run 1–3 Year Interactive Cost Comparison'}</span>
              <Arrow size={14} />
            </Link>
            <Link
              href={`/${locale}/tools/inventory-excel-template`}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#081525] text-[#11263c] dark:text-white text-[12.5px] font-extrabold hover:border-[#08bde1]"
            >
              <span>{isAr ? 'حمّل نموذج Excel للمخزون مجانًا' : 'Download Free Inventory Excel Template'}</span>
            </Link>
          </div>
        </section>

        {/* Action Paths */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Link
            href={`/${locale}/hub/stores`}
            className="rounded-[20px] border border-[#08bde1]/50 bg-[#081525] text-white p-7 flex flex-col justify-between gap-4 hover:opacity-95 transition-opacity"
          >
            <div>
              <div className="inline-flex items-center gap-2 text-[12px] font-extrabold text-[#5bdcf1] mb-2">
                <Store size={15} />
                <span>{isAr ? 'اخترت الإطلاق السريع بالجنيه المصري؟' : 'Ready for a fast EGP launch?'}</span>
              </div>
              <h3 className="text-[20px] font-extrabold mb-1.5">
                {isAr ? 'ابدأ على منصة متجري بتجربة 14 يومًا مجانًا' : 'Start on Matjari — 14 Days Free'}
              </h3>
              <p className="text-[13px] text-[#a9bdcd]">
                {isAr ? 'باقات رسمية تبدأ من 200 ج.م/شهر بدون عمولة على المبيعات.' : 'Official plans starting at 200 EGP/month with 0% commission.'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-black text-[#08bde1]">
              <span>{isAr ? 'استكشف متجري' : 'Explore Matjari'}</span>
              <Arrow size={15} />
            </span>
          </Link>

          <Link
            href={`/${locale}/services/ecommerce-stores`}
            className="rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-7 flex flex-col justify-between gap-4 hover:border-[#08bde1] transition-colors"
          >
            <div>
              <div className="text-[12px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1] mb-2">
                {isAr ? 'تحتاج تصميمًا فريدًا أو B2B أو ربط ERP؟' : 'Need bespoke UX, B2B, or ERP sync?'}
              </div>
              <h3 className="text-[20px] font-extrabold text-[#11263c] dark:text-white mb-1.5">
                {isAr ? 'تعرّف على خدمة تطوير المتاجر المخصصة' : 'Explore Custom E-Commerce Development'}
              </h3>
              <p className="text-[13px] text-[#4d677d] dark:text-[#a1b9c9]">
                {isAr ? 'بناء مخصص بالكامل مع عرض سعر واضح بعد دراسة متطلبات نشاطك.' : 'Fully custom architecture quoted clearly after scoping your requirements.'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-black text-[#0088c2] dark:text-[#5bdcf1]">
              <span>{isAr ? 'تفاصيل المتجر المخصص' : 'Custom Store Service'}</span>
              <Arrow size={15} />
            </span>
          </Link>
        </section>

        {/* Dedicated Head-to-Head Competitor Comparisons */}
        <section aria-label={isAr ? 'مقارنات تفصيلية مع المنافسين' : 'Detailed Competitor Comparisons'} className="space-y-4">
          <h2 className="text-[22px] sm:text-[26px] font-extrabold text-[#11263c] dark:text-white">
            {isAr ? 'مقارنات مباشرة مع أشهر المنصات في مصر' : 'Head-to-Head Comparisons in Egypt'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {COMPETITOR_COMPARISONS.map((comp) => (
              <Link
                key={comp.slug}
                href={`/${locale}/compare/${comp.slug}`}
                className="group rounded-[18px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] hover:border-[#08bde1] p-5 flex flex-col justify-between gap-3 transition-colors"
              >
                <div className="space-y-1.5">
                  <span className="inline-block rounded-full bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300">
                    {isAr ? `متجري مقابل ${comp.competitorNameAr}` : `Matjari vs ${comp.competitorNameEn}`}
                  </span>
                  <h3 className="text-[15px] font-extrabold text-[#11263c] dark:text-white group-hover:text-[#0088c2] leading-snug">
                    {isAr ? comp.h1Ar : comp.h1En}
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0088c2] dark:text-[#5bdcf1]">
                  <span>{isAr ? 'اقرأ المقارنة الكاملة' : 'Read full comparison'}</span>
                  <Arrow size={13} />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section aria-labelledby="compare-faq-heading">
          <h2 id="compare-faq-heading" className="text-[22px] sm:text-[26px] font-extrabold text-[#11263c] dark:text-white mb-5">
            {isAr ? 'أسئلة شائعة قبل اختيار المنصة' : 'Platform Selection FAQ'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {COMPARE_FAQS.map((faq) => (
              <article
                key={faq.qEn}
                className="rounded-[18px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-6"
              >
                <h3 className="text-[15px] font-extrabold text-[#11263c] dark:text-white mb-2">
                  {isAr ? faq.qAr : faq.qEn}
                </h3>
                <p className="text-[13.5px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.85]">
                  {isAr ? faq.aAr : faq.aEn}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
