import type { Metadata } from 'next'
import dynamic from 'next/dynamic'
import type { Locale } from '@/types'
import { buildAlternates, buildOrganizationJsonLd, buildWebSiteJsonLd } from '@/lib/seo'
import { HeroSection } from '@/components/sections/HeroSection'
import { ServicesSection } from '@/components/sections/ServicesSection'
import { HubBannerSection } from '@/components/sections/HubBannerSection'
import { AboutSection } from '@/components/sections/AboutSection'
import { CtaSection } from '@/components/sections/CtaSection'

// Code-split heavy below-the-fold interactive sections while keeping full SSR HTML for SEO
const PortfolioPreview = dynamic(() =>
  import('@/components/sections/PortfolioPreview').then((m) => m.PortfolioPreview)
)
const TestimonialsSection = dynamic(() =>
  import('@/components/sections/TestimonialsSection').then((m) => m.TestimonialsSection)
)
const WhyDaidarSection = dynamic(() =>
  import('@/components/sections/WhyDaidarSection').then((m) => m.WhyDaidarSection)
)
const ProcessSection = dynamic(() =>
  import('@/components/sections/ProcessSection').then((m) => m.ProcessSection)
)
const SolutionFinderSection = dynamic(() =>
  import('@/components/sections/SolutionFinderSection').then((m) => m.SolutionFinderSection)
)
const ArticlesPreview = dynamic(() =>
  import('@/components/sections/ArticlesPreview').then((m) => m.ArticlesPreview)
)
const FaqSection = dynamic(() =>
  import('@/components/sections/FaqSection').then((m) => m.FaqSection)
)

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isArabic = locale === 'ar'

  return {
    title: {
      absolute: isArabic
        ? 'دعيدر للحلول البرمجية | نحوّل أفكارك إلى حلول رقمية تنمّي أعمالك'
        : 'Daidar Solutions | Turning Your Ideas Into Digital Solutions',
    },
    description: isArabic
      ? 'نطوّر مواقع إلكترونية ومتاجر رقمية وأنظمة إدارة أعمال متكاملة (ERP / CRM) ومنظومة دعيدر هب ومنصة متجري لمساعدة نشاطك على النمو بثقة.'
      : 'Daidar Solutions builds custom websites, online stores, ERP/CRM systems, SaaS platforms, and the Daidar Hub cloud ecosystem.',
    alternates: buildAlternates(locale, ''),
  }
}

export default async function HomePage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale

  const jsonLd = [buildOrganizationJsonLd(locale), buildWebSiteJsonLd(locale)]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HeroSection locale={locale} />
      <ServicesSection locale={locale} />
      <HubBannerSection locale={locale} />
      <PortfolioPreview locale={locale} />
      <TestimonialsSection locale={locale} />
      <WhyDaidarSection locale={locale} />
      <ProcessSection locale={locale} />
      <SolutionFinderSection locale={locale} />
      <ArticlesPreview locale={locale} />
      <AboutSection locale={locale} />
      <FaqSection locale={locale} />
      <CtaSection locale={locale} />
    </>
  )
}
