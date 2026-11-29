import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Layers,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react'
import type { Locale } from '@/types'

export function HubBannerSection({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight

  const modules = isAr
    ? [
        {
          icon: ShoppingBag,
          title: 'منصة متجري',
          desc: 'متجر إلكتروني جاهز ابتداءً من ٣٥٠ ج/شهر',
          href: `/${locale}/hub/stores`,
        },
        {
          icon: CalendarClock,
          title: 'إدارة السيستم',
          desc: 'متابعة وتشغيل يومي لنظامك',
          href: `/${locale}/hub`,
        },
        {
          icon: Layers,
          title: 'تتبع المشاريع',
          desc: 'شفافية كاملة لمراحل التنفيذ',
          href: '/track',
        },
        {
          icon: ShieldCheck,
          title: 'حساب موحّد',
          desc: 'إدارة اشتراكاتك بدخول Google',
          href: `/${locale}/hub`,
        },
      ]
    : [
        {
          icon: ShoppingBag,
          title: 'Matjari Stores',
          desc: 'Ready online store from 350 EGP/mo',
          href: `/${locale}/hub/stores`,
        },
        {
          icon: CalendarClock,
          title: 'System Ops',
          desc: 'Daily managed system operations',
          href: `/${locale}/hub`,
        },
        {
          icon: Layers,
          title: 'Project Tracking',
          desc: 'Transparent live milestone status',
          href: '/track',
        },
        {
          icon: ShieldCheck,
          title: 'Unified Account',
          desc: 'Manage all subscriptions with Google',
          href: `/${locale}/hub`,
        },
      ]

  return (
    <section id="hub-ecosystem" className="py-8 lg:py-12 bg-[#f4f8fd] dark:bg-[#081324]">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#04142c] via-[#082857] to-[#054580] text-white p-6 sm:p-8 lg:p-10 shadow-[0_24px_60px_rgba(4,20,44,0.28)] border border-[#1a457a]">
          {/* Ambient Luminous Glows */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute -top-20 start-1/4 h-56 w-80 rounded-full bg-[#38bdf8]/20 blur-3xl" />
            <div className="absolute -bottom-24 end-1/4 h-56 w-80 rounded-full bg-[#0284c7]/25 blur-3xl" />
          </div>

          <div className="relative z-10 grid lg:grid-cols-12 gap-6 items-center">
            {/* Brand Identity with Real Daidar Light Logo */}
            <div className="lg:col-span-3 flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 rounded-2xl bg-white/10 border border-white/20 p-3 backdrop-blur-md grid place-items-center shadow-inner">
                <img
                  src="/logo-light.png"
                  alt="شعار دعيدر هب"
                  width={44}
                  height={44}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="text-2xl font-black text-white leading-tight">
                  {isAr ? 'دعيدر هب' : 'Daidar Hub'}
                </div>
                <div className="text-xs font-bold text-[#7dd3fc] tracking-wide mt-0.5">
                  Daidar Hub Ecosystem
                </div>
              </div>
            </div>

            {/* Center Heading + 4 Module Cards */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-white">
                  {isAr
                    ? 'Daidar Hub | منظومة متكاملة لإدارة وتشغيل أعمالك'
                    : 'Daidar Hub | Unified Ecosystem to Run Your Business'}
                </h2>
                <p className="text-xs sm:text-sm text-[#c2ddf7] mt-1 leading-relaxed">
                  {isAr
                    ? 'مجموعة من الأنظمة الجاهزة والقابلة للتخصيص لإطلاق متجرك أو متابعة مشروعك واشتراكاتك من مكان واحد.'
                    : 'Ready-to-launch cloud tools and unified subscription management built and operated by Daidar.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                {modules.map(({ icon: Icon, title, desc, href }) => (
                  <Link
                    key={title}
                    href={href}
                    className="group rounded-2xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 hover:border-[#7dd3fc]/50 px-3.5 py-3 backdrop-blur-sm transition-all"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Icon size={15} className="text-[#38bdf8] shrink-0" />
                      <strong className="text-xs font-extrabold text-white truncate">{title}</strong>
                    </div>
                    <p className="text-[11px] text-[#bfd9f5] leading-snug">{desc}</p>
                  </Link>
                ))}
              </div>
            </div>

            {/* Action CTA */}
            <div className="lg:col-span-2 flex lg:justify-end">
              <Link
                href={`/${locale}/hub`}
                className="w-full lg:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/12 hover:bg-white hover:text-[#071e3d] px-5 py-3.5 text-xs sm:text-sm font-extrabold text-white backdrop-blur-md transition-all active:scale-95 whitespace-nowrap"
              >
                <span>{isAr ? 'استكشف دعيدر هب' : 'Explore Hub'}</span>
                <ArrowIcon size={15} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
