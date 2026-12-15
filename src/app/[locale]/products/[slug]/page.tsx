import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Info } from 'lucide-react'
import type { Locale } from '@/types'
import { getProductBySlug, PRODUCT_PAGES } from '@/data/products'
import { buildAlternates, buildFaqJsonLd, SITE_URL } from '@/lib/seo'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateStaticParams() {
  return PRODUCT_PAGES.flatMap((p) => [
    { locale: 'ar', slug: p.slug },
    { locale: 'en', slug: p.slug },
  ])
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const product = getProductBySlug(slug)
  if (!product) return {}
  const isAr = locale === 'ar'
  return {
    title: isAr ? product.seoTitleAr : product.seoTitleEn,
    description: isAr ? product.seoDescAr : product.seoDescEn,
    alternates: buildAlternates(locale, `/products/${product.slug}`),
  }
}

export default async function ProductDetailPage({ params }: Props) {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const product = getProductBySlug(slug)
  if (!product) notFound()

  const isAr = locale === 'ar'
  const isLive = product.status === 'live'
  const Arrow = isAr ? ArrowLeft : ArrowRight

  const softwareJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: isAr ? product.nameAr : product.nameEn,
    applicationCategory: 'BusinessApplication',
    operatingSystem: isAr ? product.platformAr : product.platformEn,
    url: `${SITE_URL}/${locale}/products/${product.slug}`,
    description: isAr ? product.seoDescAr : product.seoDescEn,
    provider: {
      '@type': 'Organization',
      name: isAr ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions',
      url: SITE_URL,
    },
  }

  const faqJsonLd = buildFaqJsonLd(
    product.faqs.map((f) => ({
      q: isAr ? f.qAr : f.qEn,
      a: isAr ? f.aAr : f.aEn,
    }))
  )

  return (
    <div className="pt-28 pb-20 bg-white dark:bg-[#081525]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([softwareJsonLd, faqJsonLd]) }}
      />
      <div className="mx-auto max-w-[1040px] px-5 sm:px-8 lg:px-10">
        <Breadcrumbs
          locale={locale}
          items={[
            { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
            { name: isAr ? 'منتجاتنا' : 'Products', path: `/${locale}/products` },
            { name: isAr ? product.nameAr : product.nameEn, path: `/${locale}/products/${product.slug}` },
          ]}
        />

        {/* Hero Factsheet */}
        <header className="rounded-[24px] bg-[#081525] text-white p-7 sm:p-11 mb-10 border border-[#162d47]">
          <span
            className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1 text-[11px] font-bold mb-5 ${
              isLive ? 'bg-[#08bde1]/20 text-[#5bdcf1]' : 'bg-amber-500/20 text-amber-300'
            }`}
          >
            {isLive ? <CheckCircle2 size={13} /> : <Clock size={13} />}
            <span>{isAr ? product.statusLabelAr : product.statusLabelEn}</span>
          </span>

          <h1 className="text-[30px] sm:text-[42px] font-extrabold leading-[1.3] tracking-[-1px] mb-3">
            {isAr ? product.nameAr : product.nameEn}
          </h1>
          <p className="text-[15px] text-[#a9bdcd] leading-[1.95] max-w-2xl mb-7">
            {isAr ? product.summaryAr : product.summaryEn}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={product.primaryHref(locale)}
              className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 rounded-[9px] bg-[#08bde1] hover:bg-[#5adaee] text-[#081525] text-[13px] font-extrabold transition-all"
            >
              <span>{isAr ? product.primaryCtaAr : product.primaryCtaEn}</span>
              <Arrow size={16} />
            </Link>
            <Link
              href={product.secondaryHref(locale)}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-[9px] border border-white/20 bg-white/[0.04] hover:bg-white/[0.1] text-white text-[13px] font-extrabold transition-all"
            >
              <span>{isAr ? product.secondaryCtaAr : product.secondaryCtaEn}</span>
            </Link>
          </div>
        </header>

        {/* Facts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          <section className="rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-6 sm:p-7">
            <h2 className="text-[19px] font-extrabold text-[#11263c] dark:text-white mb-4">
              {isAr ? 'الوظائف والمزايا المعتمدة' : 'Verified Capabilities'}
            </h2>
            <ul className="space-y-3">
              {(isAr ? product.readyFeaturesAr : product.readyFeaturesEn).map((feat) => (
                <li key={feat} className="flex items-start gap-2.5 text-[13.5px] text-[#425b78] dark:text-[#b4c8d9] leading-relaxed">
                  <CheckCircle2 size={16} className="text-[#0088c2] dark:text-[#08bde1] shrink-0 mt-1" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <h2 className="text-[19px] font-extrabold text-[#11263c] dark:text-white">
                {isAr ? 'بيانات التشغيل والتسعير' : 'Platform & Pricing Facts'}
              </h2>
              <div className="text-[13.5px] text-[#425b78] dark:text-[#b4c8d9]">
                <strong className="block text-[#11263c] dark:text-white mb-1">{isAr ? 'المنصة والتوافق' : 'Platform'}</strong>
                {isAr ? product.platformAr : product.platformEn}
              </div>
              <div className="text-[13.5px] text-[#425b78] dark:text-[#b4c8d9]">
                <strong className="block text-[#11263c] dark:text-white mb-1">{isAr ? 'التسعير والتفعيل' : 'Pricing & Activation'}</strong>
                {isAr ? product.pricingNoteAr : product.pricingNoteEn}
              </div>
            </div>

            <div className="rounded-[12px] bg-white dark:bg-[#081525] border border-[#dfe7ed] dark:border-[#1c334d] p-4 flex items-start gap-2.5 text-[12.5px] text-[#4d677d] dark:text-[#a1b9c9] leading-relaxed">
              <Info size={16} className="text-[#0088c2] dark:text-[#5bdcf1] shrink-0 mt-0.5" />
              <span>{isAr ? product.honestScopeNoteAr : product.honestScopeNoteEn}</span>
            </div>
          </section>
        </div>

        {/* FAQs */}
        <section className="rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-6 sm:p-8">
          <h2 className="text-[20px] font-extrabold text-[#11263c] dark:text-white mb-5">
            {isAr ? 'أسئلة شائعة حول المنتج' : 'Product FAQs'}
          </h2>
          <div className="space-y-5">
            {product.faqs.map((faq) => (
              <div key={faq.qEn} className="border-b border-[#dfe7ed] dark:border-[#1c334d] pb-5 last:border-b-0 last:pb-0">
                <h3 className="text-[15px] font-extrabold text-[#11263c] dark:text-white mb-1.5">
                  {isAr ? faq.qAr : faq.qEn}
                </h3>
                <p className="text-[13.5px] text-[#64768a] dark:text-[#96b0c7] leading-[1.9]">
                  {isAr ? faq.aAr : faq.aEn}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
