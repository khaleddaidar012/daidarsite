import type { Metadata } from 'next'
import type { Locale } from '@/types'
import { LISTED_FREE_TOOLS } from '@/data/tools'
import { buildAlternates } from '@/lib/seo'
import { ToolsHubClient } from '@/components/tools/ToolsHubClient'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  const count = LISTED_FREE_TOOLS.length
  return {
    title: isAr ? `${count} أداة وخدمة مجانية للتجار وأصحاب المشاريع` : `${count} Free Business, Store & Excel Tools`,
    description: isAr
      ? `مكتبة أدوات دعيدر المجانية 100% (${count} أداة): حاسبات تكلفة المواقع والمتاجر والأنظمة، حاسبات الأرباح والخصومات والمصروفات، مولد QR وواتساب وفواتير وكتالوج، ونماذج Excel جاهزة.`
      : `${count} free tools by Daidar Solutions: website/store/ERP cost estimators, profit/discount/expense calculators, QR/WhatsApp/invoice/catalog generators, and Excel templates.`,
    alternates: buildAlternates(locale, '/tools'),
  }
}

export default async function FreeToolsHubPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale

  return <ToolsHubClient locale={locale} />
}
