import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, BookOpen, Scale } from 'lucide-react'
import type { Locale } from '@/types'
import { ArticlesIndexClient } from '@/components/articles/ArticlesIndexClient'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { CONTENT_HUB_CLUSTERS } from '@/data/content-hub'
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
      </div>
      <ArticlesIndexClient locale={locale} />
    </>
  )
}
