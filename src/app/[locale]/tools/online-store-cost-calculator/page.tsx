import type { Metadata } from 'next'
import type { Locale } from '@/types'
import { getFreeToolBySlug } from '@/data/tools'
import { buildAlternates, buildBreadcrumbJsonLd } from '@/lib/seo'
import { ToolShell } from '@/components/tools/ToolShell'
import { StoreCostTool } from '@/components/tools/StoreCostTool'

type Props = { params: Promise<{ locale: string }> }
const SLUG = 'online-store-cost-calculator'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const tool = getFreeToolBySlug(SLUG)!
  return {
    title: locale === 'ar' ? tool.seoTitleAr : tool.seoTitleEn,
    description: locale === 'ar' ? tool.seoDescAr : tool.seoDescEn,
    alternates: buildAlternates(locale, `/tools/${SLUG}`),
  }
}

export default async function StoreCostPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  const tool = getFreeToolBySlug(SLUG)!

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
    { name: isAr ? 'الأدوات المجانية' : 'Free Tools', path: `/${locale}/tools` },
    { name: isAr ? tool.titleAr : tool.titleEn, path: `/${locale}/tools/${SLUG}` },
  ])

  const faqs = isAr
    ? [
        {
          q: 'هل توجد عمولة على مبيعات المتجر في منصة متجري؟',
          a: 'لا، متجري يعمل باشتراك شهري واضح يبدأ من 200 ج.م شهريًا دون أي عمولة للمنصة على طلباتك، مع تجربة مجانية 14 يومًا.',
        },
        {
          q: 'متى أختار متجرًا مخصصًا بدل الباقات الجاهزة؟',
          a: 'إذا كان نشاطك يحتاج ربطًا مخصصًا مع نظام ERP خاص بك أو دورة عمل غير تقليدية، يمكنك طلب عرض سعر لمتجر مخصص من فريق دعيدر.',
        },
      ]
    : [
        {
          q: 'Does Matjari charge any commission on store orders?',
          a: 'No. Matjari uses transparent monthly plans starting at 200 EGP/month with 0% sales commission and a 14-day free trial.',
        },
        {
          q: 'When should I choose a custom online store?',
          a: 'Choose a custom build if your business requires custom ERP integrations or specialized operational workflows.',
        },
      ]

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <ToolShell
        locale={locale}
        category={isAr ? tool.categoryAr : tool.categoryEn}
        title={isAr ? tool.titleAr : tool.titleEn}
        description={isAr ? tool.shortDescAr : tool.shortDescEn}
        faqs={faqs}
      >
        <StoreCostTool locale={locale} />
      </ToolShell>
    </>
  )
}
