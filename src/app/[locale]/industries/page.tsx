import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, Layers } from 'lucide-react'
import type { Locale } from '@/types'
import { INDUSTRY_SOLUTIONS } from '@/data/industries'
import { buildAlternates } from '@/lib/seo'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'

  return {
    title: isAr ? 'حلول القطاعات والأنشطة في مصر' : 'Industry Software Solutions in Egypt',
    description: isAr
      ? 'حلول برمجية ومواقع ومتاجر وأنظمة مخصصة حسب طبيعة نشاطك في مصر: الأثاث والموبليا، الملابس، الإلكترونيات، الشحن، العيادات، المقاولات، والجملة.'
      : 'Industry-tailored websites, stores, and custom systems in Egypt for furniture, fashion, electronics, logistics, clinics, contracting, and B2B wholesale.',
    alternates: buildAlternates(locale, '/industries'),
  }
}

export default async function IndustriesIndexPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight

  return (
    <div className="pt-28 pb-24 bg-white dark:bg-[#081525]">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10 space-y-14">
        <section>
          <Breadcrumbs
            locale={locale}
            items={[
              { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
              { name: isAr ? 'حلول القطاعات' : 'Industries', path: `/${locale}/industries` },
            ]}
          />

          <header className="max-w-3xl">
            <div className="daidar-eyebrow mb-4">
              <span>{isAr ? 'حلول حسب نشاطك في مصر' : 'Solutions by Industry in Egypt'}</span>
            </div>
            <h1 className="text-[32px] sm:text-[44px] font-extrabold text-[#11263c] dark:text-white leading-[1.28] tracking-[-1px] mb-4">
              {isAr
                ? 'نبدأ من طبيعة نشاطك — لا من قالب جاهز واحد للجميع'
                : 'Built Around Your Industry — Not a One-Size Template'}
            </h1>
            <p className="text-[15px] text-[#64768a] dark:text-[#96b0c7] leading-[1.95]">
              {isAr
                ? 'كل قطاع له مشاكل تشغيل مختلفة. اختر نشاطك لتعرف بوضوح متى يكفي متجري الجاهز ومتى تحتاج تطويرًا مخصصًا (موقع، بوابة عملاء، حجز مواعيد، أو نظام ERP/CRM).'
                : 'Every sector faces distinct operational bottlenecks. Select your industry to see honestly where Matjari fits immediately and where a custom build is the right call.'}
            </p>
          </header>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {INDUSTRY_SOLUTIONS.map((ind) => {
            const isHybrid = ind.deliveryPath === 'ready_and_custom'
            return (
              <article
                key={ind.slug}
                className="flex flex-col justify-between rounded-[22px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-7 hover:border-[#08bde1] transition-colors"
              >
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[11px] font-extrabold mb-4 ${
                      isHybrid
                        ? 'bg-[#edf8fc] dark:bg-[#103d50] text-[#08708c] dark:text-[#5bdcf1]'
                        : 'bg-[#f6f8fa] dark:bg-white/10 text-[#11263c] dark:text-sky-200 border border-[#dfe7ed] dark:border-white/10'
                    }`}
                  >
                    {isHybrid ? <Layers size={12} /> : <Building2 size={12} />}
                    <span>{isAr ? ind.deliveryBadgeAr : ind.deliveryBadgeEn}</span>
                  </span>

                  <h2 className="text-[20px] font-extrabold text-[#11263c] dark:text-white mb-2.5 leading-snug">
                    {isAr ? ind.nameAr : ind.nameEn}
                  </h2>

                  <p className="text-[13.5px] text-[#64768a] dark:text-[#96b0c7] leading-[1.85] mb-5 line-clamp-3">
                    {isAr ? ind.heroLeadAr : ind.heroLeadEn}
                  </p>

                  <ul className="space-y-2 mb-6">
                    {(isAr ? ind.capabilitiesAr : ind.capabilitiesEn).slice(0, 2).map((cap) => (
                      <li
                        key={cap}
                        className="flex items-start gap-2 text-[12.5px] font-semibold text-[#11263c] dark:text-[#dbe9f6]"
                      >
                        <CheckCircle2 size={14} className="text-[#08bde1] shrink-0 mt-1" />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={`/${locale}/industries/${ind.slug}`}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-[9px] bg-[#081525] hover:bg-[#11263c] dark:bg-[#08bde1] dark:text-[#081525] text-white text-[12.5px] font-extrabold transition-colors"
                >
                  <span>{isAr ? 'استكشف حل القطاع' : 'Explore Industry Solution'}</span>
                  <Arrow size={15} />
                </Link>
              </article>
            )
          })}
        </section>

        {/* Bottom Cross-Link */}
        <section className="rounded-[24px] bg-[#f6f8fa] dark:bg-[#0c1d31] border border-[#dfe7ed] dark:border-[#1c334d] p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="text-[22px] sm:text-[26px] font-extrabold text-[#11263c] dark:text-white mb-2">
              {isAr ? 'نشاطك غير موجود في القائمة؟' : 'Don’t see your exact sector listed?'}
            </h2>
            <p className="text-[14px] text-[#64768a] dark:text-[#96b0c7] leading-[1.85]">
              {isAr
                ? 'نطوّر أيضًا حلولًا للسياحة والحج والعمرة، الأكاديميات التعليمية، المطاعم، والأنشطة الخدمية — تواصل معنا لنحدد النطاق الأنسب لنشاطك.'
                : 'We also build custom solutions for travel/Umrah agencies, academies, restaurants, and service businesses—reach out to scope your workflow.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href={`/${locale}/request`}
              className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-[10px] bg-[#081525] dark:bg-[#08bde1] text-white dark:text-[#081525] text-[13px] font-extrabold"
            >
              <span>{isAr ? 'ناقش نشاطك معنا' : 'Discuss Your Industry'}</span>
              <Arrow size={15} />
            </Link>
            <Link
              href={`/${locale}/pricing`}
              className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-[10px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#081525] text-[#11263c] dark:text-white text-[13px] font-extrabold hover:border-[#08bde1]"
            >
              <span>{isAr ? 'الأسعار الرسمية في مصر' : 'Egypt Pricing (EGP)'}</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
