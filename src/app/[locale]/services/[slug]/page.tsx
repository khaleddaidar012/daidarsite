import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, CheckCircle2, Send, Sparkles, Store } from 'lucide-react'
import type { Locale } from '@/types'
import { SERVICE_PAGES, getServiceBySlug } from '@/data/services'
import { getFreeToolBySlug } from '@/data/tools'
import {
  buildAlternates,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildServiceJsonLd,
} from '@/lib/seo'

type Props = { params: Promise<{ locale: string; slug: string }> }

export const dynamicParams = false

export async function generateStaticParams() {
  return SERVICE_PAGES.flatMap((service) => [
    { locale: 'ar', slug: service.slug },
    { locale: 'en', slug: service.slug },
  ])
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const service = getServiceBySlug(slug)
  if (!service) return {}
  return {
    title: locale === 'ar' ? service.seoTitleAr : service.seoTitleEn,
    description: locale === 'ar' ? service.seoDescAr : service.seoDescEn,
    alternates: buildAlternates(locale, `/services/${service.slug}`),
  }
}

export default async function ServiceDetailPage({ params }: Props) {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const service = getServiceBySlug(slug)
  if (!service) notFound()

  const isAr = locale === 'ar'
  const BackArrow = isAr ? ArrowRight : ArrowLeft
  const Arrow = isAr ? ArrowLeft : ArrowRight

  const faqs = service.faqs.map((f) => ({ q: isAr ? f.qAr : f.qEn, a: isAr ? f.aAr : f.aEn }))
  const jsonLd = [
    buildBreadcrumbJsonLd([
      { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
      { name: isAr ? 'خدماتنا' : 'Services', path: `/${locale}/services` },
      { name: isAr ? service.titleAr : service.titleEn, path: `/${locale}/services/${service.slug}` },
    ]),
    buildServiceJsonLd({
      name: isAr ? service.titleAr : service.titleEn,
      description: isAr ? service.seoDescAr : service.seoDescEn,
      path: `/${locale}/services/${service.slug}`,
      locale,
    }),
    ...(faqs.length ? [buildFaqJsonLd(faqs)] : []),
  ]

  const relatedTools = service.relatedToolSlugs
    .map((s) => getFreeToolBySlug(s))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))

  return (
    <div className="pt-24 pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-12">
        <div>
          <Link
            href={`/${locale}/services`}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f213d] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-[#0099DC] hover:text-[#0099DC] mb-6"
          >
            <BackArrow size={15} />
            <span>{isAr ? 'كل الخدمات' : 'All Services'}</span>
          </Link>

          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-3">
            <Sparkles size={14} />
            <span>{isAr ? service.eyebrowAr : service.eyebrowEn}</span>
          </p>
          <h1 className="text-3xl sm:text-5xl font-black text-[#071B33] dark:text-white leading-tight mb-4">
            {isAr ? service.titleAr : service.titleEn}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl mb-6">
            {isAr ? service.heroSummaryAr : service.heroSummaryEn}
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/${locale}/request?service=${service.requestServiceKey}`}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#0099DC] hover:bg-[#0086c4] px-6 py-3.5 text-sm font-extrabold text-white transition-colors"
            >
              <Send size={16} />
              <span>{isAr ? 'اطلب عرض سعر للخدمة' : 'Request Service Quote'}</span>
            </Link>
            {service.slug === 'ecommerce-stores' && (
              <Link
                href={`/${locale}/hub/stores`}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#0099DC] px-6 py-3.5 text-sm font-extrabold text-[#0099DC] dark:text-[#38D5FF] hover:bg-[#0099DC]/10 transition-colors"
              >
                <Store size={16} />
                <span>{isAr ? 'جرّب متجري مجانًا 14 يومًا' : 'Try Matjari Free for 14 Days'}</span>
              </Link>
            )}
          </div>
        </div>

        {/* Deliverables */}
        <section className="space-y-5">
          <h2 className="text-2xl font-black text-[#071B33] dark:text-white">
            {isAr ? 'ماذا تستلم فعليًا؟' : 'What You Receive'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(isAr ? service.deliverablesAr : service.deliverablesEn).map((d) => (
              <div key={d.title} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1d36] p-5">
                <h3 className="font-extrabold text-[#071B33] dark:text-white mb-1.5 flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-[#0099DC] shrink-0" />
                  <span>{d.title}</span>
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{d.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Ideal For */}
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#09182e] p-6 sm:p-8 space-y-4">
          <h2 className="text-xl sm:text-2xl font-black text-[#071B33] dark:text-white">
            {isAr ? 'لمن تناسب هذه الخدمة؟' : 'Who Is This Service Built For?'}
          </h2>
          <ul className="space-y-2.5 text-sm sm:text-base text-slate-700 dark:text-slate-200">
            {(isAr ? service.idealForAr : service.idealForEn).map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 size={18} className="text-emerald-500 mt-0.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Related Free Tools (Internal Linking for SEO) */}
        {relatedTools.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-black text-[#071B33] dark:text-white">
              {isAr ? 'أدوات مجانية تساعدك قبل البدء' : 'Free Tools to Help You Plan'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {relatedTools.map((tool) => (
                <Link
                  key={tool.slug}
                  href={`/${locale}/tools/${tool.slug}`}
                  className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1d36] p-5 hover:border-[#0099DC] transition-colors"
                >
                  <h3 className="font-extrabold text-sm text-[#071B33] dark:text-white mb-1.5 group-hover:text-[#0099DC]">
                    {isAr ? tool.titleAr : tool.titleEn}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mb-3">
                    {isAr ? tool.shortDescAr : tool.shortDescEn}
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0099DC]">
                    {isAr ? 'افتح الأداة' : 'Open Tool'} <Arrow size={13} />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* FAQs */}
        {faqs.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-black text-[#071B33] dark:text-white">
              {isAr ? 'أسئلة شائعة' : 'Frequently Asked Questions'}
            </h2>
            <div className="space-y-3">
              {faqs.map((item) => (
                <div key={item.q} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1d36] p-5">
                  <h3 className="font-bold text-[#071B33] dark:text-white mb-1.5">{item.q}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
