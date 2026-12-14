import type { Metadata } from 'next'
import type { Locale } from '@/types'
import { getFreeToolBySlug } from '@/data/tools'
import { buildAlternates, buildBreadcrumbJsonLd } from '@/lib/seo'
import { ToolShell } from '@/components/tools/ToolShell'
import { ProfitMarginTool } from '@/components/tools/ProfitMarginTool'

type Props = { params: Promise<{ locale: string }> }
const SLUG = 'profit-margin-calculator'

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

export default async function ProfitMarginPage({ params }: Props) {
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
          q: 'ما الفرق بين هامش الربح (Margin) ونسبة الإضافة (Markup)؟',
          a: 'هامش الربح يُحسب بقسمة صافي الربح على سعر البيع، بينما نسبة الإضافة تُحسب بقسمة صافي الربح على سعر التكلفة. مثلًا لو التكلفة 200 ج.م والبيع 300 ج.م، فهامش الربح 33.3% ونسبة الإضافة 50%.',
        },
        {
          q: 'هل يجب إضافة تكلفة التغليف أو الشحن داخل المصروفات الإضافية؟',
          a: 'نعم، إدخال مصروفات التغليف أو التوصيل التي يتحملها المتجر يعطيك صافي الربح الحقيقي للقطعة بدقة.',
        },
      ]
    : [
        {
          q: 'What is the difference between Profit Margin and Markup?',
          a: 'Profit Margin divides net profit by the selling price, while Markup divides net profit by total cost.',
        },
        {
          q: 'Should I include packaging in extra costs?',
          a: 'Yes, adding packaging or merchant-covered handling fees gives you your true net profit per unit.',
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
        <ProfitMarginTool locale={locale} />
      </ToolShell>
    </>
  )
}
