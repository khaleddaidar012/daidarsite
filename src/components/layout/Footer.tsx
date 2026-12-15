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
        { href: `/${locale}/services/websites`, label: 'المواقع الإلكترونية' },
        { href: `/${locale}/services/ecommerce-stores`, label: 'المتاجر الإلكترونية' },
        { href: `/${locale}/services/erp-crm-systems`, label: 'أنظمة ERP و CRM' },
        { href: `/${locale}/services/booking-systems`, label: 'أنظمة الحجوزات والمواعيد' },
        { href: `/${locale}/industries`, label: 'حلول القطاعات والأنشطة' },
        { href: `/${locale}/local/damietta`, label: 'برمجة ومواقع في دمياط' },
        { href: `/${locale}/services`, label: 'كل خدماتنا' },
      ]
    : [
        { href: `/${locale}/services/websites`, label: 'Business Websites' },
        { href: `/${locale}/services/ecommerce-stores`, label: 'Online Stores' },
        { href: `/${locale}/services/erp-crm-systems`, label: 'ERP & CRM Systems' },
        { href: `/${locale}/services/booking-systems`, label: 'Booking Systems' },
        { href: `/${locale}/industries`, label: 'Industry Solutions' },
        { href: `/${locale}/local/damietta`, label: 'Damietta & Egypt Local' },
        { href: `/${locale}/services`, label: 'All Services' },
      ]

  const productLinks = isAr
    ? [
        { href: `/${locale}/products`, label: 'كل منتجات دعيدر' },
        { href: `/${locale}/products/daidar-hub`, label: 'دعيدر هب (Daidar Hub)' },
        { href: `/${locale}/products/matjari`, label: 'منصة متجري (Matjari)' },
        { href: `/${locale}/products/daidar-flow`, label: 'دعيدر فلو (Daidar Flow)' },
        { href: `/${locale}/hub/stores`, label: 'ابدأ متجرك الآن' },
        { href: '/track', label: 'تتبع المشاريع' },
      ]
    : [
        { href: `/${locale}/products`, label: 'All Daidar Products' },
        { href: `/${locale}/products/daidar-hub`, label: 'Daidar Hub' },
        { href: `/${locale}/products/matjari`, label: 'Matjari Cloud Stores' },
        { href: `/${locale}/products/daidar-flow`, label: 'Daidar Flow' },
        { href: `/${locale}/hub/stores`, label: 'Launch a Store' },
        { href: '/track', label: 'Project Tracking' },
      ]

  const importantLinks = isAr
    ? [
        { href: `/${locale}`, label: t.nav.home },
        { href: `/${locale}#about`, label: 'من نحن' },
        { href: `/${locale}/portfolio`, label: t.nav.portfolio },
        { href: `/${locale}/pricing`, label: 'الأسعار والباقات' },
        { href: `/${locale}/articles`, label: t.nav.articles },
        { href: `/${locale}/tools`, label: 'الأدوات المجانية' },
        { href: `/${locale}#faq`, label: 'الأسئلة الشائعة' },
        { href: `/${locale}/request`, label: t.nav.requestService },
      ]
    : [
        { href: `/${locale}`, label: t.nav.home },
        { href: `/${locale}#about`, label: 'About Us' },
        { href: `/${locale}/portfolio`, label: t.nav.portfolio },
        { href: `/${locale}/pricing`, label: 'Pricing (EGP)' },
        { href: `/${locale}/articles`, label: t.nav.articles },
        { href: `/${locale}/tools`, label: 'Free Tools' },
        { href: `/${locale}#faq`, label: 'FAQ' },
        { href: `/${locale}/request`, label: t.nav.requestService },
      ]

  return (
    <footer className="bg-[#f4f7f9] dark:bg-[#071424] text-[#11263c] dark:text-white border-t border-[#e7edf1] dark:border-[#1c334d]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <Link href={`/${locale}`} className="inline-flex items-center gap-3 group">
              <div className="relative w-10 h-10 flex-shrink-0 transition-transform duration-200 group-hover:scale-105">
                <Image
                  src="/logo.png"
                  alt={isAr ? 'شعار دعيدر للحلول البرمجية' : 'Daidar Solutions Logo'}
                  fill
                  sizes="40px"
                  className="object-contain dark:hidden"
                />
                <Image
                  src="/logo-light.png"
                  alt={isAr ? 'شعار دعيدر للحلول البرمجية' : 'Daidar Solutions Logo'}
                  fill
                  sizes="40px"
                  className="object-contain hidden dark:block"
                />
              </div>
              <div>
                <span className="block font-extrabold text-[#11263c] dark:text-white text-[15px] leading-tight">
                  {isAr ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions'}
                </span>
                <span className="block text-[9.5px] font-semibold uppercase tracking-[1.8px] text-[#64768a] dark:text-[#89a5bc] mt-0.5">
                  {isAr ? 'DAIDAR SOLUTIONS' : 'PARTNERS IN SUCCESS'}
                </span>
              </div>
            </Link>

            <p className="text-[#64768a] dark:text-[#96b0c7] text-[13px] leading-[1.95] max-w-xs">
              {t.footer.tagline}
            </p>

            {/* Social Media (44x44 WCAG touch targets) */}
            <div className="flex items-center gap-2 pt-1">
              <a
                href="https://www.facebook.com/daidarsoluations/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-11 h-11 rounded-[9px] bg-white dark:bg-[#0e2138] border border-[#dfe7ed] dark:border-[#1c334d] flex items-center justify-center text-[#64768a] dark:text-[#96b0c7] hover:text-white hover:bg-[#081525] hover:border-[#081525] transition-colors"
                aria-label="Facebook: daidarsoluations"
                title="Facebook"
              >
                <Facebook size={17} />
              </a>
              <a
                href="https://www.instagram.com/daidarsolutions"
                target="_blank"
                rel="noopener noreferrer"
                className="w-11 h-11 rounded-[9px] bg-white dark:bg-[#0e2138] border border-[#dfe7ed] dark:border-[#1c334d] flex items-center justify-center text-[#64768a] dark:text-[#96b0c7] hover:text-white hover:bg-[#081525] hover:border-[#081525] transition-colors"
                aria-label="Instagram: @daidarsolutions"
                title="Instagram"
              >
                <Instagram size={17} />
              </a>
              <a
                href="https://wa.me/201061532875"
                target="_blank"
                rel="noopener noreferrer"
                className="w-11 h-11 rounded-[9px] bg-white dark:bg-[#0e2138] border border-[#dfe7ed] dark:border-[#1c334d] flex items-center justify-center text-[#64768a] dark:text-[#96b0c7] hover:text-white hover:bg-[#081525] hover:border-[#081525] transition-colors"
                aria-label="WhatsApp"
                title="WhatsApp"
              >
                <MessageCircle size={17} />
              </a>
              <a
                href="mailto:khaledhesham012@gmail.com"
                className="w-11 h-11 rounded-[9px] bg-white dark:bg-[#0e2138] border border-[#dfe7ed] dark:border-[#1c334d] flex items-center justify-center text-[#64768a] dark:text-[#96b0c7] hover:text-white hover:bg-[#081525] hover:border-[#081525] transition-colors"
                aria-label="Email"
                title="Email"
              >
                <Mail size={17} />
              </a>
            </div>
          </div>

          {/* Services Column */}
          <div className="lg:col-span-2">
            <h3 className="font-extrabold text-[#11263c] dark:text-white text-[13px] mb-5">
              {isAr ? 'الخدمات' : 'Services'}
            </h3>
            <ul className="space-y-3">
              {serviceLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-[#6b8191] dark:text-[#96b0c7] hover:text-[#0088c2] dark:hover:text-[#5bdcf1] transition-colors text-[12.5px]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Products Column */}
          <div className="lg:col-span-2">
            <h3 className="font-extrabold text-[#11263c] dark:text-white text-[13px] mb-5">
              {isAr ? 'منتجاتنا' : 'Products'}
            </h3>
            <ul className="space-y-3">
              {productLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[#6b8191] dark:text-[#96b0c7] hover:text-[#0088c2] dark:hover:text-[#5bdcf1] transition-colors text-[12.5px]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Important Links Column */}
          <div className="lg:col-span-2">
            <h3 className="font-extrabold text-[#11263c] dark:text-white text-[13px] mb-5">
              {isAr ? 'روابط مهمة' : 'Quick Links'}
            </h3>
            <ul className="space-y-3">
              {importantLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[#6b8191] dark:text-[#96b0c7] hover:text-[#0088c2] dark:hover:text-[#5bdcf1] transition-colors text-[12.5px]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Column */}
          <div className="lg:col-span-2">
            <h3 className="font-extrabold text-[#11263c] dark:text-white text-[13px] mb-5">{t.footer.contact.title}</h3>
            <div className="space-y-3">
              <a
                href="https://wa.me/201061532875"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-[#21576a] dark:text-[#96b0c7] hover:text-[#0088c2] dark:hover:text-[#5bdcf1] transition-colors text-[12.5px] font-semibold"
              >
                <MessageCircle size={14} className="text-[#0088c2] dark:text-[#08bde1] flex-shrink-0" />
                <span dir="ltr">+20 106 153 2875</span>
              </a>
              <a
                href="mailto:khaledhesham012@gmail.com"
                className="flex items-center gap-2 text-[#21576a] dark:text-[#96b0c7] hover:text-[#0088c2] dark:hover:text-[#5bdcf1] transition-colors text-[12.5px] font-semibold break-all"
              >
                <Mail size={14} className="text-[#0088c2] dark:text-[#08bde1] flex-shrink-0" />
                <span>khaledhesham012@gmail.com</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-[#dfe7ed] dark:border-[#1c334d]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#7a8d9e]">
          <p>
            © {currentYear} {t.footer.company}. {t.footer.rights}.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-[#0088c2] dark:text-[#08bde1]" />
              {isAr
                ? 'خصوصية بيانات عملائنا محمية وفق شروط الخدمة'
                : 'Client data privacy & transparent service terms'}
            </span>
            <Link
              href={`/${locale}#faq`}
              className="hover:text-[#0088c2] dark:hover:text-[#5bdcf1] transition-colors font-bold"
            >
              {isAr ? 'السياسات والملكية' : 'Policies & Ownership'}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
