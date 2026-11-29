'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { Menu, X, Globe, Sun, Moon, Blocks, Send } from 'lucide-react'
import { getTranslations } from '@/locales'
import { useTheme } from '@/components/providers/ThemeProvider'
import type { Locale } from '@/types'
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

  const otherLocale: Locale = locale === 'ar' ? 'en' : 'ar'
  const localePath = pathname.replace(`/${locale}`, `/${otherLocale}`)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isMenuOpen])

  const navLinks = [
    { href: `/${locale}`, label: t.nav.home },
    { href: `/${locale}#about`, label: t.about.sectionLabel },
    { href: `/${locale}#services`, label: t.nav.services },
    { href: `/${locale}#hub-ecosystem`, label: locale === 'ar' ? 'منتجاتنا' : 'Products' },
    { href: `/${locale}/portfolio`, label: t.nav.portfolio },
    { href: `/${locale}/articles`, label: t.nav.articles },
  ]

  const isActive = (href: string) => {
    if (href.includes('#')) return false
    if (href === `/${locale}`) return pathname === href
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <header
      className={clsx(
        'fixed top-0 inset-x-0 z-40 transition-all duration-300 backdrop-blur-xl',
        scrolled
          ? 'bg-white/95 dark:bg-[#071324]/95 border-b border-[#d5e2f0] dark:border-[#1a3052] shadow-[0_10px_30px_rgba(6,24,52,0.09)]'
          : 'bg-white/92 dark:bg-[#071324]/90 border-b border-[#e6eff8] dark:border-[#142642]'
      )}
      style={{
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
      }}
    >
      <nav
        className="container mx-auto px-4 sm:px-6 lg:px-8 h-[74px] flex items-center justify-between gap-3"
        aria-label="Main navigation"
      >
        {/* Real Daidar Brand Logo + Name */}
        <Link
          href={`/${locale}`}
          className="flex items-center gap-3 focus-visible:ring-2 focus-visible:ring-[#38bdf8] rounded-xl group shrink-0"
          aria-label="دعيدر للحلول البرمجية - الصفحة الرئيسية"
        >
          <div className="relative w-10 h-10 rounded-xl bg-[#f1f7fd] dark:bg-[#0f223e] border border-[#d8e6f5] dark:border-[#1e375b] p-1.5 flex-shrink-0 transition-transform duration-200 group-hover:scale-105 shadow-sm">
            <Image
              src="/logo.png"
              alt="شعار دعيدر للحلول البرمجية"
              fill
              sizes="40px"
              className="object-contain p-1 dark:hidden"
              priority
            />
            <Image
              src="/logo-light.png"
              alt="شعار دعيدر للحلول البرمجية"
              fill
              sizes="40px"
              className="object-contain p-1 hidden dark:block"
              priority
            />
          </div>
          <div className="hidden sm:block leading-tight">
            <span className="block font-extrabold text-[#0b1f3a] dark:text-[#eef5fd] text-sm">
              {locale === 'ar' ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions'}
            </span>
            <span className="block text-[11px] font-bold text-[#0284c7] dark:text-[#38bdf8] mt-0.5">
              {locale === 'ar' ? 'Daidar Solutions' : 'Partners in Success'}
            </span>
          </div>
        </Link>

        {/* Center Clean Nav Links */}
        <div className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => {
            const active = isActive(link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                className={clsx(
                  'px-3.5 py-2 rounded-xl text-[13px] font-bold transition-all duration-200 whitespace-nowrap',
                  active
                    ? 'bg-[#e8f4fe] dark:bg-[#132948] text-[#0284c7] dark:text-[#38bdf8] border border-[#cbe6fc] dark:border-[#214270]'
                    : 'text-[#314866] dark:text-[#a8c2de] hover:text-[#0284c7] dark:hover:text-[#38bdf8] hover:bg-[#f2f8fe] dark:hover:bg-[#11233e]'
                )}
              >
                {link.label}
              </Link>
            )
          })}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Theme + Language Capsule */}
          <div className="hidden sm:flex items-center rounded-full border border-[#dce7f3] dark:border-[#1e3557] bg-[#f7fafd] dark:bg-[#0e1d34] px-1 py-0.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-full text-[#0f2744] dark:text-amber-300 hover:bg-white dark:hover:bg-[#172b4a] transition-colors cursor-pointer"
              aria-label="تبديل المظهر / Toggle theme"
              id="theme-toggle-btn"
            >
              <Sun size={15} className="hidden dark:block" />
              <Moon size={15} className="block dark:hidden" />
            </button>
            <span className="h-4 w-px bg-[#dce7f3] dark:bg-[#1e3557]" aria-hidden="true" />
            <Link
              href={localePath}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-bold text-[#3d5470] dark:text-[#a6c0dc] hover:text-[#0284c7] dark:hover:text-[#38bdf8] transition-colors"
              aria-label={`Switch to ${otherLocale === 'ar' ? 'Arabic' : 'English'}`}
            >
              <Globe size={13} />
              <span>{t.lang.switchTo}</span>
            </Link>
          </div>

          {/* Primary Request Project CTA */}
          <Link
            href={`/${locale}/request`}
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#0284c7] to-[#0ea5e9] hover:from-[#0369a1] hover:to-[#0284c7] px-4 py-2.5 text-xs font-extrabold text-white shadow-[0_6px_18px_rgba(2,132,199,0.28)] transition-all active:scale-95"
            id="nav-request-btn"
          >
            <Send size={13} />
            <span>{locale === 'ar' ? 'اطلب مشروعك' : 'Start Project'}</span>
          </Link>

          {/* Daidar Hub Deep Navy Button */}
          <Link
            href={`/${locale}/hub`}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#071c38] hover:bg-[#0d2b54] dark:bg-[#15355e] dark:hover:bg-[#1d467a] border border-[#1a3a66] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition-all active:scale-95"
          >
            <Blocks size={15} className="text-[#38bdf8]" />
            <span>{locale === 'ar' ? 'دعيدر هب' : 'Daidar Hub'}</span>
          </Link>

          {/* Mobile Theme Quick Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className="sm:hidden p-2 rounded-xl border border-[#dce7f3] dark:border-[#1e3557] text-[#0f2744] dark:text-amber-300"
            aria-label="تبديل المظهر / Toggle theme"
          >
            <Sun size={17} className="hidden dark:block" />
            <Moon size={17} className="block dark:hidden" />
          </button>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="lg:hidden p-2 rounded-xl border border-[#dce7f3] dark:border-[#1e3557] text-[#0f2744] dark:text-[#e8f0fb] hover:bg-[#f1f5f9] dark:hover:bg-[#1a2d48] transition-colors cursor-pointer"
            aria-label={isMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <div
        className={clsx(
          'lg:hidden fixed inset-0 top-[74px] z-30 transition-all duration-300',
          isMenuOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
        )}
      >
        <div
          className="absolute inset-0 bg-[#051428]/40 backdrop-blur-sm"
          onClick={() => setIsMenuOpen(false)}
        />
        <div
          className={clsx(
            'relative bg-white dark:bg-[#091629] border-b border-[#e2e8f0] dark:border-[#1e3456] p-5 transition-transform duration-300 shadow-2xl',
            isMenuOpen ? 'translate-y-0' : '-translate-y-2'
          )}
        >
          <div className="flex flex-col gap-1 mb-5">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsMenuOpen(false)}
                className={clsx(
                  'px-4 py-3 rounded-xl text-sm font-bold transition-all duration-200',
                  isActive(link.href)
                    ? 'text-[#0284c7] dark:text-[#38bdf8] bg-[#e8f4fe] dark:bg-[#132948]'
                    : 'text-[#0f2744] dark:text-[#e8f0fb] hover:text-[#0284c7] hover:bg-[#f8fafc] dark:hover:bg-[#132542]'
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="flex flex-col gap-2.5">
            <Link
              href={`/${locale}/request`}
              onClick={() => setIsMenuOpen(false)}
              className="btn-primary text-center font-bold inline-flex items-center justify-center gap-2"
            >
              <Send size={15} />
              {locale === 'ar' ? 'اطلب مشروعك' : 'Start Project'}
            </Link>
            <Link
              href={`/${locale}/hub`}
              onClick={() => setIsMenuOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#071c38] px-5 py-3 text-sm font-bold text-white"
            >
              <Blocks size={17} className="text-[#38bdf8]" />
              {locale === 'ar' ? 'دعيدر هب' : 'Daidar Hub'}
            </Link>
            <Link
              href={localePath}
              onClick={() => setIsMenuOpen(false)}
              className="btn-secondary text-center"
            >
              <Globe size={15} />
              {t.lang.switchTo}
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}
