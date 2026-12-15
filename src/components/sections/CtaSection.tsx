import Link from 'next/link'
import { ArrowLeft, ArrowRight, MessageCircle } from 'lucide-react'
import type { Locale } from '@/types'

interface CtaSectionProps {
  locale: Locale
}

export function CtaSection({ locale }: CtaSectionProps) {
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight

  return (
    <section
      id="contact"
      className="py-16 lg:py-24 bg-white dark:bg-[#081525]"
      aria-labelledby="cta-heading"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        {/* Exact design-preview architectural dark rounded CTA panel */}
        <div className="relative overflow-hidden rounded-[25px] bg-[#081525] border border-[#162d47] text-white px-7 py-12 sm:px-12 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          {/* Geometric rotated cyan corner rings */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 -top-16 w-[280px] h-[280px] rounded-[45px] border border-[#1f5871] rotate-[35deg]"
            style={{
              boxShadow: '0 0 0 35px rgba(14,54,68,0.22), 0 0 0 70px rgba(14,54,68,0.14)',
            }}
          />

          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2.5 text-[11px] font-extrabold tracking-[0.5px] text-[#57d8ee] mb-4 before:content-[''] before:w-[22px] before:h-[2px] before:bg-current">
              <span>{isAr ? 'شركاء نجاح بإذن الله' : 'Partners in Success'}</span>
            </div>

            <h2
              id="cta-heading"
              className="text-[28px] sm:text-[36px] font-extrabold text-white leading-[1.35] tracking-[-1px]"
            >
              {isAr ? 'مشروعك القادم يبدأ بفكرة واضحة' : 'Your next project starts with a clear scope'}
            </h2>

            <p className="text-[13.5px] sm:text-[14.5px] text-[#9eb7c8] leading-[1.95] mt-3 max-w-xl">
              {isAr
                ? 'شاركنا فكرة مشروعك أو طبيعة نشاطك، وسنرد عليك بخطة تنفيذ واضحة وتقدير شفاف يناسب أهدافك.'
                : 'Share your project brief or business goals, and we will reply with a clear execution plan and transparent estimate.'}
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href={`/${locale}/request`}
              id="cta-request-btn"
              className="inline-flex items-center justify-center gap-3 min-h-[50px] px-6 rounded-[9px] bg-[#08bde1] hover:bg-[#5adaee] text-[#081525] text-[13px] font-extrabold transition-all hover:-translate-y-0.5"
            >
              <span>{isAr ? 'ابدأ مشروعك الآن' : 'Start Your Project'}</span>
              <ArrowIcon size={17} />
            </Link>

            <a
              href="https://wa.me/201061532875"
              target="_blank"
              rel="noopener noreferrer"
              id="cta-whatsapp-btn"
              className="inline-flex items-center justify-center gap-2.5 min-h-[50px] px-5 rounded-[9px] border border-white/20 bg-white/[0.04] hover:bg-white/[0.1] text-white text-[13px] font-extrabold transition-all hover:-translate-y-0.5"
            >
              <MessageCircle size={17} className="text-[#5bdcf1]" />
              <span>{isAr ? 'تواصل عبر واتساب' : 'WhatsApp'}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
