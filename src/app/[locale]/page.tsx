import type { Metadata } from 'next'
import type { Locale } from '@/types'
import { buildAlternates, buildOrganizationJsonLd, buildWebSiteJsonLd } from '@/lib/seo'
import { HeroSection } from '@/components/sections/HeroSection'
import { ServicesSection } from '@/components/sections/ServicesSection'
import { HubBannerSection } from '@/components/sections/HubBannerSection'
import { PortfolioPreview } from '@/components/sections/PortfolioPreview'
import { TestimonialsSection } from '@/components/sections/TestimonialsSection'
import { WhyDaidarSection } from '@/components/sections/WhyDaidarSection'
import { ProcessSection } from '@/components/sections/ProcessSection'
import { SolutionFinderSection } from '@/components/sections/SolutionFinderSection'
import { ArticlesPreview } from '@/components/sections/ArticlesPreview'
import { AboutSection } from '@/components/sections/AboutSection'
import { FaqSection } from '@/components/sections/FaqSection'
import { CtaSection } from '@/components/sections/CtaSection'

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
