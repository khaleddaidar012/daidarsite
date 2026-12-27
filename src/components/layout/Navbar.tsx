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
        { icon: Globe, title: 'المواقع الإلكترونية', desc: 'مواقع سريعة ومتجاوبة للشركات', href: withUtm(`/${locale}/services/websites`) },
        { icon: ShoppingCart, title: 'المتاجر الإلكترونية', desc: 'متجري الجاهز أو برمجة متجر مخصص', href: withUtm(`/${locale}/services/ecommerce-stores`) },
        { icon: Layers, title: 'أنظمة ERP و CRM', desc: 'إدارة المبيعات والمخزون والحسابات', href: withUtm(`/${locale}/services/erp-crm-systems`) },
        { icon: CalendarCheck, title: 'أنظمة الحجوزات', desc: 'تنظيم المواعيد والرحلات والمدفوعات', href: withUtm(`/${locale}/services/booking-systems`) },
        { icon: Code2, title: 'الحلول المخصصة و SaaS', desc: 'برمجة مصممة خصيصًا لنشاطك', href: withUtm(`/${locale}/request?service=saas`) },
        { icon: Blocks, title: 'حلول القطاعات والأنشطة', desc: 'الأثاث، الملابس، الشحن، العيادات، المقاولات والجملة', href: `/${locale}/industries` },
        { icon: Sparkles, title: 'كل خدماتنا', desc: 'استعراض كامل خدمات دعيدر', href: `/${locale}/services` },
      ]
    : [
        { icon: Globe, title: 'Websites', desc: 'Fast, responsive company sites', href: withUtm(`/${locale}/services/websites`) },
        { icon: ShoppingCart, title: 'Online Stores', desc: 'Ready-made Matjari or custom build', href: withUtm(`/${locale}/services/ecommerce-stores`) },
        { icon: Layers, title: 'ERP & CRM Systems', desc: 'Sales, inventory & finance control', href: withUtm(`/${locale}/services/erp-crm-systems`) },
        { icon: CalendarCheck, title: 'Booking Systems', desc: 'Appointments & reservations', href: withUtm(`/${locale}/services/booking-systems`) },
        { icon: Code2, title: 'Custom & SaaS', desc: 'Tailored cloud applications', href: withUtm(`/${locale}/request?service=saas`) },
        { icon: Blocks, title: 'Industry Solutions', desc: 'Furniture, fashion, logistics, clinics, ERP & B2B', href: `/${locale}/industries` },
        { icon: Sparkles, title: 'All Services', desc: 'Browse all Daidar services', href: `/${locale}/services` },
      ]

  const productDropdownItems = isAr
    ? [
        { icon: Blocks, title: 'منظومة دعيدر هب', desc: 'البوابة الموحدة لحسابك واشتراكاتك', badge: 'متاح الآن', href: withUtm(`/${locale}/hub`) },
        { icon: Store, title: 'منصة متجري', desc: 'ابدأ متجرك فورًا — من ٢٠٠ ج/شهر', badge: 'متاح الآن', href: withUtm(`/${locale}/hub/stores`) },
        { icon: ShieldCheck, title: 'تتبع المشاريع', desc: 'متابعة مراحل تنفيذ مشروعك مباشرة', badge: 'متاح الآن', href: '/track' },
        { icon: Sparkles, title: 'الأدوات المجانية (20 أداة)', desc: 'حاسبات أرباح وتكلفة ومولدات ونماذج Excel', badge: 'مجاني', href: `/${locale}/tools` },
        { icon: Layers, title: 'كل منتجات دعيدر (Hub · متجري · Flow)', desc: 'الحالة الفعلية وورقة حقائق كل منتج', badge: 'دليل', href: `/${locale}/products` },
        { icon: Star, title: 'الأسعار والباقات (مصر · EGP)', desc: 'الأسعار الرسمية المعتمدة بالجنيه المصري', badge: 'أسعار', href: `/${locale}/pricing` },
      ]
    : [
        { icon: Blocks, title: 'Daidar Hub', desc: 'Unified portal for accounts & billing', badge: 'Live', href: withUtm(`/${locale}/hub`) },
        { icon: Store, title: 'Matjari Stores', desc: 'Start your store from 200 EGP/mo', badge: 'Live', href: withUtm(`/${locale}/hub/stores`) },
        { icon: ShieldCheck, title: 'Project Tracking', desc: 'Live client milestone portal', badge: 'Live', href: '/track' },
        { icon: Sparkles, title: 'Free Tools (20 Tools)', desc: 'Profit & cost calculators, generators & Excel', badge: 'Free', href: `/${locale}/tools` },
        { icon: Layers, title: 'All Products (Hub · Matjari · Flow)', desc: 'Honest status & factsheets for each product', badge: 'Guide', href: `/${locale}/products` },
        { icon: Star, title: 'Pricing (Egypt · EGP)', desc: 'Official EGP plans & scoped quotes', badge: 'EGP', href: `/${locale}/pricing` },
      ]

  const [viewingReviews,setViewingReviews]=useState(false)
  useEffect(()=>{
    setViewingReviews(false)
    if(pathname!==`/${locale}` || !('IntersectionObserver' in window))return
    const target=document.getElementById('testimonials')
    if(!target)return
    const observer=new IntersectionObserver(([entry])=>setViewingReviews(entry.isIntersecting),{rootMargin:'-20% 0px -45% 0px'})
    observer.observe(target)
    return ()=>observer.disconnect()
  },[pathname,locale])
  const isActive = (href: string) => {
    if(href.endsWith('#testimonials'))return viewingReviews
    if (href.includes('#')) return false
    if (href === `/${locale}`) return pathname === href && !viewingReviews
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <header
      ref={navRef}
      className={clsx(
        'fixed top-0 inset-x-0 z-40 transition-all duration-200',
        scrolled
          ? 'bg-[#fffefdfa] dark:bg-[#081525]/95 backdrop-blur-xl border-b border-[#dfe7ed] dark:border-[#1c334d] shadow-[0_8px_24px_rgba(8,21,37,0.06)]'
          : 'bg-[#fffefdfa] dark:bg-[#081525]/95 backdrop-blur-lg border-b border-[#e7edf2] dark:border-[#162a40]'
      )}
      style={{
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
      }}
    >
      <nav
        className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 h-[82px] flex items-center justify-between gap-4"
        aria-label="Main navigation"
      >
        {/* Brand Identity (Real Daidar Logo) */}
        <Link
          href={`/${locale}`}
          className="flex items-center gap-3 focus-visible:ring-2 focus-visible:ring-[#08bde1] rounded-lg group shrink-0"
          aria-label="دعيدر للحلول البرمجية - الصفحة الرئيسية"
        >
          <div className="relative w-10 h-10 rounded-lg flex-shrink-0 transition-transform duration-200 group-hover:scale-105">
            <Image
              src="/logo.png"
              alt="شعار دعيدر للحلول البرمجية"
              fill
              sizes="40px"
              className="object-contain dark:hidden"
              priority
            />
            <Image
              src="/logo-light.png"
              alt="شعار دعيدر للحلول البرمجية"
              fill
              sizes="40px"
              className="object-contain hidden dark:block"
              priority
            />
          </div>
          <div className="hidden sm:block leading-tight">
            <span className="block font-extrabold text-[#11263c] dark:text-white text-[14px] tracking-tight">
              {isAr ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions'}
            </span>
            <span className="block text-[9.5px] font-semibold uppercase tracking-[1.8px] text-[#64768a] dark:text-[#89a5bc] mt-0.5">
              {isAr ? 'DAIDAR SOLUTIONS' : 'PARTNERS IN SUCCESS'}
            </span>
          </div>
        </Link>

        {/* Desktop Links (Architectural Editorial Nav) */}
        <div className="hidden xl:flex items-center gap-4 2xl:gap-6">
          <Link
            href={`/${locale}`}
            aria-current={isActive(`/${locale}`) ? 'page' : undefined}
            className={clsx(
              'relative py-2.5 text-[13px] font-semibold transition-colors whitespace-nowrap',
              isActive(`/${locale}`)
                ? 'text-[#081525] dark:text-white font-extrabold after:content-[""] after:absolute after:bottom-[-22px] after:inset-x-1/4 after:h-[3px] after:rounded-full after:bg-[#08bde1]'
                : 'text-[#11263c] dark:text-[#c7ddf5] hover:text-[#0088c2] dark:hover:text-[#5bdcf1]'
            )}
          >
            {t.nav.home}
          </Link>

          {/* Services Dropdown */}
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
                'inline-flex items-center gap-1 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap',
                openDropdown === 'services' || isActive(`/${locale}/services`)
                  ? 'text-[#0088c2] dark:text-[#5bdcf1] font-extrabold'
                  : 'text-[#11263c] dark:text-[#c7ddf5] hover:text-[#0088c2] dark:hover:text-[#5bdcf1]'
              )}
            >
              <span>{t.nav.services}</span>
              <ChevronDown
                size={14}
                className={clsx('transition-transform duration-200', openDropdown === 'services' && 'rotate-180')}
              />
            </button>

            <AnimatePresence>
              {openDropdown === 'services' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.16 }}
                  className="absolute top-full start-0 pt-3 w-[520px] z-50"
                >
                  <div className="rounded-[18px] bg-white dark:bg-[#0c1d31] border border-[#dfe7ed] dark:border-[#1c334d] shadow-[0_22px_50px_rgba(8,21,37,0.14)] p-3 grid grid-cols-2 gap-1.5">
                    {serviceDropdownItems.map(({ icon: Icon, title, desc, href }) => (
                      <Link
                        key={title}
                        href={href}
                        onClick={() => setOpenDropdown(null)}
                        className="group flex items-start gap-3 rounded-xl p-3 hover:bg-[#edf8fc] dark:hover:bg-[#132b45] transition-colors"
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[#ecf7fb] dark:bg-[#103d50] text-[#0b96b7] dark:text-[#46d6eb]">
                          <Icon size={17} />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-extrabold text-[#11263c] dark:text-white group-hover:text-[#0088c2] dark:group-hover:text-[#5bdcf1] transition-colors">
                            {title}
                          </div>
                          <div className="text-[11px] text-[#64768a] dark:text-[#96b0c7] leading-snug mt-0.5">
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

          {/* Products Dropdown */}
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
                'inline-flex items-center gap-1 py-2.5 text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap',
                openDropdown === 'products' || isActive(`/${locale}/hub`)
                  ? 'text-[#0088c2] dark:text-[#5bdcf1] font-extrabold'
                  : 'text-[#11263c] dark:text-[#c7ddf5] hover:text-[#0088c2] dark:hover:text-[#5bdcf1]'
              )}
            >
              <span>{isAr ? 'منتجاتنا' : 'Products'}</span>
              <ChevronDown
                size={14}
                className={clsx('transition-transform duration-200', openDropdown === 'products' && 'rotate-180')}
              />
            </button>

            <AnimatePresence>
              {openDropdown === 'products' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.16 }}
                  className="absolute top-full start-0 pt-3 w-[360px] z-50"
                >
                  <div className="rounded-[18px] bg-white dark:bg-[#0c1d31] border border-[#dfe7ed] dark:border-[#1c334d] shadow-[0_22px_50px_rgba(8,21,37,0.14)] p-3 space-y-1">
                    {productDropdownItems.map(({ icon: Icon, title, desc, badge, href }) => (
                      <Link
                        key={title}
                        href={href}
                        onClick={() => setOpenDropdown(null)}
                        className="group flex items-start gap-3 rounded-xl p-3 hover:bg-[#edf8fc] dark:hover:bg-[#132b45] transition-colors"
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[#081525] text-[#08bde1]">
                          <Icon size={16} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-extrabold text-[#11263c] dark:text-white group-hover:text-[#0088c2] dark:group-hover:text-[#5bdcf1]">
                              {title}
                            </span>
                            <span className="rounded-md bg-[#edf8fc] dark:bg-[#103d50] text-[#08708c] dark:text-[#5bdcf1] px-2 py-0.5 text-[10px] font-bold">
                              {badge}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#64768a] dark:text-[#96b0c7] leading-snug mt-0.5">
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
            aria-current={isActive(`/${locale}/portfolio`) ? 'page' : undefined}
            className={clsx(
              'relative py-2.5 text-[13px] font-semibold transition-colors whitespace-nowrap',
              isActive(`/${locale}/portfolio`)
                ? 'text-[#081525] dark:text-white font-extrabold after:content-[""] after:absolute after:bottom-[-22px] after:inset-x-1/4 after:h-[3px] after:rounded-full after:bg-[#08bde1]'
                : 'text-[#11263c] dark:text-[#c7ddf5] hover:text-[#0088c2] dark:hover:text-[#5bdcf1]'
            )}
          >
            {t.nav.portfolio}
          </Link>

          <Link
            href={`/${locale}/tools`}
            aria-current={isActive(`/${locale}/tools`) ? 'page' : undefined}
            className={clsx(
              'relative py-2.5 text-[13px] font-semibold transition-colors whitespace-nowrap',
              isActive(`/${locale}/tools`)
                ? 'text-[#081525] dark:text-white font-extrabold after:content-[""] after:absolute after:bottom-[-22px] after:inset-x-1/4 after:h-[3px] after:rounded-full after:bg-[#08bde1]'
                : 'text-[#11263c] dark:text-[#c7ddf5] hover:text-[#0088c2] dark:hover:text-[#5bdcf1]'
            )}
          >
            {isAr ? 'أدوات مجانية' : 'Free Tools'}
          </Link>

          <Link
            href={`/${locale}/articles`}
            aria-current={isActive(`/${locale}/articles`) ? 'page' : undefined}
            className={clsx(
              'relative py-2.5 text-[13px] font-semibold transition-colors whitespace-nowrap',
              isActive(`/${locale}/articles`)
                ? 'text-[#081525] dark:text-white font-extrabold after:content-[""] after:absolute after:bottom-[-22px] after:inset-x-1/4 after:h-[3px] after:rounded-full after:bg-[#08bde1]'
                : 'text-[#11263c] dark:text-[#c7ddf5] hover:text-[#0088c2] dark:hover:text-[#5bdcf1]'
            )}
          >
            {t.nav.articles}
          </Link>

          <Link
            href={`/${locale}#testimonials`}
            aria-current={isActive(`/${locale}#testimonials`) ? 'location' : undefined}
            className={clsx(
              'relative py-2.5 text-[13px] font-semibold transition-colors whitespace-nowrap',
              isActive(`/${locale}#testimonials`)
                ? 'text-[#081525] dark:text-white font-extrabold after:content-[""] after:absolute after:bottom-[-22px] after:inset-x-1/4 after:h-[3px] after:rounded-full after:bg-[#08bde1]'
                : 'text-[#11263c] dark:text-[#c7ddf5] hover:text-[#0088c2] dark:hover:text-[#5bdcf1]'
            )}
          >
            {isAr ? 'آراء العملاء' : 'Client Reviews'}
          </Link>

          <Link
            href={`/${locale}#about`}
            className="py-2.5 text-[13px] font-semibold text-[#11263c] dark:text-[#c7ddf5] hover:text-[#0088c2] dark:hover:text-[#5bdcf1] transition-colors whitespace-nowrap"
          >
            {t.about.sectionLabel}
          </Link>
        </div>

        {/* Right/Left Utility & Action Buttons */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Theme + Language */}
          <div className="hidden sm:flex items-center gap-1">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-[9px] text-[#11263c] dark:text-amber-300 hover:bg-[#f6f8fa] dark:hover:bg-[#132b45] transition-colors cursor-pointer"
              aria-label="تبديل المظهر / Toggle theme"
              id="theme-toggle-btn"
            >
              <Sun size={16} className="hidden dark:block" />
              <Moon size={16} className="block dark:hidden" />
            </button>
            <Link
              href={localePath}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-[9px] text-[12px] font-semibold text-[#11263c] dark:text-[#c7ddf5] hover:text-[#0088c2] dark:hover:text-[#5bdcf1] transition-colors"
              aria-label={`Switch to ${otherLocale === 'ar' ? 'Arabic' : 'English'}`}
            >
              <Globe size={15} />
              <span>{t.lang.switchTo}</span>
            </Link>
          </div>

          {/* Daidar Hub Portal Button */}
          <Link
            href={`/${locale}/hub`}
            className="hidden sm:inline-flex items-center gap-2 rounded-[9px] border border-[#dfe7ed] dark:border-[#24405c] bg-white dark:bg-[#0f2238] hover:border-[#08bde1] px-4 h-[42px] text-[12px] font-extrabold text-[#081525] dark:text-white transition-all hover:-translate-y-0.5"
          >
            <Blocks size={15} className="text-[#0088c2] dark:text-[#08bde1]" />
            <span>{isAr ? 'دعيدر هب' : 'Daidar Hub'}</span>
          </Link>

          {/* Request Project Button (Primary Architectural Cyan/Navy) */}
          <Link
            href={`/${locale}/request`}
            id="nav-request-btn"
            className="hidden md:inline-flex items-center gap-2 rounded-[9px] bg-[#081525] hover:bg-[#11263c] dark:bg-[#08bde1] dark:hover:bg-[#5adaee] px-4 h-[42px] text-[12px] font-extrabold text-white dark:text-[#081525] transition-all hover:-translate-y-0.5"
          >
            <Send size={14} />
            <span>{isAr ? 'اطلب مشروعك' : 'Start Project'}</span>
          </Link>

          {/* Mobile Theme Quick Toggle (44x44 WCAG touch target) */}
          <button
            type="button"
            onClick={toggleTheme}
            className="sm:hidden min-h-[44px] min-w-[44px] grid place-items-center rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] text-[#11263c] dark:text-amber-300"
            aria-label="تبديل المظهر / Toggle theme"
          >
            <Sun size={18} className="hidden dark:block" />
            <Moon size={18} className="block dark:hidden" />
          </button>

          {/* Mobile Menu Toggle (44x44 WCAG touch target) */}
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="xl:hidden min-h-[44px] min-w-[44px] grid place-items-center rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] text-[#11263c] dark:text-white hover:bg-[#f6f8fa] dark:hover:bg-[#132b45] transition-colors cursor-pointer"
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
            className="xl:hidden fixed inset-0 top-[82px] z-30"
          >
            <div
              className="absolute inset-0 bg-[#081525]/50 backdrop-blur-sm"
              onClick={() => setIsMenuOpen(false)}
            />
            <motion.div
              initial={{ y: -10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -10, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="relative max-h-[calc(100dvh-82px)] overflow-y-auto bg-white dark:bg-[#081525] border-b border-[#dfe7ed] dark:border-[#1c334d] p-5 shadow-2xl space-y-4"
            >
              <div className="flex flex-col gap-1">
                {[
                  { href: `/${locale}`, label: t.nav.home },
                  { href: `/${locale}/services`, label: t.nav.services },
                  { href: `/${locale}#hub-ecosystem`, label: isAr ? 'منتجاتنا ومنظومة دعيدر هب' : 'Products & Daidar Hub' },
                  { href: `/${locale}/portfolio`, label: t.nav.portfolio },
                  { href: `/${locale}/tools`, label: isAr ? 'الأدوات المجانية (20 أداة)' : 'Free Tools (20)' },
                  { href: `/${locale}/articles`, label: t.nav.articles },
                  { href: `/${locale}#testimonials`, label: isAr ? 'آراء العملاء' : 'Client Reviews' },
                  { href: `/${locale}#about`, label: t.about.sectionLabel },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsMenuOpen(false)}
                    className={clsx(
                      'px-4 py-3 rounded-[9px] text-[14px] font-bold transition-colors',
                      isActive(link.href)
                        ? 'text-[#0088c2] dark:text-[#5bdcf1] bg-[#edf8fc] dark:bg-[#102b44]'
                        : 'text-[#11263c] dark:text-[#eef5fe] hover:bg-[#f6f8fa] dark:hover:bg-[#11263c]'
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>

              <div className="grid gap-2.5 pt-3 border-t border-[#dfe7ed] dark:border-[#1c334d]">
                <Link
                  href={`/${locale}/request`}
                  onClick={() => setIsMenuOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-[9px] bg-[#08bde1] hover:bg-[#5adaee] px-5 py-3 text-sm font-extrabold text-[#081525]"
                >
                  <Send size={15} />
                  {isAr ? 'اطلب مشروعك الآن' : 'Start Your Project'}
                </Link>
                <Link
                  href={`/${locale}/hub`}
                  onClick={() => setIsMenuOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-[9px] bg-[#081525] dark:bg-[#132b45] px-5 py-3 text-sm font-extrabold text-white"
                >
                  <Blocks size={16} className="text-[#08bde1]" />
                  {isAr ? 'دعيدر هب' : 'Daidar Hub'}
                </Link>
                <Link
                  href={localePath}
                  onClick={() => setIsMenuOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] px-5 py-2.5 text-sm font-bold text-[#11263c] dark:text-white"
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
