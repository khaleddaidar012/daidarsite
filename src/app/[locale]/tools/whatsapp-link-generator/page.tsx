import type { Metadata } from 'next'
import type { Locale } from '@/types'
import { getFreeToolBySlug } from '@/data/tools'
import { buildAlternates, buildBreadcrumbJsonLd } from '@/lib/seo'
import { ToolShell } from '@/components/tools/ToolShell'
import { WhatsAppLinkTool } from '@/components/tools/WhatsAppLinkTool'

type Props = { params: Promise<{ locale: string }> }
const SLUG = 'whatsapp-link-generator'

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

export default async function WhatsAppLinkPage({ params }: Props) {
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
          q: 'هل الرابط الناتج يعمل على واتساب العادي وواتساب بزنس؟',
          a: 'نعم، روابط wa.me الرسمية تعمل على تطبيق واتساب وواتساب بزنس على أندرويد وآيفون وواتساب ويب بدون أي وسيط.',
        },
        {
          q: 'هل يتم حفظ رقم هاتفي على الخادم؟',
          a: 'لا، يتم توليد الرابط محليًا بالكامل داخل متصفحك دون إرسال رقمك أو رسالتك لأي خادم.',
        },
      ]
    : [
        {
          q: 'Does the generated link work with both WhatsApp and WhatsApp Business?',
          a: 'Yes, official wa.me links work on Android, iOS, and WhatsApp Web directly.',
        },
        {
          q: 'Is my phone number stored anywhere?',
          a: 'No. The link is generated entirely in your browser and never sent to any server.',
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
        <WhatsAppLinkTool locale={locale} />
      </ToolShell>
    </>
  )
}
