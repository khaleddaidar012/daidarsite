import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Sparkles } from 'lucide-react'
import type { Locale } from '@/types'
import { CONTENT_HUB_CLUSTERS, getContentClusterBySlug } from '@/data/content-hub'
import { buildAlternates, buildFaqJsonLd } from '@/lib/seo'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { IntentCtaStrip } from '@/components/seo/IntentCtaStrip'

type Props = { params: Promise<{ locale: string; cluster: string }> }

export const dynamicParams = false

export async function generateStaticParams() {
  return CONTENT_HUB_CLUSTERS.flatMap((c) => [
    { locale: 'ar', cluster: c.slug },
    { locale: 'en', cluster: c.slug },
  ])
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale, cluster: slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const hub = getContentClusterBySlug(slug)
  if (!hub) return {}

  return {
    title: locale === 'ar' ? hub.seoTitleAr : hub.seoTitleEn,
    description: locale === 'ar' ? hub.seoDescAr : hub.seoDescEn,
    alternates: buildAlternates(locale, `/articles/${hub.slug}`),
  }
}

export default async function ArticleClusterPage({ params }: Props) {
  const { locale: rawLocale, cluster: slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const hub = getContentClusterBySlug(slug)
  if (!hub) notFound()

  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const faqs = hub.faqs.map((f) => ({ q: isAr ? f.qAr : f.qEn, a: isAr ? f.aAr : f.aEn }))

  return (
    <div className="pt-28 pb-24 bg-white dark:bg-[#081525]">
      {faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqJsonLd(faqs)) }}
        />
      )}

      <div className="mx-auto max-w-[1160px] px-5 sm:px-8 lg:px-10 space-y-14">
        <section>
          <Breadcrumbs
            locale={locale}
            items={[
              { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
              { name: isAr ? 'مركز المحتوى والمقالات' : 'Content Hub', path: `/${locale}/articles` },
              { name: isAr ? hub.nameAr : hub.nameEn, path: `/${locale}/articles/${hub.slug}` },
            ]}
          />

          <header className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#edf8fc] dark:bg-[#103d50] px-3 py-1 text-[11.5px] font-extrabold text-[#08708c] dark:text-[#5bdcf1] mb-4">
              <BookOpen size={13} />
              <span>{isAr ? 'مجموعة أدلة عملية · مركز محتوى دعيدر' : 'Topic Cluster · Daidar Content Hub'}</span>
            </span>

            <h1 className="text-[30px] sm:text-[42px] font-extrabold text-[#11263c] dark:text-white leading-[1.28] tracking-[-1px] mb-4">
              {isAr ? hub.nameAr : hub.nameEn}
            </h1>

            <p className="text-[15px] text-[#64768a] dark:text-[#96b0c7] leading-[1.95]">
              {isAr ? hub.introAr : hub.introEn}
            </p>
          </header>
        </section>

        {/* Core Topic Pillars */}
        <section aria-labelledby="pillars-heading">
          <h2 id="pillars-heading" className="text-[22px] sm:text-[28px] font-extrabold text-[#11263c] dark:text-white mb-6">
            {isAr ? 'المحاور العملية في هذه المجموعة' : 'Core Practical Guides in This Cluster'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {(isAr ? hub.pillarsAr : hub.pillarsEn).map((pillar) => (
              <article
                key={pillar.title}
                className="rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-6 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1] mb-2">
                    <Sparkles size={12} />
                    <span>{pillar.targetAudience}</span>
                  </div>
                  <h3 className="text-[17px] font-extrabold text-[#11263c] dark:text-white mb-2 leading-snug">
                    {pillar.title}
                  </h3>
                  <p className="text-[13.5px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.85]">
                    {pillar.summary}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Direct Links to Related Services, Products & Tools */}
        <section className="rounded-[22px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-7 space-y-5">
          <h2 className="text-[20px] font-extrabold text-[#11263c] dark:text-white">
            {isAr ? 'الخدمات والمنتجات والأدوات المرتبطة بهذه الأدلة' : 'Connected Services, Products & Tools'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {hub.relatedLinks.map((item) => (
              <Link
                key={item.labelEn}
                href={item.href(locale)}
                className="flex items-center justify-between gap-2 rounded-[12px] bg-[#f6f8fa] dark:bg-[#081525] border border-[#dfe7ed] dark:border-[#1c334d] hover:border-[#08bde1] p-4 text-[13.5px] font-extrabold text-[#11263c] dark:text-white transition-colors"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-[#08bde1] shrink-0" />
                  <span>{isAr ? item.labelAr : item.labelEn}</span>
                </span>
                <Arrow size={15} className="text-[#08bde1] shrink-0" />
              </Link>
            ))}
          </div>
          <div className="pt-2">
            <Link
              href={`/${locale}/articles`}
              className="inline-flex items-center gap-2 text-[13px] font-extrabold text-[#0088c2] hover:underline"
            >
              <span>{isAr ? 'تصفّح جميع المقالات المنشورة في مركز المحتوى' : 'Browse All Published Articles'}</span>
              <Arrow size={14} />
            </Link>
          </div>
        </section>

        {/* FAQ */}
        {faqs.length > 0 && (
          <section className="space-y-4">
            {faqs.map((faq) => (
              <article
                key={faq.q}
                className="rounded-[18px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-6"
              >
                <h2 className="text-[16px] font-extrabold text-[#11263c] dark:text-white mb-2">{faq.q}</h2>
                <p className="text-[13.5px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.85]">{faq.a}</p>
              </article>
            ))}
          </section>
        )}

        <IntentCtaStrip locale={locale} pageType="article" />
      </div>
    </div>
  )
}
