'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CalendarCheck,
  Cloud,
  Globe,
  Layers,
  LayoutDashboard,
  ShoppingCart,
  Store,
  TrendingUp,
} from 'lucide-react'
import type { Locale } from '@/types'

const screens = [
  {
    id: 'ecommerce',
    icon: ShoppingCart,
    tileAr: 'متاجر إلكترونية 24/7',
    tileEn: '24/7 Online Stores',
    screenTitleAr: 'متجري — إدارة المتجر والطلبات',
    screenTitleEn: 'Matjari — Store & Orders',
    metricLabelAr: 'متجر متاح',
    metricValAr: '24 / 7',
    metric2LabelAr: 'الثيمات الجاهزة',
    metric2ValAr: '5 ثيمات',
    metricLabelEn: 'Storefront',
    metricValEn: '24 / 7',
    metric2LabelEn: 'Themes Ready',
    metric2ValEn: '5 Themes',
    badgeAr: 'جاهز للربط بدومين خاص',
    badgeEn: 'Custom Domain Ready',
    barHeights: [38, 52, 48, 68, 76, 92],
  },
  {
    id: 'systems',
    icon: Layers,
    tileAr: 'أنظمة إدارة الأعمال (ERP/CRM)',
    tileEn: 'ERP / CRM Systems',
    screenTitleAr: 'لوحة إدارة العمليات والمبيعات',
    screenTitleEn: 'Operations & Sales Control',
    metricLabelAr: 'صلاحيات الفريق',
    metricValAr: 'تحكم كامل',
    metric2LabelAr: 'التقارير الفورية',
    metric2ValAr: 'لحظية',
    metricLabelEn: 'Team Roles',
    metricValEn: 'Granular',
    metric2LabelEn: 'Live Reports',
    metric2ValEn: 'Real-Time',
    badgeAr: 'فواتير · عملاء · مخزون',
    badgeEn: 'Invoices · CRM · Stock',
    barHeights: [44, 58, 64, 72, 84, 96],
  },
  {
    id: 'websites',
    icon: Globe,
    tileAr: 'مواقع احترافية',
    tileEn: 'Pro Websites',
    screenTitleAr: 'واجهات سريعة ومتجاوبة للشركات',
    screenTitleEn: 'Fast Responsive Websites',
    metricLabelAr: 'الاستضافة السحابية',
    metricValAr: 'Cloudflare',
    metric2LabelAr: 'دعم اللغات',
    metric2ValAr: 'AR / EN',
    metricLabelEn: 'Cloud Edge',
    metricValEn: 'Cloudflare',
    metric2LabelEn: 'Bilingual',
    metric2ValEn: 'AR / EN',
    badgeAr: 'متوافق مع الجوال و SEO',
    badgeEn: 'Mobile-First & SEO',
    barHeights: [50, 62, 70, 78, 88, 94],
  },
  {
    id: 'bookings',
    icon: CalendarCheck,
    tileAr: 'أنظمة حجوزات و SaaS',
    tileEn: 'Booking & SaaS',
    screenTitleAr: 'منصات اشتراكات وحجوزات سحابية',
    screenTitleEn: 'Cloud SaaS & Bookings',
    metricLabelAr: 'الاشتراكات',
    metricValAr: 'إدارة مرنة',
    metric2LabelAr: 'التوسع',
    metric2ValAr: 'سحابي',
    metricLabelEn: 'Subscriptions',
    metricValEn: 'Flexible',
    metric2LabelEn: 'Scaling',
    metric2ValEn: 'Cloud Native',
    badgeAr: 'معمارية قابلة للنمو',
    badgeEn: 'Built to Scale',
    barHeights: [32, 49, 60, 74, 82, 95],
  },
] as const

export function HeroLaptopShowcase({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const timer = window.setInterval(() => {
      setActive((prev) => (prev + 1) % screens.length)
    }, 4500)
    return () => window.clearInterval(timer)
  }, [paused])

  const current = screens[active]

  return (
    <div
      className="relative mx-auto w-full max-w-[560px] py-6 sm:py-8 select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Luminous Cyan Glow Ring Behind Laptop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-1/2 -translate-y-1/2 h-64 rounded-full bg-gradient-to-tr from-[#0284c7]/45 via-[#38bdf8]/40 to-[#7dd3fc]/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-5 inset-x-10 h-6 rounded-full bg-[#38bdf8]/45 blur-xl"
      />

      {/* 4 Floating Frosted-Glass Service Tiles (Desktop/Tablet) */}
      <div className="hidden sm:block">
        {/* Top-Right Tile */}
        <button
          type="button"
          onClick={() => setActive(2)}
          className={`absolute -top-1 end-0 z-20 flex flex-col items-center justify-center gap-1.5 w-[132px] rounded-2xl border px-3 py-3 text-center backdrop-blur-xl transition-all duration-300 cursor-pointer ${
            active === 2
              ? 'bg-white/95 text-[#092140] border-[#7dd3fc] shadow-[0_12px_32px_rgba(56,189,248,0.45)] scale-105'
              : 'bg-white/82 text-[#0c2648] border-white/60 shadow-[0_10px_28px_rgba(4,19,43,0.28)] hover:bg-white'
          }`}
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e6f4fe] text-[#0284c7]">
            <Globe size={18} />
          </span>
          <span className="text-[11px] font-extrabold leading-tight">
            {isAr ? screens[2].tileAr : screens[2].tileEn}
          </span>
        </button>

        {/* Bottom-Right Tile */}
        <button
          type="button"
          onClick={() => setActive(1)}
          className={`absolute bottom-14 -end-2 z-20 flex flex-col items-center justify-center gap-1.5 w-[144px] rounded-2xl border px-3 py-3 text-center backdrop-blur-xl transition-all duration-300 cursor-pointer ${
            active === 1
              ? 'bg-white/95 text-[#092140] border-[#7dd3fc] shadow-[0_12px_32px_rgba(56,189,248,0.45)] scale-105'
              : 'bg-white/82 text-[#0c2648] border-white/60 shadow-[0_10px_28px_rgba(4,19,43,0.28)] hover:bg-white'
          }`}
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e6f4fe] text-[#0284c7]">
            <Layers size={18} />
          </span>
          <span className="text-[11px] font-extrabold leading-tight">
            {isAr ? screens[1].tileAr : screens[1].tileEn}
          </span>
        </button>

        {/* Top-Left Tile */}
        <button
          type="button"
          onClick={() => setActive(0)}
          className={`absolute top-5 -start-2 z-20 flex flex-col items-center justify-center gap-1.5 w-[132px] rounded-2xl border px-3 py-3 text-center backdrop-blur-xl transition-all duration-300 cursor-pointer ${
            active === 0
              ? 'bg-white/95 text-[#092140] border-[#7dd3fc] shadow-[0_12px_32px_rgba(56,189,248,0.45)] scale-105'
              : 'bg-white/82 text-[#0c2648] border-white/60 shadow-[0_10px_28px_rgba(4,19,43,0.28)] hover:bg-white'
          }`}
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e6f4fe] text-[#0284c7]">
            <ShoppingCart size={18} />
          </span>
          <span className="text-[11px] font-extrabold leading-tight">
            {isAr ? screens[0].tileAr : screens[0].tileEn}
          </span>
        </button>

        {/* Bottom-Left Tile */}
        <button
          type="button"
          onClick={() => setActive(3)}
          className={`absolute bottom-12 -start-3 z-20 flex flex-col items-center justify-center gap-1.5 w-[134px] rounded-2xl border px-3 py-3 text-center backdrop-blur-xl transition-all duration-300 cursor-pointer ${
            active === 3
              ? 'bg-white/95 text-[#092140] border-[#7dd3fc] shadow-[0_12px_32px_rgba(56,189,248,0.45)] scale-105'
              : 'bg-white/82 text-[#0c2648] border-white/60 shadow-[0_10px_28px_rgba(4,19,43,0.28)] hover:bg-white'
          }`}
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e6f4fe] text-[#0284c7]">
            <CalendarCheck size={18} />
          </span>
          <span className="text-[11px] font-extrabold leading-tight">
            {isAr ? screens[3].tileAr : screens[3].tileEn}
          </span>
        </button>
      </div>

      {/* Laptop Lid / Frame */}
      <div className="relative z-10 mx-auto w-[92%] sm:w-[78%] rounded-t-[20px] border-[6px] border-[#0b1930] bg-[#0a172c] shadow-[0_26px_65px_rgba(3,12,28,0.65)] ring-1 ring-white/25 overflow-hidden">
        {/* Camera dot */}
        <div className="flex items-center justify-center py-1 bg-[#0b1930]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#38bdf8]/60" />
        </div>

        {/* Screen Content */}
        <div className="bg-gradient-to-br from-[#f3f8fe] to-[#e7f1fb] text-[#0b1f3a] aspect-[16/10.5] flex overflow-hidden">
          {/* Mini Daidar Hub Sidebar */}
          <div className="w-[30%] bg-gradient-to-b from-[#082245] to-[#0d3566] text-white p-2.5 sm:p-3 flex flex-col justify-between shrink-0">
            <div>
              <div className="flex items-center gap-1.5 mb-3">
                <img
                  src="/logo-light.png"
                  alt="Daidar Hub"
                  className="w-5 h-5 object-contain shrink-0"
                />
                <span className="text-[10px] sm:text-[11px] font-extrabold tracking-tight truncate">
                  Daidar Hub
                </span>
              </div>
              <div className="space-y-1">
                {screens.map((item, idx) => {
                  const Icon = item.icon
                  const isCurrent = idx === active
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActive(idx)}
                      className={`w-full flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[9px] sm:text-[10px] font-bold transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#0ea5e9] text-white shadow-sm'
                          : 'text-sky-100/75 hover:bg-white/10'
                      }`}
                    >
                      <Icon size={11} className="shrink-0" />
                      <span className="truncate">
                        {idx === 0
                          ? isAr
                            ? 'متجري'
                            : 'Matjari'
                          : idx === 1
                            ? isAr
                              ? 'الأنظمة'
                              : 'Systems'
                            : idx === 2
                              ? isAr
                                ? 'المواقع'
                                : 'Websites'
                              : 'SaaS'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="rounded-lg bg-white/10 px-2 py-1.5 text-[9px] font-bold text-sky-200 flex items-center gap-1">
              <Cloud size={10} />
              <span className="truncate">Cloudflare Edge</span>
            </div>
          </div>

          {/* Interactive Main Panel */}
          <div className="flex-1 p-3 sm:p-3.5 flex flex-col justify-between min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28 }}
                className="h-full flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#0284c7] bg-[#dff1fe] px-2 py-0.5 rounded-full">
                      <LayoutDashboard size={9} />
                      {isAr ? current.badgeAr : current.badgeEn}
                    </span>
                    <div className="text-[11px] sm:text-xs font-extrabold text-[#0b1f3a] mt-1 truncate">
                      {isAr ? current.screenTitleAr : current.screenTitleEn}
                    </div>
                  </div>
                </div>

                {/* 2 Clean Metric Cards */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-white border border-[#d9e7f5] p-2 shadow-sm">
                    <span className="block text-[9px] font-semibold text-[#5a7390]">
                      {isAr ? current.metricLabelAr : current.metricLabelEn}
                    </span>
                    <strong className="text-xs sm:text-sm font-extrabold text-[#0284c7]">
                      {isAr ? current.metricValAr : current.metricValEn}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-white border border-[#d9e7f5] p-2 shadow-sm">
                    <span className="block text-[9px] font-semibold text-[#5a7390]">
                      {isAr ? current.metric2LabelAr : current.metric2LabelEn}
                    </span>
                    <strong className="text-xs sm:text-sm font-extrabold text-[#0b1f3a]">
                      {isAr ? current.metric2ValAr : current.metric2ValEn}
                    </strong>
                  </div>
                </div>

                {/* Clean Animated Performance Chart */}
                <div className="rounded-xl bg-white border border-[#d9e7f5] p-2.5 flex-1 flex flex-col justify-between shadow-sm">
                  <div className="flex items-center justify-between text-[9px] font-bold text-[#4a6482] mb-1">
                    <span className="inline-flex items-center gap-1">
                      <TrendingUp size={10} className="text-[#0284c7]" />
                      {isAr ? 'كفاءة التشغيل والاستجابة' : 'Operational Growth'}
                    </span>
                    <span className="text-emerald-600 font-extrabold">Live</span>
                  </div>
                  <div className="flex items-end gap-1.5 h-14 sm:h-16 pt-1">
                    {current.barHeights.map((h, i) => (
                      <motion.div
                        key={i}
                        initial={{ height: '15%' }}
                        animate={{ height: `${h}%` }}
                        transition={{ duration: 0.45, delay: i * 0.04 }}
                        className={`flex-1 rounded-t-md ${
                          i === current.barHeights.length - 1
                            ? 'bg-gradient-to-t from-[#0284c7] to-[#38bdf8]'
                            : 'bg-[#cde6fb]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Sleek Metallic Laptop Base */}
      <div className="relative z-10 mx-auto w-[98%] sm:w-[86%] h-3.5 rounded-b-2xl bg-gradient-to-b from-[#dbe8f7] via-[#b8cde4] to-[#7c97b8] shadow-[0_14px_26px_rgba(3,12,28,0.45)] flex items-center justify-center">
        <div className="w-16 h-1 rounded-full bg-[#5b7699]/60" />
      </div>

      {/* Mobile Compact Selector Pills */}
      <div className="mt-5 grid grid-cols-2 gap-2 sm:hidden">
        {screens.map((item, idx) => {
          const Icon = item.icon
          const isCurrent = idx === active
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActive(idx)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                isCurrent
                  ? 'bg-white text-[#0b1f3a] border-[#7dd3fc] shadow-md'
                  : 'bg-white/15 text-white border-white/20'
              }`}
            >
              <Icon size={14} className={isCurrent ? 'text-[#0284c7]' : 'text-[#7dd3fc]'} />
              <span className="truncate">{isAr ? item.tileAr : item.tileEn}</span>
            </button>
          )
        })}
      </div>

      {/* Subtle Progress Dots */}
      <div className="mt-4 flex items-center justify-center gap-2">
        {screens.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActive(idx)}
            aria-label={isAr ? item.tileAr : item.tileEn}
            className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
              idx === active ? 'w-8 bg-[#38bdf8]' : 'w-2 bg-white/35 hover:bg-white/60'
            }`}
          />
        ))}
      </div>
    </div>
  )
}
