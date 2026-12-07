'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { appendAllowedUtm, readStoredUtm, type UtmParams } from '../../../shared/utm'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Code2,
  Compass,
  Globe,
  Layers,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react'
import clsx from 'clsx'
import type { Locale } from '@/types'
import { EASE_PREMIUM, ScrollReveal } from '@/components/motion/MotionPrimitives'

interface SolutionFinderSectionProps {
  locale: Locale
}

interface FinderOption {
  id: string
  icon: React.ElementType
  promptAr: string
  promptEn: string
  recTitleAr: string
  recTitleEn: string
  recDescAr: string
  recDescEn: string
  highlightsAr: string[]
  highlightsEn: string[]
  primaryCtaAr: string
  primaryCtaEn: string
  primaryHref: string
  secondaryCtaAr?: string
  secondaryCtaEn?: string
  secondaryHref?: string
}

const OPTIONS: FinderOption[] = [
  {
    id: 'company-website',
    icon: Globe,
    promptAr: 'أريد عرض شركتي وخدماتي',
    promptEn: 'Showcase my company & services',
    recTitleAr: 'موقع إلكتروني احترافي لشركتك',
    recTitleEn: 'Professional Company Website',
    recDescAr:
      'موقع يعكس قوة علامتك التجارية بوضوح، يعرض خدماتك وأعمالك بسهولة، ويوجه الزوار مباشرة للتواصل معك أو طلب عرض سعر.',
    recDescEn:
      'A refined, fast website that presents your services clearly, builds credibility, and converts visitors into direct inquiries.',
    highlightsAr: [
      'تصميم متوافق مع الهاتف والكمبيوتر',
      'تهيئة سليمة لمحركات البحث (SEO)',
      'نماذج تواصل وربط مباشر بواتساب',
    ],
    highlightsEn: [
      'Responsive design across every screen size',
      'Clean semantic structure for search engines',
      'Direct inquiry forms & WhatsApp integration',
    ],
    primaryCtaAr: 'اطلب موقع شركتك الآن',
    primaryCtaEn: 'Request Your Website',
    primaryHref: '/request?service=website',
  },
  {
    id: 'sell-online',
    icon: ShoppingBag,
    promptAr: 'أريد بيع منتجاتي أونلاين',
    promptEn: 'Sell my products online',
    recTitleAr: 'متجري (إطلاق سريع) أو متجر إلكتروني مخصص',
    recTitleEn: 'Matjari Cloud Store or Custom E-Commerce',
    recDescAr:
      'يمكنك البدء فورًا عبر منصة «متجري» في دعيدر هب ابتداءً من ٢٠٠ جنيه شهريًا، أو طلب تطوير متجر مخصص بالكامل بمزايا وتكاملات خاصة.',
    recDescEn:
      'Launch quickly with Matjari inside Daidar Hub starting at 200 EGP/month, or commission a fully bespoke online storefront.',
    highlightsAr: [
      'منصة متجري: باقة تبدأ من ٢٠٠ جنيه شهريًا وتفعيل سريع',
      'متاح لعملائك لاستقبال الطلبات على مدار الساعة',
      'إمكانية الترقية أو بناء متجر مخصص حسب توسع نشاطك',
    ],
    highlightsEn: [
      'Matjari stores start at 200 EGP/month with fast setup',
      'Always open 24/7 for browsing and placing orders',
      'Option for custom-engineered storefronts & integrations',
    ],
    primaryCtaAr: 'استكشف منصة متجري',
    primaryCtaEn: 'Explore Matjari',
    primaryHref: '/hub/stores',
    secondaryCtaAr: 'أطلب متجرًا مخصصًا',
    secondaryCtaEn: 'Request Custom Store',
    secondaryHref: '/request?service=ecommerce',
  },
  {
    id: 'manage-erp',
    icon: Layers,
    promptAr: 'أريد إدارة شركتي وحساباتي',
    promptEn: 'Manage my operations & accounts',
    recTitleAr: 'نظام إدارة أعمال (ERP) مخصص لنشاطك',
    recTitleEn: 'Custom ERP Operations System',
    recDescAr:
      'بدلًا من تشتت الجداول والملفات، نطوّر لك نظامًا يجمع المخزون، الفواتير، الموردين، الصلاحيات، والتقارير في لوحة واحدة واضحة.',
    recDescEn:
      'Replace scattered spreadsheets with one unified workspace covering inventory, invoices, suppliers, roles, and live reports.',
    highlightsAr: [
      'صلاحيات دقيقة لكل موظف وقسم',
      'تقارير واضحة لمتابعة الحسابات والمخزون',
      'قابل لإضافة وحدات وفروع جديدة مستقبلًا',
    ],
    highlightsEn: [
      'Role-based access control per team member',
      'Clear financial and inventory reporting',
      'Scalable architecture for future branches',
    ],
    primaryCtaAr: 'اطلب نظام إدارة أعمال',
    primaryCtaEn: 'Request ERP System',
    primaryHref: '/request?service=system',
  },
  {
    id: 'bookings',
    icon: CalendarDays,
    promptAr: 'أريد تنظيم الحجوزات والمواعيد',
    promptEn: 'Organize bookings & appointments',
    recTitleAr: 'نظام حجوزات ومواعيد ذكي',
    recTitleEn: 'Smart Booking & Scheduling System',
    recDescAr:
      'مثالي للعيادات، المراكز، وشركات السياحة والخدمات: يتيح لعملائك اختيار الموعد المناسب بسهولة مع تأكيد فوري وتنظيم كامل للجداول.',
    recDescEn:
      'Tailored for clinics, centers, and travel or service firms—let clients book open slots online with clean schedule coordination.',
    highlightsAr: [
      'تقويم واضح يمنع تضارب المواعيد',
      'إدارة حالات الحجز والتأكيد بسهولة',
      'إشعارات وربط مباشر مع واتساب أو البريد',
    ],
    highlightsEn: [
      'Conflict-free availability calendar',
      'Simple booking confirmation & status tracking',
      'Automated WhatsApp or email notifications',
    ],
    primaryCtaAr: 'اطلب نظام الحجوزات',
    primaryCtaEn: 'Request Booking System',
    primaryHref: '/request?service=system',
  },
  {
    id: 'crm-sales',
    icon: Users,
    promptAr: 'أريد إدارة العملاء والمبيعات',
    promptEn: 'Track leads, clients & sales',
    recTitleAr: 'نظام إدارة العملاء والمبيعات (CRM)',
    recTitleEn: 'CRM & Sales Pipeline System',
    recDescAr:
      'لا تفقد أي عميل محتمل بعد اليوم؛ نظّم الاستفسارات، عروض الأسعار، مواعيد المتابعة، وأداء فريق المبيعات في مكان واحد.',
    recDescEn:
      'Keep every inquiry, quote, follow-up reminder, and team sales metric organized in one structured pipeline.',
    highlightsAr: [
      'مراحل مبيعات واضحة من الاستفسار حتى الإغلاق',
      'تاريخ كامل لتواصل كل عميل مع فريقك',
      'تقارير تساعدك على تحسين معدل التحويل',
    ],
    highlightsEn: [
      'Clear deal stages from lead to closed sale',
      'Complete client interaction history',
      'Actionable visibility into team conversion',
    ],
    primaryCtaAr: 'اطلب نظام CRM',
    primaryCtaEn: 'Request CRM System',
    primaryHref: '/request?service=system',
  },
  {
    id: 'custom-idea',
    icon: Code2,
    promptAr: 'لدي فكرة مشروع برمجي خاص',
    promptEn: 'I have a custom software / SaaS idea',
    recTitleAr: 'تطوير منصة مخصصة أو منتج SaaS',
    recTitleEn: 'Bespoke Software or SaaS Platform',
    recDescAr:
      'نساعدك على تحويل فكرتك من تصور مبدئي إلى منتج برمجي حقيقي قابل للإطلاق والنمو، بدايةً من التخطيط وحتى التشغيل السحابي.',
    recDescEn:
      'We partner with you from product scoping and UI/UX through full-stack engineering and cloud deployment.',
    highlightsAr: [
      'دراسة الفكرة وتحويلها لمراحل تنفيذ واضحة (MVP → توسع)',
      'تطوير واجهات حديثة وبنية خلفية سحابية مرنة',
      'ملكية كاملة للبيانات وخطة تطوير مستقبلية',
    ],
    highlightsEn: [
      'Structured roadmap from MVP to full scale',
      'Modern frontend & resilient cloud backend',
      'Full ownership of your product & data',
    ],
    primaryCtaAr: 'شاركنا فكرة مشروعك',
    primaryCtaEn: 'Share Your Idea',
    primaryHref: '/request?service=saas',
  },
]

export function SolutionFinderSection({ locale }: SolutionFinderSectionProps) {
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const [selectedId, setSelectedId] = useState<string>(OPTIONS[1].id)
  const [utm, setUtm] = useState<UtmParams>({})

  useEffect(() => {
    setUtm(readStoredUtm())
  }, [])

  const withUtm = (path: string) => appendAllowedUtm(`/${locale}${path}`, utm)

  const selected = OPTIONS.find((o) => o.id === selectedId) ?? OPTIONS[0]
  const SelectedIcon = selected.icon

  return (
    <section
      id="solution-finder"
      className="py-20 lg:py-28 bg-[#F4F8FC] dark:bg-[#061326] relative overflow-hidden"
      aria-labelledby="solution-finder-heading"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#e6f5fd] dark:bg-[#0d2442] border border-[#bde4fb] dark:border-[#1c3d68] px-4 py-1.5 text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-4">
            <Compass size={13} />
            {isAr ? 'ما الحل المناسب لمشروعك؟' : 'Interactive Solution Finder'}
          </span>
          <h2
            id="solution-finder-heading"
            className="text-3xl sm:text-4xl lg:text-[42px] font-black text-[#071B33] dark:text-[#f0f7ff] leading-[1.18] tracking-tight mb-3"
          >
            {isAr ? 'ما الذي ترغب في تطويره؟' : 'What would you like to build?'}
          </h2>
          <p className="text-sm sm:text-base text-[#496583] dark:text-[#9cb8d6] leading-relaxed">
            {isAr
              ? 'اختر الهدف الأقرب لنشاطك لنرشّح لك الحل الأنسب ونوجهك مباشرة للخطوة الصحيحة.'
              : 'Select the goal closest to your business and we will recommend the best path forward.'}
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* 6 Interactive Goal Cards */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {OPTIONS.map((opt) => {
              const Icon = opt.icon
              const isSelected = opt.id === selectedId
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedId(opt.id)}
                  className={clsx(
                    'group rounded-[22px] border p-5 text-start transition-all duration-200 cursor-pointer flex items-center gap-3.5',
                    isSelected
                      ? 'bg-[#071B33] text-white border-[#0099DC] shadow-[0_14px_34px_rgba(0,153,220,0.22)]'
                      : 'bg-white dark:bg-[#0c1d35] border-[#dce8f5] dark:border-[#1b3457] hover:border-[#7cd4fa] dark:hover:border-[#38D5FF]/55'
                  )}
                >
                  <span
                    className={clsx(
                      'grid h-12 w-12 shrink-0 place-items-center rounded-2xl transition-colors',
                      isSelected
                        ? 'bg-[#0099DC] text-white'
                        : 'bg-[#eaf5fe] dark:bg-[#122e52] text-[#0099DC] dark:text-[#38D5FF]'
                    )}
                  >
                    <Icon size={21} />
                  </span>
                  <span
                    className={clsx(
                      'text-sm sm:text-[15px] font-black leading-snug',
                      isSelected ? 'text-white' : 'text-[#071B33] dark:text-[#edf5fe]'
                    )}
                  >
                    {isAr ? opt.promptAr : opt.promptEn}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Dynamic Recommendation Panel */}
          <div className="lg:col-span-5">
            <div className="h-full rounded-[28px] bg-gradient-to-br from-[#071B33] via-[#0d2c52] to-[#103C68] text-white p-7 sm:p-8 border border-[#38D5FF]/25 shadow-[0_22px_54px_rgba(7,27,51,0.22)] flex flex-col justify-between relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -end-16 h-48 w-48 rounded-full bg-[#38D5FF]/15 blur-3xl"
              />

              <AnimatePresence mode="wait">
                <motion.div
                  key={selected.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                  className="relative flex flex-col justify-between h-full"
                >
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full bg-[#0099DC]/20 border border-[#38D5FF]/35 px-3 py-1 text-[11px] font-extrabold text-[#38D5FF] mb-5">
                      <Sparkles size={12} />
                      {isAr ? 'التوصية المقترحة لك' : 'Recommended Path'}
                    </div>

                    <div className="flex items-center gap-3.5 mb-4">
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#0099DC] text-white shadow-[0_8px_22px_rgba(0,153,220,0.4)]">
                        <SelectedIcon size={22} />
                      </span>
                      <h3 className="text-xl sm:text-2xl font-black text-white leading-snug">
                        {isAr ? selected.recTitleAr : selected.recTitleEn}
                      </h3>
                    </div>

                    <p className="text-sm sm:text-[15px] text-[#c4ddf4] leading-relaxed mb-6">
                      {isAr ? selected.recDescAr : selected.recDescEn}
                    </p>

                    <ul className="space-y-3 mb-7">
                      {(isAr ? selected.highlightsAr : selected.highlightsEn).map((h) => (
                        <li key={h} className="flex items-start gap-2.5 text-sm text-[#e6f3ff]">
                          <CheckCircle2 size={16} className="text-[#38D5FF] shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-white/15">
                    <Link
                      href={withUtm(selected.primaryHref)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0099DC] hover:bg-[#14a9ea] px-5 py-3 text-sm font-black text-white shadow-[0_12px_28px_rgba(0,153,220,0.35)] transition-all"
                    >
                      <span>{isAr ? selected.primaryCtaAr : selected.primaryCtaEn}</span>
                      <ArrowIcon size={16} />
                    </Link>

                    {selected.secondaryHref && (
                      <Link
                        href={withUtm(selected.secondaryHref)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-3 text-xs sm:text-sm font-extrabold text-white transition-all"
                      >
                        <span>{isAr ? selected.secondaryCtaAr : selected.secondaryCtaEn}</span>
                      </Link>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
