import type { Metadata } from 'next'
import type { Locale } from '@/types'

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://daidarsoluations.com'
).replace(/\/+$/, '')

export const BRAND_NAME = {
  ar: 'دعيدر للحلول البرمجية',
  en: 'Daidar Solutions',
} as const

export function normalizeLocalePath(locale: Locale, subPath = ''): string {
  const clean = subPath.replace(/^\/+/, '').replace(/\/+$/, '')
  return clean ? `/${locale}/${clean}` : `/${locale}`
}

export function buildAlternates(
  locale: Locale,
  subPath = ''
): NonNullable<Metadata['alternates']> {
  const arPath = normalizeLocalePath('ar', subPath)
  const enPath = normalizeLocalePath('en', subPath)
  return {
    canonical: locale === 'en' ? enPath : arPath,
    languages: {
      ar: arPath,
      en: enPath,
      'x-default': arPath,
    },
  }
}

export function buildOrganizationJsonLd(locale: Locale) {
  const isArabic = locale === 'ar'
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: isArabic ? BRAND_NAME.ar : BRAND_NAME.en,
    alternateName: isArabic ? BRAND_NAME.en : BRAND_NAME.ar,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    areaServed: {
      '@type': 'Country',
      name: 'Egypt',
    },
    description: isArabic
      ? 'شركة برمجيات مصرية متخصصة في تطوير المواقع الإلكترونية، المتاجر الرقمية (منصة متجري)، الأنظمة الإدارية المخصصة (ERP / CRM)، ومنظومة دعيدر هب.'
      : 'Egyptian software studio building custom websites, online stores (Matjari), custom ERP/CRM systems, and the Daidar Hub cloud ecosystem.',
  }
}

export function buildWebSiteJsonLd(locale: Locale) {
  const isArabic = locale === 'ar'
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: isArabic ? BRAND_NAME.ar : BRAND_NAME.en,
    url: `${SITE_URL}/${locale}`,
    inLanguage: isArabic ? 'ar-EG' : 'en-US',
  }
}

export function buildMatjariSoftwareJsonLd(locale: Locale) {
  const isArabic = locale === 'ar'
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: isArabic ? 'متجري — منصة المتاجر الإلكترونية من دعيدر' : 'Matjari — E-Commerce Store Platform by Daidar',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, Android (PWA)',
    url: `${SITE_URL}/${locale}/hub/stores`,
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'EGP',
      lowPrice: '200',
      highPrice: '550',
      offerCount: '3',
    },
    provider: {
      '@type': 'Organization',
      name: isArabic ? BRAND_NAME.ar : BRAND_NAME.en,
      url: SITE_URL,
    },
  }
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  }
}

export function buildFaqJsonLd(faqs: Array<{ q: string; a: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  }
}

export function buildFreeToolJsonLd(params: {
  name: string
  description: string
  path: string
  locale: Locale
}) {
  const isArabic = params.locale === 'ar'
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: params.name,
    description: params.description,
    url: `${SITE_URL}${params.path}`,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    inLanguage: isArabic ? 'ar-EG' : 'en-US',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EGP',
    },
    provider: {
      '@type': 'Organization',
      name: isArabic ? BRAND_NAME.ar : BRAND_NAME.en,
      url: SITE_URL,
    },
  }
}

export function buildServiceJsonLd(params: {
  name: string
  description: string
  path: string
  locale: Locale
}) {
  const isArabic = params.locale === 'ar'
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: params.name,
    description: params.description,
    url: `${SITE_URL}${params.path}`,
    areaServed: {
      '@type': 'Country',
      name: 'Egypt',
    },
    provider: {
      '@type': 'Organization',
      name: isArabic ? BRAND_NAME.ar : BRAND_NAME.en,
      url: SITE_URL,
    },
  }
}
