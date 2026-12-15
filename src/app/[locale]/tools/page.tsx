import type { Metadata } from 'next'
import { Sparkles } from 'lucide-react'
import type { Locale } from '@/types'
import { LISTED_FREE_TOOLS } from '@/data/tools'
import { buildAlternates, buildBreadcrumbJsonLd } from '@/lib/seo'
import { ToolsHubClient } from '@/components/tools/ToolsHubClient'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  return {
    title: isAr ? '20 أداة وخدمة مجانية للتجار وأصحاب المشاريع' : '20 Free Business, Store & Excel Tools',
    description: isAr
      ? 'مكتبة أدوات دعيدر المجانية 100%: حاسبات تكلفة المواقع والمتاجر والأنظمة، حاسبات الأرباح والخصومات والأقساط، مولد QR وواتساب وفواتير وكتالوج، ونماذج Excel جاهزة.'
      : '20 free tools by Daidar Solutions: website/store/ERP cost estimators, profit/discount/break-even calculators, QR/WhatsApp/invoice/catalog generators, and Excel templates.',
    alternates: buildAlternates(locale, '/tools'),
  }
}

export default async function FreeToolsHubPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
    { name: isAr ? 'الأدوات المجانية' : 'Free Tools', path: `/${locale}/tools` },
  ])

  return (
    <div className="pt-24 pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <header className="text-center max-w-3xl mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0099DC]/10 px-4 py-1.5 text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-4">
            <Sparkles size={14} />
            <span>
              {isAr
                ? `${LISTED_FREE_TOOLS.length} أداة مجانية 100% بدون تسجيل`
                : `${LISTED_FREE_TOOLS.length} Free Tools — No Signup Required`}
            </span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-[#071B33] dark:text-white leading-tight mb-4">
            {isAr ? 'أدوات وخدمات دعيدر المجانية' : 'Daidar Free Business Tools'}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            {isAr
              ? 'حاسبات تكلفة، حاسبات تجارية للمحلات، مولدات عملية للطباعة والتسويق، ونماذج Excel جاهزة للتحميل الفوري.'
              : 'Cost estimators, retail calculators, printable generators, and downloadable Excel templates built for merchants in Egypt.'}
          </p>
        </header>

        <ToolsHubClient locale={locale} />
      </div>
    </div>
  )
}
