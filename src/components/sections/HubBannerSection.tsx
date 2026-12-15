'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Blocks,
  CheckCircle2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Wrench,
} from 'lucide-react'
import type { Locale } from '@/types'

interface HubBannerSectionProps {
  locale: Locale
}

type ProductKey = 'hub' | 'matjari' | 'track' | 'tools'

export function HubBannerSection({ locale }: HubBannerSectionProps) {
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const [active, setActive] = useState<ProductKey>('matjari')

  const products: Array<{
    key: ProductKey
    icon: React.ElementType
    title: string
    sub: string
    badge: string
    stageBg: string
    href: string
    cta: string
    desc: string
  }> = [
    {
      key: 'matjari',
      icon: ShoppingBag,
      title: isAr ? 'منصة متجري — Matjari' : 'Matjari Cloud Stores',
      sub: isAr ? 'متجر إلكتروني جاهز بـ 5 تصميمات من 200 ج/شهر' : 'Ready storefront with 5 themes from 200 EGP/mo',
      badge: isAr ? 'متاح الآن' : 'Live',
      stageBg: 'bg-[#e2f3f3] dark:bg-[#0e2a35]',
      href: `/${locale}/hub/stores`,
      cta: isAr ? 'ابدأ متجرك الآن' : 'Launch Your Store',
      desc: isAr
        ? 'أنشئ متجرك الإلكتروني بخطوات بسيطة مع 5 تصميمات احترافية، إدارة المنتجات والطلبات، ورابط خاص أو دومين مخصص.'
        : 'Launch your online store in minutes with 5 curated themes, product & order management, and custom links.',
    },
    {
      key: 'hub',
      icon: Blocks,
      title: isAr ? 'منظومة دعيدر هب — Daidar Hub' : 'Daidar Hub Portal',
      sub: isAr ? 'حساب موحد لإدارة متاجرك واشتراكاتك وخدماتك' : 'One unified account for all your services',
      badge: isAr ? 'متاح الآن' : 'Live',
      stageBg: 'bg-[#dfeef3] dark:bg-[#0e2336]',
      href: `/${locale}/hub`,
      cta: isAr ? 'الدخول إلى دعيدر هب' : 'Open Daidar Hub',
      desc: isAr
        ? 'بوابة مركزية موحدة تربط حسابك بكل منتجات دعيدر، مع متابعة الاشتراكات والفواتير وطلبات الدعم من مكان واحد.'
        : 'A central portal connecting your account to all Daidar products, subscriptions, billing, and support.',
    },
    {
      key: 'track',
      icon: ShieldCheck,
      title: isAr ? 'بوابة تتبع المشاريع' : 'Live Project Tracking',
      sub: isAr ? 'متابعة مراحل تنفيذ مشروعك والدفعات بشفافية' : 'Track milestones, previews & payments live',
      badge: isAr ? 'متاح الآن' : 'Live',
      stageBg: 'bg-[#e3f1eb] dark:bg-[#0f2926]',
      href: '/track',
      cta: isAr ? 'افتح بوابة التتبع' : 'Open Tracker',
      desc: isAr
        ? 'تابع تقدم مشروعك المخصص خطوة بخطوة، وراجع المعاينات والدفعات وسجل التسليم في أي وقت.'
        : 'Follow every completed milestone of your custom project, review previews, and view payment history anytime.',
    },
    {
      key: 'tools',
      icon: Wrench,
      title: isAr ? 'الأدوات المجانية للتجار (20 أداة)' : 'Free Business Tools (20)',
      sub: isAr ? 'حاسبات أرباح وتكلفة ومولد فواتير وQR ونماذج Excel' : 'Profit & cost calculators, invoice/QR & Excel templates',
      badge: isAr ? 'مجاني 100%' : '100% Free',
      stageBg: 'bg-[#eae7fb] dark:bg-[#191d38]',
      href: `/${locale}/tools`,
      cta: isAr ? 'جرّب الأدوات المجانية' : 'Try Free Tools',
      desc: isAr
        ? 'مجموعة عملية من 20 أداة مجانية لأصحاب المحلات والمشاريع لحساب الأرباح والتكاليف وإنشاء الفواتير والكتالوجات.'
        : '20 practical free tools for store owners and founders to calculate margins, estimate costs, and generate documents.',
    },
  ]

  const current = products.find((p) => p.key === active) ?? products[0]

  return (
    <section
      id="hub-ecosystem"
      className="py-20 lg:py-28 bg-[#f6f8fa] dark:bg-[#0a1a2e] border-y border-[#dfe7ed] dark:border-[#1c334d]"
      aria-labelledby="ecosystem-heading"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Selector Column */}
          <div className="lg:col-span-5">
            <div className="daidar-eyebrow mb-4">
              <span className="font-mono text-[11px] tracking-[2px] text-[#96a6b2]">02</span>
              <span>{isAr ? 'منظومة منتجات دعيدر' : 'The Daidar Ecosystem'}</span>
            </div>
            <h2
              id="ecosystem-heading"
              className="text-[28px] sm:text-[36px] font-extrabold text-[#11263c] dark:text-white leading-[1.35] tracking-[-1px]"
            >
              {isAr ? 'منتجات مترابطة تعمل معًا لخدمة نشاطك' : 'Connected products built to work together'}
            </h2>
            <p className="text-[14px] text-[#64768a] dark:text-[#96b0c7] leading-[1.9] mt-3">
              {isAr
                ? 'كل منتج داخل منظومة دعيدر هب يخدم مرحلة حقيقية في نمو مشروعك — اختر أي منتج لمعاينته.'
                : 'Each module inside Daidar Hub solves a real business stage—select any product to preview.'}
            </p>

            {/* Product Tabs */}
            <div className="mt-7 flex flex-col gap-2" role="tablist" aria-label={isAr ? 'منتجات دعيدر' : 'Daidar Products'}>
              {products.map((item) => {
                const Icon = item.icon
                const selected = item.key === active
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActive(item.key)}
                    className={`w-full text-start flex items-center gap-3.5 rounded-[12px] border p-4 transition-all cursor-pointer ${
                      selected
                        ? 'bg-white dark:bg-[#0f233a] border-[#dce5ed] dark:border-[#244466] shadow-[0_7px_30px_rgba(20,61,84,0.08)]'
                        : 'border-transparent hover:bg-white/60 dark:hover:bg-[#0f233a]/50'
                    }`}
                  >
                    <span
                      className={`grid place-items-center w-9 h-9 rounded-[10px] shrink-0 ${
                        selected
                          ? 'bg-[#081525] text-[#08bde1]'
                          : 'bg-[#ecf7fb] dark:bg-[#103d50] text-[#0b96b7] dark:text-[#46d6eb]'
                      }`}
                    >
                      <Icon size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-[13.5px] font-extrabold text-[#11263c] dark:text-white truncate">
                          {item.title}
                        </strong>
                        <span className="rounded-[6px] bg-[#edf8fc] dark:bg-[#103d50] px-2 py-0.5 text-[10px] font-bold text-[#08708c] dark:text-[#5bdcf1] shrink-0">
                          {item.badge}
                        </span>
                      </div>
                      <span className="block text-[11px] text-[#64768a] dark:text-[#96b0c7] mt-0.5 truncate">
                        {item.sub}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Interactive Visual Stage */}
          <div className="lg:col-span-7">
            <div className={`relative rounded-[26px] p-6 sm:p-10 min-h-[420px] flex flex-col justify-between overflow-hidden transition-colors duration-300 ${current.stageBg}`}>
              {/* Subtle geometric circle ring */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-24 -top-20 w-[260px] h-[260px] rounded-full border border-[#081525]/10 dark:border-white/10"
              />

              {/* Architectural Product Preview Card */}
              <div className="relative z-10 w-full rounded-[14px] border border-[#c6dde2] dark:border-[#244466] bg-white dark:bg-[#0c1d31] shadow-[0_20px_55px_rgba(16,59,80,0.14)] overflow-hidden">
                {active === 'matjari' && (
                  <>
                    <div className="px-5 py-3.5 border-b border-[#edf0f2] dark:border-[#1c334d] flex items-center justify-between text-[10px] text-[#64768a]">
                      <strong className="text-[13px] tracking-[3px] text-[#11263c] dark:text-white font-mono">MATJARI</strong>
                      <span>{isAr ? '5 ثيمات احترافية · PWA' : '5 Themes · PWA Ready'}</span>
                    </div>
                    <div className="bg-[#173d46] px-6 py-5 text-white flex items-center justify-between gap-4">
                      <div>
                        <h3 className="text-[18px] font-extrabold">{isAr ? 'متجرك جاهز لاستقبال الطلبات' : 'Your Store Ready for Orders'}</h3>
                        <p className="text-[11px] text-[#a5c8cd] mt-1">{isAr ? 'عرض احترافي للمنتجات + سلة طلبات + واتساب مباشر' : 'Clean product catalog + cart + instant WhatsApp'}</p>
                      </div>
                      <span className="hidden sm:grid place-items-center w-14 h-14 rounded-full border border-[#76a7a5] text-[#a1d3d1] font-mono text-2xl -rotate-12 shrink-0">
                        M
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-3 p-5">
                      {[
                        { name: isAr ? 'تصميم أنيق' : 'Clean Theme', price: isAr ? 'تجربة مجانية' : 'Free Trial', bg: 'bg-[#f1eee9] dark:bg-[#172c42]' },
                        { name: isAr ? 'إدارة الطلبات' : 'Order Flow', price: isAr ? 'لوحة تحكم كاملة' : 'Full Dashboard', bg: 'bg-[#e5e8e5] dark:bg-[#152d38]' },
                        { name: isAr ? 'رابط و QR' : 'Link & QR', price: isAr ? 'من 200 ج/شهر' : 'From 200 EGP/mo', bg: 'bg-[#ede8e5] dark:bg-[#1f293c]' },
                      ].map((card) => (
                        <div key={card.name}>
                          <div className={`h-20 rounded-[8px] ${card.bg} mb-2 flex items-center justify-center`}>
                            <ShoppingBag size={22} className="text-[#173d46] dark:text-[#5bdcf1] opacity-70" />
                          </div>
                          <strong className="block text-[11px] font-extrabold text-[#11263c] dark:text-white">{card.name}</strong>
                          <span className="block text-[10px] text-[#64768a] dark:text-[#89a5bc]">{card.price}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {active === 'hub' && (
                  <div className="p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#edf0f2] dark:border-[#1c334d] pb-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="grid place-items-center w-8 h-8 rounded-lg bg-[#081525] text-[#08bde1]">
                          <Blocks size={16} />
                        </span>
                        <strong className="text-[14px] font-extrabold text-[#11263c] dark:text-white">Daidar Hub</strong>
                      </div>
                      <span className="rounded-md bg-[#edf8fc] dark:bg-[#103d50] px-2.5 py-1 text-[10px] font-bold text-[#08708c] dark:text-[#5bdcf1]">
                        {isAr ? 'حساب موحد' : 'Single Account'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: isAr ? 'المتاجر والباقات' : 'Stores & Plans', val: isAr ? 'إدارة مباشرة' : 'Direct Control' },
                        { label: isAr ? 'الاشتراكات والفواتير' : 'Subscriptions', val: isAr ? 'شفافية كاملة' : 'Full Clarity' },
                        { label: isAr ? 'دعم دعيدر' : 'Daidar Support', val: isAr ? 'متابعة مستمرة' : 'Ongoing Care' },
                        { label: isAr ? 'خدمات مستقبلية' : 'Future Modules', val: isAr ? 'توسع تلقائي' : 'Ready to Scale' },
                      ].map((box) => (
                        <div key={box.label} className="rounded-[10px] border border-[#e6edf2] dark:border-[#1c334d] bg-[#f8fafc] dark:bg-[#081525] p-3.5">
                          <span className="block text-[10px] text-[#64768a] dark:text-[#89a5bc]">{box.label}</span>
                          <strong className="block text-[12.5px] font-extrabold text-[#11263c] dark:text-white mt-1">{box.val}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {active === 'track' && (
                  <div className="p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#edf0f2] dark:border-[#1c334d] pb-3.5">
                      <strong className="text-[14px] font-extrabold text-[#11263c] dark:text-white">
                        {isAr ? 'متابعة مراحل المشروع المباشرة' : 'Live Project Milestone Portal'}
                      </strong>
                      <span className="text-[10px] font-mono text-[#08708c] dark:text-[#5bdcf1]">/track</span>
                    </div>
                    <div className="space-y-2.5">
                      {[
                        { step: isAr ? '01 — تحليل النطاق والتصميم' : '01 — Scope & UI Design', done: true },
                        { step: isAr ? '02 — التطوير وبناء لوحة التحكم' : '02 — Engineering & Dashboard', done: true },
                        { step: isAr ? '03 — المراجعة والمعاينة قبل الإطلاق' : '03 — Review & Live Preview', done: false },
                      ].map((row) => (
                        <div key={row.step} className="flex items-center justify-between rounded-[10px] border border-[#e6edf2] dark:border-[#1c334d] bg-[#f8fafc] dark:bg-[#081525] px-4 py-3 text-[12px]">
                          <span className="font-bold text-[#11263c] dark:text-white">{row.step}</span>
                          <span className={`inline-flex items-center gap-1 text-[10px] font-extrabold ${row.done ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#0088c2] dark:text-[#5bdcf1]'}`}>
                            <CheckCircle2 size={13} />
                            {row.done ? (isAr ? 'مكتمل' : 'Done') : (isAr ? 'جاري التنفيذ' : 'In Progress')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {active === 'tools' && (
                  <div className="p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#edf0f2] dark:border-[#1c334d] pb-3.5">
                      <strong className="text-[14px] font-extrabold text-[#11263c] dark:text-white">
                        {isAr ? '20 أداة تجارية مجانية لأصحاب المشاريع' : '20 Free Business Calculators & Tools'}
                      </strong>
                      <Sparkles size={16} className="text-[#0088c2] dark:text-[#5bdcf1]" />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 text-[11.5px]">
                      {(isAr
                        ? ['حاسبة صافي الأرباح', 'حاسبة تكلفة المتجر والموقع', 'مولد فواتير وQR وواتساب', 'نماذج Excel للمخزون والمبيعات']
                        : ['Net Profit Calculator', 'Website & Store Estimator', 'Invoice, QR & WhatsApp Tools', 'Inventory & Sales Excel']
                      ).map((t) => (
                        <div key={t} className="rounded-[9px] border border-[#e6edf2] dark:border-[#1c334d] bg-[#f8fafc] dark:bg-[#081525] px-3.5 py-3 font-bold text-[#11263c] dark:text-white">
                          {t}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Description + Action Bar */}
              <div className="relative z-10 mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-[12.5px] text-[#355064] dark:text-[#b4c8d9] max-w-md leading-relaxed">
                  {current.desc}
                </p>
                <Link
                  href={current.href}
                  className="inline-flex items-center justify-center gap-2.5 min-h-[46px] px-5 rounded-[9px] bg-[#081525] hover:bg-[#11263c] dark:bg-[#08bde1] dark:hover:bg-[#5adaee] text-white dark:text-[#081525] text-[12.5px] font-extrabold transition-all hover:-translate-y-0.5 shrink-0"
                >
                  <span>{current.cta}</span>
                  <ArrowIcon size={15} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
