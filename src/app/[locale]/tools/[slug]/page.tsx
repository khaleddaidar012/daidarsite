import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { Locale } from '@/types'
import { FREE_TOOLS, getFreeToolBySlug } from '@/data/tools'
import { buildAlternates, buildBreadcrumbJsonLd, buildFaqJsonLd, buildFreeToolJsonLd } from '@/lib/seo'
import { ToolMeasurement } from '@/components/tools/ToolMeasurement'
import { ToolShell } from '@/components/tools/ToolShell'
import { ToolRenderer } from '@/components/tools/ToolRenderer'

type Props = {
  params: Promise<{ locale: string; slug: string }>
}

export const dynamicParams = false

export async function generateStaticParams() {
  return FREE_TOOLS.flatMap((tool) => [
    { locale: 'ar', slug: tool.slug },
    { locale: 'en', slug: tool.slug },
  ])
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const tool = getFreeToolBySlug(slug)
  if (!tool) return {}
  return {
    title: locale === 'ar' ? tool.seoTitleAr : tool.seoTitleEn,
    description: locale === 'ar' ? tool.seoDescAr : tool.seoDescEn,
    alternates: buildAlternates(locale, `/tools/${tool.slug}`),
  }
}

export default async function FreeToolDetailPage({ params }: Props) {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const tool = getFreeToolBySlug(slug)
  if (!tool) notFound()

  const isAr = locale === 'ar'
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
    { name: isAr ? 'الأدوات المجانية' : 'Free Tools', path: `/${locale}/tools` },
    { name: isAr ? tool.titleAr : tool.titleEn, path: `/${locale}/tools/${tool.slug}` },
  ])

  const faqs = tool.faqs.map((f) => ({
    q: isAr ? f.qAr : f.qEn,
    a: isAr ? f.aAr : f.aEn,
  }))

  const jsonLd = [
    breadcrumb,
    buildFreeToolJsonLd({
      name: isAr ? tool.titleAr : tool.titleEn,
      description: isAr ? tool.seoDescAr : tool.seoDescEn,
      path: `/${locale}/tools/${tool.slug}`,
      locale,
    }),
    ...(faqs.length ? [buildFaqJsonLd(faqs)] : []),
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ToolMeasurement slug={tool.slug} instant={tool.categoryId === "cost" || tool.categoryId === "commerce"} ar={isAr}>
      <ToolShell
        locale={locale}
        slug={tool.slug}
        category={isAr ? tool.categoryAr : tool.categoryEn}
        title={isAr ? tool.titleAr : tool.titleEn}
        description={isAr ? tool.shortDescAr : tool.shortDescEn}
        faqs={faqs}
      >
        <ToolRenderer slug={tool.slug} locale={locale} />
      </ToolShell>
      </ToolMeasurement>
    </>
  )
}
