import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, BookOpen, Calendar, CheckCircle2, Clock, Sparkles, Store, Wrench } from 'lucide-react'
import type { Locale } from '@/types'
import { STATIC_SEO_ARTICLES, getStaticSeoArticleBySlug } from '@/data/static-articles'
import { getIndustryBySlug } from '@/data/industries'
import { getFreeToolBySlug } from '@/data/tools'
import { buildAlternates, buildBreadcrumbJsonLd, buildFaqJsonLd, SITE_URL } from '@/lib/seo'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'

export const dynamicParams = false

export function generateStaticParams() {
  return ['ar', 'en'].flatMap((locale) =>
    STATIC_SEO_ARTICLES.map((article) => ({ locale, slug: article.slug }))
  )
}

type Props = {
  params: Promise<{ locale: string; slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const article = getStaticSeoArticleBySlug(slug)
  if (!article) return {}
  const isAr = locale === 'ar'
  return {
    title: isAr ? article.seoTitleAr : article.seoTitleEn,
    description: isAr ? article.seoDescAr : article.seoDescEn,
    alternates: buildAlternates(locale, `/articles/guide/${article.slug}`),
    openGraph: {
      type: 'article',
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      title: isAr ? article.seoTitleAr : article.seoTitleEn,
      description: isAr ? article.seoDescAr : article.seoDescEn,
    },
  }
}

export default async function StaticArticleGuidePage({ params }: Props) {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const article = getStaticSeoArticleBySlug(slug)
  if (!article) notFound()

  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const sections = isAr ? article.sectionsAr : article.sectionsEn
  const relatedTool = getFreeToolBySlug(article.relatedToolSlug)
  const relatedIndustry = getIndustryBySlug(article.relatedIndustrySlug)
  const relatedArticles = article.relatedArticleSlugs
    .map((s) => getStaticSeoArticleBySlug(s))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))

  const articleUrl = `${SITE_URL}/${locale}/articles/guide/${article.slug}`
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: isAr ? article.titleAr : article.titleEn,
      description: isAr ? article.seoDescAr : article.seoDescEn,
      inLanguage: isAr ? 'ar-EG' : 'en-US',
      datePublished: article.publishedAt,
      dateModified: article.updatedAt,
      mainEntityOfPage: articleUrl,
      image: `${SITE_URL}/logo.png`,
      author: {
        '@type': 'Organization',
        name: isAr ? 'فريق دعيدر للحلول البرمجية' : 'Daidar Solutions Editorial Team',
        url: SITE_URL,
      },
      publisher: {
        '@type': 'Organization',
        name: isAr ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions',
        logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.png` },
      },
    },
    buildBreadcrumbJsonLd([
      { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
      { name: isAr ? 'المقالات' : 'Articles', path: `/${locale}/articles` },
      { name: isAr ? article.titleAr : article.titleEn, path: `/${locale}/articles/guide/${article.slug}` },
    ]),
    ...(article.faqs.length
      ? [
          buildFaqJsonLd(
            article.faqs.map((f) => ({
              q: isAr ? f.qAr : f.qEn,
              a: isAr ? f.aAr : f.aEn,
            }))
          ),
        ]
      : []),
  ]

  const matjariTrialHref = `/${locale}/hub/stores?view=landing&utm_source=daidar_blog&utm_medium=organic_content&utm_campaign=seo_2026&utm_content=${article.slug}`

  return (
    <article className="pt-28 pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-4xl px-5 sm:px-8 space-y-8">
        <Breadcrumbs
          locale={locale}
          items={[
            { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
            { name: isAr ? 'المقالات ومركز المحتوى' : 'Articles & Guides', path: `/${locale}/articles` },
            { name: isAr ? article.categoryAr : article.categoryEn, path: `/${locale}/articles/${article.clusterSlug}` },
          ]}
        />

        {/* Header */}
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/10 px-3 py-1 text-sky-700 dark:text-sky-300">
              <BookOpen size={13} />
              <span>{isAr ? article.categoryAr : article.categoryEn}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar size={13} />
              <span>
                {isAr ? `تحديث: ${article.updatedAt}` : `Updated: ${article.updatedAt}`}
              </span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock size={13} />
              <span>{isAr ? `${article.readingMinutes} دقائق قراءة` : `${article.readingMinutes} min read`}</span>
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-[#071B33] dark:text-white leading-tight">
            {isAr ? article.titleAr : article.titleEn}
          </h1>
        </header>

        {/* Direct Answer Box (AEO / AI Search Friendly) */}
        <section
          aria-label={isAr ? 'الخلاصة والإجابة المباشرة' : 'Direct Answer'}
          className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5 sm:p-6 dark:border-sky-900/60 dark:bg-sky-950/30"
        >
          <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-sky-800 dark:text-sky-300">
            <Sparkles size={14} />
            <span>{isAr ? 'الإجابة المباشرة والخلاصة العملية' : 'Direct Practical Answer'}</span>
          </p>
          <p className="text-sm sm:text-base leading-relaxed text-slate-800 dark:text-slate-200 font-medium">
            {isAr ? article.directAnswerAr : article.directAnswerEn}
          </p>
        </section>

        {/* Body Sections */}
        <div className="space-y-8">
          {sections.map((section, idx) => (
            <section key={idx} className="space-y-3">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0b2340] dark:text-white">
                {section.heading}
              </h2>
              {section.paragraphs.map((p, pIdx) => (
                <p key={pIdx} className="text-base leading-8 text-slate-700 dark:text-slate-300">
                  {p}
                </p>
              ))}
              {section.bullets && section.bullets.length > 0 && (
                <ul className="space-y-2.5 pt-1">
                  {section.bullets.map((bullet, bIdx) => (
                    <li key={bIdx} className="flex items-start gap-2.5 text-sm sm:text-base leading-7 text-slate-700 dark:text-slate-300">
                      <CheckCircle2 size={18} className="mt-1 shrink-0 text-sky-600 dark:text-sky-400" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {/* Matjari CRO Banner (Verified Live Offer) */}
        <section className="rounded-3xl border border-sky-200 bg-gradient-to-br from-[#071B33] to-[#0d3359] p-6 sm:p-8 text-white shadow-lg">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-sky-200">
                <Store size={14} />
                <span>{isAr ? 'منصة متجري من دعيدر' : 'Matjari by Daidar'}</span>
              </span>
              <h2 className="text-xl sm:text-2xl font-black">
                {isAr
                  ? 'جرّب متجرك الإلكتروني مجانًا لمدة 14 يومًا'
                  : 'Try Your Online Store Free for 14 Days'}
              </h2>
              <p className="text-sm leading-relaxed text-sky-100/90">
                {isAr
                  ? 'بدون دفع مقدم · بدون خصم تلقائي · 0% عمولة على المبيعات · 5 تصميمات احترافية · رابط وQR وتثبيت PWA · الباقات تبدأ من 200 جنيه شهريًا.'
                  : 'No upfront card · No auto-charge · 0% sales commission · 5 themes · Short link, QR & PWA · Plans start from 200 EGP/month.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href={matjariTrialHref}
                className="inline-flex items-center gap-2 rounded-xl bg-[#00a8e8] px-5 py-3 text-sm font-extrabold text-white shadow hover:bg-[#0094cf] transition-colors"
              >
                <span>{isAr ? 'ابدأ مجانًا الآن' : 'Start Free Now'}</span>
                <Arrow size={15} />
              </Link>
              <Link
                href={`/${locale}/pricing`}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-bold text-white hover:bg-white/20 transition-colors"
              >
                <span>{isAr ? 'الأسعار الرسمية' : 'Official Pricing'}</span>
              </Link>
            </div>
          </div>
        </section>

        {/* FAQs */}
        {article.faqs.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-extrabold text-[#0b2340] dark:text-white">
              {isAr ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
            </h2>
            <div className="space-y-3">
              {article.faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {isAr ? faq.qAr : faq.qEn}
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">
                    {isAr ? faq.aAr : faq.aEn}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Internal Linking Strip (Tools + Industry + Related Articles) */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
          {relatedTool && (
            <Link
              href={`/${locale}/tools/${relatedTool.slug}`}
              className="group rounded-2xl border border-slate-200 bg-slate-50/80 p-5 hover:border-sky-400 transition-colors dark:border-slate-800 dark:bg-slate-900/50"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 dark:text-sky-400">
                <Wrench size={13} />
                <span>{isAr ? 'أداة مجانية مرتبطة' : 'Related Free Tool'}</span>
              </span>
              <p className="mt-1.5 text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-sky-700">
                {isAr ? relatedTool.titleAr : relatedTool.titleEn}
              </p>
            </Link>
          )}
          {relatedIndustry && (
            <Link
              href={`/${locale}/industries/${relatedIndustry.slug}`}
              className="group rounded-2xl border border-slate-200 bg-slate-50/80 p-5 hover:border-sky-400 transition-colors dark:border-slate-800 dark:bg-slate-900/50"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 dark:text-sky-400">
                <Store size={13} />
                <span>{isAr ? 'حل متخصص لنشاطك' : 'Industry Solution'}</span>
              </span>
              <p className="mt-1.5 text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-sky-700">
                {isAr ? relatedIndustry.nameAr : relatedIndustry.nameEn}
              </p>
            </Link>
          )}
        </section>

        {relatedArticles.length > 0 && (
          <section className="space-y-3 pt-2">
            <h2 className="text-lg font-extrabold text-[#0b2340] dark:text-white">
              {isAr ? 'مقالات وأدلة ذات صلة' : 'Related Guides'}
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {relatedArticles.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/${locale}/articles/guide/${rel.slug}`}
                  className="group rounded-2xl border border-slate-200 bg-white p-4 hover:border-sky-400 transition-colors dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-sky-700">
                    {isAr ? rel.titleAr : rel.titleEn}
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-sky-700 dark:text-sky-400">
                    <span>{isAr ? 'اقرأ الدليل' : 'Read guide'}</span>
                    <Arrow size={12} />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  )
}
