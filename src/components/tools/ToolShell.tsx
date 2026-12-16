import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Sparkles, Store } from 'lucide-react'
import type { Locale } from '@/types'
import { ToolShareBar } from './ToolShareBar'

interface ToolShellProps {
  locale: Locale
  slug?: string
  category: string
  title: string
  description: string
  children: ReactNode
  faqs: Array<{ q: string; a: string }>
}

export function ToolShell({
  locale,
  slug,
  category,
  title,
  description,
  children,
  faqs,
}: ToolShellProps) {
  const isAr = locale === 'ar'
  const BackArrow = isAr ? ArrowRight : ArrowLeft

  return (
    <div className="pt-24 pb-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between gap-3 flex-wrap">
          <Link
            href={`/${locale}/tools`}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f213d] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-[#0099DC] hover:text-[#0099DC] transition-colors"
          >
            <BackArrow size={15} />
            <span>{isAr ? 'كل الأدوات المجانية' : 'All Free Tools'}</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0099DC]/10 px-3 py-1 text-xs font-bold text-[#0099DC] dark:text-[#38D5FF]">
            <Sparkles size={13} />
            <span>{category}</span>
          </span>
        </div>

        <header className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-black text-[#071B33] dark:text-white leading-tight mb-3">
            {title}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            {description}
          </p>
        </header>

        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1d36] p-5 sm:p-8 shadow-sm mb-6">
          {children}
        </section>

        {slug && <ToolShareBar locale={locale} slug={slug} title={title} />}

        {/* Contextual CTA to Matjari / Daidar */}
        <section className="rounded-3xl border border-[#0099DC]/25 bg-gradient-to-br from-[#071B33] via-[#0b294d] to-[#103C68] p-6 sm:p-8 text-white mb-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#38D5FF] mb-2">
                <Store size={14} />
                <span>{isAr ? 'منصة متجري من دعيدر' : 'Matjari by Daidar'}</span>
              </p>
              <h2 className="text-xl sm:text-2xl font-black mb-1.5">
                {isAr
                  ? 'افتح متجرك الإلكتروني وابدأ البيع أونلاين'
                  : 'Open your online store and start selling'}
              </h2>
              <p className="text-sm text-[#cce2f8] max-w-xl">
                {isAr
                  ? 'اعرض منتجاتك واستقبل الطلبات في أي وقت. جرّب متجري مجانًا لمدة 14 يوم، وبعدها الباقات تبدأ من 200 جنيه شهريًا بدون عمولة على الطلبات.'
                  : 'Showcase your products and take orders anytime. Try Matjari free for 14 days, then choose a plan starting at EGP 200 per month with no commission on orders.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                data-tool-event="matjari" href={`/${locale}/hub/stores`}
                className="inline-flex items-center justify-center rounded-2xl bg-[#0099DC] hover:bg-[#22b8f5] px-5 py-3 text-sm font-extrabold text-white transition-colors"
              >
                {isAr ? 'جرّب متجري مجانًا' : 'Try Matjari Free'}
              </Link>
              <Link
                data-tool-event="request" href={`/${locale}/request`}
                className="inline-flex items-center justify-center rounded-2xl border border-white/25 bg-white/10 hover:bg-white/20 px-5 py-3 text-sm font-bold text-white transition-colors"
              >
                {isAr ? 'اطلب نظام مخصص' : 'Request Custom System'}
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        {faqs.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-black text-[#071B33] dark:text-white">
              {isAr ? 'أسئلة شائعة' : 'Frequently Asked Questions'}
            </h2>
            <div className="space-y-3">
              {faqs.map((item) => (
                <div
                  key={item.q}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1d36] p-5"
                >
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
