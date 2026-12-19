import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, CheckCircle2, Scale, Sparkles, Store } from 'lucide-react'
import type { Locale } from '@/types'
import { COMPETITOR_COMPARISONS, getCompetitorComparisonBySlug } from '@/data/comparisons'
import { buildAlternates, buildBreadcrumbJsonLd, buildFaqJsonLd } from '@/lib/seo'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'

export const dynamicParams = false

export function generateStaticParams() {
  return ['ar', 'en'].flatMap((locale) =>
    COMPETITOR_COMPARISONS.map((item) => ({ locale, slug: item.slug }))
  )
}

type Props = {
  params: Promise<{ locale: string; slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const page = getCompetitorComparisonBySlug(slug)
  if (!page) return {}
  const isAr = locale === 'ar'
  return {
    title: isAr ? page.seoTitleAr : page.seoTitleEn,
    description: isAr ? page.seoDescAr : page.seoDescEn,
    alternates: buildAlternates(locale, `/compare/${page.slug}`),
  }
}

export default async function CompetitorComparisonDetailPage({ params }: Props) {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const page = getCompetitorComparisonBySlug(slug)
  if (!page) notFound()

  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const competitorName = isAr ? page.competitorNameAr : page.competitorNameEn
  const otherComparisons = COMPETITOR_COMPARISONS.filter((item) => item.slug !== page.slug)

  const jsonLd = [
    buildBreadcrumbJsonLd([
      { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
      { name: isAr ? 'مقارنة المنصات' : 'Platform Comparisons', path: `/${locale}/compare/ecommerce-platforms-egypt` },
      { name: isAr ? `متجري مقابل ${competitorName}` : `Matjari vs ${competitorName}`, path: `/${locale}/compare/${page.slug}` },
    ]),
    buildFaqJsonLd(page.faqs.map((f) => ({ q: isAr ? f.qAr : f.qEn, a: isAr ? f.aAr : f.aEn }))),
  ]

  return (
    <div className="pt-28 pb-24 bg-white dark:bg-[#081525]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="mx-auto max-w-5xl px-5 sm:px-8 space-y-12">
        <div>
          <Breadcrumbs
            locale={locale}
            items={[
              { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
              { name: isAr ? 'مقارنة المنصات' : 'Comparisons', path: `/${locale}/compare/ecommerce-platforms-egypt` },
              { name: isAr ? `متجري مقابل ${competitorName}` : `Matjari vs ${competitorName}`, path: `/${locale}/compare/${page.slug}` },
            ]}
          />

          <header className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/10 px-3.5 py-1 text-xs font-extrabold text-sky-700 dark:text-sky-300">
              <Scale size={14} />
              <span>
                {isAr ? `مقارنة موضوعية · مراجعة: ${page.reviewedAt}` : `Objective Comparison · Reviewed: ${page.reviewedAt}`}
              </span>
            </span>
            <h1 className="text-2xl sm:text-4xl font-black text-[#071B33] dark:text-white leading-tight">
              {isAr ? page.h1Ar : page.h1En}
            </h1>
          </header>
        </div>

        {/* Direct Answer Box */}
        <section className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5 sm:p-6 dark:border-sky-900/60 dark:bg-sky-950/30">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-sky-800 dark:text-sky-300">
            <Sparkles size={14} />
            <span>{isAr ? 'الخلاصة المباشرة للتاجر المصري' : 'Direct Summary for Egyptian Merchants'}</span>
          </p>
          <p className="text-sm sm:text-base leading-relaxed text-slate-800 dark:text-slate-200 font-medium">
            {isAr ? page.directAnswerAr : page.directAnswerEn}
          </p>
        </section>

        {/* Side-by-Side Comparison Table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/80 text-xs font-extrabold text-slate-700 dark:text-slate-200">
                <tr>
                  <th className="p-4 text-start">{isAr ? 'معيار المقارنة' : 'Criterion'}</th>
                  <th className="p-4 text-start text-sky-700 dark:text-sky-400">
                    {isAr ? 'متجري من دعيدر' : 'Matjari by Daidar'}
                  </th>
                  <th className="p-4 text-start">{competitorName}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-950/40">
                {page.rows.map((row, idx) => (
                  <tr key={idx}>
                    <td className="p-4 font-bold text-slate-900 dark:text-white">
                      {isAr ? row.criterionAr : row.criterionEn}
                    </td>
                    <td className="p-4 text-slate-700 dark:text-slate-200 bg-sky-50/40 dark:bg-sky-950/20">
                      {isAr ? row.matjariAr : row.matjariEn}
                    </td>
                    <td className="p-4 text-slate-600 dark:text-slate-300">
                      {isAr ? row.competitorAr : row.competitorEn}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* When to choose each */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-6 dark:border-sky-900/60 dark:bg-sky-950/20 space-y-3">
            <h2 className="text-lg font-extrabold text-[#071B33] dark:text-white">
              {isAr ? 'متى تختار متجري من دعيدر؟' : 'When to choose Matjari'}
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
              {(isAr ? page.chooseMatjariAr : page.chooseMatjariEn).map((point, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-sky-600 dark:text-sky-400" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900/40 space-y-3">
            <h2 className="text-lg font-extrabold text-[#071B33] dark:text-white">
              {isAr ? `متى تختار ${competitorName}؟` : `When to choose ${competitorName}`}
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              {(isAr ? page.chooseCompetitorAr : page.chooseCompetitorEn).map((point, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-slate-500" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Trial CTA */}
        <section className="rounded-3xl bg-gradient-to-br from-[#071B33] to-[#0d3359] p-6 sm:p-8 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-sky-200">
              <Store size={14} />
              <span>{isAr ? 'تجربة حقيقية بدون مخاطرة' : 'Risk-Free Trial'}</span>
            </span>
            <h2 className="text-xl sm:text-2xl font-black">
              {isAr ? 'جرّب متجري مجانًا لمدة 14 يومًا قبل القرار' : 'Try Matjari Free for 14 Days Before Deciding'}
            </h2>
            <p className="text-sm text-sky-100/90">
              {isAr
                ? 'بدون دفع مقدم · بدون خصم تلقائي · 0% عمولة على المبيعات · الباقات تبدأ من 200 ج.م شهريًا.'
                : 'No card upfront · No auto-charge · 0% sales commission · Plans from 200 EGP/month.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href={`/${locale}/hub/stores?view=landing&utm_source=compare&utm_medium=organic&utm_campaign=${page.slug}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#00a8e8] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#0094cf] transition-colors"
            >
              <span>{isAr ? 'ابدأ متجرك مجانًا' : 'Start Free Trial'}</span>
              <Arrow size={15} />
            </Link>
            <Link
              href={`/${locale}/pricing`}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-bold text-white hover:bg-white/20 transition-colors"
            >
              <span>{isAr ? 'الأسعار الرسمية' : 'Pricing'}</span>
            </Link>
          </div>
        </section>

        {/* FAQs */}
        {page.faqs.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-extrabold text-[#071B33] dark:text-white">
              {isAr ? 'أسئلة شائعة' : 'Frequently Asked Questions'}
            </h2>
            <div className="space-y-3">
              {page.faqs.map((faq, idx) => (
                <div key={idx} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 bg-slate-50/50 dark:bg-slate-900/40">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{isAr ? faq.qAr : faq.qEn}</h3>
                  <p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">{isAr ? faq.aAr : faq.aEn}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Other Comparisons */}
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-[#071B33] dark:text-white">
            {isAr ? 'مقارنات أخرى للتاجر المصري' : 'More Platform Comparisons'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {otherComparisons.map((item) => (
              <Link
                key={item.slug}
                href={`/${locale}/compare/${item.slug}`}
                className="group rounded-2xl border border-slate-200 dark:border-slate-800 p-4 hover:border-sky-400 transition-colors"
              >
                <p className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-sky-700">
                  {isAr ? item.h1Ar : item.h1En}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-sky-700 dark:text-sky-400">
                  <span>{isAr ? 'اعرض المقارنة' : 'View comparison'}</span>
                  <Arrow size={12} />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
