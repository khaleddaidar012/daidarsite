'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { appendAllowedUtm, readStoredUtm, type UtmParams } from '../../../shared/utm'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Code2,
  CreditCard,
  Globe,
  Layers,
  Monitor,
  Package,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Users,
  Workflow,
} from 'lucide-react'
import clsx from 'clsx'
import type { Locale } from '@/types'
import { EASE_PREMIUM, ScrollReveal, SpotlightCard } from '@/components/motion/MotionPrimitives'

interface ServicesSectionProps {
  locale: Locale
}

/* ── 1. Interactive Website Responsive Preview ── */
function WebsiteMiniUI({ isAr }: { isAr: boolean }) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')

  return (
    <div className="mt-5 rounded-2xl border border-[#d6e5f5] dark:border-[#1e3a60] bg-[#f4f8fc] dark:bg-[#071528] p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          <span className="ms-2 hidden sm:inline-block rounded-md bg-white dark:bg-[#0d223d] border border-[#dce8f5] dark:border-[#1c3658] px-2.5 py-0.5 text-[10px] font-mono text-[#526c8a] dark:text-[#90b0d0]" dir="ltr">
            yourbrand.com
          </span>
        </div>
        <div className="inline-flex rounded-xl bg-white dark:bg-[#0d223d] p-0.5 border border-[#d6e5f5] dark:border-[#1c3658]">
          <button
            type="button"
            onClick={() => setDevice('desktop')}
            className={clsx(
              'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-all cursor-pointer',
              device === 'desktop'
                ? 'bg-[#0099DC] text-white shadow-sm'
                : 'text-[#526c8a] dark:text-[#90b0d0] hover:text-[#071B33] dark:hover:text-white'
            )}
          >
            <Monitor size={12} />
            {isAr ? 'كمبيوتر' : 'Desktop'}
          </button>
          <button
            type="button"
            onClick={() => setDevice('mobile')}
            className={clsx(
              'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-all cursor-pointer',
              device === 'mobile'
                ? 'bg-[#0099DC] text-white shadow-sm'
                : 'text-[#526c8a] dark:text-[#90b0d0] hover:text-[#071B33] dark:hover:text-white'
            )}
          >
            <Smartphone size={12} />
            {isAr ? 'موبايل' : 'Mobile'}
          </button>
        </div>
      </div>

      <div className="flex justify-center">
        <motion.div
          layout
          transition={{ duration: 0.35, ease: EASE_PREMIUM }}
          className={clsx(
            'rounded-xl border border-[#d6e5f5] dark:border-[#1f3b62] bg-white dark:bg-[#0c1d35] overflow-hidden shadow-sm',
            device === 'desktop' ? 'w-full' : 'w-[210px]'
          )}
        >
          <div className="bg-gradient-to-l from-[#071B33] to-[#103C68] px-3.5 py-3 text-white flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-black">
                {isAr ? 'واجهة شركتك الاحترافية' : 'Your Brand Presence'}
              </div>
              <div className="text-[9.5px] text-[#9ed9f7]">
                {isAr ? 'سرعة فائقة + تهيئة لمحركات البحث' : 'Fast loading + SEO-ready structure'}
              </div>
            </div>
            <span className="rounded-lg bg-[#0099DC] px-2 py-1 text-[9.5px] font-extrabold shrink-0">
              {isAr ? 'تواصل' : 'Contact'}
            </span>
          </div>

          <div
            className={clsx(
              'p-3 grid gap-2',
              device === 'desktop' ? 'grid-cols-3' : 'grid-cols-1'
            )}
          >
            {(isAr
              ? ['تعريف واضح بالخدمات', 'نماذج تواصل مباشرة', 'متوافق مع كل الشاشات']
              : ['Clear Service Showcase', 'Direct Lead Forms', 'Responsive Everywhere']
            ).map((label, i) => (
              <div
                key={label}
                className="rounded-lg bg-[#f4f8fc] dark:bg-[#112847] border border-[#e3edf8] dark:border-[#1d3960] p-2"
              >
                <div className="h-1.5 w-8 rounded-full bg-[#0099DC]/70 mb-1.5" />
                <div className="text-[10.5px] font-bold text-[#071B33] dark:text-[#e6f1fc]">
                  {label}
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-[#dce8f5] dark:bg-[#1c385e]" style={{ width: `${72 + i * 8}%` }} />
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  )
}

/* ── 2. Interactive E-Commerce Store & Demo Cart ── */
function StoreMiniUI({ isAr }: { isAr: boolean }) {
  const [cartCount, setCartCount] = useState(2)
  const items = isAr
    ? [
        { name: 'ساعة ذكية برو', price: '1,450 ج' },
        { name: 'سماعة لاسلكية', price: '890 ج' },
      ]
    : [
        { name: 'Smart Watch Pro', price: '1,450 EGP' },
        { name: 'Wireless Audio', price: '890 EGP' },
      ]

  return (
    <div className="mt-5 rounded-2xl border border-[#d6e5f5] dark:border-[#1e3a60] bg-[#f4f8fc] dark:bg-[#071528] p-3.5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          {isAr ? 'مفتوح للطلبات 24/7' : 'Open 24/7'}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#071B33] dark:bg-[#0099DC] px-2.5 py-1 text-[11px] font-extrabold text-white">
          <ShoppingCart size={12} />
          <span>{cartCount}</span>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {items.map((item) => (
          <div
            key={item.name}
            className="rounded-xl bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1d3960] p-2.5 flex flex-col justify-between"
          >
            <div className="h-12 rounded-lg bg-gradient-to-br from-[#e6f5fd] to-[#f4f8fc] dark:from-[#122d52] dark:to-[#0a1b33] flex items-center justify-center text-[#0099DC] mb-2">
              <ShoppingBag size={18} />
            </div>
            <div className="text-[11px] font-extrabold text-[#071B33] dark:text-[#edf5fe] truncate">
              {item.name}
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-1">
              <span className="text-[10.5px] font-black text-[#0099DC] dark:text-[#38D5FF]">
                {item.price}
              </span>
              <button
                type="button"
                onClick={() => setCartCount((c) => c + 1)}
                aria-label={isAr ? `إضافة ${item.name} للسلة` : `Add ${item.name}`}
                className="grid h-6 w-6 place-items-center rounded-lg bg-[#e6f5fd] dark:bg-[#143054] text-[#0099DC] dark:text-[#38D5FF] hover:bg-[#0099DC] hover:text-white transition-colors cursor-pointer"
              >
                <Plus size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-2.5 flex items-center justify-between rounded-xl bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1d3960] px-3 py-1.5 text-[10.5px] text-[#4b6785] dark:text-[#9ab6d4]">
        <span className="font-bold">{isAr ? 'لوحة إدارة الطلبات والمخزون' : 'Orders & Stock Admin'}</span>
        <span className="font-extrabold text-[#0099DC] dark:text-[#38D5FF]">
          {isAr ? 'متجري: من ٢٠٠ ج/شهر' : 'Matjari: 200 EGP/mo'}
        </span>
      </div>
    </div>
  )
}

/* ── 3. Interactive ERP Mini Dashboard ── */
function ErpMiniUI({ isAr }: { isAr: boolean }) {
  const [tab, setTab] = useState<'inventory' | 'accounts'>('inventory')

  const bars =
    tab === 'inventory'
      ? [
          { label: isAr ? 'مخزن القاهرة' : 'Cairo Warehouse', pct: 84 },
          { label: isAr ? 'الموردين النشطين' : 'Active Suppliers', pct: 68 },
          { label: isAr ? 'أوامر الصرف' : 'Dispatch Orders', pct: 92 },
        ]
      : [
          { label: isAr ? 'الفواتير المحصّلة' : 'Collected Invoices', pct: 88 },
          { label: isAr ? 'المصروفات التشغيلية' : 'Operating Costs', pct: 46 },
          { label: isAr ? 'صافي التدفق' : 'Net Cashflow', pct: 76 },
        ]

  return (
    <div className="mt-5 rounded-2xl border border-[#d6e5f5] dark:border-[#1e3a60] bg-[#f4f8fc] dark:bg-[#071528] p-3.5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#071B33] dark:text-[#e6f1fc]">
          <Package size={13} className="text-[#0099DC]" />
          {isAr ? 'مؤشرات التشغيل (تجريبي)' : 'Operations Preview (Demo)'}
        </span>
        <div className="inline-flex rounded-lg bg-white dark:bg-[#0c1d35] p-0.5 border border-[#dce8f5] dark:border-[#1d3960]">
          <button
            type="button"
            onClick={() => setTab('inventory')}
            className={clsx(
              'rounded-md px-2 py-0.5 text-[10px] font-extrabold transition-colors cursor-pointer',
              tab === 'inventory' ? 'bg-[#0099DC] text-white' : 'text-[#526c8a] dark:text-[#90b0d0]'
            )}
          >
            {isAr ? 'المخزون' : 'Stock'}
          </button>
          <button
            type="button"
            onClick={() => setTab('accounts')}
            className={clsx(
              'rounded-md px-2 py-0.5 text-[10px] font-extrabold transition-colors cursor-pointer',
              tab === 'accounts' ? 'bg-[#0099DC] text-white' : 'text-[#526c8a] dark:text-[#90b0d0]'
            )}
          >
            {isAr ? 'الحسابات' : 'Finance'}
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {bars.map((bar) => (
          <div key={bar.label} className="rounded-xl bg-white dark:bg-[#0c1d35] border border-[#e3edf8] dark:border-[#1b365a] px-3 py-2">
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="font-bold text-[#071B33] dark:text-[#e6f1fc]">{bar.label}</span>
              <span className="font-mono text-[10.5px] font-extrabold text-[#0099DC] dark:text-[#38D5FF]">
                {bar.pct}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#e6f1fa] dark:bg-[#132b4d] overflow-hidden">
              <motion.div
                initial={false}
                animate={{ width: `${bar.pct}%` }}
                transition={{ duration: 0.45, ease: EASE_PREMIUM }}
                className="h-full rounded-full bg-gradient-to-r from-[#0099DC] to-[#38D5FF]"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── 4. Interactive CRM 3-Stage Pipeline ── */
function CrmMiniUI({ isAr }: { isAr: boolean }) {
  const [activeStage, setActiveStage] = useState(1)

  const stages = isAr
    ? [
        { title: 'عميل محتمل', count: 14, note: 'تسجيل تلقائي من الموقع وواتساب مع تذكير متابعة.' },
        { title: 'عرض سعر', count: 6, note: 'متابعة العروض المرسلة وتواريخ الرد بدون نسيان.' },
        { title: 'صفقة مكتملة', count: 9, note: 'تحويل مباشر للعميل الفعلي وتقارير أداء فريق المبيعات.' },
      ]
    : [
        { title: 'New Lead', count: 14, note: 'Auto-captured from web forms & WhatsApp with reminders.' },
        { title: 'Proposal Sent', count: 6, note: 'Track pending quotes and follow-up dates effortlessly.' },
        { title: 'Closed Won', count: 9, note: 'Seamless handoff to delivery plus live sales reports.' },
      ]

  return (
    <div className="mt-5 rounded-2xl border border-[#d6e5f5] dark:border-[#1e3a60] bg-[#f4f8fc] dark:bg-[#071528] p-3.5 sm:p-4">
      <div className="grid grid-cols-3 gap-2">
        {stages.map((stage, idx) => {
          const active = idx === activeStage
          return (
            <button
              key={stage.title}
              type="button"
              onClick={() => setActiveStage(idx)}
              className={clsx(
                'rounded-xl border p-2.5 text-start transition-all cursor-pointer',
                active
                  ? 'bg-[#071B33] text-white border-[#0099DC] shadow-[0_10px_24px_rgba(0,153,220,0.2)]'
                  : 'bg-white dark:bg-[#0c1d35] border-[#dce8f5] dark:border-[#1d3960] text-[#071B33] dark:text-[#e6f1fc] hover:border-[#0099DC]/50'
              )}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span
                  className={clsx(
                    'text-[10px] font-mono font-black px-1.5 py-0.5 rounded-md',
                    active
                      ? 'bg-[#0099DC]/25 text-[#38D5FF]'
                      : 'bg-[#eaf5fe] dark:bg-[#143054] text-[#0099DC] dark:text-[#38D5FF]'
                  )}
                >
                  0{idx + 1}
                </span>
                <span className={clsx('text-xs font-black', active ? 'text-white' : 'text-[#071B33] dark:text-white')}>
                  {stage.count}
                </span>
              </div>
              <div className="text-[11px] font-extrabold truncate">{stage.title}</div>
            </button>
          )
        })}
      </div>

      <div className="mt-3 rounded-xl bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1d3960] px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#3b5775] dark:text-[#a6c2df]">
        <CheckCircle2 size={15} className="text-[#0099DC] shrink-0" />
        <span className="leading-relaxed">{stages[activeStage].note}</span>
      </div>
    </div>
  )
}

/* ── 5. Interactive Booking Calendar Mini UI ── */
function BookingMiniUI({ isAr }: { isAr: boolean }) {
  const slots = isAr
    ? ['10:00 ص', '12:30 م', '03:00 م', '05:30 م']
    : ['10:00 AM', '12:30 PM', '03:00 PM', '05:30 PM']
  const [selectedSlot, setSelectedSlot] = useState(1)

  return (
    <div className="mt-5 rounded-2xl border border-[#d6e5f5] dark:border-[#1e3a60] bg-[#f4f8fc] dark:bg-[#071528] p-3.5">
      <div className="flex items-center justify-between gap-2 mb-3 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-extrabold text-[#071B33] dark:text-[#e6f1fc]">
          <CalendarDays size={13} className="text-[#0099DC]" />
          {isAr ? 'اختر الموعد المناسب' : 'Select Available Slot'}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
          <CreditCard size={10} />
          {isAr ? 'تأكيد فوري' : 'Instant Confirm'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {slots.map((slot, idx) => (
          <button
            key={slot}
            type="button"
            onClick={() => setSelectedSlot(idx)}
            className={clsx(
              'rounded-xl border px-2.5 py-2 text-[11px] font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1',
              selectedSlot === idx
                ? 'bg-[#0099DC] border-[#0099DC] text-white shadow-sm'
                : 'bg-white dark:bg-[#0c1d35] border-[#dce8f5] dark:border-[#1d3960] text-[#355170] dark:text-[#a6c2df] hover:border-[#0099DC]'
            )}
          >
            <Clock size={11} />
            {slot}
          </button>
        ))}
      </div>

      <div className="mt-2.5 rounded-xl bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1d3960] px-3 py-2 flex items-center justify-between text-[11px]">
        <span className="font-bold text-[#4b6785] dark:text-[#9ab6d4]">
          {isAr ? `الموعد المختار: ${slots[selectedSlot]}` : `Selected slot: ${slots[selectedSlot]}`}
        </span>
        <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
          {isAr ? 'إشعار واتساب تلقائي ✓' : 'Auto Reminder ✓'}
        </span>
      </div>
    </div>
  )
}

/* ── 6. Custom Software API & Workflow Diagram ── */
function CustomApiMiniUI({ isAr }: { isAr: boolean }) {
  return (
    <div className="mt-5 rounded-2xl border border-[#d6e5f5] dark:border-[#1e3a60] bg-[#071B33] p-4 text-white overflow-hidden relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -end-10 h-32 w-32 rounded-full bg-[#38D5FF]/15 blur-2xl"
      />
      <div className="relative flex items-center justify-between gap-2 text-[10.5px] font-extrabold">
        <div className="flex flex-col gap-2 w-[31%]">
          <div className="rounded-xl bg-white/10 border border-white/15 px-2.5 py-2 text-center">
            {isAr ? 'بوابة الدفع' : 'Payments'}
          </div>
          <div className="rounded-xl bg-white/10 border border-white/15 px-2.5 py-2 text-center">
            {isAr ? 'واتساب API' : 'WhatsApp'}
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center relative py-2">
          <svg
            viewBox="0 0 120 56"
            className="w-full h-14 overflow-visible"
            aria-hidden="true"
          >
            <path d="M2 14 C 35 14, 35 28, 60 28 C 85 28, 85 14, 118 14" fill="none" stroke="#38D5FF" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 4" />
            <path d="M2 42 C 35 42, 35 28, 60 28 C 85 28, 85 42, 118 42" fill="none" stroke="#0099DC" strokeOpacity="0.6" strokeWidth="1.5" strokeDasharray="4 4" />
            <circle cx="60" cy="28" r="14" fill="#0099DC" fillOpacity="0.22" stroke="#38D5FF" strokeWidth="1.5" />
          </svg>
          <span className="absolute inline-flex items-center gap-1 rounded-full bg-[#0099DC] px-2.5 py-1 text-[10px] font-black text-white shadow-[0_0_20px_rgba(56,213,255,0.45)]">
            <Workflow size={11} />
            API Core
          </span>
        </div>

        <div className="flex flex-col gap-2 w-[31%]">
          <div className="rounded-xl bg-white/10 border border-white/15 px-2.5 py-2 text-center">
            {isAr ? 'قاعدة البيانات' : 'Cloud DB'}
          </div>
          <div className="rounded-xl bg-white/10 border border-white/15 px-2.5 py-2 text-center">
            {isAr ? 'تقارير فورية' : 'Live Sync'}
          </div>
        </div>
      </div>
    </div>
  )
}

export function ServicesSection({ locale }: ServicesSectionProps) {
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const [utm, setUtm] = useState<UtmParams>({})

  useEffect(() => {
    setUtm(readStoredUtm())
  }, [])

  const withUtm = (href: string) => appendAllowedUtm(href, utm)

  const cards = [
    {
      id: 'websites',
      span: 'lg:col-span-7',
      icon: Globe,
      badge: isAr ? 'حضور رقمي قوي' : 'Brand Websites',
      title: isAr ? 'المواقع الإلكترونية' : 'Business Websites',
      desc: isAr
        ? 'مواقع شركات ومنصات تعريفية مصممة بهوية واضحة، سريعة التحميل ومتوافقة مع الهاتف والكمبيوتر ومهيأة لمحركات البحث.'
        : 'Fast, responsive company and landing websites built with clear hierarchy, modern UI, and clean SEO foundations.',
      href: `/${locale}/request?service=website`,
      cta: isAr ? 'استكشف الخدمة' : 'Request Website',
      visual: <WebsiteMiniUI isAr={isAr} />,
    },
    {
      id: 'ecommerce',
      span: 'lg:col-span-5',
      icon: ShoppingBag,
      badge: isAr ? 'بيع مباشر 24/7' : 'E-Commerce',
      title: isAr ? 'المتاجر الإلكترونية' : 'Online Stores',
      desc: isAr
        ? 'متاجر متكاملة بسلة مشتريات سهلة ولوحة تحكم واضحة لإدارة المنتجات والطلبات، سواء بالاشتراك المباشر عبر منصة متجري أو كمتجر مخصص.'
        : 'Complete storefronts with smooth checkout and order management—launch immediately via Matjari or request a custom-engineered store.',
      href: `/${locale}/hub/stores`,
      cta: isAr ? 'ابدأ متجرك' : 'Start Your Store',
      secondaryHref: `/${locale}/request?service=ecommerce`,
      secondaryCta: isAr ? 'اطلب متجر مخصص' : 'Request Custom Store',
      visual: <StoreMiniUI isAr={isAr} />,
    },
    {
      id: 'erp',
      span: 'lg:col-span-5',
      icon: Layers,
      badge: isAr ? 'إدارة شاملة' : 'Enterprise ERP',
      title: isAr ? 'أنظمة إدارة الأعمال (ERP)' : 'ERP Business Systems',
      desc: isAr
        ? 'اربط المخزون، الحسابات، الموردين، المشاريع والتقارير في نظام واحد واضح يقلل الأخطاء اليدوية ويوفر وقت الإدارة.'
        : 'Unify inventory, accounting, suppliers, projects, and executive reporting in one reliable system tailored to your operations.',
      href: `/${locale}/request?service=system`,
      cta: isAr ? 'اطلب نظام ERP' : 'Plan Your ERP',
      visual: <ErpMiniUI isAr={isAr} />,
    },
    {
      id: 'crm',
      span: 'lg:col-span-7',
      icon: Users,
      badge: isAr ? 'نمو المبيعات' : 'Sales & CRM',
      title: isAr ? 'أنظمة إدارة العملاء (CRM)' : 'CRM & Sales Pipelines',
      desc: isAr
        ? 'نظّم رحلة كل عميل من أول استفسار حتى إتمام الصفقة مع متابعة العروض وتنبيهات الفريق وتقارير أداء المبيعات.'
        : 'Track every lead from first inquiry to closed deal with structured pipelines, quote follow-ups, and team visibility.',
      href: `/${locale}/request?service=system`,
      cta: isAr ? 'اطلب نظام CRM' : 'Build Your CRM',
      visual: <CrmMiniUI isAr={isAr} />,
    },
    {
      id: 'booking',
      span: 'lg:col-span-6',
      icon: CalendarDays,
      badge: isAr ? 'تنظيم المواعيد' : 'Smart Scheduling',
      title: isAr ? 'أنظمة الحجوزات والمواعيد' : 'Booking & Appointment Systems',
      desc: isAr
        ? 'للعيادات والمراكز وشركات السياحة والخدمات: حجز فوري أونلاين، تنظيم الجداول، تأكيد الحجوزات وتنبيهات تلقائية.'
        : 'Ideal for clinics, travel agencies, and service providers—online booking calendars, confirmations, and automated reminders.',
      href: `/${locale}/request?service=system`,
      cta: isAr ? 'صمّم نظام حجوزات' : 'Launch Booking System',
      visual: <BookingMiniUI isAr={isAr} />,
    },
    {
      id: 'custom',
      span: 'lg:col-span-6',
      icon: Code2,
      badge: isAr ? 'برمجة خاصة + أتمتة' : 'Custom & APIs',
      title: isAr ? 'الحلول البرمجية المخصصة والـ SaaS' : 'Custom Software & SaaS',
      desc: isAr
        ? 'عندما لا تكفي القوالب الجاهزة: نطوّر منصات SaaS وأنظمة مخصصة بالكامل مع ربط APIs وأتمتة سير العمل حسب نشاطك.'
        : 'When off-the-shelf tools fall short, we architect bespoke SaaS platforms, API integrations, and automated workflows.',
      href: `/${locale}/request?service=saas`,
      cta: isAr ? 'ناقش فكرتك معنا' : 'Discuss Custom Build',
      visual: <CustomApiMiniUI isAr={isAr} />,
    },
  ]

  return (
    <section
      id="services"
      className="py-20 lg:py-28 bg-[#F4F8FC] dark:bg-[#061326] relative"
      aria-labelledby="services-heading"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 lg:mb-14">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#e6f5fd] dark:bg-[#0d2442] border border-[#bde4fb] dark:border-[#1c3d68] px-4 py-1.5 text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-4">
              <Sparkles size={13} />
              {isAr ? 'خدماتنا البرمجية' : 'Our Capabilities'}
            </span>
            <h2
              id="services-heading"
              className="text-3xl sm:text-4xl lg:text-[44px] font-black text-[#071B33] dark:text-[#f0f7ff] leading-[1.18] tracking-tight"
            >
              {isAr
                ? 'حلول رقمية متكاملة لكل مرحلة من نمو أعمالك'
                : 'Integrated digital solutions for every stage of growth'}
            </h2>
          </div>

          <div className="max-w-md space-y-4">
            <p className="text-sm sm:text-base text-[#496583] dark:text-[#9cb8d6] leading-relaxed">
              {isAr
                ? 'كل خدمة نبنيها تُفصَّل على طبيعة عملك الحقيقية — بواجهات عصرية وأداء مستقر وقابلية للتوسع.'
                : 'Every solution is engineered around your real operational workflow—pairing refined interfaces with scalable architecture.'}
            </p>
            <Link
              href={`/${locale}/request`}
              className="inline-flex items-center gap-2 text-sm font-extrabold text-[#0099DC] dark:text-[#38D5FF] hover:gap-3 transition-all"
            >
              <span>{isAr ? 'اطلب استشارة لمشروعك' : 'Request a project consultation'}</span>
              <ArrowIcon size={16} />
            </Link>
          </div>
        </ScrollReveal>

        {/* Interactive Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
          {cards.map((card, index) => {
            const Icon = card.icon
            return (
              <ScrollReveal
                key={card.id}
                delay={index * 0.05}
                className={clsx(card.span, 'h-full')}
              >
                <SpotlightCard className="h-full rounded-[26px] bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1b3457] p-6 sm:p-7 shadow-[0_10px_30px_rgba(7,27,51,0.04)] hover:border-[#7cd4fa] dark:hover:border-[#38D5FF]/55 hover:shadow-[0_20px_48px_rgba(0,153,220,0.12)] transition-all duration-300">
                  <div className="flex flex-col justify-between h-full">
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="flex items-center gap-3">
                          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#e6f5fd] to-[#d6eefa] dark:from-[#122e52] dark:to-[#0c2240] border border-[#c3e6fb] dark:border-[#1f4473] text-[#0099DC] dark:text-[#38D5FF]">
                            <Icon size={22} />
                          </span>
                          <div>
                            <span className="inline-block text-[11px] font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-0.5">
                              {card.badge}
                            </span>
                            <h3 className="text-lg sm:text-xl font-black text-[#071B33] dark:text-[#f0f7ff] leading-snug">
                              {card.title}
                            </h3>
                          </div>
                        </div>

                        <Link
                          href={withUtm(card.href)}
                          className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#0099DC] hover:bg-[#0284c7] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition-all shrink-0"
                        >
                          <span>{card.cta}</span>
                          <ArrowIcon size={13} />
                        </Link>
                      </div>

                      <p className="text-sm text-[#4a6684] dark:text-[#9cb8d6] leading-relaxed">
                        {card.desc}
                      </p>

                      {card.visual}
                    </div>

                    {'secondaryHref' in card && card.secondaryHref && card.secondaryCta ? (
                      <div className="mt-5 pt-4 border-t border-[#ebf2fa] dark:border-[#173052] flex flex-wrap items-center justify-between gap-2.5">
                        <Link
                          href={withUtm(card.href)}
                          className="sm:hidden inline-flex items-center gap-1.5 rounded-xl bg-[#0099DC] hover:bg-[#0284c7] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition-all"
                        >
                          <span>{card.cta}</span>
                          <ArrowIcon size={14} />
                        </Link>
                        <Link
                          href={withUtm(card.secondaryHref)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#f4f8fc] dark:bg-[#112847] border border-[#dce8f5] dark:border-[#1d3960] hover:border-[#0099DC] hover:text-[#0099DC] px-3.5 py-2 text-xs font-extrabold text-[#071B33] dark:text-[#d8e9fa] transition-all"
                        >
                          <span>{card.secondaryCta}</span>
                          <ArrowIcon size={13} />
                        </Link>
                      </div>
                    ) : (
                      <div className="mt-5 pt-4 border-t border-[#ebf2fa] dark:border-[#173052] flex items-center justify-between sm:hidden">
                        <Link
                          href={withUtm(card.href)}
                          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF]"
                        >
                          <span>{card.cta}</span>
                          <ArrowIcon size={14} />
                        </Link>
                      </div>
                    )}
                  </div>
                </SpotlightCard>
              </ScrollReveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
