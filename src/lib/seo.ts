import type { Metadata } from 'next'
import type { Locale } from '@/types'
import { STORE_PLANS } from '../../matjari/lib/subscription-plans'
import { systemManagementPlans } from '@/lib/system-management'
import { DAIDAR_BRAND_ENTITY } from '@/data/brand-entity'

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
    '@id': DAIDAR_BRAND_ENTITY.entityId,
    name: isArabic ? DAIDAR_BRAND_ENTITY.nameAr : DAIDAR_BRAND_ENTITY.nameEn,
    alternateName: [...DAIDAR_BRAND_ENTITY.alternateNames],
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    sameAs: [...DAIDAR_BRAND_ENTITY.sameAs],
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: DAIDAR_BRAND_ENTITY.contact.phoneE164,
      email: DAIDAR_BRAND_ENTITY.contact.email,
      contactType: 'customer service',
      availableLanguage: ['Arabic', 'English'],
      areaServed: DAIDAR_BRAND_ENTITY.locationModel.countryCode,
    },
    areaServed: [
      {
        '@type': 'AdministrativeArea',
        name: isArabic ? 'دمياط ودمياط الجديدة' : 'Damietta & New Damietta',
      },
      {
        '@type': 'Country',
        name: isArabic ? DAIDAR_BRAND_ENTITY.locationModel.countryNameAr : DAIDAR_BRAND_ENTITY.locationModel.countryNameEn,
      },
    ],
    description: isArabic
      ? 'شركة حلول برمجية مصرية متخصصة في تطوير المواقع الإلكترونية، المتاجر الرقمية (منصة متجري)، الأنظمة الإدارية المخصصة (ERP / CRM)، ومنظومة دعيدر هب — بأولوية محلية في دمياط ودمياط الجديدة وخدمة أونلاين لجميع محافظات مصر.'
      : 'Egyptian software company building custom websites, Matjari cloud stores, custom ERP/CRM systems, and the Daidar Hub ecosystem—focused on Damietta & New Damietta with online delivery across Egypt.',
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
  const plans = Object.values(STORE_PLANS)
  const prices = plans.map((p) => p.monthlyPrice)
  const lowPrice = Math.min(...prices)
  const highPrice = Math.max(...prices)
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
      lowPrice: String(lowPrice),
      highPrice: String(highPrice),
      offerCount: String(plans.length),
      offers: plans.map((plan) => ({
        '@type': 'Offer',
        name: isArabic ? `متجري — الباقة ${plan.nameAr}` : `Matjari — ${plan.nameEn} Plan`,
        price: String(plan.monthlyPrice),
        priceCurrency: plan.currency,
        url: `${SITE_URL}/${locale}/pricing`,
        availability: 'https://schema.org/InStock',
      })),
    },
    provider: {
      '@type': 'Organization',
      name: isArabic ? BRAND_NAME.ar : BRAND_NAME.en,
      url: SITE_URL,
    },
  }
}

export function buildPricingCatalogJsonLd(locale: Locale) {
  const isArabic = locale === 'ar'
  const storeOffers = Object.values(STORE_PLANS).map((plan) => ({
    '@type': 'Offer',
    name: isArabic
      ? `منصة متجري — الباقة ${plan.nameAr} (حتى ${plan.activeProductLimit} منتج نشط)`
      : `Matjari Cloud Store — ${plan.nameEn} Plan (up to ${plan.activeProductLimit} active products)`,
    price: String(plan.monthlyPrice),
    priceCurrency: plan.currency,
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      price: plan.monthlyPrice,
      priceCurrency: plan.currency,
      unitCode: 'MON',
    },
    url: `${SITE_URL}/${locale}/hub/stores`,
    availability: 'https://schema.org/InStock',
  }))

  const managementOffers = systemManagementPlans.map((plan) => ({
    '@type': 'Offer',
    name: isArabic
      ? `خدمة إدارة السيستم اليومية — ${plan.hours} ${plan.hours === 1 ? 'ساعة' : 'ساعات'} يوميًا`
      : `Daily System Management — ${plan.hours} hr/day`,
    price: String(plan.price),
    priceCurrency: 'EGP',
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      price: plan.price,
      priceCurrency: 'EGP',
      unitCode: 'MON',
    },
    url: `${SITE_URL}/${locale}/hub`,
    availability: 'https://schema.org/InStock',
  }))

  return {
    '@context': 'https://schema.org',
    '@type': 'OfferCatalog',
    name: isArabic
      ? 'الأسعار الرسمية لمنصة متجري وخدمات دعيدر للحلول البرمجية في مصر (بالجنيه المصري)'
      : 'Official Egypt Pricing Catalog — Matjari & Daidar Solutions (EGP)',
    url: `${SITE_URL}/${locale}/pricing`,
    itemListElement: [...storeOffers, ...managementOffers],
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
