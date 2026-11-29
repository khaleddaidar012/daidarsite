'use client'

import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Code2,
  Globe,
  Layers,
  ShoppingCart,
  Sparkles,
} from 'lucide-react'
import type { Locale } from '@/types'

interface ServicesSectionProps {
  locale: Locale
}

export function ServicesSection({ locale }: ServicesSectionProps) {
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight

  const cards = isAr
    ? [
        {
          id: 'website',
          icon: Globe,
          title: 'المواقع الإلكترونية',
          desc: 'مواقع احترافية سريعة ومتوافقة مع جميع الأجهزة ومحركات البحث.',
          href: `/${locale}/request?service=website`,
        },
        {
          id: 'ecommerce',
          icon: ShoppingCart,
          title: 'المتاجر الإلكترونية',
          desc: 'متاجر متكاملة مع إدارة الطلبات والمنتجات وربط الدومين الخاص.',
          href: `/${locale}/hub/stores`,
        },
        {
          id: 'system',
          icon: Layers,
          title: 'أنظمة إدارة الأعمال',
          desc: 'أنظمة ERP و CRM و POS لإدارة نشاطك وتقاريرك بكفاءة.',
          href: `/${locale}/request?service=system`,
        },
        {
          id: 'bookings',
          icon: CalendarCheck,
          title: 'أنظمة الحجوزات',
          desc: 'إدارة الحجوزات والمواعيد والرحلات بشكل ذكي ومنظم.',
          href: `/${locale}/request?service=system`,
        },
        {
          id: 'custom',
          icon: Code2,
          title: 'حلول مخصصة',
          desc: 'تطوير أنظمة برمجية مفصّلة حسب دورة عملك واحتياجاتك الخاصة.',
          href: `/${locale}/request?service=system`,
        },
        {
          id: 'saas',
          icon: Sparkles,
          title: 'منصات SaaS والأتمتة',
          desc: 'بناء منتجات سحابية قابلة للتوسع ودمج أدوات الأتمتة الحديثة.',
          href: `/${locale}/request?service=saas`,
        },
      ]
    : [
        {
          id: 'website',
          icon: Globe,
          title: 'Websites',
          desc: 'Fast, responsive, SEO-ready websites crafted for your brand.',
          href: `/${locale}/request?service=website`,
        },
        {
          id: 'ecommerce',
          icon: ShoppingCart,
          title: 'Online Stores',
          desc: 'Complete e-commerce storefronts with orders, catalog, and custom domains.',
          href: `/${locale}/hub/stores`,
        },
        {
          id: 'system',
          icon: Layers,
          title: 'Business Systems',
          desc: 'ERP, CRM, and POS systems built to streamline operations and reporting.',
          href: `/${locale}/request?service=system`,
        },
        {
          id: 'bookings',
          icon: CalendarCheck,
          title: 'Booking Systems',
          desc: 'Smart appointment, travel, and reservation management workflows.',
          href: `/${locale}/request?service=system`,
        },
        {
          id: 'custom',
          icon: Code2,
          title: 'Custom Software',
          desc: 'Tailored internal tools built precisely around how your team works.',
          href: `/${locale}/request?service=system`,
        },
        {
          id: 'saas',
          icon: Sparkles,
          title: 'SaaS & Automation',
          desc: 'Scalable cloud products, subscriptions, and workflow automation.',
          href: `/${locale}/request?service=saas`,
        },
      ]

  return (
    <section
      id="services"
      className="py-16 lg:py-22 bg-[#f4f8fd] dark:bg-[#081324]"
      aria-labelledby="services-heading"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Side Intro Header (Matches Mockup Layout) */}
          <div className={`lg:col-span-3 space-y-4 ${isAr ? 'text-right' : 'text-left'}`}>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f4fe] dark:bg-[#102542] border border-[#c5e4fc] dark:border-[#1e3c66] px-3.5 py-1 text-xs font-extrabold text-[#0284c7] dark:text-[#38bdf8]">
              {isAr ? 'خدماتنا' : 'Our Services'}
            </span>
            <h2
              id="services-heading"
              className="text-2xl sm:text-3xl font-black text-[#0b1f3a] dark:text-[#eef5fd] leading-snug"
            >
              {isAr ? 'حلول رقمية متكاملة للنمو والتميز' : 'Complete Digital Solutions for Growth'}
            </h2>
            <p className="text-sm text-[#4e6682] dark:text-[#9cb6d3] leading-relaxed">
              {isAr
                ? 'مجموعة من الخدمات البرمجية المصممة لتلبية احتياجاتك وتحقيق أهداف مشروعك بأعلى كفاءة.'
                : 'A focused suite of software services engineered to organize your operations and accelerate growth.'}
            </p>
            <div className="pt-2">
              <Link
                href={`/${locale}/request`}
                className="inline-flex items-center gap-2 rounded-xl border border-[#c9dff4] dark:border-[#21416d] bg-white dark:bg-[#10223d] hover:border-[#0284c7] hover:text-[#0284c7] dark:hover:border-[#38bdf8] px-4 py-2.5 text-xs font-extrabold text-[#0b1f3a] dark:text-[#e8f0fb] shadow-sm transition-all"
              >
                <span>{isAr ? 'اطلب استشارة لخدمتك' : 'Explore All Services'}</span>
                <ArrowIcon size={14} />
              </Link>
            </div>
          </div>

          {/* 6 Crisp Elevated Service Cards */}
          <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {cards.map((card) => {
              const Icon = card.icon
              return (
                <Link
                  key={card.id}
                  href={card.href}
                  className="group rounded-2xl bg-white dark:bg-[#0f1f38] border border-[#dce7f4] dark:border-[#1e3558] p-5 text-center sm:text-start flex flex-col items-center sm:items-start justify-between gap-3 shadow-[0_6px_22px_rgba(10,30,60,0.05)] hover:shadow-[0_14px_34px_rgba(2,132,199,0.14)] hover:border-[#7dd3fc] dark:hover:border-[#38bdf8]/60 hover:-translate-y-1 transition-all duration-250"
                >
                  <div className="w-full flex flex-col items-center sm:items-start">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#eaf5fe] dark:bg-[#142c4e] text-[#0284c7] dark:text-[#38bdf8] border border-[#d0e9fc] dark:border-[#204270] mb-3.5 group-hover:scale-105 transition-transform">
                      <Icon size={23} />
                    </span>
                    <h3 className="text-base font-extrabold text-[#0b1f3a] dark:text-[#eef5fd] mb-1.5 group-hover:text-[#0284c7] dark:group-hover:text-[#38bdf8] transition-colors">
                      {card.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[#516985] dark:text-[#9cb6d3] leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-extrabold text-[#0284c7] dark:text-[#38bdf8] pt-1 group-hover:gap-2 transition-all">
                    {isAr ? 'ابدأ الآن' : 'Get Started'}
                    <ArrowIcon size={13} />
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
