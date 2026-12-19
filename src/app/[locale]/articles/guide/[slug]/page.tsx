import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  HelpCircle,
  Layers,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  TrendingUp,
  Wrench,
} from 'lucide-react'
import type { Locale } from '@/types'
import { STATIC_SEO_ARTICLES, getStaticSeoArticleBySlug } from '@/data/static-articles'
import { getIndustryBySlug } from '@/data/industries'
import { getFreeToolBySlug } from '@/data/tools'
import { buildAlternates, buildBreadcrumbJsonLd, buildFaqJsonLd, SITE_URL } from '@/lib/seo'
import {
  GuideReadingProgressBar,
  GuideShareButtons,
  GuideTocSidebar,
} from '@/components/articles/GuideReadingChrome'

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

function getHeroVisual(categoryAr: string) {
  if (categoryAr.includes('المبيعات')) {
    return { gradient: 'from-[#04211e] via-[#0a443b] to-[#0d7c6d]', Icon: TrendingUp }
  }
  if (categoryAr.includes('إدارة المتاجر')) {
    return { gradient: 'from-[#0e1538] via-[#1f2c6b] to-[#3f3cb5]', Icon: Layers }
  }
  if (categoryAr.includes('مقارنات')) {
    return { gradient: 'from-[#181030] via-[#341f61] to-[#622ec2]', Icon: Scale }
  }
  if (categoryAr.includes('التسويق')) {
    return { gradient: 'from-[#24120a] via-[#592611] to-[#9a3412]', Icon: BarChart3 }
  }
  if (categoryAr.includes('الأندرويد') || categoryAr.includes('PWA')) {
    return { gradient: 'from-[#061c2e] via-[#0d3b5c] to-[#087f9c]', Icon: Smartphone }
  }
  return { gradient: 'from-[#04142c] via-[#072959] to-[#035699]', Icon: ShoppingBag }
}

function formatReadableDate(iso: string, locale: Locale): string {
  const ts = Date.parse(iso)
  if (Number.isNaN(ts)) return iso
  return new Date(ts).toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export default async function StaticArticleGuidePage({ params }: Props) {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const article = getStaticSeoArticleBySlug(slug)
  if (!article) notFound()

  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const BackArrow = isAr ? ArrowRight : ArrowLeft
  const sections = isAr ? article.sectionsAr : article.sectionsEn
  const relatedTool = getFreeToolBySlug(article.relatedToolSlug)
  const relatedIndustry = getIndustryBySlug(article.relatedIndustrySlug)
  const relatedArticles = article.relatedArticleSlugs
    .map((s) => getStaticSeoArticleBySlug(s))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))

  const articleUrl = `${SITE_URL}/${locale}/articles/guide/${article.slug}`
  const titleText = isAr ? article.titleAr : article.titleEn
  const descText = isAr ? article.seoDescAr : article.seoDescEn
  const heroVisual = getHeroVisual(article.categoryAr)
  const HeroIcon = heroVisual.Icon

  const tocItems = [
    { id: 'direct-answer', label: isAr ? 'الإجابة المباشرة والخلاصة' : 'Direct Practical Answer' },
    ...sections.map((sec, idx) => ({ id: `sec-${idx}`, label: sec.heading })),
    ...(article.faqs.length ? [{ id: 'guide-faqs', label: isAr ? 'الأسئلة الشائعة' : 'FAQ' }] : []),
  ]

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: titleText,
      description: descText,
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
      { name: isAr ? article.categoryAr : article.categoryEn, path: `/${locale}/articles/${article.clusterSlug}` },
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
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#f4f8fd] dark:bg-[#071222] pb-24">
      <GuideReadingProgressBar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* 1. CINEMATIC EDITORIAL ARTICLE HERO */}
      <header className={`relative overflow-hidden bg-gradient-to-br ${heroVisual.gradient} text-white pt-28 sm:pt-32 pb-20 sm:pb-24`}>
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage: 'radial-gradient(rgba(186,230,253,0.7) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="absolute -top-24 start-1/3 h-72 w-96 rounded-full bg-white/15 blur-[110px]" />
          <div className="absolute -bottom-24 end-1/4 h-64 w-80 rounded-full bg-sky-300/20 blur-[95px]" />
        </div>

        <div className="mx-auto max-w-[1240px] px-5 sm:px-8 lg:px-10 relative z-10 space-y-6">
          {/* Top Breadcrumbs + Back Link */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label={isAr ? 'مسار التنقل' : 'Breadcrumb'} className="flex flex-wrap items-center gap-2 text-xs font-bold text-sky-100/80">
              <Link href={`/${locale}`} className="hover:text-white transition-colors">
                {isAr ? 'الرئيسية' : 'Home'}
              </Link>
              <span aria-hidden="true">/</span>
              <Link href={`/${locale}/articles`} className="hover:text-white transition-colors">
                {isAr ? 'المقالات ومركز المحتوى' : 'Articles & Guides'}
              </Link>
              <span aria-hidden="true">/</span>
              <Link href={`/${locale}/articles/${article.clusterSlug}`} className="text-white hover:underline">
                {isAr ? article.categoryAr : article.categoryEn}
              </Link>
            </nav>

            <Link
              href={`/${locale}/articles`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-md transition-colors"
            >
              <BackArrow size={13} />
              <span>{isAr ? 'كل المقالات' : 'All Articles'}</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] items-end gap-6">
            <div className="max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-white backdrop-blur-md">
                  <HeroIcon size={13} />
                  <span>{isAr ? article.categoryAr : article.categoryEn}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/30 px-3 py-1 text-sky-100">
                  <Clock size={13} />
                  <span>{isAr ? `${article.readingMinutes} دقائق قراءة` : `${article.readingMinutes} min read`}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/30 px-3 py-1 text-sky-100">
                  <Calendar size={13} />
                  <span>{isAr ? `تحديث: ${formatReadableDate(article.updatedAt, locale)}` : `Updated: ${formatReadableDate(article.updatedAt, locale)}`}</span>
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl lg:text-[40px] font-black text-white leading-[1.22] tracking-tight">
                {titleText}
              </h1>

              <p className="text-sm sm:text-base text-sky-100/90 leading-relaxed max-w-2xl">
                {descText}
              </p>

              {/* Editorial Team Attribution */}
              <div className="pt-1 flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 border border-white/25 text-white">
                    <ShieldCheck size={17} />
                  </span>
                  <div className="text-xs">
                    <strong className="block font-black text-white">
                      {isAr ? 'فريق دعيدر للحلول البرمجية' : 'Daidar Editorial Team'}
                    </strong>
                    <span className="text-sky-100/75 font-medium">
                      {isAr ? 'دليل عملي موثّق للسوق المصري والعربي' : 'Verified practical guide for Egypt & MENA'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:pb-1">
              <GuideShareButtons title={titleText} url={articleUrl} isAr={isAr} />
            </div>
          </div>
        </div>
      </header>

      {/* 2. TWO-COLUMN EDITORIAL READER + STICKY SIDEBAR */}
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8 lg:px-10 -mt-10 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] items-start gap-8">
          {/* MAIN ARTICLE PAPER SHEET */}
          <article className="rounded-[28px] border border-[#dce8f5] dark:border-[#1b3457] bg-white dark:bg-[#0c1d35] p-6 sm:p-10 lg:p-12 shadow-[0_18px_48px_rgba(7,27,51,0.08)] space-y-10">
            {/* Direct Answer Executive Summary Box (AEO / AI Search Friendly) */}
            <section
              id="direct-answer"
              aria-label={isAr ? 'الخلاصة والإجابة المباشرة' : 'Direct Answer'}
              className="scroll-mt-28 rounded-2xl border border-sky-200/90 dark:border-sky-800/70 border-s-4 border-s-[#0088c2] bg-gradient-to-br from-[#f0f9ff] via-[#f7fcff] to-white dark:from-[#0e2644] dark:via-[#0c203a] dark:to-[#0c1d35] p-5 sm:p-6 shadow-sm space-y-2.5"
            >
              <p className="flex items-center gap-2 text-xs font-black text-[#0077b6] dark:text-[#38bdf8]">
                <Sparkles size={15} />
                <span>{isAr ? 'الإجابة المباشرة والخلاصة العملية' : 'Direct Practical Answer'}</span>
              </p>
              <p className="text-sm sm:text-[15.5px] leading-8 text-[#10263f] dark:text-[#e2eefb] font-semibold">
                {isAr ? article.directAnswerAr : article.directAnswerEn}
              </p>
            </section>

            {/* Mobile Quick TOC (<details> collapsible so zero mobile clutter) */}
            <details className="lg:hidden rounded-2xl border border-[#dce8f5] dark:border-[#1b3457] bg-[#f7fafd] dark:bg-[#081529] p-4">
              <summary className="flex items-center justify-between gap-2 text-xs font-black text-[#071B33] dark:text-white cursor-pointer list-none">
                <span className="inline-flex items-center gap-2">
                  <BookOpen size={14} className="text-[#0088c2]" />
                  <span>{isAr ? 'فهرس محتويات الدليل' : 'Table of Contents'}</span>
                </span>
                <ChevronDown size={15} />
              </summary>
              <ul className="mt-3 space-y-1.5 border-t border-[#e2ecf6] dark:border-[#173052] pt-3">
                {tocItems.map((item, idx) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`} className="flex items-center gap-2 py-1 text-xs font-bold text-[#0084d6] dark:text-[#38bdf8]">
                      <span className="font-mono text-[10px] opacity-70">{String(idx + 1).padStart(2, '0')}</span>
                      <span>{item.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </details>

            {/* Structured Numbered Body Sections */}
            <div className="space-y-10 divide-y divide-[#edf3fa] dark:divide-[#162d4e]">
              {sections.map((section, idx) => (
                <section
                  key={idx}
                  id={`sec-${idx}`}
                  className={`scroll-mt-28 space-y-4 ${idx > 0 ? 'pt-9' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-sky-50 dark:bg-sky-950/70 border border-sky-200/80 dark:border-sky-800/60 text-xs font-black font-mono text-[#0084d6] dark:text-[#38bdf8] mt-0.5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <h2 className="text-xl sm:text-[24px] font-black text-[#071B33] dark:text-white leading-snug">
                      {section.heading}
                    </h2>
                  </div>

                  <div className="space-y-4">
                    {section.paragraphs.map((p, pIdx) => (
                      <p
                        key={pIdx}
                        className="text-[15.5px] sm:text-[16.5px] leading-[1.95] text-[#2c435c] dark:text-[#c7dcf2] font-medium"
                      >
                        {p}
                      </p>
                    ))}
                  </div>

                  {section.bullets && section.bullets.length > 0 && (
                    <div className="rounded-2xl border border-[#e3edf7] dark:border-[#1a3357] bg-[#f8fbff] dark:bg-[#09182e] p-5 sm:p-6">
                      <ul className="space-y-3">
                        {section.bullets.map((bullet, bIdx) => (
                          <li
                            key={bIdx}
                            className="flex items-start gap-3 text-sm sm:text-[15.5px] leading-7 text-[#1a334e] dark:text-[#dceafb] font-semibold"
                          >
                            <CheckCircle2
                              size={18}
                              className="mt-1 shrink-0 text-emerald-600 dark:text-emerald-400"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              ))}
            </div>

            {/* Matjari CRO Banner (Verified Live Offer) */}
            <section className="relative overflow-hidden rounded-[26px] border border-sky-400/30 bg-gradient-to-br from-[#061830] via-[#0c2f57] to-[#0073b5] p-6 sm:p-8 text-white shadow-xl">
              <div
                className="pointer-events-none absolute inset-0 opacity-15"
                style={{
                  backgroundImage: 'radial-gradient(rgba(255,255,255,0.75) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              />
              <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-2.5 max-w-xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-xs font-extrabold text-sky-100">
                    <Store size={14} />
                    <span>{isAr ? 'منصة متجري من دعيدر' : 'Matjari by Daidar'}</span>
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black leading-snug">
                    {isAr
                      ? 'جرّب متجرك الإلكتروني مجانًا لمدة 14 يومًا'
                      : 'Try Your Online Store Free for 14 Days'}
                  </h2>
                  <p className="text-xs sm:text-sm leading-relaxed text-sky-100/90">
                    {isAr
                      ? 'بدون دفع مقدم · بدون خصم تلقائي · 0% عمولة على المبيعات · 5 تصميمات احترافية · رابط وQR وتثبيت PWA · الباقات تبدأ من 200 جنيه شهريًا.'
                      : 'No upfront card · No auto-charge · 0% sales commission · 5 themes · Short link, QR & PWA · Plans start from 200 EGP/month.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <Link
                    href={matjariTrialHref}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-white text-[#071B33] hover:bg-sky-50 px-5 text-sm font-black shadow-md transition-colors"
                  >
                    <span>{isAr ? 'ابدأ مجانًا الآن' : 'Start Free Now'}</span>
                    <Arrow size={15} />
                  </Link>
                  <Link
                    href={`/${locale}/pricing`}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-white/25 bg-white/10 hover:bg-white/20 px-4 text-sm font-bold text-white transition-colors"
                  >
                    <span>{isAr ? 'الأسعار الرسمية' : 'Pricing'}</span>
                  </Link>
                </div>
              </div>
            </section>

            {/* Interactive Collapsible FAQs */}
            {article.faqs.length > 0 && (
              <section id="guide-faqs" className="scroll-mt-28 space-y-4 pt-2">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-sky-50 dark:bg-sky-950/70 text-[#0084d6] dark:text-[#38bdf8]">
                    <HelpCircle size={18} />
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-[#071B33] dark:text-white">
                    {isAr ? 'الأسئلة الشائعة حول هذا الموضوع' : 'Frequently Asked Questions'}
                  </h2>
                </div>
                <div className="space-y-3">
                  {article.faqs.map((faq, idx) => (
                    <details
                      key={idx}
                      open={idx === 0}
                      className="group rounded-2xl border border-[#dce8f5] dark:border-[#1b3457] bg-[#f8fbff] dark:bg-[#09182e] open:bg-white dark:open:bg-[#0f2340] p-5 transition-colors"
                    >
                      <summary className="flex items-center justify-between gap-3 text-sm sm:text-base font-black text-[#071B33] dark:text-white cursor-pointer list-none">
                        <span>{isAr ? faq.qAr : faq.qEn}</span>
                        <ChevronDown size={17} className="shrink-0 text-[#0088c2] transition-transform group-open:rotate-180" />
                      </summary>
                      <p className="mt-3 pt-3 border-t border-[#e8f0f9] dark:border-[#193357] text-sm leading-7 text-[#435e7b] dark:text-[#b8d0e8] font-medium">
                        {isAr ? faq.aAr : faq.aEn}
                      </p>
                    </details>
                  ))}
                </div>
              </section>
            )}
          </article>

          {/* STICKY RIGHT/LEFT SIDEBAR */}
          <aside className="space-y-5 lg:sticky lg:top-24">
            <div className="hidden lg:block">
              <GuideTocSidebar items={tocItems} isAr={isAr} />
            </div>

            {/* Compact Sticky Matjari Free Trial Card */}
            <div className="rounded-2xl border border-sky-200 dark:border-[#1d395e] bg-gradient-to-br from-[#071B33] to-[#0e3461] p-5 text-white shadow-md space-y-3.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-black text-sky-200">
                <Store size={12} />
                <span>{isAr ? 'متجري السحابي' : 'Matjari Cloud'}</span>
              </span>
              <h3 className="text-base font-black leading-snug">
                {isAr ? 'أطلق متجرك الإلكتروني اليوم في 5 دقائق' : 'Launch Your Store in 5 Minutes'}
              </h3>
              <ul className="space-y-1.5 text-xs text-sky-100/90 font-semibold">
                <li>✓ {isAr ? '14 يومًا تجربة مجانية بدون دفع مقدم' : '14-day free trial, no card required'}</li>
                <li>✓ {isAr ? '0% عمولة على مبيعاتك' : '0% sales commission'}</li>
                <li>✓ {isAr ? 'تثبيت PWA باسم ولوجو متجرك' : 'Branded PWA installability'}</li>
              </ul>
              <Link
                href={matjariTrialHref}
                className="w-full inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#00a8e8] hover:bg-[#0094cf] text-xs font-black text-white shadow transition-colors"
              >
                <span>{isAr ? 'ابدأ تجربتك المجانية' : 'Start Free Trial'}</span>
                <Arrow size={14} />
              </Link>
            </div>

            {/* Related Tool & Industry Shortcuts */}
            {relatedTool && (
              <Link
                href={`/${locale}/tools/${relatedTool.slug}`}
                className="group block rounded-2xl border border-[#dce8f5] dark:border-[#1b3457] bg-white dark:bg-[#0c1d35] p-4 hover:border-[#38bdf8] shadow-xs transition-all"
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#0084d6] dark:text-[#38bdf8]">
                  <Wrench size={13} />
                  <span>{isAr ? 'أداة مجانية مرتبطة بالدليل' : 'Related Free Tool'}</span>
                </span>
                <p className="mt-1.5 text-sm font-black text-[#071B33] dark:text-white group-hover:text-[#0088c2] leading-snug">
                  {isAr ? relatedTool.titleAr : relatedTool.titleEn}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#0088c2] dark:text-[#38bdf8]">
                  <span>{isAr ? 'افتح الأداة مجانًا' : 'Open free tool'}</span>
                  <Arrow size={12} />
                </span>
              </Link>
            )}

            {relatedIndustry && (
              <Link
                href={`/${locale}/industries/${relatedIndustry.slug}`}
                className="group block rounded-2xl border border-[#dce8f5] dark:border-[#1b3457] bg-white dark:bg-[#0c1d35] p-4 hover:border-[#38bdf8] shadow-xs transition-all"
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400">
                  <Store size={13} />
                  <span>{isAr ? 'صفحة النشاط التجاري' : 'Industry Solution'}</span>
                </span>
                <p className="mt-1.5 text-sm font-black text-[#071B33] dark:text-white group-hover:text-[#0088c2] leading-snug">
                  {isAr ? relatedIndustry.nameAr : relatedIndustry.nameEn}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  <span>{isAr ? 'شاهد تفاصيل النشاط' : 'Explore niche'}</span>
                  <Arrow size={12} />
                </span>
              </Link>
            )}
          </aside>
        </div>

        {/* 3. RELATED GUIDES SECTION */}
        {relatedArticles.length > 0 && (
          <section className="mt-14 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-black text-[#071B33] dark:text-white">
                {isAr ? 'أدلة ومقالات مقترحة لك' : 'Recommended Further Reading'}
              </h2>
              <Link
                href={`/${locale}/articles`}
                className="inline-flex items-center gap-1.5 text-xs font-black text-[#0088c2] dark:text-[#38bdf8] hover:underline"
              >
                <span>{isAr ? 'عرض جميع المقالات' : 'Browse all articles'}</span>
                <Arrow size={13} />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {relatedArticles.map((rel) => {
                const relVisual = getHeroVisual(rel.categoryAr)
                const RelIcon = relVisual.Icon
                return (
                  <Link
                    key={rel.slug}
                    href={`/${locale}/articles/guide/${rel.slug}`}
                    className="group rounded-[22px] border border-[#dce8f5] dark:border-[#1b3457] bg-white dark:bg-[#0c1d35] overflow-hidden flex flex-col justify-between shadow-[0_6px_22px_rgba(7,27,51,0.05)] hover:shadow-[0_16px_36px_rgba(0,136,194,0.14)] hover:border-[#38bdf8] hover:-translate-y-0.5 transition-all"
                  >
                    <div className={`h-24 bg-gradient-to-br ${relVisual.gradient} p-4 flex items-center justify-between text-white`}>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-extrabold backdrop-blur-sm">
                        <RelIcon size={12} />
                        <span>{isAr ? rel.categoryAr : rel.categoryEn}</span>
                      </span>
                      <span className="text-[11px] font-bold text-white/85 flex items-center gap-1">
                        <Clock size={11} />
                        {isAr ? `${rel.readingMinutes} د` : `${rel.readingMinutes}m`}
                      </span>
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                      <h3 className="text-[15px] font-black text-[#071B33] dark:text-white group-hover:text-[#0088c2] dark:group-hover:text-[#38bdf8] leading-snug line-clamp-2">
                        {isAr ? rel.titleAr : rel.titleEn}
                      </h3>
                      <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#0088c2] dark:text-[#38bdf8]">
                        <span>{isAr ? 'اقرأ الدليل' : 'Read guide'}</span>
                        <Arrow size={13} />
                      </span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
