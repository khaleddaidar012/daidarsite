'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { appendAllowedUtm, readStoredUtm, type UtmParams } from '../../../shared/utm'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Layers,
  Monitor,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react'
import clsx from 'clsx'
import type { Locale } from '@/types'
import { EASE_PREMIUM, ScrollReveal } from '@/components/motion/MotionPrimitives'

interface HubBannerSectionProps {
  locale: Locale
}

interface EcosystemModule {
  id: string
  status: 'live' | 'soon'
  icon: React.ElementType
  titleAr: string
  titleEn: string
  shortAr: string
  shortEn: string
  descAr: string
  descEn: string
  bulletsAr: string[]
  bulletsEn: string[]
  ctaAr?: string
  ctaEn?: string
  href?: string
  posDesktop: string
}

const MODULES: EcosystemModule[] = [
  {
    id: 'matjari',
    status: 'live',
    icon: ShoppingBag,
    titleAr: 'منصة متجري',
    titleEn: 'Matjari Stores',
    shortAr: 'متجرك أونلاين فورًا',
    shortEn: 'Cloud Storefronts',
    descAr:
      'أنشئ متجرك الإلكتروني بخطوات بسيطة بـ 5 تصميمات احترافية ورابط خاص أو دومين مخصص، مع باقة أساسية تبدأ من 200 جنيه شهريًا.',
    descEn:
      'Launch a ready cloud store in minutes with 5 curated themes, custom domain support, and plans starting at 200 EGP/month.',
    bulletsAr: [
      'متجر سريع متوافق مع الهاتف والكمبيوتر',
      'لوحة تحكم لإدارة المنتجات والطلبات والتصنيفات',
      'ربط مباشر بواتساب ودعم التثبيت وكود QR للطباعة',
    ],
    bulletsEn: [
      'Fast mobile-first storefront with 5 themes',
      'Simple dashboard for products, categories, and orders',
      'Direct WhatsApp ordering, installable app mode, and printable QR',
    ],
    ctaAr: 'استكشف منصة متجري',
    ctaEn: 'Explore Matjari',
    href: '/hub/stores',
    posDesktop: 'lg:top-2 lg:start-2',
  },
  {
    id: 'erp',
    status: 'soon',
    icon: Layers,
    titleAr: 'نظام ERP',
    titleEn: 'ERP System',
    shortAr: 'تخطيط موارد المؤسسات',
    shortEn: 'Enterprise Resource Planning',
    descAr:
      'نظام متكامل لتخطيط موارد الشركات والأنشطة التجارية (ERP)، يربط المبيعات والمشتريات والمخزون والحسابات المالية والفروع في نظام واحد منظم.',
    descEn:
      'An integrated Enterprise Resource Planning (ERP) suite connecting sales, purchasing, inventory, accounting, and branches in one structured system.',
    bulletsAr: [
      'إدارة المخزون والمشتريات وحركة البضاعة بدقة',
      'حسابات مالية وتقارير مصروفات وأرباح واضحة',
      'ربط مركزي بين أقسام الشركة لتقليل الأخطاء اليدوية',
    ],
    bulletsEn: [
      'Accurate inventory, purchasing, and stock movement tracking',
      'Structured financial accounts, expenses, and profit reports',
      'Central coordination across departments with fewer manual errors',
    ],
    ctaAr: 'اطلب نظام ERP مخصص',
    ctaEn: 'Request Custom ERP',
    href: '/request?service=erp',
    posDesktop: 'lg:top-2 lg:end-2',
  },
  {
    id: 'crm',
    status: 'soon',
    icon: Users,
    titleAr: 'نظام CRM',
    titleEn: 'CRM System',
    shortAr: 'إدارة علاقات العملاء',
    shortEn: 'Customer Relationship Mgmt',
    descAr:
      'نظام لإدارة علاقات العملاء (CRM) يساعدك على متابعة العملاء المحتملين من أول تواصل حتى التعاقد، مع حفظ سجل المحادثات ومواعيد المتابعة.',
    descEn:
      'A Customer Relationship Management (CRM) system to track leads from first contact to closing, keeping communication logs and follow-ups organized.',
    bulletsAr: [
      'قاعدة بيانات منظمة للعملاء المحتملين والحاليين',
      'سجل كامل لمرات التواصل والملاحظات وحالة كل عميل',
      'صلاحيات واضحة لتنظيم عمل فريق المبيعات والمتابعة',
    ],
    bulletsEn: [
      'Organized database for leads and existing customers',
      'Complete contact history, notes, and deal status tracking',
      'Role-based permissions to coordinate your sales team',
    ],
    ctaAr: 'اطلب نظام CRM مخصص',
    ctaEn: 'Request Custom CRM',
    href: '/request?service=crm',
    posDesktop: 'lg:top-1/2 lg:-translate-y-1/2 lg:start-0',
  },
  {
    id: 'internal',
    status: 'soon',
    icon: Building2,
    titleAr: 'الأنظمة الداخلية',
    titleEn: 'Internal Systems',
    shortAr: 'إدارة الفريق والعمليات',
    shortEn: 'Internal Operations Suite',
    descAr:
      'أنظمة داخلية (Internal Systems) مخصصة لإدارة تشغيل الشركة من الداخل: الموظفين، الحضور والانصراف، الرواتب، المهام اليومية، وسير العمل بين الأقسام.',
    descEn:
      'Internal company systems built to organize daily operations: staff accounts, attendance and shifts, payroll, tasks, and cross-team workflows.',
    bulletsAr: [
      'إدارة الموظفين والصلاحيات والورديات والحضور والانصراف',
      'تنظيم المهام اليومية وتقارير الإنجاز وسير العمل الداخلي',
      'لوحات متابعة مركزية للإدارة بوضوح وأمان',
    ],
    bulletsEn: [
      'Staff management, permissions, shifts, and attendance tracking',
      'Daily task coordination, progress reports, and internal workflows',
      'Centralized management visibility with secure access controls',
    ],
    ctaAr: 'اطلب نظامًا داخليًا مخصصًا',
    ctaEn: 'Request Internal System',
    href: '/request?service=internal',
    posDesktop: 'lg:top-1/2 lg:-translate-y-1/2 lg:end-0',
  },
  {
    id: 'flow',
    status: 'soon',
    icon: Monitor,
    titleAr: 'دعيدر فلو (POS)',
    titleEn: 'Daidar Flow (POS)',
    shortAr: 'نقطة البيع والكاشير',
    shortEn: 'Desktop POS & Inventory',
    descAr:
      'نظام سطح مكتب عملي لإدارة الكاشير ونقاط البيع والمخزون والباركود للأنشطة التجارية والمحلات بواجهة سريعة وسهلة الاستخدام.',
    descEn:
      'A fast desktop point-of-sale and inventory system tailored for retail shops, barcode billing, and daily counter operations.',
    bulletsAr: [
      'شاشة بيع وكاشير سريعة وفواتير منظمة للعمل اليومي',
      'متابعة فورية للكميات والباركود وأسعار المنتجات',
      'مصمم للعمل بثبات على أجهزة الكمبيوتر داخل المحل',
    ],
    bulletsEn: [
      'Fast counter checkout and structured daily invoicing',
      'Real-time product, barcode, and stock visibility',
      'Built for reliable desktop operation in physical stores',
    ],
    ctaAr: 'استفسر عن دعيدر فلو',
    ctaEn: 'Inquire About Daidar Flow',
    href: '/request?service=pos',
    posDesktop: 'lg:bottom-2 lg:start-2',
  },
  {
    id: 'integrations',
    status: 'soon',
    icon: Activity,
    titleAr: 'التكاملات والتقارير',
    titleEn: 'Integrations & Analytics',
    shortAr: 'ربط الأنظمة ولوحات المتابعة',
    shortEn: 'Connected Business Insights',
    descAr:
      'طبقة تكامل موحدة تربط متجرك الإلكتروني بأنظمة ERP وCRM والأنظمة الداخلية، لتتابع بيانات نشاطك وتقاريرك من مكان واحد.',
    descEn:
      'A unified integration layer connecting your online store with ERP, CRM, and internal systems so your business data stays in sync.',
    bulletsAr: [
      'مزامنة الطلبات والعملاء بين المتجر والأنظمة الإدارية',
      'تقارير موحدة لمتابعة الأداء واتخاذ قرارات أوضح',
      'إمكانية التوسع وإضافة وحدات جديدة مع نمو عملك',
    ],
    bulletsEn: [
      'Sync orders and customer records across store and back-office tools',
      'Unified performance reports for clearer decisions',
      'Modular expansion as your business grows',
    ],
    ctaAr: 'اطلب حلاً مخصصًا الآن',
    ctaEn: 'Request Custom Solution',
    href: '/request?service=saas',
    posDesktop: 'lg:bottom-2 lg:end-2',
  },
]

export function HubBannerSection({ locale }: HubBannerSectionProps) {
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const [activeId, setActiveId] = useState<string>('matjari')
  const [utm, setUtm] = useState<UtmParams>({})

  useEffect(() => {
    setUtm(readStoredUtm())
  }, [])

  const active = MODULES.find((m) => m.id === activeId) ?? MODULES[0]
  const ActiveIcon = active.icon

  function resolveHref(raw?: string) {
    if (!raw) return appendAllowedUtm(`/${locale}/hub`, utm)
    if (raw === '/track') return '/track'
    return appendAllowedUtm(`/${locale}${raw}`, utm)
  }

  return (
    <section
      id="hub-ecosystem"
      className="relative overflow-hidden bg-[#071B33] text-white py-20 lg:py-28 border-y border-white/10"
      aria-labelledby="hub-ecosystem-heading"
    >
      {/* Ambient Radial Lighting & Subtle Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(640px circle at 20% 25%, rgba(0, 153, 220, 0.22), transparent 65%), radial-gradient(520px circle at 82% 75%, rgba(56, 213, 255, 0.16), transparent 60%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(56,213,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(56,213,255,0.6) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="relative mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 lg:mb-16">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#0099DC]/15 border border-[#38D5FF]/35 px-4 py-1.5 text-xs font-extrabold text-[#38D5FF] mb-4">
              <Sparkles size={13} />
              {isAr ? 'منظومة دعيدر هب — Daidar Hub' : 'Daidar Hub Cloud Ecosystem'}
            </span>
            <h2
              id="hub-ecosystem-heading"
              className="text-3xl sm:text-4xl lg:text-[46px] font-black text-white leading-[1.16] tracking-tight mb-4"
            >
              {isAr ? 'منظومة واحدة. إمكانيات متعددة.' : 'One Ecosystem. Endless Capabilities.'}
            </h2>
            <p className="text-sm sm:text-base lg:text-lg text-[#b3d0ea] leading-relaxed">
              {isAr
                ? 'دعيدر هب ليست مجرد لوحة تحكم، بل منظومة سحابية تجمع منتجاتنا وخدماتنا الرقمية في مكان واحد لإدارة أعمالك بسهولة وتنظيم.'
                : 'Daidar Hub is more than a dashboard—it is a unified cloud ecosystem connecting our digital products and services so you can run your business with clarity.'}
            </p>
          </div>

          <Link
            href={`/${locale}/hub`}
            className="inline-flex items-center justify-center gap-2.5 h-[52px] rounded-2xl bg-gradient-to-l from-[#0099DC] to-[#0ea5e9] hover:brightness-110 px-6 text-sm font-black text-white shadow-[0_14px_34px_rgba(0,153,220,0.38)] transition-all whitespace-nowrap shrink-0"
          >
            <span>{isAr ? 'استكشف منظومة دعيدر هب' : 'Explore Daidar Hub'}</span>
            <ArrowIcon size={17} />
          </Link>
        </ScrollReveal>

        {/* Main Interactive Grid: Left Hub-and-Spoke Visual + Right Detail Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Interactive Hub-and-Spoke Diagram */}
          <ScrollReveal className="lg:col-span-7">
            {/* Desktop Orbital Diagram */}
            <div className="hidden lg:block relative h-[470px] w-full rounded-[30px] border border-white/15 bg-[#0b2342]/70 backdrop-blur-md p-6 shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
              {/* Animated SVG Connection Lines */}
              <svg
                viewBox="0 0 600 420"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="hub-line-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#0099DC" stopOpacity="0.25" />
                    <stop offset="50%" stopColor="#38D5FF" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#0099DC" stopOpacity="0.25" />
                  </linearGradient>
                </defs>
                {/* 6 spokes from center (300,210) to 6 node anchors */}
                {[
                  'M 300 210 Q 200 130 110 72',
                  'M 300 210 Q 400 130 490 72',
                  'M 300 210 L 95 210',
                  'M 300 210 L 505 210',
                  'M 300 210 Q 200 290 110 348',
                  'M 300 210 Q 400 290 490 348',
                ].map((d, i) => {
                  const isActiveLine = MODULES[i]?.id === activeId
                  return (
                    <g key={d}>
                      <path
                        d={d}
                        fill="none"
                        stroke={isActiveLine ? '#38D5FF' : 'url(#hub-line-grad)'}
                        strokeWidth={isActiveLine ? 2.4 : 1.3}
                        strokeOpacity={isActiveLine ? 0.95 : 0.45}
                        strokeDasharray={isActiveLine ? undefined : '5 6'}
                      />
                    </g>
                  )
                })}
                <circle
                  cx="300"
                  cy="210"
                  r="74"
                  fill="none"
                  stroke="#38D5FF"
                  strokeOpacity="0.18"
                  strokeWidth="1.5"
                  strokeDasharray="6 6"
                />
                <circle
                  cx="300"
                  cy="210"
                  r="116"
                  fill="none"
                  stroke="#0099DC"
                  strokeOpacity="0.12"
                  strokeWidth="1"
                />
              </svg>

              {/* Center Core Node: Real Daidar Logo */}
              <div className="absolute top-1/2 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 z-10">
                <div className="relative grid h-32 w-32 place-items-center rounded-[28px] bg-gradient-to-br from-[#103C68] to-[#071B33] border border-[#38D5FF]/55 shadow-[0_0_50px_rgba(56,213,255,0.3)]">
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="relative h-12 w-12">
                      <Image
                        src="/logo-light.png"
                        alt="Daidar Hub"
                        fill
                        sizes="48px"
                        className="object-contain"
                      />
                    </div>
                    <span className="text-xs font-black tracking-wide text-white">Daidar Hub</span>
                    <span className="rounded-full bg-[#38D5FF]/15 border border-[#38D5FF]/35 px-2 py-0.5 text-[9.5px] font-extrabold text-[#38D5FF]">
                      {isAr ? 'النواة المركزية' : 'Core Platform'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 6 Interactive Spoke Nodes */}
              {MODULES.map((mod) => {
                const Icon = mod.icon
                const isActive = mod.id === activeId
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onMouseEnter={() => setActiveId(mod.id)}
                    onClick={() => setActiveId(mod.id)}
                    className={clsx(
                      'absolute z-20 w-[198px] rounded-2xl border p-3.5 text-start transition-all duration-200 cursor-pointer',
                      mod.posDesktop,
                      isActive
                        ? 'bg-[#103C68] border-[#38D5FF] shadow-[0_14px_32px_rgba(0,153,220,0.32)] scale-[1.03]'
                        : 'bg-[#081d38]/90 border-white/15 hover:border-[#38D5FF]/50 hover:bg-[#0d2a4d]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className={clsx(
                          'grid h-8 w-8 place-items-center rounded-xl',
                          isActive
                            ? 'bg-[#0099DC] text-white'
                            : 'bg-white/10 text-[#38D5FF]'
                        )}
                      >
                        <Icon size={16} />
                      </span>
                      <span
                        className={clsx(
                          'rounded-full px-2 py-0.5 text-[9.5px] font-extrabold border',
                          mod.status === 'live'
                            ? 'bg-emerald-400/15 border-emerald-400/35 text-emerald-300'
                            : 'bg-amber-400/15 border-amber-400/35 text-amber-200'
                        )}
                      >
                        {mod.status === 'live'
                          ? isAr
                            ? 'متاح الآن'
                            : 'Live'
                          : isAr
                            ? 'قيد التطوير'
                            : 'In Dev'}
                      </span>
                    </div>
                    <div className="text-xs font-black text-white leading-snug">
                      {isAr ? mod.titleAr : mod.titleEn}
                    </div>
                    <div className="text-[10.5px] text-[#9ec2e6] mt-0.5">
                      {isAr ? mod.shortAr : mod.shortEn}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Mobile & Tablet Clean Node Selector Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 lg:hidden">
              {MODULES.map((mod) => {
                const Icon = mod.icon
                const isActive = mod.id === activeId
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setActiveId(mod.id)}
                    className={clsx(
                      'rounded-2xl border p-3.5 text-start transition-all cursor-pointer',
                      isActive
                        ? 'bg-[#103C68] border-[#38D5FF] shadow-[0_10px_24px_rgba(0,153,220,0.28)]'
                        : 'bg-[#0b2342]/80 border-white/15'
                    )}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-2">
                      <span
                        className={clsx(
                          'grid h-8 w-8 place-items-center rounded-xl',
                          isActive ? 'bg-[#0099DC] text-white' : 'bg-white/10 text-[#38D5FF]'
                        )}
                      >
                        <Icon size={16} />
                      </span>
                      <span
                        className={clsx(
                          'rounded-full px-2 py-0.5 text-[9px] font-extrabold border',
                          mod.status === 'live'
                            ? 'bg-emerald-400/15 border-emerald-400/35 text-emerald-300'
                            : 'bg-amber-400/15 border-amber-400/35 text-amber-200'
                        )}
                      >
                        {mod.status === 'live'
                          ? isAr
                            ? 'متاح'
                            : 'Live'
                          : isAr
                            ? 'قريبًا'
                            : 'Soon'}
                      </span>
                    </div>
                    <div className="text-xs font-black text-white">
                      {isAr ? mod.titleAr : mod.titleEn}
                    </div>
                  </button>
                )
              })}
            </div>
          </ScrollReveal>

          {/* Interactive Product Preview Detail Card */}
          <ScrollReveal delay={0.08} className="lg:col-span-5">
            <div className="rounded-[28px] border border-white/15 bg-gradient-to-b from-[#0e2a4d]/90 to-[#081a32]/95 p-6 sm:p-8 shadow-[0_24px_64px_rgba(0,0,0,0.38)] backdrop-blur-md">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: EASE_PREMIUM }}
                >
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div className="flex items-center gap-3">
                      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#0099DC]/20 border border-[#38D5FF]/40 text-[#38D5FF]">
                        <ActiveIcon size={23} />
                      </span>
                      <div>
                        <h3 className="text-xl font-black text-white">
                          {isAr ? active.titleAr : active.titleEn}
                        </h3>
                        <p className="text-xs font-bold text-[#8ec8ee]">
                          {isAr ? active.shortAr : active.shortEn}
                        </p>
                      </div>
                    </div>

                    <span
                      className={clsx(
                        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold border shrink-0',
                        active.status === 'live'
                          ? 'bg-emerald-400/15 border-emerald-400/35 text-emerald-300'
                          : 'bg-amber-400/15 border-amber-400/35 text-amber-200'
                      )}
                    >
                      {active.status === 'live' ? (
                        <CheckCircle2 size={12} />
                      ) : (
                        <Clock size={12} />
                      )}
                      {active.status === 'live'
                        ? isAr
                          ? 'متاح الآن'
                          : 'Available Now'
                        : isAr
                          ? 'قيد التطوير / قريبًا'
                          : 'In Development'}
                    </span>
                  </div>

                  <p className="text-sm sm:text-[15px] text-[#c5dcf2] leading-relaxed mb-6">
                    {isAr ? active.descAr : active.descEn}
                  </p>

                  <ul className="space-y-3 mb-7">
                    {(isAr ? active.bulletsAr : active.bulletsEn).map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-[#e1effc]"
                      >
                        <CheckCircle2
                          size={16}
                          className="text-[#38D5FF] shrink-0 mt-0.5"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-white/10">
                    <Link
                      href={resolveHref(active.href)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0099DC] hover:bg-[#14a9ea] px-5 py-3 text-sm font-black text-white shadow-[0_10px_24px_rgba(0,153,220,0.3)] transition-all"
                    >
                      <span>{isAr ? active.ctaAr : active.ctaEn}</span>
                      <ArrowIcon size={15} />
                    </Link>

                    <span className="text-xs font-bold text-[#88b2db]">
                      {isAr
                        ? 'اضغط على أي وحدة لاستعراض تفاصيلها'
                        : 'Select any module to preview details'}
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  )
}
