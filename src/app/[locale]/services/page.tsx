import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Cpu,
  Globe,
  Layers,
  ShieldCheck,
  Sparkles,
  Store,
  Wrench,
} from 'lucide-react'
import type { Locale } from '@/types'
import { SERVICE_PAGES } from '@/data/services'
import { buildAlternates } from '@/lib/seo'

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

function getServiceVisual(slug: string) {
  if (slug.includes('ecommerce') || slug.includes('store')) {
    return { gradient: 'from-[#062b26] via-[#0c5648] to-[#0d9488]', Icon: Store, tagAr: 'متجري + متاجر مخصصة', tagEn: 'Matjari & Custom Stores' }
  }
  if (slug.includes('erp') || slug.includes('crm') || slug.includes('system')) {
    return { gradient: 'from-[#171640] via-[#2b2d7a] to-[#4f46e5]', Icon: Cpu, tagAr: 'أنظمة إدارة أعمال', tagEn: 'ERP & CRM Systems' }
  }
  if (slug.includes('booking') || slug.includes('saas')) {
    return { gradient: 'from-[#1f1638] via-[#402670] to-[#7c3aed]', Icon: CalendarCheck, tagAr: 'حجوزات ومنصات سحابية', tagEn: 'Booking & Cloud SaaS' }
  }
  return { gradient: 'from-[#041d3c] via-[#09437a] to-[#0284c7]', Icon: Globe, tagAr: 'مواقع شركات متوافقة مع SEO', tagEn: 'SEO-Ready Company Websites' }
}

export default async function ServicesIndexPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#f4f8fd] dark:bg-[#071222] pb-24">
      {/* 1. CINEMATIC HERO */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#04142c] via-[#07264e] to-[#044a84] text-white pt-28 sm:pt-32 pb-20">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage: 'radial-gradient(rgba(186,230,253,0.65) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
            }}
          />
          <div className="absolute -top-24 start-1/3 h-72 w-96 rounded-full bg-[#38bdf8]/25 blur-[110px]" />
          <div className="absolute -bottom-24 end-1/4 h-60 w-80 rounded-full bg-indigo-400/20 blur-[95px]" />
        </div>

        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10 relative z-10">
          <nav aria-label={isAr ? 'مسار التنقل' : 'Breadcrumb'} className="mb-5 flex items-center gap-2 text-xs font-bold text-sky-200/80">
            <Link href={`/${locale}`} className="hover:text-white transition-colors">
              {isAr ? 'الرئيسية' : 'Home'}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-white">{isAr ? 'خدماتنا' : 'Services'}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] items-end gap-6">
            <div className="max-w-3xl space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-extrabold text-[#e0f2fe] backdrop-blur-md">
                <Sparkles size={13} className="text-[#38bdf8]" />
                <span>{isAr ? 'حلول برمجية عملية للسوق المصري والعربي' : 'Practical Software Engineering for Egypt & MENA'}</span>
              </span>
              <h1 className="text-3xl sm:text-5xl font-black text-white leading-[1.18] tracking-tight">
                {isAr ? (
                  <>
                    خدمات <span className="text-[#38bdf8]">دعيدر للحلول البرمجية</span>
                  </>
                ) : (
                  <>
                    Daidar Solutions <span className="text-[#38bdf8]">Engineering Services</span>
                  </>
                )}
              </h1>
              <p className="text-sm sm:text-base text-[#cfe5fb] leading-relaxed max-w-2xl">
                {isAr
                  ? 'من مواقع الشركات السريعة والمتاجر الإلكترونية، إلى أنظمة إدارة الأعمال والـ ERP/CRM المخصصة — استعرض المخرجات الفعلية لكل خدمة واختر ما يناسب حجم مشروعك.'
                  : 'From fast SEO company websites and e-commerce stores to custom ERP/CRM and booking systems — inspect real deliverables and choose what fits your business.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                href={`/${locale}/request`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-white text-[#071B33] hover:bg-sky-50 px-5 text-xs sm:text-sm font-black shadow-md transition-colors"
              >
                <span>{isAr ? 'اطلب استشارة لمشروعك' : 'Request Project Quote'}</span>
                <Arrow size={15} />
              </Link>
              <Link
                href={`/${locale}/tools`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-white/25 bg-white/10 hover:bg-white/20 px-4 text-xs sm:text-sm font-bold text-white backdrop-blur-md transition-colors"
              >
                <Wrench size={15} />
                <span>{isAr ? 'حاسبات التكلفة المجانية' : 'Free Cost Calculators'}</span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* 2. ELEVATED SERVICE SHOWCASE CARDS */}
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10 -mt-10 relative z-20 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {SERVICE_PAGES.map((service, idx) => {
            const visual = getServiceVisual(service.slug)
            const Icon = visual.Icon
            const deliverables = (isAr ? service.deliverablesAr : service.deliverablesEn).slice(0, 3)

            return (
              <article
                key={service.slug}
                className="group overflow-hidden rounded-[28px] border border-[#dce8f5] dark:border-[#1b3457] bg-white dark:bg-[#0c1d35] shadow-[0_12px_36px_rgba(7,27,51,0.07)] hover:shadow-[0_22px_50px_rgba(0,136,194,0.16)] hover:border-[#38bdf8] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Bespoke Gradient Header */}
                  <div className={`relative overflow-hidden bg-gradient-to-br ${visual.gradient} p-6 sm:p-7 text-white`}>
                    <div
                      className="pointer-events-none absolute inset-0 opacity-15"
                      style={{
                        backgroundImage: 'radial-gradient(rgba(255,255,255,0.75) 1px, transparent 1px)',
                        backgroundSize: '18px 18px',
                      }}
                    />
                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/15 border border-white/25 backdrop-blur-md group-hover:scale-105 transition-transform">
                        <Icon size={25} />
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-white/15 border border-white/20 px-3 py-1 text-[11px] font-black backdrop-blur-sm">
                          {isAr ? visual.tagAr : visual.tagEn}
                        </span>
                        <span className="font-mono text-xs font-black text-white/60">
                          0{idx + 1}
                        </span>
                      </div>
                    </div>
                    <p className="relative z-10 mt-4 text-xs font-bold text-sky-100/90">
                      {isAr ? service.eyebrowAr : service.eyebrowEn}
                    </p>
                    <h2 className="relative z-10 mt-1 text-xl sm:text-2xl font-black leading-snug">
                      {isAr ? service.titleAr : service.titleEn}
                    </h2>
                  </div>

                  {/* Body + Key Deliverables */}
                  <div className="p-6 sm:p-7 space-y-5">
                    <p className="text-sm sm:text-[15px] text-[#45607d] dark:text-[#a9c3de] leading-relaxed font-medium">
                      {isAr ? service.heroSummaryAr : service.heroSummaryEn}
                    </p>

                    {deliverables.length > 0 && (
                      <div className="rounded-2xl border border-[#e6eff8] dark:border-[#183154] bg-[#f7fbff] dark:bg-[#081529] p-4 space-y-2.5">
                        <span className="block text-[11px] font-black text-[#0084d6] dark:text-[#38bdf8]">
                          {isAr ? 'أبرز المخرجات الفعلية:' : 'Key Deliverables:'}
                        </span>
                        <ul className="space-y-2">
                          {deliverables.map((d, dIdx) => (
                            <li key={dIdx} className="flex items-start gap-2 text-xs sm:text-[13px] font-bold text-[#142d48] dark:text-[#dceafb]">
                              <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                              <span>{d.title}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="px-6 sm:px-7 pb-6 pt-4 border-t border-[#edf3fa] dark:border-[#173052] flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href={`/${locale}/services/${service.slug}`}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#071B33] dark:bg-[#0088c2] hover:bg-[#0088c2] text-white px-5 text-xs sm:text-sm font-black transition-colors"
                  >
                    <span>{isAr ? 'استعرض تفاصيل الخدمة' : 'Explore Service Details'}</span>
                    <Arrow size={15} />
                  </Link>
                  <Link
                    href={`/${locale}/request?service=${service.requestServiceKey}`}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#d6e4f3] dark:border-[#1f395c] px-4 text-xs font-extrabold text-[#0088c2] dark:text-[#38bdf8] hover:bg-sky-50 dark:hover:bg-sky-950/50 transition-colors"
                  >
                    <span>{isAr ? 'اطلب عرض سعر' : 'Get a Quote'}</span>
                  </Link>
                </div>
              </article>
            )
          })}
        </div>

        {/* 3. WHY DAIDAR ENGINEERING TRUST BAR */}
        <section className="rounded-[26px] border border-[#dce8f5] dark:border-[#1b3457] bg-white dark:bg-[#0c1d35] p-6 sm:p-8 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                Icon: ShieldCheck,
                titleAr: 'وضوح كامل في النطاق والأسعار',
                titleEn: 'Transparent Scope & EGP Pricing',
                descAr: 'عقد واضح بالمخرجات ومراحل التسليم بدون تكاليف مخفية أو وعود مبالغ فيها.',
                descEn: 'Clear deliverables and milestone plans with zero hidden fees.',
              },
              {
                Icon: Layers,
                titleAr: 'أداء فائق وهيكلة حديثة',
                titleEn: 'Modern High-Speed Architecture',
                descAr: 'سرعة تحميل ممتازة على شبكات الموبايل في مصر وتوافق كامل مع محركات البحث (SEO).',
                descEn: 'Fast mobile-first performance and clean technical SEO built in from day one.',
              },
              {
                Icon: Store,
                titleAr: 'دعم فعلي بعد الإطلاق',
                titleEn: 'Real Post-Launch Support',
                descAr: 'تدريب عملي لفريقك ولوحة تحكم واضحة مع متابعة تقنية مستمرة.',
                descEn: 'Hands-on team onboarding, simple dashboards, and reliable ongoing support.',
              },
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-3.5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-[#0084d6] dark:text-[#38bdf8]">
                  <item.Icon size={21} />
                </span>
                <div className="space-y-1">
                  <h3 className="text-sm font-black text-[#071B33] dark:text-white">
                    {isAr ? item.titleAr : item.titleEn}
                  </h3>
                  <p className="text-xs text-[#546f8d] dark:text-[#96b2d0] leading-relaxed">
                    {isAr ? item.descAr : item.descEn}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
