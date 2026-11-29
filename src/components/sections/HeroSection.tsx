import Link from 'next/link'
import {
  Clock,
  Gem,
  Headphones,
  Layers,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  Zap,
} from 'lucide-react'
import type { Locale } from '@/types'
import { HeroLaptopShowcase } from './HeroLaptopShowcase'

interface HeroSectionProps {
  locale: Locale
}

export function HeroSection({ locale }: HeroSectionProps) {
  const isAr = locale === 'ar'

  const heroValueBadges = isAr
    ? [
        { icon: Gem, label: 'جودة واحترافية' },
        { icon: Zap, label: 'حلول متكاملة' },
        { icon: Headphones, label: 'دعم فني مستمر' },
        { icon: Clock, label: 'التزام بالمواعيد' },
      ]
    : [
        { icon: Gem, label: 'High Quality' },
        { icon: Zap, label: 'Complete Solutions' },
        { icon: Headphones, label: 'Ongoing Support' },
        { icon: Clock, label: 'On-Time Delivery' },
      ]

  // 100% honest, factual brand pillars (matching the floating white bar aesthetic without fake numbers)
  const floatingPillars = isAr
    ? [
        { icon: Layers, value: '٢٠٢٦', label: 'تأسيس دعيدر كشركة برمجيات متكاملة' },
        { icon: Clock, value: '24 / 7', label: 'متاجر ومواقع تعمل لعملائك بلا توقف' },
        { icon: ShieldCheck, value: '100%', label: 'تجاوب كامل وحماية سحابية متقدمة' },
        { icon: Store, value: '٣٥٠ ج', label: 'ابدأ متجرك شهريًا عبر منصة متجري' },
      ]
    : [
        { icon: Layers, value: '2026', label: 'Founded as a full-stack software house' },
        { icon: Clock, value: '24 / 7', label: 'Always-on storefronts & web systems' },
        { icon: ShieldCheck, value: '100%', label: 'Responsive UX & Cloudflare security' },
        { icon: Store, value: '350 EGP', label: 'Monthly online store via Matjari' },
      ]

  return (
    <section
      id="hero"
      className="relative bg-[#f4f8fd] dark:bg-[#081324]"
      aria-label={isAr ? 'القسم الافتتاحي' : 'Hero section'}
    >
      {/* Rich Deep-Navy to Luminous-Cyan Cinematic Wave Banner */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#04142c] via-[#072959] to-[#044a8a] text-white pt-28 sm:pt-32 pb-24 lg:pb-28">
        {/* Ambient Luminous Blue Waves + Fine Tech Dots (zero harsh blotches) */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage: 'radial-gradient(rgba(186,230,253,0.65) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
            }}
          />
          <div className="absolute -top-32 start-1/3 h-[420px] w-[520px] rounded-full bg-[#0ea5e9]/25 blur-[110px]" />
          <div className="absolute -bottom-24 end-1/4 h-[360px] w-[540px] rounded-full bg-[#38bdf8]/25 blur-[100px]" />
          <svg
            viewBox="0 0 1440 180"
            preserveAspectRatio="none"
            className="absolute bottom-0 inset-x-0 w-full h-24 sm:h-32 opacity-30"
          >
            <path
              d="M0,96 C320,170 680,10 1080,110 C1260,152 1380,130 1440,104 L1440,180 L0,180 Z"
              fill="url(#heroWaveGrad)"
            />
            <defs>
              <linearGradient id="heroWaveGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="50%" stopColor="#0284c7" />
                <stop offset="100%" stopColor="#7dd3fc" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Text Column */}
            <div className={`lg:col-span-6 space-y-6 ${isAr ? 'text-right' : 'text-left'}`}>
              {/* Eyebrow Pill */}
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-bold text-[#e0f2fe] backdrop-blur-md shadow-sm">
                  <ShieldCheck size={14} className="text-[#38bdf8]" aria-hidden="true" />
                  <span>{isAr ? 'شركاء نجاح بإذن الله' : 'Your Technical Partners in Success'}</span>
                </span>
              </div>

              {/* Bold Two-Tone Headline */}
              <h1 className="text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold leading-[1.22] text-white text-balance">
                {isAr ? (
                  <>
                    نحوّل أفكارك إلى{' '}
                    <span className="block mt-1.5 text-[#38bdf8] drop-shadow-[0_4px_24px_rgba(56,189,248,0.35)]">
                      حلول رقمية تنمي أعمالك
                    </span>
                  </>
                ) : (
                  <>
                    Turning Your Ideas Into{' '}
                    <span className="block mt-1.5 text-[#38bdf8] drop-shadow-[0_4px_24px_rgba(56,189,248,0.35)]">
                      Digital Solutions That Grow
                    </span>
                  </>
                )}
              </h1>

              {/* Subtitle */}
              <p className="text-base sm:text-lg text-[#cfe5fb] leading-relaxed max-w-xl font-medium">
                {isAr
                  ? 'تطوير مواقع ومتاجر إلكترونية وأنظمة إدارة أعمال متكاملة مصممة خصيصًا لاحتياجات الشركات والمؤسسات، مع منظومة دعيدر هب لتشغيل مشروعك بسهولة.'
                  : 'Custom websites, online stores, and business management systems engineered specifically for growing companies, alongside our unified Daidar Hub ecosystem.'}
              </p>

              {/* Dual CTAs */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  href={`/${locale}/request`}
                  id="hero-request-btn"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-[#0284c7] to-[#0ea5e9] hover:from-[#0ea5e9] hover:to-[#38bdf8] px-7 py-3.5 text-sm font-extrabold text-white shadow-[0_10px_28px_rgba(14,165,233,0.42)] transition-all active:scale-[0.98]"
                >
                  <Send size={15} />
                  <span>{isAr ? 'ابدأ مشروعك الآن' : 'Start Your Project'}</span>
                </Link>
                <Link
                  href={`/${locale}/portfolio`}
                  id="hero-portfolio-btn"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md transition-all active:scale-[0.98]"
                >
                  <Play size={14} className="text-[#38bdf8]" />
                  <span>{isAr ? 'شاهد أعمالنا' : 'View Our Work'}</span>
                </Link>
              </div>

              {/* 4 Value Micro-Highlights */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-3 text-xs sm:text-[13px] font-bold text-[#d8ebfd]">
                {heroValueBadges.map(({ icon: Icon, label }) => (
                  <span key={label} className="inline-flex items-center gap-1.5">
                    <Icon size={14} className="text-[#38bdf8] shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Interactive Laptop + Floating Glass Service Tiles Column */}
            <div className="lg:col-span-6">
              <HeroLaptopShowcase locale={locale} />
            </div>
          </div>
        </div>
      </div>

      {/* Overlapping Floating White Pill Strip (Honest Brand Guarantees) */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-20 pb-8">
        <div className="rounded-3xl bg-white dark:bg-[#0f1f38] border border-[#dce7f4] dark:border-[#1e3558] shadow-[0_16px_44px_rgba(8,28,58,0.1)] p-5 sm:p-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 lg:divide-x lg:divide-x-reverse divide-[#e6eff8] dark:divide-[#1d3456]">
            {floatingPillars.map(({ icon: Icon, value, label }) => (
              <div
                key={value}
                className="flex items-center gap-3.5 lg:px-4 first:lg:ps-0"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#eaf5fe] dark:bg-[#142c4e] text-[#0284c7] dark:text-[#38bdf8] border border-[#cde7fc] dark:border-[#214573]">
                  <Icon size={22} />
                </span>
                <div className="min-w-0">
                  <div className="text-xl sm:text-2xl font-black text-[#0b1f3a] dark:text-[#eef5fd] leading-none">
                    {value}
                  </div>
                  <p className="text-xs font-bold text-[#526a87] dark:text-[#9cb6d3] mt-1.5 leading-snug">
                    {label}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
