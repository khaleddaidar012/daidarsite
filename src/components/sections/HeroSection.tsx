'use client'

import Link from 'next/link'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Blocks,
  CheckCircle2,
  Clock,
  Layers,
  LayoutGrid,
  Settings,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react'
import type { Locale } from '@/types'

interface HeroSectionProps {
  locale: Locale
}

export function HeroSection({ locale }: HeroSectionProps) {
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight

  const footnotes = isAr
    ? [
        { icon: Store, label: 'متجري يبدأ من 200 ج/شهر' },
        { icon: Clock, label: 'متاح لعملائك 24/7' },
        { icon: ShieldCheck, label: 'تطوير مخصص ودعم فني مستمر' },
      ]
    : [
        { icon: Store, label: 'Matjari from 200 EGP/mo' },
        { icon: Clock, label: 'Always-on 24/7 storefronts' },
        { icon: ShieldCheck, label: 'Custom delivery & ongoing care' },
      ]

  const chartBars = [38, 52, 46, 68, 60, 84, 96]

  return (
    <>
      <section
        id="hero"
        className="relative overflow-hidden bg-[#081525] text-white pt-[82px]"
        aria-label={isAr ? 'القسم الافتتاحي' : 'Hero section'}
      >
        {/* Whisper-subtle architectural light path (from design-preview) */}
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(ellipse at 17% 38%, rgba(6, 81, 110, 0.32), transparent 45%), linear-gradient(110deg, transparent 58%, rgba(18, 54, 86, 0.2))',
          }}
        />

        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10 relative z-10">
          <div className="min-h-[640px] xl:min-h-[690px] grid lg:grid-cols-12 items-center gap-10 lg:gap-12 py-14 lg:py-16">
            {/* Copy Column */}
            <div className={`lg:col-span-6 ${isAr ? 'text-right' : 'text-left'}`}>
              <div className="inline-flex items-center gap-2.5 text-[11px] font-extrabold tracking-[0.5px] text-[#5bdcf1] mb-5 before:content-[''] before:w-[22px] before:h-[2px] before:bg-current">
                {isAr ? 'شركاء نجاح بإذن الله · دعيدر للحلول البرمجية' : 'Partners in Success · Daidar Solutions'}
              </div>

              <h1 className="text-[36px] sm:text-[48px] xl:text-[60px] font-extrabold leading-[1.32] tracking-[-1.2px] text-white">
                {isAr ? (
                  <>
                    نحوّل أفكارك إلى{' '}
                    <span className="text-[#50d8ed]">حلول رقمية</span>{' '}
                    تنمّي أعمالك
                  </>
                ) : (
                  <>
                    Turning Your Ideas Into{' '}
                    <span className="text-[#50d8ed]">Digital Solutions</span>{' '}
                    That Grow
                  </>
                )}
              </h1>

              <p className="text-[#a9bdcd] text-[15px] leading-[2.05] max-w-[525px] mt-5">
                {isAr
                  ? 'نطوّر مواقع إلكترونية ومتاجر رقمية وأنظمة إدارة أعمال متكاملة (ERP / CRM)، مصممة خصيصًا لاحتياجات مشروعك لتساعدك على تنظيم العمل والوصول إلى عملاء أكثر بثقة.'
                  : 'We engineer custom websites, online stores, and integrated ERP/CRM business systems tailored to your operations—helping you organize work and grow with confidence.'}
              </p>

              {/* Primary & Secondary Architectural CTAs */}
              <div className="flex flex-wrap items-center gap-3 mt-7">
                <Link
                  href={`/${locale}/request`}
                  id="hero-request-btn"
                  className="inline-flex items-center justify-center gap-3 min-h-[50px] px-6 rounded-[9px] bg-[#08bde1] hover:bg-[#5adaee] text-[#081525] text-[13px] font-extrabold transition-all hover:-translate-y-0.5"
                >
                  <span>{isAr ? 'ابدأ مشروعك الآن' : 'Start Your Project'}</span>
                  <ArrowIcon size={17} />
                </Link>
                <Link
                  href={`/${locale}/portfolio`}
                  id="hero-portfolio-btn"
                  className="inline-flex items-center justify-center gap-3 min-h-[50px] px-6 rounded-[9px] border border-white/20 bg-white/[0.04] hover:bg-white/[0.1] text-white text-[13px] font-extrabold transition-all hover:-translate-y-0.5"
                >
                  <span>{isAr ? 'استكشف أعمالنا' : 'Explore Our Work'}</span>
                </Link>
              </div>

              {/* Clean Footnotes */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 mt-8 text-[11px] text-[#b4c7d4]">
                {footnotes.map(({ icon: Icon, label }) => (
                  <span key={label} className="inline-flex items-center gap-2">
                    <Icon size={15} className="text-[#5ddcef] shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Architectural Daidar Hub Workspace Visual */}
            <div className="lg:col-span-6 relative py-6 lg:py-8" dir="ltr">
              {/* Main Workspace Frame */}
              <div className="relative flex rounded-[13px] border border-white/25 bg-[#f7fafc] text-[#11263c] shadow-[0_35px_90px_rgba(0,0,0,0.45)] overflow-hidden lg:transform lg:[transform:perspective(1200px)_rotateY(5deg)_rotateX(1.5deg)]">
                {/* Dark Left Rail */}
                <div className="w-[54px] sm:w-[60px] bg-[#10263b] py-5 px-2.5 flex flex-col items-center gap-5 text-[#6c8fa7] shrink-0">
                  <div className="grid place-items-center w-8 h-8 rounded-[7px] border border-[#37cee5] text-white font-extrabold text-sm mb-2">
                    D
                  </div>
                  <span className="grid place-items-center w-8 h-8 rounded-[7px] bg-[#0a485d] text-[#34d9f3]">
                    <LayoutGrid size={16} />
                  </span>
                  <Store size={16} />
                  <BarChart3 size={16} />
                  <Users size={16} />
                  <Settings size={16} className="mt-auto" />
                </div>

                {/* Workspace Body */}
                <div className="flex-1 min-w-0 p-4 sm:p-5" dir={isAr ? 'rtl' : 'ltr'}>
                  {/* Top Bar */}
                  <div className="flex items-center justify-between border-b border-[#dfe7ed] pb-3 text-[10px]">
                    <strong className="font-mono text-[12px] text-[#11263c]" dir="ltr">
                      Daidar Hub
                    </strong>
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#ccd8e2]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#ccd8e2]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#ccd8e2]" />
                    </div>
                  </div>

                  {/* Greeting */}
                  <div className="flex items-center justify-between gap-2 my-3.5">
                    <div>
                      <h2 className="text-[12px] sm:text-[13px] font-extrabold text-[#11263c]">
                        {isAr ? 'مساحة عمل دعيدر الموحدة' : 'Unified Daidar Workspace'}
                      </h2>
                      <p className="text-[9px] text-[#64768a]">
                        {isAr ? 'إدارة المتاجر والأنظمة والمشاريع من مكان واحد' : 'Stores, systems & projects in one portal'}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#edf8fc] px-2 py-1 text-[9px] font-bold text-[#08708c]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#11c6a1]" />
                      {isAr ? 'متصل' : 'Live'}
                    </span>
                  </div>

                  {/* 3 Mini Metrics */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-[8px] border border-[#e8edf2] bg-white p-2.5">
                      <span className="block text-[8px] text-[#8a9aab]">{isAr ? 'منصة متجري' : 'Matjari'}</span>
                      <strong className="block text-[11px] sm:text-[12px] font-extrabold text-[#11263c] mt-1">
                        {isAr ? '5 ثيمات' : '5 Themes'}
                      </strong>
                    </div>
                    <div className="rounded-[8px] border border-[#e8edf2] bg-white p-2.5">
                      <span className="block text-[8px] text-[#8a9aab]">{isAr ? 'أنظمة الأعمال' : 'ERP / CRM'}</span>
                      <strong className="block text-[11px] sm:text-[12px] font-extrabold text-[#0898b0] mt-1">
                        {isAr ? 'مخصصة' : 'Custom'}
                      </strong>
                    </div>
                    <div className="rounded-[8px] border border-[#e8edf2] bg-white p-2.5">
                      <span className="block text-[8px] text-[#8a9aab]">{isAr ? 'الأدوات' : 'Free Tools'}</span>
                      <strong className="block text-[11px] sm:text-[12px] font-extrabold text-[#11263c] mt-1">
                        {isAr ? '20 أداة' : '20 Tools'}
                      </strong>
                    </div>
                  </div>

                  {/* Clean Architectural Chart Card */}
                  <div className="rounded-[9px] border border-[#e6edf2] bg-white p-3 mt-3">
                    <div className="flex items-center justify-between text-[9px] font-bold text-[#11263c]">
                      <span>{isAr ? 'مؤشر النشاط الأسبوعي (توضيحي)' : 'Weekly Activity (Illustrative)'}</span>
                      <span className="text-[#8093a5] font-normal">Cloud Edge</span>
                    </div>
                    <div
                      className="h-[82px] sm:h-[92px] flex items-end gap-2 pt-3"
                      dir="ltr"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(to top, transparent, transparent 22px, #eef3f7 23px)',
                      }}
                    >
                      {chartBars.map((h, i) => (
                        <span
                          key={i}
                          className={`flex-1 rounded-t-[3px] ${
                            i === chartBars.length - 1
                              ? 'bg-[#081525]'
                              : i >= chartBars.length - 3
                                ? 'bg-[#14bad8]'
                                : 'bg-[#c6e8f2]'
                          }`}
                          style={{ height: `${h}%` }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Status Strip */}
                  <div className="flex items-center gap-2 rounded-[6px] bg-[#eef8f4] px-2.5 py-2 mt-3 text-[9px] font-semibold text-[#358369]">
                    <CheckCircle2 size={13} className="shrink-0" />
                    <span>
                      {isAr
                        ? 'بنية سحابية مستقرة على Cloudflare — سرعة وأمان على مدار الساعة'
                        : 'Reliable Cloudflare edge architecture — fast & secure 24/7'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Subtle Floating Architectural Chips */}
              <div
                className="hidden sm:flex items-center gap-3 absolute top-2 -right-3 rounded-[11px] border border-[#386075] bg-[#10283df5] px-3.5 py-2.5 text-white shadow-[0_12px_25px_rgba(0,0,0,0.28)]"
                dir={isAr ? 'rtl' : 'ltr'}
              >
                <Store size={20} className="text-[#43d2ec] shrink-0" />
                <div>
                  <strong className="block text-[11px] font-extrabold leading-tight">
                    {isAr ? 'منصة متجري' : 'Matjari'}
                  </strong>
                  <span className="block text-[9px] text-[#8aa9bd]">
                    {isAr ? 'ابدأ من 200 ج/شهر' : 'From 200 EGP/mo'}
                  </span>
                </div>
              </div>

              <div
                className="hidden sm:flex items-center gap-3 absolute bottom-1 -left-3 rounded-[11px] border border-[#386075] bg-[#10283df5] px-3.5 py-2.5 text-white shadow-[0_12px_25px_rgba(0,0,0,0.28)]"
                dir={isAr ? 'rtl' : 'ltr'}
              >
                <Blocks size={20} className="text-[#43d2ec] shrink-0" />
                <div>
                  <strong className="block text-[11px] font-extrabold leading-tight">
                    {isAr ? 'دعيدر هب' : 'Daidar Hub'}
                  </strong>
                  <span className="block text-[9px] text-[#8aa9bd]">
                    {isAr ? 'حساب موحد لكل خدماتك' : 'One unified account'}
                  </span>
                </div>
              </div>

              <span className="block text-[9px] text-[#6f8da1] text-center mt-4">
                {isAr ? 'معاينة توضيحية لواجهة منظومة دعيدر هب' : 'Illustrative preview of the Daidar Hub workspace'}
              </span>
            </div>
          </div>

          {/* Clean Hero Bottom Bar */}
          <div className="border-t border-white/10 h-[50px] flex items-center justify-between text-[11px] text-[#7690a6]">
            <a
              href="#services"
              className="inline-flex items-center gap-2 hover:text-[#5bdcf1] transition-colors font-semibold"
            >
              <ArrowDown size={13} />
              <span>{isAr ? 'تصفح خدماتنا ومنتجاتنا' : 'Explore services & products'}</span>
            </a>
            <span className="font-mono tracking-[1.5px] text-[10px]" dir="ltr">
              DAIDAR · EGYPT
            </span>
          </div>
        </div>
      </section>

      {/* Crisp Architectural Trust Bar (Real Client Wordmarks) */}
      <div className="bg-white dark:bg-[#0c1d31] border-b border-[#dfe7ed] dark:border-[#1c334d] py-7">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <span className="text-[11px] font-semibold text-[#8392a0] dark:text-[#89a5bc] max-w-[160px] leading-snug">
              {isAr ? 'مشاريع حقيقية نفذناها لشركائنا' : 'Real client projects we built'}
            </span>
            <div className="flex flex-wrap items-center gap-8 sm:gap-12">
              <Link
                href={`/${locale}/portfolio/nilelink-logistics`}
                className="font-mono text-[18px] font-extrabold tracking-[-0.6px] text-[#70818e] dark:text-[#96b0c7] hover:text-[#081525] dark:hover:text-white transition-colors"
                dir="ltr"
              >
                Nile<span className="font-normal">Link</span>
              </Link>
              <Link
                href={`/${locale}/portfolio/spark-engineering-erp`}
                className="font-mono text-[16px] font-extrabold tracking-[3.5px] text-[#70818e] dark:text-[#96b0c7] hover:text-[#081525] dark:hover:text-white transition-colors"
                dir="ltr"
              >
                SPARK
              </Link>
              <Link
                href={`/${locale}/portfolio/al-saha-travel-web`}
                className="text-[19px] font-extrabold text-[#70818e] dark:text-[#96b0c7] hover:text-[#081525] dark:hover:text-white transition-colors"
              >
                الساحة ترافل
              </Link>
              <Link
                href={`/${locale}/portfolio/etqan-website`}
                className="text-[19px] font-extrabold text-[#70818e] dark:text-[#96b0c7] hover:text-[#081525] dark:hover:text-white transition-colors"
              >
                أكاديمية إتقان
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
