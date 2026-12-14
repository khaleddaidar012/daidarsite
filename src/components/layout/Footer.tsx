import Link from 'next/link'
import Image from 'next/image'
import { MessageCircle, Mail, Facebook, Instagram, ShieldCheck } from 'lucide-react'
import { getTranslations } from '@/locales'
import type { Locale } from '@/types'

interface FooterProps {
  locale: Locale
}

export function Footer({ locale }: FooterProps) {
  const t = getTranslations(locale)
  const isAr = locale === 'ar'
  const currentYear = new Date().getFullYear()

  const serviceLinks = isAr
    ? [
        { href: `/${locale}/request?service=website`, label: 'المواقع الإلكترونية' },
        { href: `/${locale}/request?service=ecommerce`, label: 'متجر إلكتروني مخصص' },
        { href: `/${locale}/request?service=system`, label: 'أنظمة ERP و CRM' },
        { href: `/${locale}/request?service=system`, label: 'أنظمة الحجوزات والمواعيد' },
        { href: `/${locale}/request?service=saas`, label: 'الحلول البرمجية المخصصة' },
      ]
    : [
        { href: `/${locale}/request?service=website`, label: 'Business Websites' },
        { href: `/${locale}/request?service=ecommerce`, label: 'Custom Online Stores' },
        { href: `/${locale}/request?service=system`, label: 'ERP & CRM Systems' },
        { href: `/${locale}/request?service=system`, label: 'Booking Systems' },
        { href: `/${locale}/request?service=saas`, label: 'Custom Software & SaaS' },
      ]

  const productLinks = isAr
    ? [
        { href: `/${locale}/hub`, label: 'منظومة دعيدر هب' },
        { href: `/${locale}/hub/stores`, label: 'منصة متجري السحابية' },
        { href: '/track', label: 'تتبع المشاريع' },
      ]
    : [
        { href: `/${locale}/hub`, label: 'Daidar Hub Ecosystem' },
        { href: `/${locale}/hub/stores`, label: 'Matjari Cloud Stores' },
        { href: '/track', label: 'Project Tracking' },
      ]

  const importantLinks = isAr
    ? [
        { href: `/${locale}`, label: t.nav.home },
        { href: `/${locale}#about`, label: 'من نحن' },
        { href: `/${locale}/portfolio`, label: t.nav.portfolio },
        { href: `/${locale}/articles`, label: t.nav.articles },
        { href: `/${locale}/tools`, label: 'الأدوات المجانية' },
        { href: `/${locale}#faq`, label: 'الأسئلة الشائعة' },
        { href: `/${locale}/request`, label: t.nav.requestService },
      ]
    : [
        { href: `/${locale}`, label: t.nav.home },
        { href: `/${locale}#about`, label: 'About Us' },
        { href: `/${locale}/portfolio`, label: t.nav.portfolio },
        { href: `/${locale}/articles`, label: t.nav.articles },
        { href: `/${locale}/tools`, label: 'Free Tools' },
        { href: `/${locale}#faq`, label: 'FAQ' },
        { href: `/${locale}/request`, label: t.nav.requestService },
      ]

  return (
    <footer className="bg-[#071B33] text-white border-t border-white/10">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <Link href={`/${locale}`} className="inline-flex items-center gap-3 group">
              <div className="relative w-11 h-11 flex-shrink-0 rounded-xl bg-white/10 border border-white/15 p-2 transition-transform duration-200 group-hover:scale-105">
                <Image
                  src="/logo-light.png"
                  alt={isAr ? 'شعار دعيدر للحلول البرمجية' : 'Daidar Solutions Logo'}
                  fill
                  sizes="44px"
                  className="object-contain p-1.5"
                />
              </div>
              <div>
                <span className="block font-black text-white text-base leading-tight">
                  {isAr ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions'}
                </span>
                <span className="block text-[11px] font-bold text-[#38D5FF] mt-0.5">
                  {isAr ? 'شركاء نجاح بإذن الله' : 'Partners in Success'}
                </span>
              </div>
            </Link>

            <p className="text-[#9ec0df] text-sm leading-relaxed max-w-sm">
              {t.footer.tagline}
            </p>

            {/* Social Media */}
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="https://www.facebook.com/daidarsoluations/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#9ec0df] hover:text-white hover:bg-[#1877F2] hover:border-[#1877F2] transition-all duration-200"
                aria-label="Facebook: daidarsoluations"
                title="Facebook"
              >
                <Facebook size={17} />
              </a>
              <a
                href="https://www.instagram.com/daidarsolutions"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#9ec0df] hover:text-white hover:bg-gradient-to-tr hover:from-[#f09433] hover:via-[#dc2743] hover:to-[#bc1888] hover:border-transparent transition-all duration-200"
                aria-label="Instagram: @daidarsolutions"
                title="Instagram"
              >
                <Instagram size={17} />
              </a>
              <a
                href="https://wa.me/201061532875"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#9ec0df] hover:text-white hover:bg-[#25D366] hover:border-[#25D366] transition-all duration-200"
                aria-label="WhatsApp"
                title="WhatsApp"
              >
                <MessageCircle size={17} />
              </a>
              <a
                href="mailto:khaledhesham012@gmail.com"
                className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#9ec0df] hover:text-white hover:bg-[#0099DC] hover:border-[#0099DC] transition-all duration-200"
                aria-label="Email"
                title="Email"
              >
                <Mail size={17} />
              </a>
            </div>
          </div>

          {/* Services Column */}
          <div className="lg:col-span-2">
            <h3 className="font-black text-white text-sm mb-4">
              {isAr ? 'الخدمات' : 'Services'}
            </h3>
            <ul className="space-y-2.5">
              {serviceLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-[#9ec0df] hover:text-[#38D5FF] transition-colors duration-200 text-sm"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Products Column */}
          <div className="lg:col-span-2">
            <h3 className="font-black text-white text-sm mb-4">
              {isAr ? 'منتجاتنا' : 'Products'}
            </h3>
            <ul className="space-y-2.5">
              {productLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[#9ec0df] hover:text-[#38D5FF] transition-colors duration-200 text-sm"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Important Links Column */}
          <div className="lg:col-span-2">
            <h3 className="font-black text-white text-sm mb-4">
              {isAr ? 'روابط مهمة' : 'Quick Links'}
            </h3>
            <ul className="space-y-2.5">
              {importantLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[#9ec0df] hover:text-[#38D5FF] transition-colors duration-200 text-sm"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Column */}
          <div className="lg:col-span-2">
            <h3 className="font-black text-white text-sm mb-4">{t.footer.contact.title}</h3>
            <div className="space-y-3">
              <a
                href="https://wa.me/201061532875"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 text-[#9ec0df] hover:text-[#38D5FF] transition-colors text-sm"
              >
                <MessageCircle size={15} className="text-[#25D366] flex-shrink-0" />
                <span dir="ltr">+20 106 153 2875</span>
              </a>
              <a
                href="mailto:khaledhesham012@gmail.com"
                className="flex items-center gap-2.5 text-[#9ec0df] hover:text-[#38D5FF] transition-colors text-sm break-all"
              >
                <Mail size={15} className="text-[#38D5FF] flex-shrink-0" />
                <span>khaledhesham012@gmail.com</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10 bg-[#051427]">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#7ea1c4]">
          <p>
            © {currentYear} {t.footer.company}. {t.footer.rights}.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-[#8eb2d6]">
              <ShieldCheck size={14} className="text-[#38D5FF]" />
              {isAr
                ? 'خصوصية بيانات عملائنا محمية وفق شروط الخدمة'
                : 'Client data privacy & transparent service terms'}
            </span>
            <Link
              href={`/${locale}#faq`}
              className="hover:text-[#38D5FF] transition-colors font-bold"
            >
              {isAr ? 'السياسات والملكية' : 'Policies & Ownership'}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
