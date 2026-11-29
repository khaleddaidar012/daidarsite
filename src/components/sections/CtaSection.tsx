import Link from 'next/link'
import { CalendarCheck, MessageCircle } from 'lucide-react'
import type { Locale } from '@/types'

interface CtaSectionProps {
  locale: Locale
}

export function CtaSection({ locale }: CtaSectionProps) {
  const isAr = locale === 'ar'

  return (
    <section
      id="contact"
      className="relative overflow-hidden bg-gradient-to-br from-[#04142c] via-[#072858] to-[#044785] text-white py-14 lg:py-16 border-t border-[#173f70]"
      aria-labelledby="cta-heading"
    >
      {/* Subtle Luminous Waves */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-20 start-1/4 h-56 w-80 rounded-full bg-[#38bdf8]/20 blur-3xl" />
        <div className="absolute -bottom-24 end-1/4 h-56 w-80 rounded-full bg-[#0284c7]/25 blur-3xl" />
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#7dd3fc]/50 to-transparent" />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-7">
          {/* Right Side: Real Daidar Logo + Headline */}
          <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-start">
            <div className="h-16 w-16 shrink-0 rounded-2xl bg-white/10 border border-white/20 p-3 backdrop-blur-md grid place-items-center shadow-inner">
              <img
                src="/logo-light.png"
                alt="شعار دعيدر للحلول البرمجية"
                width={44}
                height={44}
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h2
                id="cta-heading"
                className="text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-tight"
              >
                {isAr ? 'هل لديك فكرة مشروع؟' : 'Have a Project in Mind?'}
              </h2>
              <p className="text-sm sm:text-base text-[#cde4fb] mt-1.5 max-w-xl leading-relaxed">
                {isAr
                  ? 'دعنا نحولها إلى حل رقمي ناجح يدعم نمو أعمالك.'
                  : 'Let us turn it into a reliable digital solution that drives real business growth.'}
              </p>
            </div>
          </div>

          {/* Left Side: Dual Action Buttons (Exact Mockup Arrangement) */}
          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <Link
              href={`/${locale}/request`}
              id="cta-request-btn"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-[#0284c7] to-[#0ea5e9] hover:from-[#0ea5e9] hover:to-[#38bdf8] px-7 py-3.5 text-sm font-extrabold text-white shadow-[0_10px_28px_rgba(14,165,233,0.4)] transition-all active:scale-95"
            >
              <CalendarCheck size={17} />
              <span>{isAr ? 'اطلب استشارة مجانية' : 'Request Free Consultation'}</span>
            </Link>
            <a
              href="https://wa.me/201061532875"
              target="_blank"
              rel="noopener noreferrer"
              id="cta-whatsapp-btn"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md transition-all active:scale-95"
            >
              <MessageCircle size={17} className="text-[#4ade80]" />
              <span>{isAr ? 'تواصل معنا' : 'Contact Us'}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
