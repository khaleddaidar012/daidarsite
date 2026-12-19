import type { Metadata } from 'next'
import type { Locale } from '@/types'
import {
  ArticlesIndexClient,
  type StaticGuideCardItem,
  type TopicClusterCardItem,
} from '@/components/articles/ArticlesIndexClient'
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

  const staticGuides: StaticGuideCardItem[] = STATIC_SEO_ARTICLES.map((a) => ({
    slug: a.slug,
    clusterSlug: a.clusterSlug,
    categoryAr: a.categoryAr,
    categoryEn: a.categoryEn,
    titleAr: a.titleAr,
    titleEn: a.titleEn,
    descAr: a.seoDescAr,
    descEn: a.seoDescEn,
    directAnswerAr: a.directAnswerAr,
    directAnswerEn: a.directAnswerEn,
    readingMinutes: a.readingMinutes,
    updatedAt: a.updatedAt,
  }))

  const topicClusters: TopicClusterCardItem[] = CONTENT_HUB_CLUSTERS.map((c) => ({
    slug: c.slug,
    nameAr: c.nameAr,
    nameEn: c.nameEn,
    subtitleAr: c.seoDescAr,
    subtitleEn: c.seoDescEn,
  }))

  return (
    <ArticlesIndexClient
      locale={locale}
      staticGuides={staticGuides}
      topicClusters={topicClusters}
    />
  )
}
