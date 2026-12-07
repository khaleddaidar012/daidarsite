'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Headphones,
  Layers,
  Send,
  ShieldCheck,
  Smartphone,
  Store,
} from 'lucide-react'
import type { Locale } from '@/types'
import { EASE_PREMIUM, useSafeReducedMotion } from '@/components/motion/MotionPrimitives'
import { HeroLaptopShowcase } from './HeroLaptopShowcase'

interface HeroSectionProps {
  locale: Locale
}

export function HeroSection({ locale }: HeroSectionProps) {
  const isAr = locale === 'ar'
  const prefersReduced = useSafeReducedMotion()
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight

  // Section 6: Real, honest client value pillars — ZERO fabricated percentages
  const valuePillars = isAr
    ? [
        { icon: Store, title: 'متجر يبدأ من ٢٠٠ ج/شهر', sub: 'وفق الباقة الحالية في متجري' },
        { icon: Clock, title: 'متاح لعملائك ٢٤/٧', sub: 'حضور رقمي واستقبال طلبات بلا توقف' },
        { icon: Smartphone, title: 'متوافق مع جميع الأجهزة', sub: 'تجربة سلسة على الموبايل والكمبيوتر' },
        { icon: Layers, title: 'حلول مخصصة لنشاطك', sub: 'تطوير يناسب دورة عمل شركتك' },
        { icon: Headphones, title: 'دعم فني مستمر', sub: 'متابعة وصيانة وفق شروط الخدمة' },
      ]
    : [
        { icon: Store, title: 'Stores from 200 EGP/mo', sub: 'Per current Matjari plan' },
        { icon: Clock, title: 'Available 24/7', sub: 'Always-on storefront & inquiries' },
        { icon: Smartphone, title: 'Responsive Across Devices', sub: 'Crafted for mobile & desktop' },
        { icon: Layers, title: 'Tailored to Your Business', sub: 'Built around your real workflow' },
        { icon: Headphones, title: 'Dedicated Support', sub: 'Ongoing care per service terms' },
      ]

  return (
    <section
      id="hero"
      className="relative overflow-hidden bg-gradient-to-br from-[#071B33] via-[#0b294d] to-[#103C68] text-white pt-[106px] sm:pt-[118px] pb-12 lg:pb-14"
      aria-label={isAr ? 'القسم الافتتاحي' : 'Hero section'}
    >
      {/* Subtle Architectural Tech Grid & Controlled Ambient Cyan Illumination */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(56,213,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,213,255,0.22) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
        <div className="absolute -top-36 start-1/4 h-[460px] w-[580px] rounded-full bg-[#0099DC]/25 blur-[120px]" />
        <div className="absolute bottom-12 end-1/4 h-[380px] w-[520px] rounded-full bg-[#38D5FF]/20 blur-[110px]" />
      </div>

      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          {/* Copy Column */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0.92, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, ease: EASE_PREMIUM }}
            className={`lg:col-span-6 space-y-6 ${isAr ? 'text-right' : 'text-left'}`}
          >
            {/* Eyebrow Badge */}
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#38D5FF]/35 bg-white/[0.08] px-4 py-2 text-xs sm:text-[13px] font-extrabold text-[#dff4ff] backdrop-blur-md shadow-sm">
                <ShieldCheck size={15} className="text-[#38D5FF]" aria-hidden="true" />
                <span>{isAr ? 'شركاء نجاح بإذن الله' : 'Partners in Success'}</span>
              </span>
            </div>

            {/* Fluid 60–72px Desktop Headline */}
            <h1 className="text-[2.25rem] sm:text-[3.25rem] xl:text-[4.15rem] font-black leading-[1.16] text-white tracking-tight text-balance">
              {isAr ? (
                <>
                  نحوّل أفكارك إلى{' '}
                  <span className="block mt-2 bg-gradient-to-l from-[#38D5FF] via-[#7ee5ff] to-[#0099DC] bg-clip-text text-transparent">
                    حلول رقمية تنمّي أعمالك
                  </span>
                </>
              ) : (
                <>
                  Turning Your Ideas Into{' '}
                  <span className="block mt-2 bg-gradient-to-r from-[#38D5FF] via-[#7ee5ff] to-[#0099DC] bg-clip-text text-transparent">
                    Digital Solutions That Grow
                  </span>
                </>
              )}
            </h1>

            {/* Subtitle 18–20px */}
            <p className="text-base sm:text-[19px] text-[#cce2f8] leading-[1.85] max-w-2xl font-medium">
              {isAr
                ? 'نطوّر مواقع إلكترونية ومتاجر رقمية وأنظمة إدارة أعمال متكاملة، مصممة خصيصًا لاحتياجات مشروعك، لتساعدك على تنظيم أعمالك والوصول إلى عملاء أكثر والنمو بثقة.'
                : 'We engineer websites, online stores, and integrated business management systems tailored specifically to your operations—helping you organize work, reach more customers, and scale with confidence.'}
            </p>

            {/* Primary & Secondary CTAs (52–54px Height) */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href={`/${locale}/request`}
                id="hero-request-btn"
                className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-l from-[#0099DC] to-[#22b8f5] hover:from-[#0086c4] hover:to-[#38D5FF] px-8 h-[54px] text-[15px] font-extrabold text-white shadow-[0_14px_34px_rgba(0,153,220,0.45)] transition-all hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <Send size={16} />
                <span>{isAr ? 'ابدأ مشروعك الآن' : 'Start Your Project'}</span>
              </Link>
              <Link
                href={`/${locale}/portfolio`}
                id="hero-portfolio-btn"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/[0.08] hover:bg-white/[0.16] px-7 h-[54px] text-[15px] font-extrabold text-white backdrop-blur-md transition-all hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <span>{isAr ? 'استكشف أعمالنا' : 'Explore Our Work'}</span>
                <ArrowIcon size={16} className="text-[#38D5FF]" />
              </Link>
            </div>
          </motion.div>

          {/* Large 3D Tech Scene Column */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0.92, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.06, ease: EASE_PREMIUM }}
            className="lg:col-span-6"
          >
            <HeroLaptopShowcase locale={locale} />
          </motion.div>
        </div>

        {/* Section 6: Visually Integrated Client Value Strip (Honest Facts, Seamless Glass Band) */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0.92, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12, ease: EASE_PREMIUM }}
          className="mt-10 lg:mt-12 rounded-3xl border border-white/15 bg-white/[0.07] backdrop-blur-xl p-4 sm:p-5 shadow-[0_20px_50px_rgba(3,12,28,0.32)]"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
            {valuePillars.map(({ icon: Icon, title, sub }) => (
              <div
                key={title}
                className="flex items-start gap-3 rounded-2xl bg-white/[0.05] border border-white/10 px-3.5 py-3 hover:bg-white/[0.1] hover:border-[#38D5FF]/40 transition-colors"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0099DC]/20 border border-[#38D5FF]/35 text-[#38D5FF]">
                  <Icon size={19} />
                </span>
                <div className="min-w-0">
                  <div className="text-[13px] font-extrabold text-white leading-snug">{title}</div>
                  <p className="text-[11.5px] text-[#b4d3f2] mt-0.5 leading-snug">{sub}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
