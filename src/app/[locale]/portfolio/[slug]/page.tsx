import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { Locale } from '@/types'
import { getProjectBySlug, getPublishedProjects } from '@/data/projects'
import { ProjectDetail } from '@/components/portfolio/ProjectDetail'
import { buildAlternates, buildBreadcrumbJsonLd, SITE_URL } from '@/lib/seo'

type Props = {
  params: Promise<{ locale: string; slug: string }>
}

export async function generateStaticParams() {
  const projects = getPublishedProjects()
  return [
    ...projects.map((p) => ({ locale: 'ar', slug: p.slug })),
    ...projects.map((p) => ({ locale: 'en', slug: p.slug })),
  ]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const project = getProjectBySlug(slug)
  if (!project) return {}

  const isArabic = locale === 'ar'
  const title = isArabic
    ? project.seoTitleAr || project.titleAr
    : project.seoTitleEn || project.titleEn
  const description = isArabic
    ? project.seoDescriptionAr || project.descriptionAr
    : project.seoDescriptionEn || project.descriptionEn
  const ogImage = project.image
    ? project.image.startsWith('http')
      ? project.image
      : `${SITE_URL}${project.image.startsWith('/') ? '' : '/'}${project.image}`
    : `${SITE_URL}/logo.png`

  return {
    title,
    description,
    alternates: buildAlternates(locale, `/portfolio/${project.slug}`),
    openGraph: {
      title,
      description,
      type: 'article',
      url: `${SITE_URL}/${locale}/portfolio/${project.slug}`,
      images: [
        {
          url: ogImage,
          alt: isArabic ? project.titleAr : project.titleEn,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  }
}

export default async function ProjectPage({ params }: Props) {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const project = getProjectBySlug(slug)
  if (!project) notFound()

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: locale === 'ar' ? 'الرئيسية' : 'Home', path: `/${locale}` },
    { name: locale === 'ar' ? 'أعمالنا' : 'Portfolio', path: `/${locale}/portfolio` },
    {
      name: locale === 'ar' ? project.titleAr : project.titleEn,
      path: `/${locale}/portfolio/${project.slug}`,
    },
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />
      <ProjectDetail locale={locale} project={project} />
    </>
  )
}
