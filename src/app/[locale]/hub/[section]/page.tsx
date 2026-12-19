import type { Metadata } from 'next'
import HubWorkspace from '@/components/ecosystem/HubWorkspace'
import { SITE_URL } from '@/lib/seo'
import { hubSections, type HubSection } from '../../../../../shared/hub-navigation'

export const dynamicParams = false

const PRIVATE_HUB_SECTIONS = new Set<string>([
  'admin',
  'dashboard',
  'my-services',
  'subscriptions',
  'account',
  'partners',
  'login',
])

const SECTION_TITLES: Record<string, { ar: string; en: string }> = {
  admin: { ar: 'دعيدر هب — لوحة الإدارة', en: 'Daidar Hub — Admin' },
  dashboard: { ar: 'لوحة العميل — دعيدر هب', en: 'Customer Dashboard — Daidar Hub' },
  'my-services': { ar: 'خدماتي — دعيدر هب', en: 'My Services — Daidar Hub' },
  subscriptions: { ar: 'الاشتراكات — دعيدر هب', en: 'Subscriptions — Daidar Hub' },
  account: { ar: 'حسابي — دعيدر هب', en: 'Account — Daidar Hub' },
  partners: { ar: 'شركاء دعيدر والأكاديمية — دعيدر هب', en: 'Daidar Partners & Academy — Daidar Hub' },
  login: { ar: 'تسجيل الدخول — دعيدر هب', en: 'Sign In — Daidar Hub' },
  services: { ar: 'خدمات دعيدر هب', en: 'Daidar Hub Services' },
  systems: { ar: 'أنظمة دعيدر هب', en: 'Daidar Hub Systems' },
  'other-services': { ar: 'خدمات إضافية — دعيدر هب', en: 'Additional Services — Daidar Hub' },
}

export function generateStaticParams() {
  return hubSections.filter((section) => section !== 'stores').map((section) => ({ section }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; section: string }>
}): Promise<Metadata> {
  const { locale: rawLocale, section } = await params
  const locale = rawLocale === 'en' ? 'en' : 'ar'
  const titlePair = SECTION_TITLES[section]
  const title = titlePair ? titlePair[locale] : locale === 'en' ? 'Daidar Hub' : 'دعيدر هب'

  if (PRIVATE_HUB_SECTIONS.has(section)) {
    return {
      title,
      robots: { index: false, follow: false },
    }
  }

  return {
    title,
    alternates: { canonical: `${SITE_URL}/${locale}/hub` },
    robots: { index: false, follow: true },
  }
}

export default async function HubSectionPage({
  params,
}: {
  params: Promise<{ locale: string; section: string }>
}) {
  const { locale, section } = await params
  return <HubWorkspace locale={locale === 'en' ? 'en' : 'ar'} section={section as HubSection} />
}
