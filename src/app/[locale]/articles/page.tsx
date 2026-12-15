import type { Metadata } from 'next'
import type { Locale } from '@/types'
import { ArticlesIndexClient } from '@/components/articles/ArticlesIndexClient'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { buildAlternates } from '@/lib/seo'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isArabic = locale === 'ar'

  return {
    title: isArabic ? 'المقالات والأدلة العملية' : 'Articles & Practical Guides',
    description: isArabic
      ? 'مقالات وأدلة عملية من دعيدر للحلول البرمجية حول المواقع الإلكترونية، المتاجر، والأنظمة الرقمية.'
      : 'Practical articles and guides from Daidar Solutions on websites, online stores, and custom business systems.',
    alternates: buildAlternates(locale, '/articles'),
  }
}

export default async function ArticlesPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'

  return (
    <>
      <div className="pt-28 mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <Breadcrumbs
          locale={locale}
          items={[
            { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
            { name: isAr ? 'المقالات' : 'Articles', path: `/${locale}/articles` },
          ]}
          className="mb-0"
        />
      </div>
      <ArticlesIndexClient locale={locale} />
    </>
  )
}
