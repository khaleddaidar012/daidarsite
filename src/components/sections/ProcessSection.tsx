'use client'

import { useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import {
  CheckCircle2,
  Code2,
  Compass,
  PenTool,
  Rocket,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import clsx from 'clsx'
import type { Locale } from '@/types'
import { EASE_PREMIUM, ScrollReveal, useSafeReducedMotion } from '@/components/motion/MotionPrimitives'

interface ProcessSectionProps {
  locale: Locale
}

interface Stage {
  num: string
  icon: React.ElementType
  titleAr: string
  titleEn: string
  shortAr: string
  shortEn: string
  descAr: string
  descEn: string
  deliverableAr: string
  deliverableEn: string
}

const STAGES: Stage[] = [
  {
    num: '01',
    icon: Compass,
    titleAr: 'فهم احتياجاتك',
    titleEn: 'Discovery & Requirements',
    shortAr: 'تحليل النشاط والأهداف',
    shortEn: 'Business & Goals Analysis',
    descAr:
      'نستمع لفكرة مشروعك ونحلل طبيعة شغلك والجمهور المستهدف لنحدد بالضبط الحل الأنسب والمزايا التي تحقق قيمة فعلية.',
    descEn:
      'We analyze your business model, audience, and operational needs to define the exact scope that drives measurable value.',
    deliverableAr: 'المخرج: نطاق عمل واضح وخطة تنفيذ وتسعير شفاف',
    deliverableEn: 'Deliverable: Clear scope, timeline & transparent quote',
  },
  {
    num: '02',
    icon: PenTool,
    titleAr: 'التخطيط والتصميم',
    titleEn: 'Architecture & UI/UX Design',
    shortAr: 'تجربة مستخدم وهوية عصرية',
    shortEn: 'User Flow & Visual System',
    descAr:
      'نرسم رحلة المستخدم ونصمم واجهات متناسقة مع هوية علامتك التجارية لتراجعها وتعتمدها قبل البدء في البرمجة.',
    descEn:
      'We map user journeys and craft refined interfaces aligned with your brand identity for your review before coding.',
    deliverableAr: 'المخرج: تصور واضح للشاشات وتجربة الاستخدام',
    deliverableEn: 'Deliverable: Approved UI direction & screen flows',
  },
  {
    num: '03',
    icon: Code2,
    titleAr: 'التطوير والبرمجة',
    titleEn: 'Engineering & Integration',
    shortAr: 'كود نظيف وأداء مستقر',
    shortEn: 'Clean, Scalable Engineering',
    descAr:
      'نحول التصميم إلى موقع أو متجر أو نظام فعلي سريع وآمن مع ربط قواعد البيانات ولوحات التحكم والخدمات المطلوبة.',
    descEn:
      'We engineer fast, secure frontends, dashboards, databases, and API integrations with live milestone tracking.',
    deliverableAr: 'المخرج: معاينة حية وتحديثات عبر نظام تتبع المشاريع',
    deliverableEn: 'Deliverable: Live preview builds & tracker updates',
  },
  {
    num: '04',
    icon: ShieldCheck,
    titleAr: 'الاختبار وضمان الجودة',
    titleEn: 'Testing & Quality Assurance',
    shortAr: 'فحص شامل قبل الإطلاق',
    shortEn: 'End-to-End Verification',
    descAr:
      'نختبر كل شاشة ونموذج وصلاحية على الهاتف والكمبيوتر للتأكد من سرعة التحميل وسلامة الأمان وخلو التجربة من الأخطاء.',
    descEn:
      'We test every flow, form, permission, and responsive breakpoint across mobile and desktop before going live.',
    deliverableAr: 'المخرج: مراجعة شاملة واعتماد جاهزية الإطلاق',
    deliverableEn: 'Deliverable: Verified build ready for production',
  },
  {
    num: '05',
    icon: Rocket,
    titleAr: 'الإطلاق والدعم',
    titleEn: 'Launch & Ongoing Support',
    shortAr: 'تشغيل سلس ومتابعة مستمرة',
    shortEn: 'Smooth Launch & Care',
    descAr:
      'نطلق مشروعك على الدومين الخاص بك مع ضبط الأداء وتدريبك على الاستخدام، ونبقى بجانبك للدعم الفني والتطوير المستقبلي.',
    descEn:
      'We deploy to your custom domain, guide your team on daily operations, and stay available for support and future growth.',
    deliverableAr: 'المخرج: مشروع فعّال أونلاين + دعم فني منظم',
    deliverableEn: 'Deliverable: Live production launch + structured care',
  },
]

export function ProcessSection({ locale }: ProcessSectionProps) {
  const isAr = locale === 'ar'
  const [activeIdx, setActiveIdx] = useState(0)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const prefersReduced = useSafeReducedMotion()

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 80%', 'end 55%'],
  })
  const progressScale = useTransform(scrollYProgress, [0, 1], [0.08, 1])

  const activeStage = STAGES[activeIdx] ?? STAGES[0]
  const ActiveIcon = activeStage.icon

  return (
    <section
      id="process"
      ref={containerRef}
      className="py-20 lg:py-28 bg-white dark:bg-[#071528] border-y border-[#e2ecf6] dark:border-[#172e4f] relative overflow-hidden"
      aria-labelledby="process-heading"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="text-center max-w-2xl mx-auto mb-14">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#e6f5fd] dark:bg-[#0d2442] border border-[#bde4fb] dark:border-[#1c3d68] px-4 py-1.5 text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-4">
            <Sparkles size={13} />
            {isAr ? 'منهجية العمل في دعيدر' : 'How We Work'}
          </span>
          <h2
            id="process-heading"
            className="text-3xl sm:text-4xl lg:text-[44px] font-black text-[#071B33] dark:text-[#f0f7ff] leading-[1.18] tracking-tight mb-3"
          >
            {isAr ? 'من فكرة واضحة إلى إطلاق ناجح' : 'From Clear Idea to Confident Launch'}
          </h2>
          <p className="text-sm sm:text-base text-[#496583] dark:text-[#9cb8d6] leading-relaxed">
            {isAr
              ? 'خمس مراحل منظمة تضمن لك جودة التنفيذ، وضوح الرؤية في كل خطوة، وتسليم مشروع جاهز للنمو.'
              : 'Five structured stages designed to give you complete visibility, dependable engineering, and a smooth launch.'}
          </p>
        </ScrollReveal>

        {/* Desktop Interactive Scroll-Driven Timeline */}
        <div className="hidden lg:block">
          {/* Animated Scroll Progress Rail */}
          <div className="relative mb-8 px-10">
            <div className="h-[3px] w-full rounded-full bg-[#dce8f5] dark:bg-[#152e4f] overflow-hidden">
              <motion.div
                style={prefersReduced ? { scaleX: 1 } : { scaleX: progressScale }}
                className="h-full origin-right ltr:origin-left rounded-full bg-gradient-to-r from-[#0099DC] via-[#38D5FF] to-[#0099DC]"
              />
            </div>
          </div>

          {/* 5 Interactive Stage Cards */}
          <div className="grid grid-cols-5 gap-4 mb-8">
            {STAGES.map((stage, idx) => {
              const Icon = stage.icon
              const isActive = idx === activeIdx
              return (
                <button
                  key={stage.num}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  onMouseEnter={() => setActiveIdx(idx)}
                  className={clsx(
                    'group rounded-[22px] border p-5 text-start transition-all duration-300 cursor-pointer',
                    isActive
                      ? 'bg-[#071B33] text-white border-[#0099DC] shadow-[0_18px_40px_rgba(0,153,220,0.22)] -translate-y-1'
                      : 'bg-[#f4f8fc] dark:bg-[#0c1d35] border-[#dce8f5] dark:border-[#1b3457] hover:border-[#7cd4fa] dark:hover:border-[#38D5FF]/50'
                  )}
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span
                      className={clsx(
                        'grid h-11 w-11 place-items-center rounded-xl transition-colors',
                        isActive
                          ? 'bg-[#0099DC] text-white'
                          : 'bg-white dark:bg-[#122a4b] text-[#0099DC] dark:text-[#38D5FF] border border-[#dce8f5] dark:border-[#1f406b]'
                      )}
                    >
                      <Icon size={20} />
                    </span>
                    <span
                      className={clsx(
                        'font-mono text-xs font-black px-2 py-1 rounded-lg',
                        isActive
                          ? 'bg-[#38D5FF]/15 text-[#38D5FF]'
                          : 'bg-white dark:bg-[#122a4b] text-[#0099DC] dark:text-[#38D5FF]'
                      )}
                    >
                      {stage.num}
                    </span>
                  </div>

                  <h3
                    className={clsx(
                      'text-[15px] font-black mb-1 leading-snug',
                      isActive ? 'text-white' : 'text-[#071B33] dark:text-[#f0f7ff]'
                    )}
                  >
                    {isAr ? stage.titleAr : stage.titleEn}
                  </h3>
                  <p
                    className={clsx(
                      'text-xs leading-relaxed',
                      isActive ? 'text-[#b3d1ed]' : 'text-[#526d8a] dark:text-[#96b3d2]'
                    )}
                  >
                    {isAr ? stage.shortAr : stage.shortEn}
                  </p>
                </button>
              )
            })}
          </div>

          {/* Active Stage Highlight Strip */}
          <motion.div
            key={activeStage.num}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: EASE_PREMIUM }}
            className="rounded-[26px] border border-[#cde6f9] dark:border-[#1c3b64] bg-gradient-to-l from-[#f4f8fc] via-white to-[#eef7fe] dark:from-[#0b1c34] dark:via-[#0d223f] dark:to-[#0a1a30] p-7 flex items-center justify-between gap-8 shadow-[0_12px_32px_rgba(7,27,51,0.05)]"
          >
            <div className="flex items-start gap-4 max-w-3xl">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#071B33] dark:bg-[#0099DC] text-[#38D5FF] dark:text-white shadow-md">
                <ActiveIcon size={25} />
              </span>
              <div>
                <div className="flex items-center gap-2.5 mb-1.5">
                  <span className="font-mono text-xs font-black text-[#0099DC] dark:text-[#38D5FF]">
                    {isAr ? `المرحلة ${activeStage.num}` : `Stage ${activeStage.num}`}
                  </span>
                  <h4 className="text-xl font-black text-[#071B33] dark:text-[#f0f7ff]">
                    {isAr ? activeStage.titleAr : activeStage.titleEn}
                  </h4>
                </div>
                <p className="text-sm sm:text-[15px] text-[#496583] dark:text-[#9cb8d6] leading-relaxed">
                  {isAr ? activeStage.descAr : activeStage.descEn}
                </p>
              </div>
            </div>

            <div className="shrink-0 rounded-2xl bg-white dark:bg-[#09182c] border border-[#dce8f5] dark:border-[#1d3960] px-5 py-3.5 max-w-xs">
              <div className="flex items-center gap-2 text-xs font-black text-[#0099DC] dark:text-[#38D5FF] mb-1">
                <CheckCircle2 size={15} />
                <span>{isAr ? 'ماذا تستلم في هذه المرحلة؟' : 'Stage Deliverable'}</span>
              </div>
              <p className="text-xs font-bold text-[#071B33] dark:text-[#e5f1fc] leading-relaxed">
                {isAr ? activeStage.deliverableAr : activeStage.deliverableEn}
              </p>
            </div>
          </motion.div>
        </div>

        {/* Mobile & Tablet Vertical Timeline */}
        <div className="lg:hidden relative space-y-4">
          <div
            aria-hidden="true"
            className="absolute top-6 bottom-6 start-6 w-[2px] bg-gradient-to-b from-[#0099DC] via-[#38D5FF] to-[#0099DC]/30"
          />
          {STAGES.map((stage) => {
            const Icon = stage.icon
            return (
              <div
                key={stage.num}
                className="relative ps-16"
              >
                <span className="absolute start-1 top-4 grid h-10 w-10 place-items-center rounded-xl bg-[#071B33] dark:bg-[#0099DC] text-[#38D5FF] dark:text-white border-4 border-white dark:border-[#071528] shadow-sm">
                  <Icon size={17} />
                </span>
                <div className="rounded-2xl bg-[#f4f8fc] dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1b3457] p-5">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h3 className="text-base font-black text-[#071B33] dark:text-[#f0f7ff]">
                      {isAr ? stage.titleAr : stage.titleEn}
                    </h3>
                    <span className="font-mono text-xs font-black text-[#0099DC] dark:text-[#38D5FF]">
                      {stage.num}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#4a6684] dark:text-[#9cb8d6] leading-relaxed mb-3">
                    {isAr ? stage.descAr : stage.descEn}
                  </p>
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-[#102644] border border-[#dce8f5] dark:border-[#1d3960] px-3 py-1.5 text-[11px] font-bold text-[#071B33] dark:text-[#dcebfb]">
                    <CheckCircle2 size={13} className="text-[#0099DC] shrink-0" />
                    <span>{isAr ? stage.deliverableAr : stage.deliverableEn}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
