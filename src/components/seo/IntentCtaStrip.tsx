import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { resolveIntentCta, type SeoIntentPageType } from '../../../shared/seo-intent-cta'

type Props = {
  locale: 'ar' | 'en'
  pageType: SeoIntentPageType
  className?: string
}

export function IntentCtaStrip({ locale, pageType, className = '' }: Props) {
  const isAr = locale === 'ar'
  const cta = resolveIntentCta(pageType, locale)
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const isExternalSecondary = cta.secondary.href.startsWith('http')

  return (
    <section
      aria-label={cta.badge}
      className={`rounded-[20px] border border-[#08bde1]/25 bg-gradient-to-br from-[#081525] via-[#0c1e34] to-[#081525] p-6 sm:p-8 text-white shadow-sm ${className}`}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl space-y-2">
          <span className="inline-flex items-center rounded-full border border-[#08bde1]/35 bg-[#08bde1]/15 px-3 py-1 text-xs font-bold text-[#7ce6fa]">
            {cta.badge}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold leading-snug text-white">
            {cta.heading}
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-slate-300">
            {cta.summary}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 shrink-0">
          <Link
            href={cta.primary.href}
            data-seo-cta={cta.primary.eventName}
            className="inline-flex items-center justify-center gap-2 rounded-[11px] bg-[#08bde1] px-5 py-3 text-sm font-extrabold text-[#061320] transition hover:bg-[#38cef0]"
          >
            <span>{cta.primary.label}</span>
            <ArrowIcon className="h-4 w-4" aria-hidden="true" />
          </Link>

          {isExternalSecondary ? (
            <a
              href={cta.secondary.href}
              target="_blank"
              rel="noopener noreferrer"
              data-seo-cta={cta.secondary.eventName}
              className="inline-flex items-center justify-center gap-2 rounded-[11px] border border-white/20 bg-white/5 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10"
            >
              <span>{cta.secondary.label}</span>
            </a>
          ) : (
            <Link
              href={cta.secondary.href}
              data-seo-cta={cta.secondary.eventName}
              className="inline-flex items-center justify-center gap-2 rounded-[11px] border border-white/20 bg-white/5 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10"
            >
              <span>{cta.secondary.label}</span>
            </Link>
          )}
        </div>
      </div>

      <p className="mt-4 border-t border-white/10 pt-3 text-xs text-slate-400">
        {cta.note}
      </p>
    </section>
  )
}
