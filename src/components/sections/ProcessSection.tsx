import { Code2, Palette, Rocket, SearchCheck, ShieldCheck } from 'lucide-react'
import type { Locale } from '@/types'

export function ProcessSection({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'

  const steps = isAr
    ? [
        {
          num: '1',
          icon: SearchCheck,
          title: 'فهم احتياجاتك',
          desc: 'تحليل الفكرة والمتطلبات',
        },
        {
          num: '2',
          icon: Palette,
          title: 'التصميم',
          desc: 'تصميم واجهات وتجربة الاستخدام',
        },
        {
          num: '3',
          icon: Code2,
          title: 'التطوير',
          desc: 'برمجة احترافية بأحدث التقنيات',
        },
        {
          num: '4',
          icon: ShieldCheck,
          title: 'الاختبار',
          desc: 'ضمان الجودة والأداء والأمان',
        },
        {
          num: '5',
          icon: Rocket,
          title: 'الإطلاق والدعم',
          desc: 'تشغيل المشروع والدعم المستمر',
        },
      ]
    : [
        {
          num: '1',
          icon: SearchCheck,
          title: 'Discovery',
          desc: 'Analyze goals & scope',
        },
        {
          num: '2',
          icon: Palette,
          title: 'UI/UX Design',
          desc: 'Clear flows & brand polish',
        },
        {
          num: '3',
          icon: Code2,
          title: 'Engineering',
          desc: 'Modern scalable code',
        },
        {
          num: '4',
          icon: ShieldCheck,
          title: 'QA & Security',
          desc: 'Speed, tests & protection',
        },
        {
          num: '5',
          icon: Rocket,
          title: 'Launch & Care',
          desc: 'Go-live & ongoing support',
        },
      ]

  return (
    <section
      id="process"
      className="py-14 lg:py-20 bg-[#f4f8fd] dark:bg-[#081324]"
      aria-labelledby="process-heading"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-6 items-center">
          {/* Intro Column (Matches Mockup Layout) */}
          <div className={`lg:col-span-2 space-y-2 ${isAr ? 'text-right' : 'text-left'}`}>
            <span className="inline-flex items-center rounded-full bg-[#e6f4fe] dark:bg-[#102542] border border-[#c5e4fc] dark:border-[#1e3c66] px-3 py-1 text-[11px] font-extrabold text-[#0284c7] dark:text-[#38bdf8]">
              {isAr ? 'كيف نعمل؟' : 'How We Work'}
            </span>
            <h2
              id="process-heading"
              className="text-xl sm:text-2xl font-black text-[#0b1f3a] dark:text-[#eef5fd] leading-snug"
            >
              {isAr ? 'رحلة مشروعك معنا' : 'Your Project Journey'}
            </h2>
            <p className="text-xs text-[#516985] dark:text-[#9cb6d3] leading-relaxed">
              {isAr
                ? 'من الفكرة إلى الإطلاق والدعم المستمر بخطوات واضحة.'
                : 'From idea to launch and ongoing support in 5 clear steps.'}
            </p>
          </div>

          {/* 5 Connected Milestone Cards */}
          <div className="lg:col-span-10 relative">
            {/* Horizontal Dotted Connector (Desktop) */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-1/2 inset-x-8 -translate-y-1/2 border-t-2 border-dashed border-[#bcd9f5] dark:border-[#1e3c66] z-0"
            />
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {steps.map((step) => {
                const Icon = step.icon
                return (
                  <div
                    key={step.num}
                    className="relative rounded-2xl bg-white dark:bg-[#0f1f38] border border-[#dce7f4] dark:border-[#1e3558] p-4 shadow-[0_6px_20px_rgba(10,30,60,0.05)] hover:border-[#7dd3fc] hover:-translate-y-0.5 transition-all"
                  >
                    <span className="absolute -top-2.5 start-3.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#0284c7] to-[#38bdf8] text-[11px] font-black text-white shadow-sm">
                      {step.num}
                    </span>
                    <div className="flex items-start gap-3 pt-1">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#eaf5fe] dark:bg-[#142c4e] text-[#0284c7] dark:text-[#38bdf8]">
                        <Icon size={18} />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-[#0b1f3a] dark:text-[#eef5fd] leading-tight">
                          {step.title}
                        </h3>
                        <p className="text-[11.5px] text-[#556e8b] dark:text-[#9cb6d3] mt-1 leading-snug">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
