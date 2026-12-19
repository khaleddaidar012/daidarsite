import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react'
import type { Locale } from '@/types'
import { ToolShareBar } from './ToolShareBar'
import { ToolServiceLinks } from './ToolServiceLinks'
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

  return (
    <div className="pt-20 pb-24 sm:pt-24">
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

        <header className="mb-4 rounded-2xl bg-slate-950 p-4 text-white sm:mb-6 sm:rounded-3xl sm:p-7">
          <h1 className="mb-2 text-2xl font-black leading-tight text-white sm:text-4xl">
            {title}
          </h1>
          <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
            {description}
          </p>
        </header>

        <ToolMeasurement slug={slug} instant={instant} ar={isAr}>
          <section className="mb-4 min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0c1d36] sm:p-8 max-sm:[&_input:not([type=checkbox]):not([type=radio])]:text-base max-sm:[&_select]:text-base max-sm:[&_textarea]:text-base">
            {children}
          </section>
          <ToolShareBar locale={locale} slug={slug} title={title} />
          <div className="mb-8 mt-5"><ToolServiceLinks locale={locale} /></div>
        </ToolMeasurement>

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
