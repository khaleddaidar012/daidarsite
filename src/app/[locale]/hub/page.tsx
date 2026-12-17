import type { Metadata } from 'next'
import type { Locale } from '@/types'
import HubWorkspace from '@/components/ecosystem/HubWorkspace'
import { buildAlternates, buildBreadcrumbJsonLd, SITE_URL } from '@/lib/seo'

type Props = { params: Promise<{ locale: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const ar = locale === 'ar'
  return {
    title: ar ? 'دعيدر هب — أنظمتك واشتراكاتك' : 'Daidar Hub — Systems & Subscriptions',
    description: ar ? 'اختر نظامك ونظّم اشتراك دعيدر هب ومنصة متجري من لوحة واحدة.' : 'Choose your system and manage your Daidar Hub and Matjari subscriptions from one dashboard.',
    alternates: buildAlternates(locale, '/hub'),
  }
}
export default async function HubPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: isAr ? 'دعيدر هب — منصة الأنظمة والاشتراكات' : 'Daidar Hub — Cloud Systems & Subscriptions',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: `${SITE_URL}/${locale}/hub`,
      provider: {
        '@type': 'Organization',
        name: isAr ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions',
        url: SITE_URL,
      },
    },
    buildBreadcrumbJsonLd([
      { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
      { name: isAr ? 'دعيدر هب' : 'Daidar Hub', path: `/${locale}/hub` },
    ]),
  ]
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HubWorkspace locale={locale} />
    </>
  )
}
