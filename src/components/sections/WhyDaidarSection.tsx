'use client'

import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Headphones,
  Lock,
  Radar,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import type { Locale } from '@/types'

interface WhyDaidarSectionProps {
  locale: Locale
}

export function WhyDaidarSection({ locale }: WhyDaidarSectionProps) {
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight

  const principles = [
    {
      icon: Compass,
      title: isAr ? 'حلول تناسب أعمالك الفعلية' : 'Built Around Your Operations',
      desc: isAr
        ? 'نبدأ بدراسة طريقة عملك الحقيقية لا بقالب جاهز، حتى يخدم النظام فريقك وعملاءك بدون تعقيد غير لازم.'
        : 'We study how your business actually operates before designing—no forced templates or unnecessary complexity.',
    },
    {
      icon: Sparkles,
      title: isAr ? 'تجربة استخدام احترافية' : 'Refined User Experience',
      desc: isAr
        ? 'واجهات واضحة وسريعة على الهاتف والكمبيوتر تسهّل على العميل التصفح والطلب، وعلى فريقك الإدارة اليومية.'
        : 'Clean, fast interfaces across mobile and desktop that make browsing effortless for customers and simple for staff.',
    },
    {
      icon: TrendingUp,
      title: isAr ? 'قابلية حقيقية للتوسع' : 'Engineered to Scale',
      desc: isAr
        ? 'معمارية برمجية منظمة تسمح بإضافة صفحات أو فروع أو تقارير وتكاملات جديدة مع نمو مشروعك دون إعادة البناء.'
        : 'Modular architecture built so new features, branches, reports, and integrations plug in smoothly as you grow.',
    },
    {
      icon: Lock,
      title: isAr ? 'الأمان والاستقرار السحابي' : 'Security-Minded Delivery',
      desc: isAr
        ? 'تشفير HTTPS، فصل واضح للصلاحيات، وحماية للواجهات والخوادم على بنية Cloudflare الموثوقة لبياناتك وعملائك.'
        : 'Full HTTPS encryption, strict role-based permissions, and server-side validation deployed on reliable Cloudflare edge.',
    },
    {
      icon: Radar,
      title: isAr ? 'متابعة مستمرة وشفافية' : 'Transparent Tracking',
      desc: isAr
        ? 'مع بوابة تتبع المشاريع الخاصة بدعيدر، تتابع كل مرحلة منجزة بوضوح وتعاين العمل أولًا بأول قبل التسليم.'
        : 'With Daidar’s project tracker, you follow completed milestones and live previews at every step.',
    },
    {
      icon: Headphones,
      title: isAr ? 'دعم وتطوير بعد الإطلاق' : 'Post-Launch Support',
      desc: isAr
        ? 'نؤمن بأننا شركاء نجاح؛ نوفر دعمًا فنيًا منظمًا وفق شروط الخدمة مع خيارات تطوير وإدارة مستمرة لنشاطك.'
        : 'As long-term partners, we provide structured technical support under clear service terms plus ongoing enhancements.',
    },
  ]

  return (
    <section
      id="why-daidar"
      className="py-20 lg:py-28 bg-[#081525] text-white"
      aria-labelledby="why-daidar-heading"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        {/* Top Row (design-preview: why-top + white logo mark) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-[700px]">
            <div className="inline-flex items-center gap-2.5 text-[12px] font-extrabold tracking-[0.4px] text-[#5bdcf1] mb-4 before:content-[''] before:w-[22px] before:h-[2px] before:bg-current">
              <span>{isAr ? 'لماذا دعيدر للحلول البرمجية' : 'Why Daidar Solutions'}</span>
            </div>
            <h2
              id="why-daidar-heading"
              className="text-[28px] sm:text-[36px] lg:text-[42px] font-extrabold text-white leading-[1.35] tracking-[-1px]"
            >
              {isAr
                ? 'هندسة برمجية واضحة تبدأ بفهم نشاطك التجاري'
                : 'Clear software engineering rooted in real business needs'}
            </h2>
            <p className="text-[14px] sm:text-[15px] text-[#9eb3c4] leading-[1.95] mt-3 max-w-[580px]">
              {isAr
                ? 'نجاح المشروع الرقمي لا يعتمد على مجرد كتابة كود، بل على فهم هدفك التجاري وتحويله إلى منتج واضح يثق به عملاؤك ويعمل بسلاسة كل يوم.'
                : 'Digital products succeed when engineering meets clarity—producing dependable tools your customers trust daily.'}
            </p>
          </div>

          <div className="hidden md:flex shrink-0 items-center justify-center w-[112px] h-[112px] rounded-[26px] bg-white p-5 shadow-lg">
            <img
              src="/logo.png"
              alt={isAr ? 'شعار دعيدر' : 'Daidar Logo'}
              width={72}
              height={72}
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        {/* 3-Column Principles Grid (design-preview: border-top #294052) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10 mt-14">
          {principles.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="border-t border-[#294052] pt-6">
              <Icon size={25} className="text-[#62d7eb] mb-5" aria-hidden="true" />
              <h3 className="text-[19px] font-extrabold text-white mb-2.5 leading-snug">
                {title}
              </h3>
              <p className="text-[13px] text-[#9eb3c4] leading-[1.95]">{desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-8 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
          <p className="text-[13px] text-[#9eb3c4]">
            {isAr ? 'تريد مناقشة تفاصيل مشروعك قبل اتخاذ قرار؟' : 'Want to discuss your project scope before committing?'}
          </p>
          <Link
            href={`/${locale}/request`}
            className="inline-flex items-center gap-2.5 text-[13px] font-extrabold text-[#5bdcf1] hover:text-white transition-colors"
          >
            <span>{isAr ? 'اطلب استشارة وتقديرًا واضحًا' : 'Request a clear scope & estimate'}</span>
            <ArrowIcon size={16} />
          </Link>
        </div>
      </div>
    </section>
  )
}
