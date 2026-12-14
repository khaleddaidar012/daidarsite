import type { Metadata } from 'next'
import type { Locale } from '@/types'
import HubWorkspace from '@/components/ecosystem/HubWorkspace'
import { buildAlternates } from '@/lib/seo'

type Props = { params: Promise<{ locale: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const ar = locale === 'ar'
  return {
    title: ar ? 'دعيدر هب — أنظمتك واشتراكاتك' : 'Daidar Hub — Systems & Subscriptions',
    description: ar ? 'اختر نظامك ونظّم اشتراك دعيدر هب.' : 'Choose your system and manage your Daidar Hub subscription.',
    alternates: buildAlternates(locale, '/hub'),
  }
}
export default async function HubPage({ params }: Props) {
  const { locale } = await params
  return <HubWorkspace locale={locale === 'en' ? 'en' : 'ar'} />
}
