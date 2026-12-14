import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react'
import type { Locale } from '@/types'
import { SERVICE_PAGES } from '@/data/services'
import { buildAlternates, buildBreadcrumbJsonLd } from '@/lib/seo'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  return {
    title: isAr ? 'خدمات تطوير البرمجيات والمواقع والمتاجر في مصر' : 'Software, Website & E-Commerce Services in Egypt',
    description: isAr
      ? 'اكتشف خدمات دعيدر للحلول البرمجية في مصر: تصميم مواقع الشركات، إنشاء المتاجر الإلكترونية (متجري أو مخصص)، أنظمة ERP وCRM، وأنظمة الحجوزات.'
      : 'Explore Daidar Solutions services in Egypt: company websites, online stores (Matjari or custom), ERP/CRM systems, and booking software.',
    alternates: buildAlternates(locale, '/services'),
  }
}

export default async function ServicesIndexPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
    { name: isAr ? 'خدماتنا' : 'Services', path: `/${locale}/services` },
  ])

  return (
    <div className="pt-24 pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <header className="text-center max-w-3xl mx-auto mb-14">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0099DC]/10 px-4 py-1.5 text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-4">
            <Sparkles size={14} />
            <span>{isAr ? 'حلول برمجية عملية للسوق المصري' : 'Practical Software Engineering for Egypt'}</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-[#071B33] dark:text-white leading-tight mb-4">
            {isAr ? 'خدمات دعيدر للحلول البرمجية' : 'Daidar Solutions Services'}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            {isAr
              ? 'اختر الخدمة المناسبة لنشاطك لتتعرف على المخرجات الفعلية والخطوات والأسئلة الشائعة والأدوات المجانية المرتبطة بها.'
              : 'Explore each service to see deliverables, process, FAQs, and interactive calculators.'}
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {SERVICE_PAGES.map((service) => (
            <Link
              key={service.slug}
              href={`/${locale}/services/${service.slug}`}
              className="group flex flex-col justify-between rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1d36] p-7 hover:border-[#0099DC] hover:shadow-lg transition-all"
            >
              <div>
                <p className="text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-2">
                  {isAr ? service.eyebrowAr : service.eyebrowEn}
                </p>
                <h2 className="text-xl sm:text-2xl font-black text-[#071B33] dark:text-white mb-3 group-hover:text-[#0099DC] transition-colors">
                  {isAr ? service.titleAr : service.titleEn}
                </h2>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isAr ? service.heroSummaryAr : service.heroSummaryEn}
                </p>
              </div>
              <div className="mt-6 inline-flex items-center gap-2 text-sm font-extrabold text-[#0099DC] dark:text-[#38D5FF]">
                <span>{isAr ? 'تفاصيل الخدمة' : 'View Service Details'}</span>
                <Arrow size={16} />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
