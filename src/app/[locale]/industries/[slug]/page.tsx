import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Calculator,
  CheckCircle2,
  Layers,
  Sparkles,
  Wrench,
} from 'lucide-react'
import type { Locale } from '@/types'
import { INDUSTRY_SOLUTIONS, getIndustryBySlug } from '@/data/industries'
import { getProjectBySlug } from '@/data/projects'
import { getServiceBySlug } from '@/data/services'
import { getFreeToolBySlug } from '@/data/tools'
import {
  buildAlternates,
  buildFaqJsonLd,
  buildServiceJsonLd,
} from '@/lib/seo'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'

type Props = { params: Promise<{ locale: string; slug: string }> }

export const dynamicParams = false

export async function generateStaticParams() {
  return INDUSTRY_SOLUTIONS.flatMap((ind) => [
    { locale: 'ar', slug: ind.slug },
    { locale: 'en', slug: ind.slug },
  ])
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const ind = getIndustryBySlug(slug)
  if (!ind) return {}

  return {
    title: locale === 'ar' ? ind.seoTitleAr : ind.seoTitleEn,
    description: locale === 'ar' ? ind.seoDescAr : ind.seoDescEn,
    alternates: buildAlternates(locale, `/industries/${ind.slug}`),
  }
}

export default async function IndustryDetailPage({ params }: Props) {
  const { locale: rawLocale, slug } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const ind = getIndustryBySlug(slug)
  if (!ind) notFound()

  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight

  const relatedService = getServiceBySlug(ind.relatedServiceSlug)
  const relatedProjects = ind.relatedPortfolioSlugs
    .map((s) => getProjectBySlug(s))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
  const relatedTools = ind.relatedToolSlugs
    .map((s) => getFreeToolBySlug(s))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))

  const faqs = ind.faqs.map((f) => ({ q: isAr ? f.qAr : f.qEn, a: isAr ? f.aAr : f.aEn }))
  const jsonLd = [
    buildServiceJsonLd({
      name: isAr ? ind.nameAr : ind.nameEn,
      description: isAr ? ind.seoDescAr : ind.seoDescEn,
      path: `/${locale}/industries/${ind.slug}`,
      locale,
    }),
    ...(faqs.length ? [buildFaqJsonLd(faqs)] : []),
  ]

  return (
    <div className="pt-28 pb-24 bg-white dark:bg-[#081525]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="mx-auto max-w-[1160px] px-5 sm:px-8 lg:px-10 space-y-16">
        {/* Breadcrumbs + Hero */}
        <section>
          <Breadcrumbs
            locale={locale}
            items={[
              { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
              { name: isAr ? 'حلول القطاعات' : 'Industries', path: `/${locale}/industries` },
              { name: isAr ? ind.nameAr : ind.nameEn, path: `/${locale}/industries/${ind.slug}` },
            ]}
          />

          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#edf8fc] dark:bg-[#103d50] px-3 py-1 text-[11.5px] font-extrabold text-[#08708c] dark:text-[#5bdcf1] mb-4">
              <Sparkles size={13} />
              <span>{isAr ? ind.deliveryBadgeAr : ind.deliveryBadgeEn}</span>
            </span>

            <h1 className="text-[30px] sm:text-[42px] font-extrabold text-[#11263c] dark:text-white leading-[1.28] tracking-[-1px] mb-4">
              {isAr ? ind.nameAr : ind.nameEn}
            </h1>

            <p className="text-[15.5px] text-[#64768a] dark:text-[#96b0c7] leading-[1.95] mb-7">
              {isAr ? ind.heroLeadAr : ind.heroLeadEn}
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                href={ind.primaryHref(locale)}
                className="inline-flex items-center gap-2 min-h-[48px] px-6 rounded-[10px] bg-[#081525] hover:bg-[#11263c] dark:bg-[#08bde1] dark:text-[#081525] text-white text-[13.5px] font-extrabold transition-colors"
              >
                <span>{isAr ? ind.primaryCtaAr : ind.primaryCtaEn}</span>
                <Arrow size={15} />
              </Link>
              <Link
                href={ind.secondaryHref(locale)}
                className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-[10px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] hover:border-[#08bde1] text-[#11263c] dark:text-white text-[13.5px] font-extrabold transition-colors"
              >
                <span>{isAr ? ind.secondaryCtaAr : ind.secondaryCtaEn}</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Real Sector Pain Points */}
        <section aria-labelledby="pain-points-heading">
          <h2
            id="pain-points-heading"
            className="text-[24px] sm:text-[30px] font-extrabold text-[#11263c] dark:text-white mb-6"
          >
            {isAr ? 'أبرز التحديات التشغيلية في هذا القطاع بمصر' : 'Key Operational Challenges in This Sector'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {(isAr ? ind.painPointsAr : ind.painPointsEn).map((pain) => (
              <article
                key={pain.title}
                className="rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-6 space-y-2.5"
              >
                <div className="h-9 w-9 rounded-[10px] bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 grid place-items-center">
                  <AlertCircle size={18} />
                </div>
                <h3 className="text-[16px] font-extrabold text-[#11263c] dark:text-white">{pain.title}</h3>
                <p className="text-[13.5px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.85]">{pain.detail}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Honest Ready vs Custom Comparison */}
        <section aria-labelledby="ready-vs-custom-heading">
          <h2
            id="ready-vs-custom-heading"
            className="text-[24px] sm:text-[30px] font-extrabold text-[#11263c] dark:text-white mb-6"
          >
            {isAr ? 'متى يكفي الحل الجاهز ومتى تحتاج تطويرًا مخصصًا؟' : 'Ready-Made vs. Custom Build for Your Sector'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-[22px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-7 space-y-3">
              <div className="inline-flex items-center gap-2 text-[13px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1]">
                <Layers size={16} />
                <span>{isAr ? 'الحل الجاهز (متجري / دعيدر هب)' : 'Ready-Made Option (Matjari / Hub)'}</span>
              </div>
              <p className="text-[14px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.95]">
                {isAr ? ind.readyVsCustomAr.readyOption : ind.readyVsCustomEn.readyOption}
              </p>
            </div>
            <div className="rounded-[22px] border border-[#08bde1]/50 bg-[#f7fdff] dark:bg-[#0c233a] p-7 space-y-3">
              <div className="inline-flex items-center gap-2 text-[13px] font-extrabold text-[#081525] dark:text-[#5bdcf1]">
                <Wrench size={16} />
                <span>{isAr ? 'التطوير المخصص (Custom Build)' : 'Custom Build Option'}</span>
              </div>
              <p className="text-[14px] text-[#34495e] dark:text-[#dbe9f6] leading-[1.95]">
                {isAr ? ind.readyVsCustomAr.customOption : ind.readyVsCustomEn.customOption}
              </p>
            </div>
          </div>
        </section>

        {/* Practical Workflow + Capabilities */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 rounded-[22px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-7">
            <h2 className="text-[20px] font-extrabold text-[#11263c] dark:text-white mb-5">
              {isAr ? 'سيناريو التشغيل اليومي بعد التنفيذ' : 'Day-to-Day Operational Workflow'}
            </h2>
            <ol className="space-y-4">
              {(isAr ? ind.workflowStepsAr : ind.workflowStepsEn).map((step, idx) => (
                <li key={step} className="flex items-start gap-3.5">
                  <span className="h-7 w-7 rounded-full bg-[#081525] dark:bg-[#08bde1] text-white dark:text-[#081525] text-[12px] font-black grid place-items-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="text-[14px] font-semibold text-[#11263c] dark:text-[#dbe9f6] leading-[1.85]">
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="lg:col-span-6 rounded-[22px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-7">
            <h2 className="text-[20px] font-extrabold text-[#11263c] dark:text-white mb-5">
              {isAr ? 'ما الذي نركز عليه داخل الحل؟' : 'Core Capabilities We Focus On'}
            </h2>
            <ul className="space-y-3.5">
              {(isAr ? ind.capabilitiesAr : ind.capabilitiesEn).map((cap) => (
                <li
                  key={cap}
                  className="flex items-start gap-2.5 text-[14px] font-semibold text-[#11263c] dark:text-[#dbe9f6] leading-[1.8]"
                >
                  <CheckCircle2 size={17} className="text-[#08bde1] shrink-0 mt-1" />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Real Portfolio Evidence (only where verified projects exist) */}
        {relatedProjects.length > 0 && (
          <section aria-labelledby="sector-evidence-heading">
            <h2
              id="sector-evidence-heading"
              className="text-[22px] sm:text-[26px] font-extrabold text-[#11263c] dark:text-white mb-5 flex items-center gap-2"
            >
              <Briefcase size={20} className="text-[#08bde1]" />
              <span>{isAr ? 'مشاريع حقيقية نفّذناها مرتبطة بهذا القطاع' : 'Verified Related Projects by Daidar'}</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {relatedProjects.map((project) => (
                <Link
                  key={project.id}
                  href={`/${locale}/portfolio/${project.slug}`}
                  className="group rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] hover:border-[#08bde1] p-6 transition-colors block"
                >
                  <div className="text-[11px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1] mb-1">
                    {isAr ? project.clientNameAr || 'مشروع حقيقي' : project.clientNameEn || 'Verified Build'}
                  </div>
                  <h3 className="text-[18px] font-extrabold text-[#11263c] dark:text-white group-hover:text-[#0088c2] mb-2">
                    {isAr ? project.titleAr : project.titleEn}
                  </h3>
                  <p className="text-[13px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.8] line-clamp-2 mb-3">
                    {isAr ? project.descriptionAr : project.descriptionEn}
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1]">
                    <span>{isAr ? 'استعرض تفاصيل المشروع' : 'Inspect Case Study'}</span>
                    <Arrow size={13} />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Related Service + Tools + Pricing Links */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {relatedService && (
            <div className="rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-6 space-y-3">
              <div className="text-[12px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1]">
                {isAr ? 'الخدمة الأساسية والأسعار' : 'Core Service & Official Pricing'}
              </div>
              <div className="flex flex-col gap-2.5">
                <Link
                  href={`/${locale}/services/${relatedService.slug}`}
                  className="flex items-center justify-between rounded-[12px] bg-[#f6f8fa] dark:bg-[#081525] border border-[#dfe7ed] dark:border-[#1c334d] hover:border-[#08bde1] p-3.5 text-[13.5px] font-extrabold text-[#11263c] dark:text-white"
                >
                  <span>{isAr ? relatedService.titleAr : relatedService.titleEn}</span>
                  <Arrow size={15} className="text-[#08bde1] shrink-0" />
                </Link>
                <Link
                  href={`/${locale}/pricing`}
                  className="flex items-center justify-between rounded-[12px] bg-[#f6f8fa] dark:bg-[#081525] border border-[#dfe7ed] dark:border-[#1c334d] hover:border-[#08bde1] p-3.5 text-[13.5px] font-extrabold text-[#11263c] dark:text-white"
                >
                  <span>{isAr ? 'الأسعار الرسمية في مصر بالجنيه المصري' : 'Official Egypt Pricing (EGP)'}</span>
                  <Arrow size={15} className="text-[#08bde1] shrink-0" />
                </Link>
              </div>
            </div>
          )}

          {relatedTools.length > 0 && (
            <div className="rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-6 space-y-3">
              <div className="text-[12px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1] flex items-center gap-1.5">
                <Calculator size={14} />
                <span>{isAr ? 'أدوات مجانية مفيدة لهذا القطاع' : 'Useful Free Tools for This Sector'}</span>
              </div>
              <div className="flex flex-col gap-2.5">
                {relatedTools.map((tool) => (
                  <Link
                    key={tool.slug}
                    href={`/${locale}/tools/${tool.slug}`}
                    className="flex items-center justify-between rounded-[12px] bg-[#f6f8fa] dark:bg-[#081525] border border-[#dfe7ed] dark:border-[#1c334d] hover:border-[#08bde1] p-3.5 text-[13px] font-bold text-[#11263c] dark:text-white"
                  >
                    <span>{isAr ? tool.titleAr : tool.titleEn}</span>
                    <Arrow size={14} className="text-[#08bde1] shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Sector FAQ */}
        <section aria-labelledby="sector-faq-heading">
          <h2
            id="sector-faq-heading"
            className="text-[22px] sm:text-[26px] font-extrabold text-[#11263c] dark:text-white mb-5"
          >
            {isAr ? 'أسئلة شائعة حول هذا القطاع' : 'Industry FAQ'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {faqs.map((faq) => (
              <article
                key={faq.q}
                className="rounded-[18px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-6"
              >
                <h3 className="text-[15px] font-extrabold text-[#11263c] dark:text-white mb-2">{faq.q}</h3>
                <p className="text-[13.5px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.85]">{faq.a}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
