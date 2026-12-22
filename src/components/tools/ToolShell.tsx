import Link from 'next/link'
import type { ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Globe,
  Sparkles,
  Store,
  Wrench,
} from 'lucide-react'
import type { Locale } from '@/types'
import { ToolShareBar } from './ToolShareBar'
import { ToolMeasurement } from './ToolMeasurement'

interface ToolShellProps {
  locale: Locale
  slug: string
  instant: boolean
  category: string
  title: string
  description: string
  children: ReactNode
  faqs: Array<{ q: string; a: string }>
}

export function ToolShell({
  locale,
  slug,
  instant,
  category,
  title,
  description,
  children,
  faqs,
}: ToolShellProps) {
  const isAr = locale === 'ar'
  const BackArrow = isAr ? ArrowRight : ArrowLeft
  const ForwardArrow = isAr ? ArrowLeft : ArrowRight

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#f4f8fd] dark:bg-[#071222] pb-24">
      {/* 1. CINEMATIC MOBILE-FIRST HERO HEADER */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#04142c] via-[#07264e] to-[#044a84] text-white pt-24 pb-16 sm:pt-28 sm:pb-20">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage: 'radial-gradient(rgba(186,230,253,0.65) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="absolute -top-20 start-1/3 h-64 w-80 rounded-full bg-[#38bdf8]/25 blur-[95px]" />
        </div>

        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <Link
              href={`/${locale}/tools`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 px-3.5 py-1.5 text-xs font-extrabold text-white backdrop-blur-md transition-colors"
            >
              <BackArrow size={14} />
              <span>{isAr ? 'كل الأدوات المجانية' : 'All Free Tools'}</span>
            </Link>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/30 bg-sky-400/15 px-3 py-1 text-[11px] font-black text-sky-100">
                <Sparkles size={12} className="text-[#38bdf8]" />
                <span>{category}</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-2.5 py-1 text-[11px] font-black text-emerald-200">
                <CheckCircle2 size={12} />
                <span>{isAr ? 'مجانية 100%' : '100% Free'}</span>
              </span>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <h1 className="text-2xl sm:text-4xl font-black text-white leading-[1.22] tracking-tight">
              {title}
            </h1>
            <p className="text-xs sm:text-base text-[#cfe5fb] leading-relaxed max-w-2xl">
              {description}
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-3.5 sm:px-6 lg:px-8 space-y-6">
        <ToolMeasurement slug={slug} instant={instant} ar={isAr}>
          {/* 2. ELEVATED MOBILE-FIRST TOOL WORKSPACE CARD */}
          <section className="-mt-9 relative z-20 mb-6 min-w-0 overflow-hidden rounded-[24px] sm:rounded-[28px] border border-[#dce7f4] dark:border-[#1c3352] bg-white dark:bg-[#0c1d36] shadow-[0_18px_46px_rgba(7,27,51,0.10)] max-sm:[&_input:not([type=checkbox]):not([type=radio])]:text-base max-sm:[&_select]:text-base max-sm:[&_textarea]:text-base">
            <div className="h-1.5 w-full bg-gradient-to-l from-[#0284c7] via-[#38bdf8] to-[#07264e]" />
            <div className="p-4 sm:p-8 overflow-x-hidden">
              {children}
            </div>
          </section>

          {/* 3. SHARE BAR */}
          <div className="mb-6">
            <ToolShareBar locale={locale} slug={slug} title={title} />
          </div>

          {/* 4. THREE DEDICATED DAIDAR CARDS: MAIN SITE · MATJARI 14-DAY FREE TRIAL · REQUEST OTHER SERVICES */}
          <section aria-label={isAr ? 'خدمات دعيدر' : 'Explore Daidar'} className="mb-8 space-y-3.5 pt-1">
            <div className="flex items-center justify-between gap-2 px-1">
              <h2 className="text-base sm:text-lg font-black text-[#071B33] dark:text-white">
                {isAr ? 'اكتشف خدمات ومنتجات دعيدر' : 'Explore Daidar Solutions'}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Card 1: Main Website */}
              <Link
                href={`/${locale}`}
                className="group relative overflow-hidden rounded-[24px] border border-[#dce7f4] dark:border-[#1c3352] bg-white dark:bg-[#0c1d36] p-5 shadow-sm hover:shadow-lg hover:border-[#0088c2] hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-[#0088c2] dark:text-[#38bdf8] group-hover:scale-105 transition-transform">
                      <Globe size={22} />
                    </span>
                    <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[10.5px] font-black text-slate-600 dark:text-slate-300">
                      {isAr ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions'}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-black text-[#071B33] dark:text-white group-hover:text-[#0088c2] transition-colors">
                      {isAr ? 'موقعنا الرئيسي' : 'Our Main Website'}
                    </h3>
                    <p className="text-xs text-[#506a88] dark:text-[#9cb8d6] leading-relaxed">
                      {isAr
                        ? 'تعرّف على شركة دعيدر، معرض أعمالنا الحقيقية، حلول المواقع والأنظمة، وتقييمات عملائنا.'
                        : 'Explore Daidar Solutions, our portfolio, digital systems, and client reviews.'}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#0088c2] dark:text-[#38bdf8] group-hover:gap-2.5 transition-all">
                  <span>{isAr ? 'زيارة الموقع الرئيسي' : 'Visit Main Site'}</span>
                  <ForwardArrow size={14} />
                </span>
              </Link>

              {/* Card 2: Try & Open Online Store Free for 14 Days (Featured) */}
              <Link
                data-tool-event="matjari"
                href={`/${locale}/hub/stores`}
                className="group relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#04142c] via-[#082c59] to-[#0084c7] p-5 text-white shadow-[0_14px_34px_rgba(0,132,199,0.22)] hover:shadow-[0_20px_42px_rgba(0,132,199,0.32)] hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
              >
                <div
                  className="pointer-events-none absolute inset-0 opacity-15"
                  style={{
                    backgroundImage: 'radial-gradient(rgba(255,255,255,0.7) 1px, transparent 1px)',
                    backgroundSize: '18px 18px',
                  }}
                />
                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 border border-white/25 backdrop-blur-md group-hover:scale-105 transition-transform">
                      <Store size={22} className="text-[#38bdf8]" />
                    </span>
                    <span className="rounded-full bg-emerald-400/20 border border-emerald-300/40 px-2.5 py-1 text-[10.5px] font-black text-emerald-200">
                      {isAr ? '14 يوم مجانًا · 0% عمولة' : '14-Day Free Trial'}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-black text-white leading-snug">
                      {isAr
                        ? 'جرّب وافتح متجرك الإلكتروني مجانًا لمدة 14 يوم'
                        : 'Try & Open Your Online Store Free for 14 Days'}
                    </h3>
                    <p className="text-xs text-sky-100/90 leading-relaxed">
                      {isAr
                        ? 'اعرض منتجاتك واستقبل طلباتك على واتساب فورًا — بدون دفع مقدم، وباقات تبدأ من 200 ج.م شهريًا.'
                        : 'Launch your storefront and receive WhatsApp orders with 0% commission — plans from 200 EGP/mo.'}
                    </p>
                  </div>
                </div>
                <span className="relative z-10 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-white text-[#071B33] group-hover:bg-sky-50 px-4 text-xs font-black transition-colors">
                  <span>{isAr ? 'افتح متجرك مجانًا الآن' : 'Start Free Store Now'}</span>
                  <ForwardArrow size={14} />
                </span>
              </Link>

              {/* Card 3: Other Services -> Request Service Page */}
              <Link
                data-tool-event="request"
                href={`/${locale}/request`}
                className="group relative overflow-hidden rounded-[24px] border border-[#dce7f4] dark:border-[#1c3352] bg-white dark:bg-[#0c1d36] p-5 shadow-sm hover:shadow-lg hover:border-indigo-400 hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 group-hover:scale-105 transition-transform">
                      <Wrench size={22} />
                    </span>
                    <span className="rounded-full bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 text-[10.5px] font-black text-indigo-700 dark:text-indigo-300">
                      {isAr ? 'تطوير مخصص' : 'Custom Solutions'}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-black text-[#071B33] dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">
                      {isAr ? 'خدمات أخرى' : 'Other Services'}
                    </h3>
                    <p className="text-xs text-[#506a88] dark:text-[#9cb8d6] leading-relaxed">
                      {isAr
                        ? 'تحتاج موقع شركة، متجرًا مخصصًا، نظام ERP/CRM، أو استشارة تقنية؟ أرسل تفاصيلك من صفحة طلب الخدمة.'
                        : 'Need a company website, custom store, ERP/CRM system, or consultation? Submit your request directly.'}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-700 dark:text-indigo-300 group-hover:gap-2.5 transition-all">
                  <span>{isAr ? 'انتقل لصفحة طلب خدمة' : 'Request a Service'}</span>
                  <ForwardArrow size={14} />
                </span>
              </Link>
            </div>
          </section>
        </ToolMeasurement>

        {/* 5. COLLAPSIBLE FAQ ACCORDION */}
        {faqs.length > 0 && (
          <section className="space-y-3.5 pt-2">
            <h2 className="text-lg sm:text-xl font-black text-[#071B33] dark:text-white px-1">
              {isAr ? 'أسئلة شائعة' : 'Frequently Asked Questions'}
            </h2>
            <div className="space-y-2.5">
              {faqs.map((item, idx) => (
                <details
                  key={item.q}
                  open={idx === 0}
                  className="group rounded-2xl border border-[#dce7f4] dark:border-[#1c3352] bg-white dark:bg-[#0c1d36] p-4 sm:p-5 shadow-xs"
                >
                  <summary className="list-none flex items-center justify-between gap-3 cursor-pointer font-black text-sm sm:text-[15px] text-[#071B33] dark:text-white">
                    <span>{item.q}</span>
                    <ChevronDown size={17} className="shrink-0 text-[#0088c2] transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs sm:text-sm text-[#4e6987] dark:text-slate-300 leading-relaxed">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
