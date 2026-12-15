'use client'

import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Code2,
  Globe,
  Layers,
  ShoppingBag,
} from 'lucide-react'
import type { Locale } from '@/types'

interface ServicesSectionProps {
  locale: Locale
}

export function ServicesSection({ locale }: ServicesSectionProps) {
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight

  return (
    <section
      id="services"
      className="py-20 lg:py-28 bg-white dark:bg-[#081525]"
      aria-labelledby="services-heading"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        {/* Section Head */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-11">
          <div className="max-w-[680px]">
            <div className="daidar-eyebrow mb-4">
              <span className="font-mono text-[11px] tracking-[2px] text-[#96a6b2]">01</span>
              <span>{isAr ? 'خدماتنا البرمجية' : 'Our Software Services'}</span>
            </div>
            <h2
              id="services-heading"
              className="text-[28px] sm:text-[36px] lg:text-[42px] font-extrabold text-[#11263c] dark:text-white leading-[1.35] tracking-[-1px]"
            >
              {isAr
                ? 'حلول رقمية مصممة لطبيعة عملك الحقيقية'
                : 'Digital solutions engineered around your real workflow'}
            </h2>
            <p className="text-[#64768a] dark:text-[#96b0c7] text-[14px] sm:text-[15px] leading-[1.95] mt-3 max-w-[560px]">
              {isAr
                ? 'من المواقع التعريفية السريعة والمتاجر الإلكترونية إلى أنظمة إدارة الشركات (ERP/CRM) والحجوزات المخصصة.'
                : 'From fast corporate websites and online stores to custom ERP/CRM and booking platforms.'}
            </p>
          </div>

          <Link
            href={`/${locale}/services`}
            className="inline-flex items-center gap-2.5 text-[13px] font-extrabold text-[#11263c] dark:text-white hover:text-[#0088c2] dark:hover:text-[#5bdcf1] transition-colors shrink-0"
          >
            <span>{isAr ? 'استعراض كل الخدمات' : 'View all services'}</span>
            <ArrowIcon size={16} />
          </Link>
        </div>

        {/* Architectural 3-Column Bento Grid (design-preview) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4.5 gap-[18px]">
          {/* 01 — Wide Dark Navy Card: Websites */}
          <Link
            href={`/${locale}/services/websites`}
            className="group relative md:col-span-2 min-h-[320px] rounded-[20px] bg-[#081525] border border-[#162d47] hover:border-[#08bde1]/70 text-white p-7 sm:p-8 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5"
          >
            <div className="relative z-10 max-w-[380px] flex flex-col flex-1">
              <span className="grid place-items-center w-[42px] h-[42px] rounded-[11px] bg-[#103d50] text-[#46d6eb]">
                <Globe size={20} />
              </span>
              <h3 className="text-[22px] font-extrabold mt-5 mb-2.5 leading-snug">
                {isAr ? 'تصميم وتطوير المواقع الإلكترونية' : 'Custom Business Websites'}
              </h3>
              <p className="text-[13px] text-[#a1b9c9] leading-[1.95]">
                {isAr
                  ? 'مواقع شركات سريعة ومتجاوبة ومهيأة لمحركات البحث (SEO) بالعربية والإنجليزية، تعكس هوية علامتك التجارية وتحوّل الزوار إلى عملاء.'
                  : 'Fast, responsive, SEO-ready Arabic & English corporate websites engineered to represent your brand and convert visitors into inquiries.'}
              </p>
              <span className="mt-auto pt-6 inline-flex items-center gap-2 text-[12px] font-extrabold text-[#5bdcf1]">
                <span>{isAr ? 'تفاصيل الخدمة' : 'Explore service'}</span>
                <ArrowIcon size={15} className="transition-transform group-hover:-translate-x-1 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
              </span>
            </div>

            {/* Architectural Browser Sketch (opposite side of copy) */}
            <div
              aria-hidden="true"
              dir="ltr"
              className={`hidden sm:block absolute bottom-0 w-[44%] h-[82%] rounded-t-[13px] border border-[#3d5264] bg-[#112b40] p-4 ${
                isAr ? '-left-3 -rotate-[4deg]' : '-right-3 rotate-[4deg]'
              }`}
            >
              <div className="h-5 border-b border-[#344e61] text-[8px] font-mono text-[#91b7ca] flex items-center justify-between">
                <span>yourbrand.com</span>
                <span>HTTPS</span>
              </div>
              <div className="h-1.5 w-[45%] bg-[#426174] rounded mt-3.5" />
              <div className="h-2.5 w-[80%] bg-[#e5f3f9] rounded-sm mt-3" />
              <div className="h-[88px] rounded-[6px] mt-4 relative overflow-hidden bg-gradient-to-br from-[#11728b] to-[#1d344d]">
                <span className="absolute right-2.5 top-5 w-[96px] h-[96px] rounded-[18px] border-[16px] border-[#32c6e0] -rotate-[28deg]" />
              </div>
              <div className="grid grid-cols-3 gap-1.5 mt-2.5">
                <span className="h-9 rounded bg-[#213d53]" />
                <span className="h-9 rounded bg-[#213d53]" />
                <span className="h-9 rounded bg-[#213d53]" />
              </div>
            </div>
          </Link>

          {/* 02 — Ice Accent Card: Online Stores */}
          <Link
            href={`/${locale}/services/ecommerce-stores`}
            className="group relative min-h-[270px] rounded-[20px] bg-[#edf8fc] dark:bg-[#0e263d] border border-[#cce8f2] dark:border-[#1c3d5e] hover:border-[#08bde1] p-7 flex flex-col transition-all duration-200 hover:-translate-y-0.5"
          >
            <span className="absolute top-7 end-7 font-mono text-[11px] tracking-[2px] text-[#7ca4b8]">02</span>
            <span className="grid place-items-center w-[42px] h-[42px] rounded-[11px] bg-white dark:bg-[#103d50] text-[#0b96b7] dark:text-[#46d6eb]">
              <ShoppingBag size={20} />
            </span>
            <h3 className="text-[20px] font-extrabold text-[#11263c] dark:text-white mt-5 mb-2.5">
              {isAr ? 'المتاجر الإلكترونية' : 'E-Commerce Stores'}
            </h3>
            <p className="text-[12.5px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.95]">
              {isAr
                ? 'ابدأ فورًا عبر منصة «متجري» بـ 5 تصميمات احترافية من 200 ج/شهر، أو اطلب متجرًا مخصصًا بالكامل لنشاطك.'
                : 'Launch immediately on Matjari with 5 themes from 200 EGP/mo, or commission a fully custom e-commerce platform.'}
            </p>
            <span className="mt-auto pt-5 inline-flex items-center gap-2 text-[12px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1]">
              <span>{isAr ? 'اكتشف حلول المتاجر' : 'Explore stores'}</span>
              <ArrowIcon size={15} />
            </span>
          </Link>

          {/* 03 — White Card: ERP & CRM */}
          <Link
            href={`/${locale}/services/erp-crm-systems`}
            className="group relative min-h-[265px] rounded-[20px] bg-white dark:bg-[#0c1d31] border border-[#dfe7ed] dark:border-[#1c334d] hover:border-[#67bed7] p-7 flex flex-col transition-all duration-200 hover:-translate-y-0.5"
          >
            <span className="absolute top-7 end-7 font-mono text-[11px] tracking-[2px] text-[#aab9c4]">03</span>
            <span className="grid place-items-center w-[42px] h-[42px] rounded-[11px] bg-[#ecf7fb] dark:bg-[#103d50] text-[#0b96b7] dark:text-[#46d6eb]">
              <Layers size={20} />
            </span>
            <h3 className="text-[20px] font-extrabold text-[#11263c] dark:text-white mt-5 mb-2.5">
              {isAr ? 'أنظمة ERP و CRM' : 'ERP & CRM Systems'}
            </h3>
            <p className="text-[12.5px] text-[#64768a] dark:text-[#96b0c7] leading-[1.95]">
              {isAr
                ? 'إدارة المبيعات والمخزون والحسابات وصلاحيات الموظفين والتقارير الفورية بنظام مصمم على مقاس شركتك.'
                : 'Manage sales, inventory, accounting, staff permissions, and live reporting in a system built around your company.'}
            </p>
            <span className="mt-auto pt-5 inline-flex items-center gap-2 text-[12px] font-extrabold text-[#11263c] dark:text-[#5bdcf1] group-hover:text-[#0088c2]">
              <span>{isAr ? 'تفاصيل الأنظمة' : 'Explore ERP & CRM'}</span>
              <ArrowIcon size={15} />
            </span>
          </Link>

          {/* 04 — White Card: Booking Systems */}
          <Link
            href={`/${locale}/services/booking-systems`}
            className="group relative min-h-[265px] rounded-[20px] bg-white dark:bg-[#0c1d31] border border-[#dfe7ed] dark:border-[#1c334d] hover:border-[#67bed7] p-7 flex flex-col transition-all duration-200 hover:-translate-y-0.5"
          >
            <span className="absolute top-7 end-7 font-mono text-[11px] tracking-[2px] text-[#aab9c4]">04</span>
            <span className="grid place-items-center w-[42px] h-[42px] rounded-[11px] bg-[#ecf7fb] dark:bg-[#103d50] text-[#0b96b7] dark:text-[#46d6eb]">
              <CalendarCheck size={20} />
            </span>
            <h3 className="text-[20px] font-extrabold text-[#11263c] dark:text-white mt-5 mb-2.5">
              {isAr ? 'أنظمة الحجوزات والمواعيد' : 'Booking & Scheduling'}
            </h3>
            <p className="text-[12.5px] text-[#64768a] dark:text-[#96b0c7] leading-[1.95]">
              {isAr
                ? 'تنظيم مواعيد العيادات والمكاتب وشركات السياحة والرحلات مع تأكيد فوري وتقارير منظمة.'
                : 'Streamline appointments for clinics, agencies, and travel companies with clear scheduling and notifications.'}
            </p>
            <span className="mt-auto pt-5 inline-flex items-center gap-2 text-[12px] font-extrabold text-[#11263c] dark:text-[#5bdcf1] group-hover:text-[#0088c2]">
              <span>{isAr ? 'تفاصيل الحجوزات' : 'Explore booking'}</span>
              <ArrowIcon size={15} />
            </span>
          </Link>

          {/* 05 — White Card: Custom & SaaS */}
          <Link
            href={`/${locale}/request?service=saas`}
            className="group relative min-h-[265px] rounded-[20px] bg-white dark:bg-[#0c1d31] border border-[#dfe7ed] dark:border-[#1c334d] hover:border-[#67bed7] p-7 flex flex-col transition-all duration-200 hover:-translate-y-0.5"
          >
            <span className="absolute top-7 end-7 font-mono text-[11px] tracking-[2px] text-[#aab9c4]">05</span>
            <span className="grid place-items-center w-[42px] h-[42px] rounded-[11px] bg-[#ecf7fb] dark:bg-[#103d50] text-[#0b96b7] dark:text-[#46d6eb]">
              <Code2 size={20} />
            </span>
            <h3 className="text-[20px] font-extrabold text-[#11263c] dark:text-white mt-5 mb-2.5">
              {isAr ? 'الحلول المخصصة ومنصات SaaS' : 'Custom Software & SaaS'}
            </h3>
            <p className="text-[12.5px] text-[#64768a] dark:text-[#96b0c7] leading-[1.95]">
              {isAr
                ? 'تحويل فكرتك البرمجية إلى منصة سحابية أو تطبيق سطح مكتب Windows ببنية قابلة للتوسع.'
                : 'Turn your product vision into a scalable cloud SaaS platform or Windows desktop application.'}
            </p>
            <span className="mt-auto pt-5 inline-flex items-center gap-2 text-[12px] font-extrabold text-[#11263c] dark:text-[#5bdcf1] group-hover:text-[#0088c2]">
              <span>{isAr ? 'اطلب استشارة مخصصة' : 'Request custom build'}</span>
              <ArrowIcon size={15} />
            </span>
          </Link>
        </div>
      </div>
    </section>
  )
}
