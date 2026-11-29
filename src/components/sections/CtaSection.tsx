import Link from 'next/link'
import { ArrowLeft, ArrowRight, MessageCircle, Sparkles } from 'lucide-react'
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
      className="relative overflow-hidden bg-gradient-to-br from-[#071B33] via-[#0c2b52] to-[#103C68] text-white py-20 lg:py-24 border-t border-white/10"
      aria-labelledby="cta-heading"
    >
      {/* Subtle Ambient Lighting & Brand Watermark */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-24 start-1/4 h-72 w-96 rounded-full bg-[#0099DC]/25 blur-3xl" />
        <div className="absolute -bottom-24 end-1/4 h-72 w-96 rounded-full bg-[#38D5FF]/20 blur-3xl" />
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#38D5FF]/50 to-transparent" />
      </div>

      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="relative overflow-hidden rounded-[32px] border border-white/15 bg-[#071B33]/55 backdrop-blur-md p-8 sm:p-12 lg:p-14 shadow-[0_24px_64px_rgba(0,0,0,0.35)]">
          {/* Decorative Glowing Watermark Logo */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden lg:flex absolute end-10 top-1/2 -translate-y-1/2 h-60 w-60 items-center justify-center opacity-[0.09]"
          >
            <img
              src="/logo-light.png"
              alt=""
              width={220}
              height={220}
              className="h-full w-full object-contain"
            />
          </div>

          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#0099DC]/20 border border-[#38D5FF]/35 px-4 py-1.5 text-xs font-extrabold text-[#38D5FF] mb-5">
                <Sparkles size={13} />
                {isAr ? 'شركاء نجاح بإذن الله' : 'Partners in Success'}
              </div>

              <h2
                id="cta-heading"
                className="text-3xl sm:text-4xl lg:text-[46px] font-black text-white leading-[1.15] tracking-tight mb-4"
              >
                {isAr ? 'مشروعك القادم يبدأ بفكرة' : 'Your Next Project Starts With an Idea'}
              </h2>

              <p className="text-sm sm:text-base lg:text-lg text-[#c5dcf2] leading-relaxed">
                {isAr
                  ? 'دعنا نساعدك على تحويل فكرتك إلى حل رقمي احترافي يدعم نمو أعمالك ويواكب طموحاتك.'
                  : 'Let us help you turn your vision into a dependable digital product engineered to support your growth.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 shrink-0">
              <Link
                href={`/${locale}/request`}
                id="cta-request-btn"
                className="inline-flex items-center justify-center gap-2.5 h-[54px] rounded-2xl bg-gradient-to-l from-[#0099DC] to-[#12a8eb] hover:brightness-110 px-7 text-sm sm:text-[15px] font-black text-white shadow-[0_14px_34px_rgba(0,153,220,0.42)] transition-all active:scale-[0.98]"
              >
                <span>{isAr ? 'ابدأ مشروعك الآن' : 'Start Your Project Now'}</span>
                <ArrowIcon size={17} />
              </Link>

              <a
                href="https://wa.me/201061532875"
                target="_blank"
                rel="noopener noreferrer"
                id="cta-whatsapp-btn"
                className="inline-flex items-center justify-center gap-2.5 h-[54px] rounded-2xl border border-white/25 bg-white/10 hover:bg-white/20 px-6 text-sm sm:text-[15px] font-extrabold text-white backdrop-blur-md transition-all active:scale-[0.98]"
              >
                <MessageCircle size={18} className="text-[#4ade80]" />
                <span>{isAr ? 'تواصل معنا عبر واتساب' : 'Chat on WhatsApp'}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
