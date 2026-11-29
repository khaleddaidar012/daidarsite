import type { Metadata } from 'next'
import type { Locale } from '@/types'
import { HeroSection } from '@/components/sections/HeroSection'
import { ServicesSection } from '@/components/sections/ServicesSection'
import { HubBannerSection } from '@/components/sections/HubBannerSection'
import { PortfolioPreview } from '@/components/sections/PortfolioPreview'
import { ProcessSection } from '@/components/sections/ProcessSection'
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
    title: isArabic
      ? 'دعيدر للحلول البرمجية | نحوّل أفكارك إلى حلول رقمية تنمي أعمالك'
      : 'Daidar Solutions | Turning Your Ideas Into Digital Solutions',
    description: isArabic
      ? 'دعيدر للحلول البرمجية تقدم مواقع إلكترونية، متاجر إلكترونية، أنظمة إدارة أعمال مخصصة وحلول SaaS ومنظومة دعيدر هب.'
      : 'Daidar Solutions builds custom websites, online stores, ERP/CRM systems, SaaS platforms, and the Daidar Hub ecosystem.',
  }
}

export default async function HomePage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale

  return (
    <>
      <HeroSection locale={locale} />
      <ServicesSection locale={locale} />
      <HubBannerSection locale={locale} />
      <PortfolioPreview locale={locale} />
      <ProcessSection locale={locale} />
      <ArticlesPreview locale={locale} />
      <AboutSection locale={locale} />
      <FaqSection locale={locale} />
      <CtaSection locale={locale} />
    </>
  )
}
