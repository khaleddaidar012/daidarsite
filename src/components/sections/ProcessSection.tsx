'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Locale } from '@/types'

interface ProcessSectionProps {
  locale: Locale
}

export function ProcessSection({ locale }: ProcessSectionProps) {
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight

  const stages = [
    {
      num: '01',
      title: isAr ? 'فهم النشاط والنطاق' : 'Discovery & Scope',
      desc: isAr
        ? 'نستمع لفكرة مشروعك ونحلل طبيعة عملك والجمهور المستهدف لنحدد الحل الأنسب ونطاق العمل وتسعيرًا شفافًا.'
        : 'We analyze your business model and operational needs to define the exact scope, timeline, and transparent quote.',
    },
    {
      num: '02',
      title: isAr ? 'التخطيط وتصميم الواجهات' : 'Architecture & UI Design',
      desc: isAr
        ? 'نرسم رحلة المستخدم ونصمم واجهات واضحة متناسقة مع هويتك لتراجعها وتعتمدها قبل بدء البرمجة.'
        : 'We map user journeys and craft refined interfaces aligned with your identity for review before coding.',
    },
    {
      num: '03',
      title: isAr ? 'التطوير والاختبار' : 'Engineering & QA',
      desc: isAr
        ? 'نطوّر المشروع بكود منظم وقابل للتوسع مع اختبارات للأداء والأمان والتوافق على الموبايل والكمبيوتر.'
        : 'We build clean, scalable code with thorough performance, security, and cross-device quality checks.',
    },
    {
      num: '04',
      title: isAr ? 'الإطلاق والمتابعة' : 'Launch & Ongoing Care',
      desc: isAr
        ? 'نطلق المشروع على بنية سحابية مستقرة مع تدريب عملي ودعم فني منظم وتطوير مستمر وفق شروط الخدمة.'
        : 'We deploy on reliable cloud edge infrastructure with onboarding, structured support, and continuous improvements.',
    },
  ]

  return (
    <section
      id="process"
      className="py-20 lg:py-28 bg-white dark:bg-[#081525]"
      aria-labelledby="process-heading"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-[660px]">
            <div className="daidar-eyebrow mb-4">
              <span>{isAr ? 'منهجية العمل' : 'How We Work'}</span>
            </div>
            <h2
              id="process-heading"
              className="text-[28px] sm:text-[36px] lg:text-[42px] font-extrabold text-[#11263c] dark:text-white leading-[1.35] tracking-[-1px]"
            >
              {isAr ? 'أربع خطوات واضحة من الفكرة إلى الإطلاق' : 'Four clear steps from idea to launch'}
            </h2>
          </div>

          <Link
            href="/track"
            className="inline-flex items-center gap-2 text-[13px] font-extrabold text-[#11263c] dark:text-white hover:text-[#0088c2] dark:hover:text-[#5bdcf1] transition-colors shrink-0"
          >
            <span>{isAr ? 'تعرّف على بوابة تتبع المشاريع' : 'Explore project tracking'}</span>
            <ArrowIcon size={16} />
          </Link>
        </div>

        {/* 4-Column Architectural Process Grid (design-preview) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
          {stages.map((stage) => (
            <div
              key={stage.num}
              className="relative border-t border-[#dfe7ed] dark:border-[#1c334d] pt-6"
            >
              <span
                aria-hidden="true"
                className="absolute -top-[4px] start-0 w-[7px] h-[7px] rounded-full bg-[#08bde1]"
              />
              <span className="font-mono text-[13px] tracking-[2px] text-[#96acba]">
                {stage.num}
              </span>
              <h3 className="text-[19px] font-extrabold text-[#11263c] dark:text-white mt-5 mb-2.5 leading-snug">
                {stage.title}
              </h3>
              <p className="text-[12.5px] text-[#64768a] dark:text-[#96b0c7] leading-[1.95]">
                {stage.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
