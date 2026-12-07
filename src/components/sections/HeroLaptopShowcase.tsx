'use client'

import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion'
import { useSafeReducedMotion } from '@/components/motion/MotionPrimitives'
import {
  BellRing,
  CalendarCheck,
  CheckCircle2,
  Cloud,
  Globe,
  Layers,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react'
import type { Locale } from '@/types'

const VIEWS = [
  {
    id: 'erp',
    icon: Layers,
    tabAr: 'نظام ERP / CRM',
    tabEn: 'ERP / CRM',
    titleAr: 'لوحة إدارة العمليات والمبيعات',
    titleEn: 'Enterprise Operations & Sales',
    badgeAr: 'معاينة توضيحية للوحة التحكم',
    badgeEn: 'Interactive System Preview',
    kpisAr: [
      { label: 'حالة العمليات', value: 'منظّمة' },
      { label: 'الصلاحيات', value: 'متعددة' },
      { label: 'التقارير', value: 'فورية' },
    ],
    kpisEn: [
      { label: 'Operations', value: 'Unified' },
      { label: 'Access Control', value: 'Role-Based' },
      { label: 'Reporting', value: 'Real-Time' },
    ],
    bars: [36, 48, 44, 66, 74, 88, 95],
    toastAr: 'طلب تجريبي · تحديث حالة فاتورة ومخزون تلقائيًا',
    toastEn: 'Demo Event · Invoice & inventory synced automatically',
  },
  {
    id: 'store',
    icon: ShoppingCart,
    tabAr: 'متجري 24/7',
    tabEn: 'Matjari Store',
    titleAr: 'واجهة المتجر وإدارة الطلبات',
    titleEn: 'Storefront & Live Orders',
    badgeAr: 'معاينة تجريبية لمتجر إلكتروني',
    badgeEn: 'Demo E-Commerce Preview',
    kpisAr: [
      { label: 'استقبال الطلبات', value: '24 / 7' },
      { label: 'الثيمات الجاهزة', value: '5 ثيمات' },
      { label: 'الباقة الأساسية', value: '200 ج/شهر' },
    ],
    kpisEn: [
      { label: 'Order Intake', value: '24 / 7' },
      { label: 'Themes', value: '5 Themes' },
      { label: 'Starts At', value: '200 EGP' },
    ],
    bars: [42, 55, 62, 71, 80, 86, 94],
    toastAr: 'إشعار تجريبي · طلب شراء جديد عبر واجهة المتجر',
    toastEn: 'Demo Order · New checkout received from storefront',
  },
  {
    id: 'booking',
    icon: CalendarCheck,
    tabAr: 'نظام الحجوزات',
    tabEn: 'Booking Flow',
    titleAr: 'إدارة المواعيد وتأكيد الحجوزات',
    titleEn: 'Appointments & Reservations',
    badgeAr: 'معاينة تجريبية لنظام حجوزات',
    badgeEn: 'Demo Booking System',
    kpisAr: [
      { label: 'التقويم', value: 'تفاعلي' },
      { label: 'التأكيد', value: 'منظّم' },
      { label: 'المتابعة', value: 'لحظية' },
    ],
    kpisEn: [
      { label: 'Calendar', value: 'Live Slots' },
      { label: 'Confirmations', value: 'Instant' },
      { label: 'Payments', value: 'Tracked' },
    ],
    bars: [34, 46, 58, 64, 78, 84, 91],
    toastAr: 'إشعار تجريبي · تأكيد موعد حجز جديد في الجدول',
    toastEn: 'Demo Booking · Slot confirmed on schedule',
  },
] as const

export function HeroLaptopShowcase({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const prefersReduced = useSafeReducedMotion()
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  // Subtle GPU-accelerated mouse parallax
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const rotateY = useSpring(rawX, { stiffness: 120, damping: 20 })
  const rotateX = useSpring(rawY, { stiffness: 120, damping: 20 })

  useEffect(() => {
    if (paused || prefersReduced) return
    const timer = window.setInterval(() => {
      setActive((prev) => (prev + 1) % VIEWS.length)
    }, 4800)
    return () => window.clearInterval(timer)
  }, [paused, prefersReduced])

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    if (prefersReduced || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    rawX.set(nx * 9)
    rawY.set(-ny * 7)
  }

  function handleMouseLeave() {
    rawX.set(0)
    rawY.set(0)
    setPaused(false)
  }

  const current = VIEWS[active]
  const kpis = isAr ? current.kpisAr : current.kpisEn

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={handleMouseLeave}
      className="relative mx-auto w-full max-w-[660px] py-6 sm:py-10 select-none"
      style={{ perspective: '1400px' }}
    >
      {/* Ambient Cyan Backlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-1/2 -translate-y-1/2 h-72 rounded-full bg-gradient-to-tr from-[#0099DC]/35 via-[#38D5FF]/30 to-[#103C68]/30 blur-[70px]"
      />

      {/* Animated SVG Connection Paths linking Floating Systems to Central Laptop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 660 440"
        className="pointer-events-none hidden sm:block absolute inset-0 w-full h-full z-0"
      >
        <defs>
          <linearGradient id="heroPathGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38D5FF" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#38D5FF" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#0099DC" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <path
          d="M 80 86 C 140 86, 150 155, 210 170"
          fill="none"
          stroke="url(#heroPathGrad)"
          strokeWidth="1.6"
          strokeDasharray="5 6"
        />
        <path
          d="M 580 86 C 520 86, 510 155, 450 170"
          fill="none"
          stroke="url(#heroPathGrad)"
          strokeWidth="1.6"
          strokeDasharray="5 6"
        />
        <path
          d="M 85 330 C 155 330, 165 265, 220 265"
          fill="none"
          stroke="url(#heroPathGrad)"
          strokeWidth="1.6"
          strokeDasharray="5 6"
        />
        <path
          d="M 575 330 C 505 330, 495 265, 440 265"
          fill="none"
          stroke="url(#heroPathGrad)"
          strokeWidth="1.6"
          strokeDasharray="5 6"
        />
        {!prefersReduced && (
          <>
            <circle r="3.5" fill="#38D5FF">
              <animateMotion dur="3.4s" repeatCount="indefinite" path="M 80 86 C 140 86, 150 155, 210 170" />
            </circle>
            <circle r="3.5" fill="#38D5FF">
              <animateMotion dur="3.8s" repeatCount="indefinite" path="M 580 86 C 520 86, 510 155, 450 170" />
            </circle>
            <circle r="3.5" fill="#38D5FF">
              <animateMotion dur="4.1s" repeatCount="indefinite" path="M 85 330 C 155 330, 165 265, 220 265" />
            </circle>
            <circle r="3.5" fill="#38D5FF">
              <animateMotion dur="3.6s" repeatCount="indefinite" path="M 575 330 C 505 330, 495 265, 440 265" />
            </circle>
          </>
        )}
      </svg>

      {/* 4 Balanced Floating Interactive Mini-System Cards (Desktop/Tablet) */}
      <div className="hidden sm:block">
        {/* Top Start: Store Mini-Card */}
        <motion.button
          type="button"
          onClick={() => setActive(1)}
          animate={prefersReduced ? undefined : { y: [0, -7, 0] }}
          transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute top-1 -start-1 z-20 flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-start backdrop-blur-xl transition-all cursor-pointer ${
            active === 1
              ? 'bg-white text-[#071B33] border-[#38D5FF] shadow-[0_14px_34px_rgba(56,213,255,0.35)] scale-[1.03]'
              : 'bg-[#0b2342]/85 text-white border-white/20 shadow-[0_12px_28px_rgba(3,12,26,0.4)] hover:border-[#38D5FF]/60'
          }`}
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#0099DC]/20 text-[#38D5FF]">
            <ShoppingCart size={17} />
          </span>
          <div className="leading-tight">
            <span className="block text-[11.5px] font-extrabold">
              {isAr ? 'متاجر إلكترونية' : 'Online Stores'}
            </span>
            <span className={`block text-[10px] font-semibold mt-0.5 ${active === 1 ? 'text-[#0099DC]' : 'text-[#9fd6f9]'}`}>
              {isAr ? 'بيع 24/7 + طلبات' : '24/7 Checkout'}
            </span>
          </div>
        </motion.button>

        {/* Top End: Website Preview Mini-Card */}
        <motion.button
          type="button"
          onClick={() => setActive(0)}
          animate={prefersReduced ? undefined : { y: [0, 6, 0] }}
          transition={{ duration: 5.8, delay: 0.6, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute top-2 -end-1 z-20 flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-start backdrop-blur-xl transition-all cursor-pointer ${
            active === 0
              ? 'bg-white text-[#071B33] border-[#38D5FF] shadow-[0_14px_34px_rgba(56,213,255,0.35)] scale-[1.03]'
              : 'bg-[#0b2342]/85 text-white border-white/20 shadow-[0_12px_28px_rgba(3,12,26,0.4)] hover:border-[#38D5FF]/60'
          }`}
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#0099DC]/20 text-[#38D5FF]">
            <Layers size={17} />
          </span>
          <div className="leading-tight">
            <span className="block text-[11.5px] font-extrabold">
              {isAr ? 'أنظمة ERP & CRM' : 'ERP & CRM Suite'}
            </span>
            <span className={`block text-[10px] font-semibold mt-0.5 ${active === 0 ? 'text-[#0099DC]' : 'text-[#9fd6f9]'}`}>
              {isAr ? 'حسابات · مخزون · عملاء' : 'Stock · Sales · Reports'}
            </span>
          </div>
        </motion.button>

        {/* Bottom Start: Booking Card */}
        <motion.button
          type="button"
          onClick={() => setActive(2)}
          animate={prefersReduced ? undefined : { y: [0, 7, 0] }}
          transition={{ duration: 6.1, delay: 0.3, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute bottom-14 -start-2 z-20 flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-start backdrop-blur-xl transition-all cursor-pointer ${
            active === 2
              ? 'bg-white text-[#071B33] border-[#38D5FF] shadow-[0_14px_34px_rgba(56,213,255,0.35)] scale-[1.03]'
              : 'bg-[#0b2342]/85 text-white border-white/20 shadow-[0_12px_28px_rgba(3,12,26,0.4)] hover:border-[#38D5FF]/60'
          }`}
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500/20 text-emerald-400">
            <CalendarCheck size={17} />
          </span>
          <div className="leading-tight">
            <span className="block text-[11.5px] font-extrabold">
              {isAr ? 'أنظمة حجوزات' : 'Smart Bookings'}
            </span>
            <span className={`block text-[10px] font-semibold mt-0.5 ${active === 2 ? 'text-emerald-600' : 'text-emerald-300'}`}>
              {isAr ? 'تأكيد فوري ومنظم' : 'Instant Scheduling'}
            </span>
          </div>
        </motion.button>

        {/* Bottom End: Responsive Web Badge */}
        <motion.div
          animate={prefersReduced ? undefined : { y: [0, -6, 0] }}
          transition={{ duration: 5.5, delay: 0.9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-14 -end-1 z-20 flex items-center gap-2.5 rounded-2xl border border-white/20 bg-[#0b2342]/90 px-3.5 py-2.5 text-white backdrop-blur-xl shadow-[0_12px_28px_rgba(3,12,26,0.4)]"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#38D5FF]/20 text-[#38D5FF]">
            <Globe size={17} />
          </span>
          <div className="leading-tight">
            <span className="block text-[11.5px] font-extrabold">
              {isAr ? 'مواقع احترافية' : 'Pro Websites'}
            </span>
            <span className="block text-[10px] font-semibold text-[#9fd6f9] mt-0.5">
              {isAr ? 'سريعة · متجاوبة · AR/EN' : 'Fast · Responsive · SEO'}
            </span>
          </div>
        </motion.div>
      </div>

      {/* 3D Tilted Metallic Laptop Assembly */}
      <motion.div
        style={prefersReduced ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="relative z-10 mx-auto w-[96%] sm:w-[86%]"
      >
        {/* Outer Metallic Bezel with Depth Rim */}
        <div className="rounded-t-[22px] p-[2px] bg-gradient-to-b from-[#6fb9e8]/60 via-[#1f4875] to-[#0a1d36] shadow-[0_32px_70px_rgba(2,10,24,0.7)]">
          <div className="rounded-t-[20px] bg-[#071529] p-2 sm:p-2.5">
            {/* Top Webcam Notch */}
            <div className="flex items-center justify-between px-3 pb-1.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-400/75" />
                <span className="h-2 w-2 rounded-full bg-amber-400/75" />
                <span className="h-2 w-2 rounded-full bg-emerald-400/75" />
              </div>
              <span className="h-1.5 w-12 rounded-full bg-white/15" />
              <span className="text-[9px] font-mono font-bold text-[#7cc9f8]">daidarsoluations.com</span>
            </div>

            {/* Live Screen Interior */}
            <div className="rounded-xl overflow-hidden bg-[#F4F8FC] text-[#071B33] aspect-[16/10.4] flex border border-white/10">
              {/* Left/Right Daidar Hub Sidebar */}
              <div className="w-[30%] bg-gradient-to-b from-[#071B33] to-[#103C68] text-white p-2.5 sm:p-3 flex flex-col justify-between shrink-0">
                <div>
                  <div className="flex items-center gap-2 mb-3.5 pb-2 border-b border-white/10">
                    <img src="/logo-light.png" alt="Daidar Hub" className="w-5 h-5 object-contain shrink-0" />
                    <span className="text-[10.5px] sm:text-xs font-black tracking-tight truncate">Daidar Hub</span>
                  </div>
                  <div className="space-y-1.5">
                    {VIEWS.map((item, idx) => {
                      const Icon = item.icon
                      const isCurrent = idx === active
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActive(idx)}
                          className={`w-full flex items-center gap-1.5 rounded-lg px-2 py-2 text-[9.5px] sm:text-[11px] font-bold transition-all cursor-pointer ${
                            isCurrent
                              ? 'bg-[#0099DC] text-white shadow-[0_4px_12px_rgba(0,153,220,0.45)]'
                              : 'text-sky-100/75 hover:bg-white/10'
                          }`}
                        >
                          <Icon size={12} className="shrink-0" />
                          <span className="truncate">{isAr ? item.tabAr : item.tabEn}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
                <div className="rounded-lg bg-white/10 border border-white/10 px-2 py-1.5 text-[9px] font-bold text-[#38D5FF] flex items-center gap-1.5">
                  <Cloud size={11} />
                  <span className="truncate">Cloud Edge</span>
                </div>
              </div>

              {/* Screen Main Interactive Dashboard Canvas */}
              <div className="flex-1 p-3 sm:p-4 flex flex-col justify-between min-w-0 bg-gradient-to-br from-[#F4F8FC] to-[#e9f2fb]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={current.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28 }}
                    className="h-full flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-block text-[9px] font-extrabold text-[#0099DC] bg-[#dff1fe] px-2 py-0.5 rounded-full">
                          {isAr ? current.badgeAr : current.badgeEn}
                        </span>
                        <div className="text-xs sm:text-[13.5px] font-black text-[#071B33] mt-1 truncate">
                          {isAr ? current.titleAr : current.titleEn}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-extrabold text-emerald-700 shrink-0">
                        <CheckCircle2 size={10} />
                        {isAr ? 'نشط' : 'Live'}
                      </span>
                    </div>

                    {/* 3 Clean KPI Tiles */}
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                      {kpis.map((kpi) => (
                        <div
                          key={kpi.label}
                          className="rounded-xl bg-white border border-[#d9e7f5] p-2 shadow-sm"
                        >
                          <span className="block text-[8.5px] sm:text-[9.5px] font-bold text-[#5d7794] truncate">
                            {kpi.label}
                          </span>
                          <strong className="block text-[10.5px] sm:text-xs font-black text-[#071B33] mt-0.5 truncate">
                            {kpi.value}
                          </strong>
                        </div>
                      ))}
                    </div>

                    {/* Animated Live Chart Card */}
                    <div className="rounded-xl bg-white border border-[#d9e7f5] p-2.5 sm:p-3 flex-1 flex flex-col justify-between shadow-sm">
                      <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-bold text-[#425d7a] mb-1">
                        <span className="inline-flex items-center gap-1">
                          <TrendingUp size={11} className="text-[#0099DC]" />
                          {isAr ? 'مؤشر الأداء التشغيلي (توضيحي)' : 'Operational Flow (Demo)'}
                        </span>
                        <span className="text-[#0099DC] font-extrabold">24/7</span>
                      </div>
                      <div className="flex items-end gap-1.5 h-16 sm:h-20 pt-1">
                        {current.bars.map((h, i) => (
                          <motion.div
                            key={i}
                            initial={{ height: '14%' }}
                            animate={{ height: `${h}%` }}
                            transition={{ duration: 0.48, delay: i * 0.04 }}
                            className={`flex-1 rounded-t-md ${
                              i >= current.bars.length - 2
                                ? 'bg-gradient-to-t from-[#0099DC] to-[#38D5FF]'
                                : 'bg-[#cbe6fb]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Demo Live Notification Strip */}
                    <div className="rounded-xl bg-[#071B33] text-white px-2.5 py-1.5 flex items-center gap-2 text-[9px] sm:text-[10px] font-bold">
                      <BellRing size={11} className="text-[#38D5FF] shrink-0" />
                      <span className="truncate">{isAr ? current.toastAr : current.toastEn}</span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        {/* Sculpted 3D Metallic Laptop Base + Lip */}
        <div className="relative mx-auto w-full sm:w-[106%] sm:-ms-[3%] h-4 sm:h-5 rounded-b-[18px] bg-gradient-to-b from-[#e4effa] via-[#b8cee6] to-[#6c89ac] shadow-[0_18px_36px_rgba(2,10,24,0.65)] flex items-start justify-center">
          <div className="w-20 h-1.5 rounded-b-lg bg-[#526f94]/70" />
        </div>
      </motion.div>

      {/* Luminous Light Platform Beneath the Laptop */}
      <div aria-hidden="true" className="relative mx-auto -mt-1 w-[86%] h-7 flex items-center justify-center">
        <div className="w-full h-3 rounded-full bg-gradient-to-r from-transparent via-[#38D5FF]/55 to-transparent blur-md" />
        <div className="absolute inset-x-10 bottom-2 h-[2px] bg-gradient-to-r from-transparent via-[#38D5FF]/85 to-transparent" />
      </div>

      {/* Mobile Interactive Switcher */}
      <div className="mt-4 grid grid-cols-3 gap-2 sm:hidden">
        {VIEWS.map((item, idx) => {
          const Icon = item.icon
          const isCurrent = idx === active
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActive(idx)}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-[11px] font-extrabold transition-all ${
                isCurrent
                  ? 'bg-white text-[#071B33] border-[#38D5FF] shadow-md'
                  : 'bg-white/10 text-white border-white/20'
              }`}
            >
              <Icon size={13} className={isCurrent ? 'text-[#0099DC]' : 'text-[#38D5FF]'} />
              <span className="truncate">{isAr ? item.tabAr : item.tabEn}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
