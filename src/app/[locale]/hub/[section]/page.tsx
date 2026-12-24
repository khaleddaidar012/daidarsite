import type { Metadata } from 'next';
import HubWorkspace from '@/components/ecosystem/HubWorkspace';
import { SITE_URL } from '@/lib/seo';
import { hubSections, type HubSection } from '../../../../../shared/hub-navigation';
import { getHubServiceBySlug } from '../../../../../shared/hub-service-registry';

export const dynamicParams = false;

const PRIVATE_HUB_SECTIONS = new Set<string>([
  'admin',
  'dashboard',
  'my-services',
  'subscriptions',
  'account',
  'partners',
  'login',
]);

const SECTION_TITLES: Record<string, { ar: string; en: string }> = {
  admin: { ar: 'دعيدر هب — لوحة الإدارة', en: 'Daidar Hub — Admin' },
  dashboard: { ar: 'خدماتي — دعيدر هب', en: 'My Services — Daidar Hub' },
  'my-services': { ar: 'خدماتي — دعيدر هب', en: 'My Services — Daidar Hub' },
  subscriptions: { ar: 'الاشتراكات والطلبات — دعيدر هب', en: 'Subscriptions — Daidar Hub' },
  account: { ar: 'حسابي — دعيدر هب', en: 'Account — Daidar Hub' },
  partners: { ar: 'شركاء دعيدر والأكاديمية — دعيدر هب', en: 'Daidar Partners & Academy — Daidar Hub' },
  login: { ar: 'تسجيل الدخول — دعيدر هب', en: 'Sign In — Daidar Hub' },
  services: { ar: 'استكشف خدمات دعيدر هب', en: 'Explore Daidar Hub Services' },
  systems: { ar: 'دعيدر فلو (D Flow) — دعيدر هب', en: 'D Flow Systems — Daidar Hub' },
  'other-services': { ar: 'مركز المساعدة والخدمات المخصصة — دعيدر هب', en: 'Help & Custom Services — Daidar Hub' },
};

export function generateStaticParams() {
  return hubSections.filter((section) => section !== 'stores').map((section) => ({ section }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; section: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, section } = await params;
  const locale = rawLocale === 'en' ? 'en' : 'ar';

  const svc = getHubServiceBySlug(section);
  const titlePair = SECTION_TITLES[section];
  const title = titlePair
    ? titlePair[locale]
    : svc
    ? `${locale === 'ar' ? svc.labelAr : svc.labelEn} — ${locale === 'ar' ? 'دعيدر هب' : 'Daidar Hub'}`
    : locale === 'en'
    ? 'Daidar Hub'
    : 'دعيدر هب';

  if (PRIVATE_HUB_SECTIONS.has(section)) {
    return {
      title,
      robots: { index: false, follow: false },
    };
  }

  return {
    title,
    description: svc ? (locale === 'ar' ? svc.taglineAr : svc.taglineEn) : undefined,
    alternates: { canonical: `${SITE_URL}/${locale}/hub/${section}` },
    robots: { index: false, follow: true },
  };
}

export default async function HubSectionPage({
  params,
}: {
  params: Promise<{ locale: string; section: string }>;
}) {
  const { locale, section } = await params;
  return <HubWorkspace locale={locale === 'en' ? 'en' : 'ar'} section={section as HubSection} />;
}
