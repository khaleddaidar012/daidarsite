import type { Metadata } from 'next'
import type { Locale } from '@/types'
import { SiteChrome } from '@/components/layout/SiteChrome'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { WhatsAppButton } from '@/components/ui/WhatsAppButton'
import { LocaleAttributes } from '@/components/providers/LocaleAttributes'
import { ScrollProgressBar } from '@/components/motion/MotionPrimitives'
import { SeoConversionTracker } from '@/components/seo/SeoConversionTracker'

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export async function generateStaticParams() {
  return [{ locale: 'ar' }, { locale: 'en' }]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isArabic = locale === 'ar'
  return {
    title: {
      template: isArabic ? '%s | دعيدر للحلول البرمجية' : '%s | Daidar Solutions',
      default: isArabic ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions',
    },
    openGraph: {
      locale: isArabic ? 'ar_EG' : 'en_US',
      alternateLocale: isArabic ? 'en_US' : 'ar_EG',
      siteName: isArabic ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions',
    },
  }
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale

  return (
    <div className="relative min-h-screen flex flex-col w-full max-w-full overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[100] focus:rounded-[9px] focus:bg-[#081525] focus:text-white focus:px-4 focus:py-2.5 focus:text-sm focus:font-extrabold focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#08bde1]"
      >
        {locale === 'ar' ? 'تخطي إلى المحتوى الرئيسي' : 'Skip to main content'}
      </a>
      <LocaleAttributes locale={locale} />
      <SeoConversionTracker locale={locale} />
      <SiteChrome><ScrollProgressBar /><Navbar locale={locale} /></SiteChrome>
      <main id="main-content" tabIndex={-1} className="flex-1 w-full max-w-full overflow-x-hidden focus:outline-none">
        {children}
      </main>
      <SiteChrome><Footer locale={locale} /><WhatsAppButton locale={locale} /></SiteChrome>

    </div>
  )
}
