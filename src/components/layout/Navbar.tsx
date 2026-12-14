'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Blocks,
  CalendarCheck,
  ChevronDown,
  Code2,
  Globe,
  Layers,
  Menu,
  Moon,
  Send,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  Sun,
  X,
} from 'lucide-react'
import { getTranslations } from '@/locales'
import { useTheme } from '@/components/providers/ThemeProvider'
import type { Locale } from '@/types'
import { appendAllowedUtm, readStoredUtm, type UtmParams } from '../../../shared/utm'
import clsx from 'clsx'

interface NavbarProps {
  locale: Locale
}

export function Navbar({ locale }: NavbarProps) {
  const t = getTranslations(locale)
  const pathname = usePathname()
  const { toggleTheme } = useTheme()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [openDropdown, setOpenDropdown] = useState<'services' | 'products' | null>(null)
  const [utm, setUtm] = useState<UtmParams>({})
  const navRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setUtm(readStoredUtm())
  }, [])

  const withUtm = (href: string) => appendAllowedUtm(href, utm)

  const isAr = locale === 'ar'
  const otherLocale: Locale = isAr ? 'en' : 'ar'
  const localePath = pathname.replace(`/${locale}`, `/${otherLocale}`)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 14)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null)
      }
    }
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null)
        setIsMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onOutsideClick)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onOutsideClick)
      document.removeEventListener('keydown', onEsc)
    }
  }, [])

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isMenuOpen])

  const serviceDropdownItems = isAr
    ? [
        { icon: Globe, title: 'المواقع الإلكترونية', desc: 'مواقع سريعة ومتجاوبة للشركات', href: withUtm(`/${locale}/request?service=website`) },
        { icon: ShoppingCart, title: 'متجر إلكتروني مخصص', desc: 'برمجة متجر خاص حسب متطلباتك', href: withUtm(`/${locale}/request?service=ecommerce`) },
        { icon: Layers, title: 'أنظمة ERP و CRM', desc: 'إدارة المبيعات والمخزون والحسابات', href: withUtm(`/${locale}/request?service=system`) },
        { icon: CalendarCheck, title: 'أنظمة الحجوزات', desc: 'تنظيم المواعيد والرحلات والمدفوعات', href: withUtm(`/${locale}/request?service=system`) },
        { icon: Code2, title: 'الحلول المخصصة و SaaS', desc: 'برمجة مصممة خصيصًا لنشاطك', href: withUtm(`/${locale}/request?service=saas`) },
        { icon: Sparkles, title: 'اكتشف الحل المناسب', desc: 'أداة سريعة لتحديد الخدمة الأنسب', href: `/${locale}#solution-finder` },
      ]
    : [
        { icon: Globe, title: 'Websites', desc: 'Fast, responsive company sites', href: withUtm(`/${locale}/request?service=website`) },
        { icon: ShoppingCart, title: 'Custom Online Store', desc: 'Bespoke e-commerce development', href: withUtm(`/${locale}/request?service=ecommerce`) },
        { icon: Layers, title: 'ERP & CRM Systems', desc: 'Sales, inventory & finance control', href: withUtm(`/${locale}/request?service=system`) },
        { icon: CalendarCheck, title: 'Booking Systems', desc: 'Appointments & reservations', href: withUtm(`/${locale}/request?service=system`) },
        { icon: Code2, title: 'Custom & SaaS', desc: 'Tailored cloud applications', href: withUtm(`/${locale}/request?service=saas`) },
        { icon: Sparkles, title: 'Solution Finder', desc: 'Match your goal to the right service', href: `/${locale}#solution-finder` },
      ]

  const productDropdownItems = isAr
    ? [
        { icon: Blocks, title: 'منظومة دعيدر هب', desc: 'البوابة الموحدة لحسابك واشتراكاتك', badge: 'متاح الآن', href: withUtm(`/${locale}/hub`) },
        { icon: Store, title: 'منصة متجري', desc: 'ابدأ متجرك فورًا — من ٢٠٠ ج/شهر', badge: 'متاح الآن', href: withUtm(`/${locale}/hub/stores`) },
        { icon: ShieldCheck, title: 'تتبع المشاريع', desc: 'متابعة مراحل تنفيذ مشروعك مباشرة', badge: 'متاح الآن', href: '/track' },
        { icon: Sparkles, title: 'الأدوات المجانية (20 أداة)', desc: 'حاسبات أرباح وتكلفة ومولدات ونماذج Excel', badge: 'مجاني', href: `/${locale}/tools` },
        { icon: Layers, title: 'استكشف كل المنظومة', desc: 'مخطط المنتجات المتاحة والقادمة', badge: 'تفاعلي', href: `/${locale}#hub-ecosystem` },
      ]
    : [
        { icon: Blocks, title: 'Daidar Hub', desc: 'Unified portal for accounts & billing', badge: 'Live', href: withUtm(`/${locale}/hub`) },
        { icon: Store, title: 'Matjari Stores', desc: 'Start your store from 200 EGP/mo', badge: 'Live', href: withUtm(`/${locale}/hub/stores`) },
        { icon: ShieldCheck, title: 'Project Tracking', desc: 'Live client milestone portal', badge: 'Live', href: '/track' },
        { icon: Sparkles, title: 'Free Tools (20 Tools)', desc: 'Profit & cost calculators, generators & Excel', badge: 'Free', href: `/${locale}/tools` },
        { icon: Layers, title: 'Ecosystem Diagram', desc: 'Explore live and upcoming modules', badge: 'Interactive', href: `/${locale}#hub-ecosystem` },
      ]

  const isActive = (href: string) => {
    if (href.includes('#')) return false
    if (href === `/${locale}`) return pathname === href
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <header
      ref={navRef}
      className={clsx(
        'fixed top-0 inset-x-0 z-40 transition-all duration-300',
        scrolled
          ? 'bg-white/95 dark:bg-[#071B33]/95 backdrop-blur-xl border-b border-[#d5e3f2] dark:border-[#183358] shadow-[0_12px_34px_rgba(7,27,51,0.1)]'
          : 'bg-white/95 dark:bg-[#071B33]/95 backdrop-blur-md border-b border-[#e4eef8] dark:border-[#142c4c]'
      )}
      style={{
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
      }}
    >
      <nav
        className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 h-[78px] flex items-center justify-between gap-3"
        aria-label="Main navigation"
      >
        {/* Brand Identity (Real Daidar Logo) */}
        <Link
          href={`/${locale}`}
          className="flex items-center gap-3 focus-visible:ring-2 focus-visible:ring-[#38D5FF] rounded-xl group shrink-0"
          aria-label="دعيدر للحلول البرمجية - الصفحة الرئيسية"
        >
          <div className="relative w-11 h-11 rounded-xl bg-[#F4F8FC] dark:bg-[#102948] border border-[#d6e5f4] dark:border-[#1f426e] p-1.5 flex-shrink-0 transition-transform duration-200 group-hover:scale-105 shadow-sm">
            <Image
              src="/logo.png"
              alt="شعار دعيدر للحلول البرمجية"
              fill
              sizes="44px"
              className="object-contain p-1 dark:hidden"
              priority
            />
            <Image
              src="/logo-light.png"
              alt="شعار دعيدر للحلول البرمجية"
              fill
              sizes="44px"
              className="object-contain p-1 hidden dark:block"
              priority
            />
          </div>
          <div className="hidden sm:block leading-tight">
            <span className="block font-black text-[#071B33] dark:text-white text-[15px] tracking-tight">
              {isAr ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions'}
            </span>
            <span className="block text-[11.5px] font-bold text-[#0099DC] dark:text-[#38D5FF] mt-0.5">
              {isAr ? 'Daidar Solutions' : 'Partners in Success'}
            </span>
          </div>
        </Link>

        {/* Desktop Links + Animated Dropdowns */}
        <div className="hidden xl:flex items-center gap-1">
          <Link
            href={`/${locale}`}
            className={clsx(
              'px-3.5 py-2.5 rounded-xl text-[14px] font-bold transition-all whitespace-nowrap',
              isActive(`/${locale}`)
                ? 'bg-[#e6f5fe] dark:bg-[#103C68] text-[#0099DC] dark:text-[#38D5FF] border border-[#bfe6fc] dark:border-[#1e548a]'
                : 'text-[#203a58] dark:text-[#c7ddf5] hover:text-[#0099DC] dark:hover:text-[#38D5FF] hover:bg-[#F4F8FC] dark:hover:bg-[#102948]'
            )}
          >
            {t.nav.home}
          </Link>

          <Link
            href={`/${locale}#about`}
            className="px-3.5 py-2.5 rounded-xl text-[14px] font-bold text-[#203a58] dark:text-[#c7ddf5] hover:text-[#0099DC] dark:hover:text-[#38D5FF] hover:bg-[#F4F8FC] dark:hover:bg-[#102948] transition-all whitespace-nowrap"
          >
            {t.about.sectionLabel}
          </Link>

          {/* Animated Services Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown('services')}
            onMouseLeave={() => setOpenDropdown((cur) => (cur === 'services' ? null : cur))}
          >
            <button
              type="button"
              aria-expanded={openDropdown === 'services'}
              onClick={() => setOpenDropdown((cur) => (cur === 'services' ? null : 'services'))}
              className={clsx(
                'inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-[14px] font-bold transition-all cursor-pointer whitespace-nowrap',
                openDropdown === 'services'
                  ? 'bg-[#F4F8FC] dark:bg-[#102948] text-[#0099DC] dark:text-[#38D5FF]'
                  : 'text-[#203a58] dark:text-[#c7ddf5] hover:text-[#0099DC] dark:hover:text-[#38D5FF] hover:bg-[#F4F8FC] dark:hover:bg-[#102948]'
              )}
            >
              <span>{t.nav.services}</span>
              <ChevronDown
                size={15}
                className={clsx('transition-transform duration-200', openDropdown === 'services' && 'rotate-180')}
              />
            </button>

            <AnimatePresence>
              {openDropdown === 'services' && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  className="absolute top-full start-0 pt-2.5 w-[520px] z-50"
                >
                  <div className="rounded-2xl bg-white dark:bg-[#0c203b] border border-[#d6e5f4] dark:border-[#1c3d68] shadow-[0_22px_55px_rgba(7,27,51,0.18)] p-3 grid grid-cols-2 gap-2">
                    {serviceDropdownItems.map(({ icon: Icon, title, desc, href }) => (
                      <Link
                        key={title}
                        href={href}
                        onClick={() => setOpenDropdown(null)}
                        className="group flex items-start gap-3 rounded-xl p-3 hover:bg-[#F4F8FC] dark:hover:bg-[#122e54] transition-colors"
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#e6f5fe] dark:bg-[#103C68] text-[#0099DC] dark:text-[#38D5FF]">
                          <Icon size={18} />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-extrabold text-[#071B33] dark:text-white group-hover:text-[#0099DC] dark:group-hover:text-[#38D5FF] transition-colors">
                            {title}
                          </div>
                          <div className="text-[11.5px] text-[#556f8c] dark:text-[#9ab6d4] leading-snug mt-0.5">
                            {desc}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Animated Products Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown('products')}
            onMouseLeave={() => setOpenDropdown((cur) => (cur === 'products' ? null : cur))}
          >
            <button
              type="button"
              aria-expanded={openDropdown === 'products'}
              onClick={() => setOpenDropdown((cur) => (cur === 'products' ? null : 'products'))}
              className={clsx(
                'inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-[14px] font-bold transition-all cursor-pointer whitespace-nowrap',
                openDropdown === 'products' || isActive(`/${locale}/hub`)
                  ? 'bg-[#F4F8FC] dark:bg-[#102948] text-[#0099DC] dark:text-[#38D5FF]'
                  : 'text-[#203a58] dark:text-[#c7ddf5] hover:text-[#0099DC] dark:hover:text-[#38D5FF] hover:bg-[#F4F8FC] dark:hover:bg-[#102948]'
              )}
            >
              <span>{isAr ? 'منتجاتنا' : 'Products'}</span>
              <ChevronDown
                size={15}
                className={clsx('transition-transform duration-200', openDropdown === 'products' && 'rotate-180')}
              />
            </button>

            <AnimatePresence>
              {openDropdown === 'products' && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  className="absolute top-full start-0 pt-2.5 w-[360px] z-50"
                >
                  <div className="rounded-2xl bg-white dark:bg-[#0c203b] border border-[#d6e5f4] dark:border-[#1c3d68] shadow-[0_22px_55px_rgba(7,27,51,0.18)] p-3 space-y-1.5">
                    {productDropdownItems.map(({ icon: Icon, title, desc, badge, href }) => (
                      <Link
                        key={title}
                        href={href}
                        onClick={() => setOpenDropdown(null)}
                        className="group flex items-start gap-3 rounded-xl p-3 hover:bg-[#F4F8FC] dark:hover:bg-[#122e54] transition-colors"
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#071B33] text-[#38D5FF]">
                          <Icon size={17} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-extrabold text-[#071B33] dark:text-white group-hover:text-[#0099DC] dark:group-hover:text-[#38D5FF]">
                              {title}
                            </span>
                            <span className="rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 text-[10px] font-extrabold">
                              {badge}
                            </span>
                          </div>
                          <div className="text-[11.5px] text-[#556f8c] dark:text-[#9ab6d4] leading-snug mt-0.5">
                            {desc}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link
            href={`/${locale}/portfolio`}
            className={clsx(
              'px-3.5 py-2.5 rounded-xl text-[14px] font-bold transition-all whitespace-nowrap',
              isActive(`/${locale}/portfolio`)
                ? 'bg-[#e6f5fe] dark:bg-[#103C68] text-[#0099DC] dark:text-[#38D5FF] border border-[#bfe6fc] dark:border-[#1e548a]'
                : 'text-[#203a58] dark:text-[#c7ddf5] hover:text-[#0099DC] dark:hover:text-[#38D5FF] hover:bg-[#F4F8FC] dark:hover:bg-[#102948]'
            )}
          >
            {t.nav.portfolio}
          </Link>

          <Link
            href={`/${locale}/articles`}
            className={clsx(
              'px-3.5 py-2.5 rounded-xl text-[14px] font-bold transition-all whitespace-nowrap',
              isActive(`/${locale}/articles`)
                ? 'bg-[#e6f5fe] dark:bg-[#103C68] text-[#0099DC] dark:text-[#38D5FF] border border-[#bfe6fc] dark:border-[#1e548a]'
                : 'text-[#203a58] dark:text-[#c7ddf5] hover:text-[#0099DC] dark:hover:text-[#38D5FF] hover:bg-[#F4F8FC] dark:hover:bg-[#102948]'
            )}
          >
            {t.nav.articles}
          </Link>

          <Link
            href={`/${locale}#testimonials`}
            className="reviews-gleam-link inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13.5px] font-black transition-transform duration-200 hover:-translate-y-0.5 active:scale-95 whitespace-nowrap"
          >
            <Star size={14} className="fill-amber-500 text-amber-500 dark:fill-amber-300 dark:text-amber-300 shrink-0" />
            <span>{isAr ? 'آراء العملاء' : 'Reviews'}</span>
          </Link>
        </div>

        {/* Right/Left Utility & Action Buttons */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Theme + Language Pill */}
          <div className="hidden sm:flex items-center rounded-xl border border-[#d6e5f4] dark:border-[#1c3d68] bg-[#F4F8FC] dark:bg-[#0d223f] p-1">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg text-[#071B33] dark:text-amber-300 hover:bg-white dark:hover:bg-[#16365e] transition-colors cursor-pointer"
              aria-label="تبديل المظهر / Toggle theme"
              id="theme-toggle-btn"
            >
              <Sun size={16} className="hidden dark:block" />
              <Moon size={16} className="block dark:hidden" />
            </button>
            <span className="h-5 w-px bg-[#d6e5f4] dark:bg-[#1c3d68]" aria-hidden="true" />
            <Link
              href={localePath}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-bold text-[#284464] dark:text-[#b8d2ec] hover:text-[#0099DC] dark:hover:text-[#38D5FF] transition-colors"
              aria-label={`Switch to ${otherLocale === 'ar' ? 'Arabic' : 'English'}`}
            >
              <Globe size={14} />
              <span>{t.lang.switchTo}</span>
            </Link>
          </div>

          {/* Request Project Button */}
          <Link
            href={`/${locale}/request`}
            id="nav-request-btn"
            className="hidden md:inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-[#0099DC] to-[#1ab3f5] hover:from-[#0284c7] hover:to-[#0099DC] px-5 h-[44px] text-[13.5px] font-extrabold text-white shadow-[0_8px_22px_rgba(0,153,220,0.3)] transition-all hover:-translate-y-0.5 active:scale-95"
          >
            <Send size={14} />
            <span>{isAr ? 'اطلب مشروعك' : 'Start Project'}</span>
          </Link>

          {/* Daidar Hub Portal Button */}
          <Link
            href={`/${locale}/hub`}
            className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-[#071B33] hover:bg-[#103C68] dark:bg-[#103C68] dark:hover:bg-[#164d84] border border-[#1a4372] px-5 h-[44px] text-[13.5px] font-extrabold text-white shadow-sm transition-all hover:-translate-y-0.5 active:scale-95"
          >
            <Blocks size={16} className="text-[#38D5FF]" />
            <span>{isAr ? 'دعيدر هب' : 'Daidar Hub'}</span>
          </Link>

          {/* Mobile Theme Quick Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="sm:hidden p-2.5 rounded-xl border border-[#d6e5f4] dark:border-[#1c3d68] text-[#071B33] dark:text-amber-300"
            aria-label="تبديل المظهر / Toggle theme"
          >
            <Sun size={18} className="hidden dark:block" />
            <Moon size={18} className="block dark:hidden" />
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="xl:hidden p-2.5 rounded-xl border border-[#d6e5f4] dark:border-[#1c3d68] text-[#071B33] dark:text-white hover:bg-[#F4F8FC] dark:hover:bg-[#102948] transition-colors cursor-pointer"
            aria-label={isMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="xl:hidden fixed inset-0 top-[78px] z-30"
          >
            <div
              className="absolute inset-0 bg-[#071B33]/50 backdrop-blur-sm"
              onClick={() => setIsMenuOpen(false)}
            />
            <motion.div
              initial={{ y: -12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -12, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="relative max-h-[calc(100dvh-78px)] overflow-y-auto bg-white dark:bg-[#071B33] border-b border-[#d6e5f4] dark:border-[#19355c] p-5 shadow-2xl space-y-4"
            >
              <div className="flex flex-col gap-1">
                {[
                  { href: `/${locale}`, label: t.nav.home },
                  { href: `/${locale}#about`, label: t.about.sectionLabel },
                  { href: `/${locale}#services`, label: t.nav.services },
                  { href: `/${locale}#hub-ecosystem`, label: isAr ? 'منتجاتنا ومنظومة دعيدر هب' : 'Products & Daidar Hub' },
                  { href: `/${locale}/portfolio`, label: t.nav.portfolio },
                  { href: `/${locale}/articles`, label: t.nav.articles },
                  { href: `/${locale}#testimonials`, label: isAr ? 'آراء العملاء' : 'Client Reviews', gleam: true },
                  { href: `/${locale}#solution-finder`, label: isAr ? 'ما الحل المناسب لمشروعك؟' : 'Solution Finder' },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsMenuOpen(false)}
                    className={clsx(
                      'px-4 py-3 rounded-xl text-[15px] font-bold transition-all flex items-center gap-2',
                      'gleam' in link && link.gleam
                        ? 'reviews-gleam-link font-black'
                        : isActive(link.href)
                          ? 'text-[#0099DC] dark:text-[#38D5FF] bg-[#e6f5fe] dark:bg-[#103C68]'
                          : 'text-[#071B33] dark:text-[#eef5fe] hover:bg-[#F4F8FC] dark:hover:bg-[#102948]'
                    )}
                  >
                    {'gleam' in link && link.gleam && (
                      <Star size={16} className="fill-amber-500 text-amber-500 dark:fill-amber-300 dark:text-amber-300 shrink-0" />
                    )}
                    <span>{link.label}</span>
                  </Link>
                ))}
              </div>

              <div className="grid gap-2.5 pt-2 border-t border-[#e4eef8] dark:border-[#183358]">
                <Link
                  href={`/${locale}/request`}
                  onClick={() => setIsMenuOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#0099DC] to-[#1ab3f5] px-5 py-3.5 text-sm font-extrabold text-white shadow-md"
                >
                  <Send size={15} />
                  {isAr ? 'اطلب مشروعك الآن' : 'Start Your Project'}
                </Link>
                <Link
                  href={`/${locale}/hub`}
                  onClick={() => setIsMenuOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#071B33] dark:bg-[#103C68] px-5 py-3.5 text-sm font-extrabold text-white"
                >
                  <Blocks size={17} className="text-[#38D5FF]" />
                  {isAr ? 'دعيدر هب' : 'Daidar Hub'}
                </Link>
                <Link
                  href={localePath}
                  onClick={() => setIsMenuOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#d6e5f4] dark:border-[#1c3d68] px-5 py-3 text-sm font-bold text-[#071B33] dark:text-white"
                >
                  <Globe size={15} />
                  {t.lang.switchTo}
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
