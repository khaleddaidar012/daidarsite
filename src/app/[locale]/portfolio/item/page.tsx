import type { Metadata } from 'next'
import type { Locale } from '@/types'
import { DynamicProjectClient } from '@/components/portfolio/DynamicProjectClient'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  return {
    title: locale === 'ar' ? 'تفاصيل المشروع | دعيدر للحلول البرمجية' : 'Project Details | Daidar Solutions',
    robots: { index: false, follow: true },
  }
}

export default async function DynamicPortfolioItemPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  return <DynamicProjectClient locale={locale} />
}
