import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, CheckCircle2, Clock } from 'lucide-react'
import type { Locale } from '@/types'
import { PRODUCT_PAGES } from '@/data/products'
import { buildAlternates } from '@/lib/seo'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  return {
    title: isAr ? 'منتجات دعيدر — دعيدر هب ومتجري ودعيدر فلو' : 'Daidar Products — Daidar Hub, Matjari & Daidar Flow',
    description: isAr
      ? 'تعرّف على منتجات منظومة دعيدر للحلول البرمجية بحسب حالتها الفعلية: دعيدر هب، منصة متجري السحابية، ودعيدر فلو لإدارة الأعمال.'
      : 'Explore Daidar Solutions products per their real current status: Daidar Hub, Matjari cloud stores, and Daidar Flow.',
    alternates: buildAlternates(locale, '/products'),
  }
}

export default async function ProductsIndexPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight

  return (
    <div className="pt-28 pb-20 bg-white dark:bg-[#081525]">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <Breadcrumbs
          locale={locale}
          items={[
            { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
            { name: isAr ? 'منتجاتنا' : 'Products', path: `/${locale}/products` },
          ]}
        />

        <header className="max-w-3xl mb-14">
          <div className="daidar-eyebrow mb-4">
            <span>{isAr ? 'منظومة منتجات دعيدر' : 'Daidar Product Ecosystem'}</span>
          </div>
          <h1 className="text-[32px] sm:text-[44px] font-extrabold text-[#11263c] dark:text-white leading-[1.3] tracking-[-1px] mb-4">
            {isAr ? 'منتجات دعيدر بحسب حالتها الفعلية' : 'Daidar Products — Clear & Honest Status'}
          </h1>
          <p className="text-[15px] text-[#64768a] dark:text-[#96b0c7] leading-[1.95]">
            {isAr
              ? 'نوضح لكل منتج ما هو متاح للتشغيل الفوري اليوم وما هو قيد التطوير أو متاح كتنفيذ مخصص، دون وعود بمزايا غير جاهزة.'
              : 'We clearly separate what is live and operational today from what is in development or delivered as a custom build.'}
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {PRODUCT_PAGES.map((product) => {
            const isLive = product.status === 'live'
            return (
              <article
                key={product.slug}
                className="flex flex-col justify-between rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-7 hover:border-[#08bde1] transition-colors"
              >
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[11px] font-bold mb-5 ${
                      isLive
                        ? 'bg-[#edf8fc] dark:bg-[#103d50] text-[#08708c] dark:text-[#5bdcf1]'
                        : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {isLive ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                    <span>{isAr ? product.statusLabelAr : product.statusLabelEn}</span>
                  </span>

                  <h2 className="text-[22px] font-extrabold text-[#11263c] dark:text-white mb-2.5">
                    {isAr ? product.nameAr : product.nameEn}
                  </h2>
                  <p className="text-[13.5px] text-[#64768a] dark:text-[#96b0c7] leading-[1.9] mb-5">
                    {isAr ? product.summaryAr : product.summaryEn}
                  </p>

                  <div className="rounded-[12px] bg-[#f6f8fa] dark:bg-[#081525] border border-[#dfe7ed] dark:border-[#1c334d] p-3.5 text-[12px] text-[#4d677d] dark:text-[#a1b9c9] space-y-1.5 mb-6">
                    <div>
                      <strong className="text-[#11263c] dark:text-white">{isAr ? 'المنصة: ' : 'Platform: '}</strong>
                      {isAr ? product.platformAr : product.platformEn}
                    </div>
                    <div>
                      <strong className="text-[#11263c] dark:text-white">{isAr ? 'التسعير: ' : 'Pricing: '}</strong>
                      {isAr ? product.pricingNoteAr : product.pricingNoteEn}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href={`/${locale}/products/${product.slug}`}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-[9px] bg-[#081525] hover:bg-[#11263c] dark:bg-[#08bde1] dark:hover:bg-[#5adaee] text-white dark:text-[#081525] text-[12.5px] font-extrabold transition-colors"
                  >
                    <span>{isAr ? 'ورقة حقائق المنتج' : 'Product Factsheet'}</span>
                    <Arrow size={15} />
                  </Link>
                  <Link
                    href={product.primaryHref(locale)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] text-[12.5px] font-extrabold text-[#11263c] dark:text-white hover:border-[#08bde1] transition-colors"
                  >
                    <span>{isAr ? product.primaryCtaAr : product.primaryCtaEn}</span>
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </div>
  )
}
