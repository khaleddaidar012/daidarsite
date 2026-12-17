import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, BookOpen, Scale } from 'lucide-react'
import type { Locale } from '@/types'
import { ArticlesIndexClient } from '@/components/articles/ArticlesIndexClient'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { CONTENT_HUB_CLUSTERS } from '@/data/content-hub'
import { STATIC_SEO_ARTICLES } from '@/data/static-articles'
import { buildAlternates } from '@/lib/seo'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isArabic = locale === 'ar'

  return {
    title: isArabic ? 'مركز المحتوى والمقالات العملية' : 'Content Hub & Practical Articles',
    description: isArabic
      ? 'مركز محتوى وأدلة عملية من دعيدر للحلول البرمجية حول التجارة الإلكترونية، المواقع، أنظمة ERP/CRM، ونمو المتاجر في مصر.'
      : 'Daidar Solutions Content Hub: practical guides on e-commerce in Egypt, custom websites, ERP/CRM buying, and post-launch store growth.',
    alternates: buildAlternates(locale, '/articles'),
  }
}

export default async function ArticlesPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight

  return (
    <>
      <div className="pt-28 mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10 space-y-8">
        <Breadcrumbs
          locale={locale}
          items={[
            { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
            { name: isAr ? 'المقالات ومركز المحتوى' : 'Content Hub & Articles', path: `/${locale}/articles` },
          ]}
          className="mb-0"
        />

        {/* Topic Clusters Strip */}
        <section aria-label={isAr ? 'مجموعات الأدلة الموضوعية' : 'Topic Guide Clusters'} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {CONTENT_HUB_CLUSTERS.map((cluster) => (
            <Link
              key={cluster.slug}
              href={`/${locale}/articles/${cluster.slug}`}
              className="group rounded-[18px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] hover:border-[#08bde1] p-5 flex flex-col justify-between gap-3 transition-colors"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1] mb-2">
                  <BookOpen size={13} />
                  <span>{isAr ? 'دليل موضوعي' : 'Topic Hub'}</span>
                </span>
                <h2 className="text-[15.5px] font-extrabold text-[#11263c] dark:text-white group-hover:text-[#0088c2] leading-snug">
                  {isAr ? cluster.nameAr : cluster.nameEn}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#0088c2] dark:text-[#5bdcf1]">
                <span>{isAr ? 'استعرض الدليل' : 'Open Guide'}</span>
                <Arrow size={13} />
              </span>
            </Link>
          ))}

          <Link
            href={`/${locale}/compare/ecommerce-platforms-egypt`}
            className="group rounded-[18px] border border-[#08bde1]/40 bg-[#edf8fc] dark:bg-[#0c233a] hover:border-[#08bde1] p-5 flex flex-col justify-between gap-3 transition-colors"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#08708c] dark:text-[#5bdcf1] mb-2">
                <Scale size={13} />
                <span>{isAr ? 'مقارنة موضوعية' : 'Objective Comparison'}</span>
              </span>
              <h2 className="text-[15.5px] font-extrabold text-[#11263c] dark:text-white group-hover:text-[#0088c2] leading-snug">
                {isAr ? 'مقارنة منصات المتاجر الإلكترونية في مصر' : 'E-Commerce Platforms in Egypt'}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#0088c2] dark:text-[#5bdcf1]">
              <span>{isAr ? 'اقرأ المقارنة' : 'Read Comparison'}</span>
              <Arrow size={13} />
            </span>
          </Link>
        </section>

        {/* Featured Static SEO Guides (100% SSR Indexable) */}
        <section aria-label={isAr ? 'الأدلة العملية المميزة' : 'Featured Practical Guides'} className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-black text-[#071B33] dark:text-white">
              {isAr ? 'الأدلة العملية الكاملة للتجارة الإلكترونية في مصر' : 'Complete E-Commerce Guides for Egypt'}
            </h2>
            <span className="rounded-full bg-sky-500/10 px-3 py-1 text-xs font-bold text-sky-700 dark:text-sky-300">
              {isAr ? `${STATIC_SEO_ARTICLES.length} أدلة محدثة` : `${STATIC_SEO_ARTICLES.length} Updated Guides`}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {STATIC_SEO_ARTICLES.map((article) => (
              <Link
                key={article.slug}
                href={`/${locale}/articles/guide/${article.slug}`}
                className="group rounded-2xl border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] hover:border-[#08bde1] p-5 flex flex-col justify-between gap-3 transition-colors"
              >
                <div className="space-y-2">
                  <span className="inline-block rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                    {isAr ? article.categoryAr : article.categoryEn}
                  </span>
                  <h3 className="text-[15px] font-extrabold text-[#11263c] dark:text-white group-hover:text-[#0088c2] leading-snug">
                    {isAr ? article.titleAr : article.titleEn}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {isAr ? article.seoDescAr : article.seoDescEn}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0088c2] dark:text-[#5bdcf1]">
                  <span>{isAr ? 'اقرأ الدليل كاملًا' : 'Read full guide'}</span>
                  <Arrow size={13} />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
      <ArticlesIndexClient locale={locale} />
    </>
  )
}
