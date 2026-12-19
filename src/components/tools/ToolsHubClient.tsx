'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Calculator,
  CheckCircle2,
  Compass,
  Cpu,
  DollarSign,
  FileSpreadsheet,
  FileText,
  Globe,
  Layers,
  MessageCircle,
  Percent,
  PieChart,
  QrCode,
  Receipt,
  Scale,
  Search,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react'
import clsx from 'clsx'
import type { Locale } from '@/types'
import { LISTED_FREE_TOOLS, TOOL_CATEGORIES, type ToolCategoryId } from '@/data/tools'

interface CategoryStyle {
  gradient: string
  softBg: string
  accentText: string
  ringColor: string
  badgeCls: string
  Icon: LucideIcon
}

const CATEGORY_STYLES: Record<ToolCategoryId, CategoryStyle> = {
  cost: {
    gradient: 'from-[#07264e] via-[#0b4b8a] to-[#0284c7]',
    softBg: 'bg-sky-50 dark:bg-sky-950/50',
    accentText: 'text-[#0284c7] dark:text-[#38bdf8]',
    ringColor: 'hover:border-[#38bdf8]',
    badgeCls: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-200/70 dark:border-sky-800/60',
    Icon: Store,
  },
  commerce: {
    gradient: 'from-[#062b26] via-[#0c5648] to-[#0d9488]',
    softBg: 'bg-emerald-50 dark:bg-emerald-950/50',
    accentText: 'text-emerald-700 dark:text-emerald-400',
    ringColor: 'hover:border-emerald-400',
    badgeCls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/60',
    Icon: Calculator,
  },
  practical: {
    gradient: 'from-[#171640] via-[#2f2d87] to-[#4f46e5]',
    softBg: 'bg-indigo-50 dark:bg-indigo-950/50',
    accentText: 'text-indigo-700 dark:text-indigo-300',
    ringColor: 'hover:border-indigo-400',
    badgeCls: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-800/60',
    Icon: Wrench,
  },
  excel: {
    gradient: 'from-[#05291e] via-[#0a543e] to-[#059669]',
    softBg: 'bg-teal-50 dark:bg-teal-950/50',
    accentText: 'text-teal-700 dark:text-teal-300',
    ringColor: 'hover:border-teal-400',
    badgeCls: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-200/70 dark:border-teal-800/60',
    Icon: FileSpreadsheet,
  },
}

function getToolIcon(slug: string, categoryId: ToolCategoryId): LucideIcon {
  if (slug.includes('website')) return Globe
  if (slug.includes('online-store')) return Store
  if (slug.includes('custom-system') || slug.includes('needs')) return Cpu
  if (slug.includes('compare') || slug.includes('ready-vs-custom')) return Scale
  if (slug.includes('profit-margin') || slug.includes('discount')) return Percent
  if (slug.includes('selling-price')) return Tag
  if (slug.includes('net-profit')) return DollarSign
  if (slug.includes('break-even')) return TrendingUp
  if (slug.includes('expense') || slug.includes('budget')) return PieChart
  if (slug.includes('qr')) return QrCode
  if (slug.includes('whatsapp')) return MessageCircle
  if (slug.includes('invoice')) return Receipt
  if (slug.includes('quotation')) return FileText
  if (slug.includes('catalog')) return Layers
  if (slug.includes('feasibility')) return BarChart3
  if (slug.includes('excel')) return FileSpreadsheet
  return CATEGORY_STYLES[categoryId].Icon
}

const SPOTLIGHT_SLUGS = [
  'online-store-cost-calculator',
  'expense-budget-tracker',
  'printable-invoice-generator',
  'whatsapp-link-generator',
]

export function ToolsHubClient({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const [selectedCat, setSelectedCat] = useState<'all' | ToolCategoryId>('all')
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase()
  const hasFilter = selectedCat !== 'all' || q.length > 0

  const filteredTools = useMemo(() => {
    return LISTED_FREE_TOOLS.filter((t) => {
      if (selectedCat !== 'all' && t.categoryId !== selectedCat) return false
      if (!q) return true
      return (
        t.titleAr.toLowerCase().includes(q) ||
        t.titleEn.toLowerCase().includes(q) ||
        t.shortDescAr.toLowerCase().includes(q) ||
        t.shortDescEn.toLowerCase().includes(q) ||
        t.badgeAr.toLowerCase().includes(q) ||
        t.categoryAr.toLowerCase().includes(q)
      )
    })
  }, [selectedCat, q])

  const spotlightTools = useMemo(
    () =>
      SPOTLIGHT_SLUGS.map((slug) => LISTED_FREE_TOOLS.find((t) => t.slug === slug)).filter(
        (t): t is (typeof LISTED_FREE_TOOLS)[number] => Boolean(t)
      ),
    []
  )

  const visibleCategories = TOOL_CATEGORIES.filter((c) => selectedCat === 'all' || c.id === selectedCat)

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#f4f8fd] dark:bg-[#071222] pb-24">
      {/* 1. CINEMATIC DEEP-NAVY HERO BANNER */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#04142c] via-[#07264e] to-[#044a84] text-white pt-28 sm:pt-32 pb-20">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage: 'radial-gradient(rgba(186,230,253,0.65) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
            }}
          />
          <div className="absolute -top-24 start-1/3 h-72 w-96 rounded-full bg-[#38bdf8]/25 blur-[110px]" />
          <div className="absolute -bottom-24 end-1/4 h-60 w-80 rounded-full bg-emerald-400/20 blur-[95px]" />
        </div>

        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10 relative z-10">
          <nav aria-label={isAr ? 'مسار التنقل' : 'Breadcrumb'} className="mb-5 flex items-center gap-2 text-xs font-bold text-sky-200/80">
            <Link href={`/${locale}`} className="hover:text-white transition-colors">
              {isAr ? 'الرئيسية' : 'Home'}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-white">{isAr ? 'الأدوات المجانية' : 'Free Tools'}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] items-end gap-6">
            <div className="max-w-3xl space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-extrabold text-[#e0f2fe] backdrop-blur-md">
                <Sparkles size={13} className="text-[#38bdf8]" />
                <span>
                  {isAr
                    ? `${LISTED_FREE_TOOLS.length} أداة مجانية 100% · بدون تسجيل دخول`
                    : `${LISTED_FREE_TOOLS.length} Free Tools · No Signup Required`}
                </span>
              </span>

              <h1 className="text-3xl sm:text-5xl font-black text-white leading-[1.18] tracking-tight">
                {isAr ? (
                  <>
                    أدوات <span className="text-[#38bdf8]">دعيدر المجانية</span> للتجار وأصحاب المشاريع
                  </>
                ) : (
                  <>
                    Daidar <span className="text-[#38bdf8]">Free Business</span> &amp; Store Tools
                  </>
                )}
              </h1>

              <p className="text-sm sm:text-base text-[#cfe5fb] leading-relaxed max-w-2xl">
                {isAr
                  ? 'حاسبات تكلفة المواقع والمتاجر، حاسبات الأرباح والمصروفات، مولدات فواتير وعروض أسعار وQR وواتساب، ونماذج Excel احترافية للتحميل الفوري.'
                  : 'Cost estimators, retail profit & budget calculators, printable invoice/quotation/QR generators, and downloadable Excel templates.'}
              </p>
            </div>

            {/* Trust Stats */}
            <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
              {[
                { val: `${LISTED_FREE_TOOLS.length}`, label: isAr ? 'أداة جاهزة' : 'Live Tools', cls: 'text-[#38bdf8]' },
                { val: '100%', label: isAr ? 'مجانية بالكامل' : 'Always Free', cls: 'text-emerald-300' },
                { val: '0', label: isAr ? 'تسجيل مطلوب' : 'Login Needed', cls: 'text-amber-300' },
              ].map((stat, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md text-center min-w-[96px]"
                >
                  <strong className={`block text-xl font-black font-mono tabular-nums ${stat.cls}`}>{stat.val}</strong>
                  <span className="text-[11px] font-bold text-sky-100/85">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10 space-y-11">
        {/* 2. OVERLAPPING FLOATING SEARCH & CATEGORY BAR */}
        <section
          aria-label={isAr ? 'البحث وتصفية الأدوات' : 'Search and filter tools'}
          className="-mt-9 relative z-20 rounded-[22px] border border-[#dce7f4] dark:border-[#1c3352] bg-white dark:bg-[#0c1d35] p-4 sm:p-5 shadow-[0_18px_46px_rgba(7,27,51,0.12)] space-y-3.5"
        >
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search
                size={17}
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-4 text-[#6d87a5]"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isAr
                    ? 'ابحث عن أداة… (مثال: هامش الربح، المصروفات، واتساب، QR، فاتورة، Excel)'
                    : 'Search tools… (e.g., profit margin, expenses, WhatsApp, QR, invoice, Excel)'
                }
                className="w-full min-h-[46px] rounded-xl border border-[#d6e4f3] dark:border-[#1f395c] bg-[#f7fafd] dark:bg-[#081529] ps-11 pe-10 py-2.5 text-sm font-medium text-[#0b1f3a] dark:text-[#eef5fd] placeholder:text-[#7a92ae] focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                  className="absolute top-1/2 -translate-y-1/2 end-3 rounded-lg p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between md:justify-end gap-2.5 text-xs font-bold text-[#526c8a] dark:text-[#96b2d0] shrink-0">
              <span className="rounded-xl bg-[#f0f6fc] dark:bg-[#132947] px-3 py-2">
                {isAr ? `عرض ${filteredTools.length} من ${LISTED_FREE_TOOLS.length}` : `Showing ${filteredTools.length} of ${LISTED_FREE_TOOLS.length}`}
              </span>
              {hasFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCat('all')
                    setQuery('')
                  }}
                  className="rounded-xl border border-[#d6e4f3] dark:border-[#1f395c] px-3 py-2 font-extrabold text-[#0088c2] dark:text-[#38bdf8] hover:bg-sky-50 cursor-pointer"
                >
                  {isAr ? 'مسح الفلاتر' : 'Reset'}
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCat('all')}
              className={clsx(
                'shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition-all cursor-pointer',
                selectedCat === 'all'
                  ? 'bg-[#071B33] dark:bg-[#0ea5e9] text-white shadow-sm'
                  : 'bg-[#f1f6fc] dark:bg-[#132947] text-[#3d5673] dark:text-[#a8c3e0] hover:bg-[#e1effc]'
              )}
            >
              <Compass size={14} />
              <span>{isAr ? 'الكل' : 'All'}</span>
              <span className={clsx('rounded-full px-1.5 py-0.5 text-[10px] font-mono', selectedCat === 'all' ? 'bg-white/20' : 'bg-black/5 dark:bg-white/10')}>
                {LISTED_FREE_TOOLS.length}
              </span>
            </button>
            {TOOL_CATEGORIES.map((cat) => {
              const count = LISTED_FREE_TOOLS.filter((t) => t.categoryId === cat.id).length
              const active = selectedCat === cat.id
              const CatIcon = CATEGORY_STYLES[cat.id].Icon
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCat(cat.id)}
                  className={clsx(
                    'shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition-all cursor-pointer',
                    active
                      ? 'bg-gradient-to-l from-[#0284c7] to-[#0ea5e9] text-white shadow-sm'
                      : 'bg-[#f1f6fc] dark:bg-[#132947] text-[#3d5673] dark:text-[#a8c3e0] hover:bg-[#e1effc]'
                  )}
                >
                  <CatIcon size={14} />
                  <span>{isAr ? cat.labelAr : cat.labelEn}</span>
                  <span className={clsx('rounded-full px-1.5 py-0.5 text-[10px] font-mono', active ? 'bg-white/20' : 'bg-black/5 dark:bg-white/10')}>
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* 3. POPULAR TOOLS QUICK-LAUNCH SPOTLIGHT */}
        {!hasFilter && spotlightTools.length > 0 && (
          <section aria-label={isAr ? 'الأدوات الأكثر استخدامًا' : 'Most Popular Tools'} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles size={17} className="text-[#0088c2] dark:text-[#38bdf8]" />
                <h2 className="text-lg sm:text-xl font-black text-[#071B33] dark:text-white">
                  {isAr ? 'الأكثر استخدامًا من التجار وأصحاب المشاريع' : 'Most Popular with Merchants'}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {spotlightTools.map((tool) => {
                const style = CATEGORY_STYLES[tool.categoryId]
                const Icon = getToolIcon(tool.slug, tool.categoryId)
                return (
                  <Link
                    key={tool.slug}
                    href={`/${locale}/tools/${tool.slug}`}
                    className={`group relative overflow-hidden rounded-[22px] bg-gradient-to-br ${style.gradient} p-5 text-white shadow-[0_10px_28px_rgba(7,27,51,0.12)] hover:shadow-[0_18px_38px_rgba(0,136,194,0.22)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between gap-4`}
                  >
                    <div
                      className="pointer-events-none absolute inset-0 opacity-15"
                      style={{
                        backgroundImage: 'radial-gradient(rgba(255,255,255,0.7) 1px, transparent 1px)',
                        backgroundSize: '18px 18px',
                      }}
                    />
                    <div className="relative z-10 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15 border border-white/25 backdrop-blur-md group-hover:scale-110 transition-transform">
                          <Icon size={21} />
                        </span>
                        <span className="rounded-full bg-white/15 border border-white/20 px-2.5 py-0.5 text-[10.5px] font-black backdrop-blur-sm">
                          {isAr ? tool.badgeAr : tool.badgeEn}
                        </span>
                      </div>
                      <h3 className="text-[15px] font-black leading-snug">
                        {isAr ? tool.titleAr : tool.titleEn}
                      </h3>
                    </div>
                    <span className="relative z-10 inline-flex items-center gap-1.5 text-xs font-black text-sky-100 group-hover:gap-2.5 transition-all">
                      <span>{isAr ? 'جرّب الأداة فورًا' : 'Launch now'}</span>
                      <Arrow size={14} />
                    </span>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

        {/* 4. CATEGORIZED TOOL SECTIONS (Balanced Grids — Zero Awkward Orphan Cards!) */}
        {filteredTools.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-[#c7d9ec] dark:border-[#1e3558] bg-white dark:bg-[#0c1d35] p-12 text-center space-y-4">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#e6f4fe] dark:bg-[#142c4e] text-[#0284c7]">
              <Search size={24} />
            </span>
            <h3 className="text-base font-black text-[#071B33] dark:text-white">
              {isAr ? 'لا توجد أدوات تطابق بحثك' : 'No matching tools found'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setSelectedCat('all')
                setQuery('')
              }}
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#0088c2] px-5 text-xs font-black text-white cursor-pointer"
            >
              {isAr ? 'عرض جميع الأدوات' : 'Show All Tools'}
            </button>
          </div>
        ) : (
          <div className="space-y-12">
            {visibleCategories.map((cat) => {
              const catTools = filteredTools.filter((t) => t.categoryId === cat.id)
              if (!catTools.length) return null
              const style = CATEGORY_STYLES[cat.id]
              const CatIcon = style.Icon
              const isFourGrid = catTools.length === 4
              const isFiveSymmetric = catTools.length === 5

              return (
                <section key={cat.id} id={cat.id} className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e1ebf5] dark:border-[#162d4e] pb-4">
                    <div className="flex items-center gap-3">
                      <span className={`grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br ${style.gradient} text-white shadow-sm`}>
                        <CatIcon size={20} />
                      </span>
                      <div>
                        <h2 className="text-xl sm:text-2xl font-black text-[#071B33] dark:text-white">
                          {isAr ? cat.labelAr : cat.labelEn}
                        </h2>
                      </div>
                    </div>
                    <span className="rounded-full bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1b3457] px-3.5 py-1 text-xs font-black text-[#476484] dark:text-[#96b2d0]">
                      {isAr ? `${catTools.length} أدوات` : `${catTools.length} tools`}
                    </span>
                  </div>

                  <div
                    className={clsx(
                      'grid gap-5',
                      isFourGrid
                        ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
                        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                    )}
                  >
                    {catTools.map((tool, idx) => {
                      const ToolIcon = getToolIcon(tool.slug, tool.categoryId)
                      // In a 5-card category, making card #0 span 2 cols on lg creates a 100% balanced 3x2 grid!
                      const spanWide = isFiveSymmetric && idx === 0
                      return (
                        <Link
                          key={tool.slug}
                          href={`/${locale}/tools/${tool.slug}`}
                          className={clsx(
                            'group relative overflow-hidden flex flex-col justify-between rounded-[24px] border border-[#dce8f5] dark:border-[#1b3457] bg-white dark:bg-[#0c1d35] p-6 shadow-[0_8px_24px_rgba(7,27,51,0.04)] hover:shadow-[0_18px_40px_rgba(0,136,194,0.14)] hover:-translate-y-1 transition-all duration-300',
                            style.ringColor,
                            spanWide && 'lg:col-span-2 bg-gradient-to-br from-white via-[#f7fbff] to-[#eef7fe] dark:from-[#0c1d35] dark:via-[#0d2240] dark:to-[#0f294d]'
                          )}
                        >
                          {/* Subtle Top Accent Bar */}
                          <div className={`pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-l ${style.gradient} opacity-80`} />

                          <div className="space-y-3.5 pt-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className={`grid h-12 w-12 place-items-center rounded-2xl ${style.softBg} ${style.accentText} group-hover:scale-105 transition-transform`}>
                                <ToolIcon size={22} />
                              </span>
                              <span className={`rounded-full border px-3 py-1 text-[11px] font-extrabold ${style.badgeCls}`}>
                                {isAr ? tool.badgeAr : tool.badgeEn}
                              </span>
                            </div>

                            <div>
                              <h3 className="text-base sm:text-[18px] font-black text-[#071B33] dark:text-white group-hover:text-[#0088c2] dark:group-hover:text-[#38bdf8] transition-colors leading-snug">
                                {isAr ? tool.titleAr : tool.titleEn}
                              </h3>
                              <p className="mt-2 text-xs sm:text-sm text-[#4d6887] dark:text-[#9cb8d6] leading-relaxed">
                                {isAr ? tool.shortDescAr : tool.shortDescEn}
                              </p>
                            </div>
                          </div>

                          <div className="mt-6 pt-4 border-t border-[#edf3fa] dark:border-[#173052] flex items-center justify-between">
                            <span className={`inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-black ${style.accentText} group-hover:gap-2.5 transition-all`}>
                              <span>{isAr ? 'افتح الأداة الآن' : 'Open Tool'}</span>
                              <Arrow size={14} />
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 size={12} />
                              <span>{isAr ? 'مجانية' : 'Free'}</span>
                            </span>
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        )}

        {/* 5. BOTTOM CONVERSION BANNER */}
        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#071B33] via-[#0c2e57] to-[#0074b7] p-7 sm:p-10 text-white shadow-xl">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-black text-sky-100">
                <Store size={13} />
                <span>{isAr ? 'منظومة دعيدر للأعمال' : 'Daidar Business Suite'}</span>
              </span>
              <h2 className="text-xl sm:text-2xl font-black leading-snug">
                {isAr
                  ? 'أعجبتك الأدوات المجانية؟ تخيّل متجرك ونظام عملك بالكامل في مكان واحد!'
                  : 'Love our free tools? Run your entire online store & operations in one place!'}
              </h2>
              <p className="text-xs sm:text-sm text-sky-100/85 leading-relaxed">
                {isAr
                  ? 'ابدأ متجرك الإلكتروني على «متجري» مجانًا لمدة 14 يومًا بدون عمولة على المبيعات، أو اطلب موقعًا ونظام إدارة مخصصًا لشركتك.'
                  : 'Start your online store on Matjari free for 14 days with 0% commission, or request a tailored company website or ERP/CRM system.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href={`/${locale}/hub/stores`}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-white text-[#071B33] hover:bg-sky-50 px-6 text-xs sm:text-sm font-black shadow-md transition-colors"
              >
                <Store size={16} />
                <span>{isAr ? 'ابدأ متجرك مجانًا' : 'Start Free Store'}</span>
              </Link>
              <Link
                href={`/${locale}/request`}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-white/30 bg-white/10 hover:bg-white/20 text-white px-5 text-xs sm:text-sm font-bold backdrop-blur-sm transition-colors"
              >
                <span>{isAr ? 'اطلب مشروعًا مخصصًا' : 'Request Custom Project'}</span>
                <Arrow size={15} />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
