'use client'

import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Headphones,
  Layers,
  Lock,
  Radar,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import type { Locale } from '@/types'
import { ScrollReveal, SpotlightCard } from '@/components/motion/MotionPrimitives'

interface WhyDaidarSectionProps {
  locale: Locale
}

export function WhyDaidarSection({ locale }: WhyDaidarSectionProps) {
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight

  const pillars = [
    {
      num: '01',
      icon: Compass,
      title: isAr ? 'حلول تناسب أعمالك' : 'Built Around Your Operations',
      desc: isAr
        ? 'نبدأ بدراسة طريقة عملك الفعلية لا بقالب جاهز، حتى يخدم النظام فريقك وعملاءك بدون تعقيد غير لازم.'
        : 'We study how your business actually operates before designing—no forced templates or unnecessary complexity.',
      tag: isAr ? 'تفصيل حسب النشاط' : 'Tailored Scope',
    },
    {
      num: '02',
      icon: Sparkles,
      title: isAr ? 'تجربة استخدام احترافية' : 'Refined User Experience',
      desc: isAr
        ? 'واجهات واضحة وسريعة على الهاتف والكمبيوتر تسهّل على العميل التصفح والطلب، وعلى فريقك الإدارة اليومية.'
        : 'Clean, fast interfaces across mobile and desktop that make browsing effortless for customers and simple for staff.',
      tag: isAr ? 'موبايل وكمبيوتر' : 'Mobile-First UI',
    },
    {
      num: '03',
      icon: TrendingUp,
      title: isAr ? 'قابلية حقيقية للتوسع' : 'Engineered to Scale',
      desc: isAr
        ? 'معمارية برمجية منظمة تسمح بإضافة صفحات أو فروع أو تقارير وتكاملات جديدة مع نمو مشروعك دون إعادة البناء.'
        : 'Modular codebase built so new features, branches, reports, and integrations plug in smoothly as you grow.',
      tag: isAr ? 'معمارية مرنة' : 'Modular Growth',
    },
    {
      num: '04',
      icon: Lock,
      title: isAr ? 'الاهتمام بالأمان والاستقرار' : 'Security-Minded Delivery',
      desc: isAr
        ? 'تشفير HTTPS، فصل واضح للصلاحيات، وحماية للواجهات والخوادم على بنية سحابية موثوقة لبياناتك وعملائك.'
        : 'Full HTTPS encryption, strict role-based permissions, and server-side validation deployed on reliable cloud infrastructure.',
      tag: isAr ? 'حماية وصلاحيات' : 'Cloud Security',
    },
    {
      num: '05',
      icon: Radar,
      title: isAr ? 'متابعة مستمرة وشفافية' : 'Transparent Tracking',
      desc: isAr
        ? 'مع نظام تتبع المشاريع الخاص بدعيدر، تتابع كل مرحلة منجزة بوضوح وتعاين العمل أولًا بأول قبل التسليم.'
        : 'With Daidar’s dedicated project tracker, you follow completed milestones and live previews at every step.',
      tag: isAr ? 'تتبع مباشر' : 'Live Milestones',
    },
    {
      num: '06',
      icon: Headphones,
      title: isAr ? 'دعم وتطوير بعد الإطلاق' : 'Post-Launch Support',
      desc: isAr
        ? 'نؤمن بأننا شركاء نجاح؛ نوفر دعمًا فنيًا منظمًا وفق شروط الخدمة مع خيارات تطوير وإدارة مستمرة لنشاطك.'
        : 'As long-term partners, we provide structured technical support under clear service terms plus ongoing enhancements.',
      tag: isAr ? 'شراكة ممتدة' : 'Ongoing Care',
    },
  ]

  return (
    <section
      id="why-daidar"
      className="py-20 lg:py-28 bg-[#F4F8FC] dark:bg-[#061326] relative overflow-hidden"
      aria-labelledby="why-daidar-heading"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Sticky Editorial Left Column */}
          <ScrollReveal className="lg:col-span-4 lg:sticky lg:top-28">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#e6f5fd] dark:bg-[#0d2442] border border-[#bde4fb] dark:border-[#1c3d68] px-4 py-1.5 text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-4">
              <ShieldCheck size={13} />
              {isAr ? 'ميزة العمل مع دعيدر' : 'Why Daidar Solutions'}
            </span>

            <h2
              id="why-daidar-heading"
              className="text-3xl sm:text-4xl font-black text-[#071B33] dark:text-[#f0f7ff] leading-[1.2] tracking-tight mb-4"
            >
              {isAr
                ? 'لماذا أختار دعيدر لتطوير مشروعي؟'
                : 'Why choose Daidar to build your next project?'}
            </h2>

            <p className="text-sm sm:text-base text-[#496583] dark:text-[#9cb8d6] leading-relaxed mb-6">
              {isAr
                ? 'لأن نجاح مشروعك الرقمي لا يعتمد على مجرد كتابة كود، بل على فهم هدفك التجاري وتحويله إلى منتج واضح يثق به عملاؤك ويعمل بسلاسة كل يوم.'
                : 'Because software succeeds when engineering meets real business clarity—producing reliable digital products your customers trust daily.'}
            </p>

            {/* Partner Commitment Visual Card */}
            <div className="rounded-3xl bg-gradient-to-br from-[#071B33] to-[#103C68] p-6 text-white shadow-[0_18px_44px_rgba(7,27,51,0.18)] border border-white/10">
              <div className="flex items-center gap-3 mb-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#0099DC]/25 border border-[#38D5FF]/40 text-[#38D5FF]">
                  <Layers size={19} />
                </span>
                <div>
                  <div className="text-sm font-black text-white">
                    {isAr ? 'شركاء نجاح بإذن الله' : 'Partners in Success'}
                  </div>
                  <div className="text-[11px] text-[#9ec9eb]">
                    {isAr ? 'وضوح في الاتفاق والتسليم' : 'Clarity from kickoff to launch'}
                  </div>
                </div>
              </div>
              <p className="text-xs sm:text-[13px] text-[#c7dff4] leading-relaxed mb-5">
                {isAr
                  ? 'نقدّم لك خطة عمل ومراحل واضحة وتكلفة شفافة قبل البدء، بدون وعود مبالغ فيها أو مصاريف مخفية.'
                  : 'You receive a clear roadmap, defined milestones, and transparent pricing before development begins.'}
              </p>
              <Link
                href={`/${locale}/request`}
                className="inline-flex items-center justify-center gap-2 w-full rounded-xl bg-[#0099DC] hover:bg-[#14a9ea] px-4 py-3 text-xs sm:text-sm font-black text-white transition-all"
              >
                <span>{isAr ? 'ناقش مشروعك معنا' : 'Discuss Your Project'}</span>
                <ArrowIcon size={15} />
              </Link>
            </div>
          </ScrollReveal>

          {/* 6 Interactive Value Pillars Grid */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {pillars.map((item, idx) => {
              const Icon = item.icon
              return (
                <ScrollReveal key={item.num} delay={idx * 0.05} className="h-full">
                  <SpotlightCard className="h-full rounded-[24px] bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1b3457] p-6 shadow-[0_8px_26px_rgba(7,27,51,0.04)] hover:border-[#7cd4fa] dark:hover:border-[#38D5FF]/55 transition-all duration-300">
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#eaf5fe] dark:bg-[#122e52] border border-[#c6e7fb] dark:border-[#1f4473] text-[#0099DC] dark:text-[#38D5FF]">
                        <Icon size={22} />
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#f4f8fc] dark:bg-[#102644] border border-[#dce8f5] dark:border-[#1c3960] px-2.5 py-1 text-[10.5px] font-extrabold text-[#496583] dark:text-[#9cb8d6]">
                          {item.tag}
                        </span>
                        <span className="font-mono text-xs font-black text-[#0099DC]/70 dark:text-[#38D5FF]/70">
                          {item.num}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-lg font-black text-[#071B33] dark:text-[#f0f7ff] mb-2.5 leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#4a6684] dark:text-[#9cb8d6] leading-relaxed">
                      {item.desc}
                    </p>
                  </SpotlightCard>
                </ScrollReveal>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
