'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  Clock,
  Layers,
  Scale,
  Search,
  ShoppingBag,
  Smartphone,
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
import {
  ArticleCard,
  type PublicArticleCategory,
  type PublicArticleSummary,
} from './ArticleCard'

export interface StaticGuideCardItem {
  slug: string
  clusterSlug: string
  categoryAr: string
  categoryEn: string
  titleAr: string
  titleEn: string
  descAr: string
  descEn: string
  directAnswerAr: string
  directAnswerEn: string
  readingMinutes: number
  updatedAt: string
}

export interface TopicClusterCardItem {
  slug: string
  nameAr: string
  nameEn: string
  subtitleAr: string
  subtitleEn: string
}

interface CategoryVisualTheme {
  gradient: string
  glow: string
  badgeBg: string
  Icon: LucideIcon
}

function getCategoryVisual(categoryAr: string): CategoryVisualTheme {
  if (categoryAr.includes('التجارة')) {
    return {
      gradient: 'from-[#062041] via-[#0a3c70] to-[#0284c7]',
      glow: 'bg-[#38bdf8]/30',
      badgeBg: 'bg-sky-500/20 text-sky-100 border-sky-300/35',
      Icon: ShoppingBag,
    }
  }
  if (categoryAr.includes('المبيعات')) {
    return {
      gradient: 'from-[#062925] via-[#0c5347] to-[#0d9488]',
      glow: 'bg-emerald-400/30',
      badgeBg: 'bg-emerald-500/20 text-emerald-100 border-emerald-300/35',
      Icon: TrendingUp,
    }
  }
  if (categoryAr.includes('إدارة المتاجر')) {
    return {
      gradient: 'from-[#161b40] via-[#273275] to-[#4f46e5]',
      glow: 'bg-indigo-400/30',
      badgeBg: 'bg-indigo-500/20 text-indigo-100 border-indigo-300/35',
      Icon: Layers,
    }
  }
  if (categoryAr.includes('مقارنات')) {
    return {
      gradient: 'from-[#1f1638] via-[#402670] to-[#7c3aed]',
      glow: 'bg-violet-400/30',
      badgeBg: 'bg-violet-500/20 text-violet-100 border-violet-300/35',
      Icon: Scale,
    }
  }
  if (categoryAr.includes('التسويق')) {
    return {
      gradient: 'from-[#2e160d] via-[#6e2f14] to-[#c2410c]',
      glow: 'bg-amber-400/30',
      badgeBg: 'bg-amber-500/20 text-amber-100 border-amber-300/35',
      Icon: BarChart3,
    }
  }
  if (categoryAr.includes('الأندرويد') || categoryAr.includes('PWA')) {
    return {
      gradient: 'from-[#0b1f33] via-[#134263] to-[#0891b2]',
      glow: 'bg-cyan-400/30',
      badgeBg: 'bg-cyan-500/20 text-cyan-100 border-cyan-300/35',
      Icon: Smartphone,
    }
  }
  return {
    gradient: 'from-[#071b33] via-[#0d355e] to-[#0088c2]',
    glow: 'bg-sky-400/30',
    badgeBg: 'bg-sky-500/20 text-sky-100 border-sky-300/35',
    Icon: Store,
  }
}

function formatIsoDate(dateStr: string, locale: Locale): string {
  const ts = Date.parse(dateStr)
  if (Number.isNaN(ts)) return dateStr
  return new Date(ts).toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function ArticlesIndexClient({
  locale,
  staticGuides,
  topicClusters,
}: {
  locale: Locale
  staticGuides: StaticGuideCardItem[]
  topicClusters: TopicClusterCardItem[]
}) {
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight

  const [cmsArticles, setCmsArticles] = useState<PublicArticleSummary[]>([])
  const [cmsCategories, setCmsCategories] = useState<PublicArticleCategory[]>([])
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [query, setQuery] = useState('')

  const loadCms = useCallback(async () => {
    try {
      const response = await fetch('/api/articles?limit=100', { cache: 'no-store' })
      if (!response.ok) return
      const data = await response.json()
      setCmsArticles(Array.isArray(data.articles) ? data.articles : [])
      setCmsCategories(Array.isArray(data.categories) ? data.categories : [])
    } catch {
      // Static SSR guides remain fully available even if CMS endpoint is empty/offline
    }
  }, [])

  useEffect(() => {
    void loadCms()
  }, [loadCms])

  // Unified category list combining Static Guide categories + CMS categories
  const allCategories = useMemo(() => {
    const map = new Map<string, { key: string; labelAr: string; labelEn: string; count: number }>()
    for (const g of staticGuides) {
      const key = g.categoryAr
      const prev = map.get(key)
      if (prev) prev.count += 1
      else map.set(key, { key, labelAr: g.categoryAr, labelEn: g.categoryEn, count: 1 })
    }
    for (const a of cmsArticles) {
      const key = a.category_name_ar || a.category_slug
      const prev = map.get(key)
      if (prev) prev.count += 1
      else
        map.set(key, {
          key,
          labelAr: a.category_name_ar,
          labelEn: a.category_name_en || a.category_name_ar,
          count: 1,
        })
    }
    for (const c of cmsCategories) {
      if (!map.has(c.name_ar) && (c.article_count || 0) > 0) {
        map.set(c.name_ar, {
          key: c.name_ar,
          labelAr: c.name_ar,
          labelEn: c.name_en || c.name_ar,
          count: c.article_count || 0,
        })
      }
    }
    return Array.from(map.values())
  }, [staticGuides, cmsArticles, cmsCategories])

  const filteredGuides = useMemo(() => {
    const q = query.trim().toLowerCase()
    return staticGuides.filter((g) => {
      if (selectedCategory !== 'all' && g.categoryAr !== selectedCategory) return false
      if (!q) return true
      return (
        g.titleAr.toLowerCase().includes(q) ||
        g.titleEn.toLowerCase().includes(q) ||
        g.descAr.toLowerCase().includes(q) ||
        g.descEn.toLowerCase().includes(q) ||
        g.categoryAr.toLowerCase().includes(q) ||
        g.categoryEn.toLowerCase().includes(q)
      )
    })
  }, [staticGuides, selectedCategory, query])

  const filteredCms = useMemo(() => {
    const q = query.trim().toLowerCase()
    return cmsArticles.filter((a) => {
      if (selectedCategory !== 'all' && a.category_name_ar !== selectedCategory && a.category_slug !== selectedCategory) {
        return false
      }
      if (!q) return true
      return (
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.category_name_ar.toLowerCase().includes(q) ||
        a.category_name_en.toLowerCase().includes(q)
      )
    })
  }, [cmsArticles, selectedCategory, query])

  const totalCount = staticGuides.length + cmsArticles.length
  const shownCount = filteredGuides.length + filteredCms.length
  const hasFilter = selectedCategory !== 'all' || query.trim().length > 0
  const featuredGuide = !hasFilter ? filteredGuides[0] || null : null
  const gridGuides = featuredGuide ? filteredGuides.slice(1) : filteredGuides

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#f4f8fd] dark:bg-[#071222] pb-24">
      {/* 1. CINEMATIC EDITORIAL HERO AT THE VERY TOP */}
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
          <div className="absolute -bottom-24 end-1/4 h-60 w-80 rounded-full bg-[#0ea5e9]/20 blur-[95px]" />
        </div>

        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10 relative z-10">
          {/* Clean Integrated Breadcrumb Trail */}
          <nav aria-label={isAr ? 'مسار التنقل' : 'Breadcrumb'} className="mb-5 flex items-center gap-2 text-xs font-bold text-sky-200/80">
            <Link href={`/${locale}`} className="hover:text-white transition-colors">
              {isAr ? 'الرئيسية' : 'Home'}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-white">{isAr ? 'المقالات ومركز المحتوى' : 'Content Hub & Articles'}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] items-end gap-6">
            <div className="max-w-3xl space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-extrabold text-[#e0f2fe] backdrop-blur-md">
                <Sparkles size={13} className="text-[#38bdf8]" />
                <span>{isAr ? 'مركز المعرفة والمحتوى · دعيدر للحلول البرمجية' : 'Knowledge & Editorial Hub · Daidar Solutions'}</span>
              </span>
              <h1 className="text-3xl sm:text-5xl font-black text-white leading-[1.18] tracking-tight">
                {isAr ? (
                  <>
                    أدلة <span className="text-[#38bdf8]">التجارة الإلكترونية</span> وتطوير الأعمال في مصر
                  </>
                ) : (
                  <>
                    Practical <span className="text-[#38bdf8]">E-Commerce</span> &amp; Software Guides
                  </>
                )}
              </h1>
              <p className="text-sm sm:text-base text-[#cfe5fb] leading-relaxed max-w-2xl">
                {isAr
                  ? 'مقالات عملية ومقارنات موضوعية بالأرقام المصرية تساعدك تطلق متجرك الإلكتروني، تضاعف تحويل زبائنك، وتختار الحل البرمجي الأنسب لشغلك بدون تعقيد.'
                  : 'Actionable playbooks, EGP cost breakdowns, and objective platform comparisons built to help you launch your store and grow real sales.'}
              </p>
            </div>

            {/* Editorial Metrics Strip */}
            <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md text-center min-w-[104px]">
                <strong className="block text-xl font-black font-mono text-[#38bdf8] tabular-nums">{totalCount}</strong>
                <span className="text-[11px] font-bold text-sky-100/85">{isAr ? 'دليل ومقال' : 'Guides'}</span>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md text-center min-w-[104px]">
                <strong className="block text-xl font-black font-mono text-emerald-300 tabular-nums">{topicClusters.length + 1}</strong>
                <span className="text-[11px] font-bold text-sky-100/85">{isAr ? 'مراكز ومقارنات' : 'Topic Hubs'}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10 space-y-10">
        {/* 2. FLOATING SEARCH & CATEGORY FILTER BAR */}
        <section
          aria-label={isAr ? 'البحث وتصفية المقالات' : 'Search and filter articles'}
          className="-mt-9 relative z-20 rounded-[22px] border border-[#dce7f4] dark:border-[#1c3352] bg-white dark:bg-[#0c1d35] p-4 sm:p-5 shadow-[0_18px_46px_rgba(7,27,51,0.12)] space-y-3.5"
        >
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search size={17} className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-4 text-[#6d87a5]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isAr ? 'ابحث في الأدلة والمقالات (مثال: تكلفة متجر، واتساب، Paymob، زيادة المبيعات)…' : 'Search guides & articles (e.g. store cost, WhatsApp, COD, sales)…'}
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
                {isAr ? `عرض ${shownCount} من ${totalCount}` : `Showing ${shownCount} of ${totalCount}`}
              </span>
              {hasFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all')
                    setQuery('')
                  }}
                  className="rounded-xl border border-[#d6e4f3] dark:border-[#1f395c] px-3 py-2 font-extrabold text-[#0088c2] dark:text-[#38bdf8] hover:bg-sky-50 dark:hover:bg-sky-950/50 cursor-pointer"
                >
                  {isAr ? 'مسح الفلاتر' : 'Reset'}
                </button>
              )}
            </div>
          </div>

          {/* Horizontal Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={clsx(
                'shrink-0 rounded-full px-4 py-2 text-xs font-extrabold transition-all cursor-pointer inline-flex items-center gap-1.5',
                selectedCategory === 'all'
                  ? 'bg-[#071B33] dark:bg-[#0ea5e9] text-white shadow-sm'
                  : 'bg-[#f1f6fc] dark:bg-[#132947] text-[#3d5673] dark:text-[#a8c3e0] hover:bg-[#e1effc] dark:hover:bg-[#1b385e]'
              )}
            >
              <span>{isAr ? 'الكل' : 'All'}</span>
              <span className={clsx('rounded-full px-1.5 py-0.5 text-[10px] font-mono', selectedCategory === 'all' ? 'bg-white/20' : 'bg-black/5 dark:bg-white/10')}>
                {totalCount}
              </span>
            </button>
            {allCategories.map((cat) => {
              const active = selectedCategory === cat.key
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setSelectedCategory(cat.key)}
                  className={clsx(
                    'shrink-0 rounded-full px-4 py-2 text-xs font-extrabold transition-all cursor-pointer inline-flex items-center gap-1.5',
                    active
                      ? 'bg-gradient-to-l from-[#0284c7] to-[#0ea5e9] text-white shadow-sm'
                      : 'bg-[#f1f6fc] dark:bg-[#132947] text-[#3d5673] dark:text-[#a8c3e0] hover:bg-[#e1effc] dark:hover:bg-[#1b385e]'
                  )}
                >
                  <span>{isAr ? cat.labelAr : cat.labelEn}</span>
                  <span className={clsx('rounded-full px-1.5 py-0.5 text-[10px] font-mono', active ? 'bg-white/20' : 'bg-black/5 dark:bg-white/10')}>
                    {cat.count}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* 3. FEATURED EDITORIAL SPOTLIGHT CARD (Flagship Guide) */}
        {featuredGuide && (
          <section aria-label={isAr ? 'الدليل المميز' : 'Featured Guide'}>
            <Link
              href={`/${locale}/articles/guide/${featuredGuide.slug}`}
              className="group grid grid-cols-1 lg:grid-cols-[1.05fr_1.35fr] overflow-hidden rounded-[28px] border border-[#d6e4f3] dark:border-[#1b3457] bg-white dark:bg-[#0c1d35] shadow-[0_14px_40px_rgba(7,27,51,0.08)] hover:shadow-[0_22px_54px_rgba(0,136,194,0.16)] hover:border-[#38bdf8]/70 transition-all duration-300"
            >
              {/* Rich Geometric Editorial Cover (Zero People) */}
              <div className="relative overflow-hidden bg-gradient-to-br from-[#061c38] via-[#0a3c70] to-[#0284c7] p-7 sm:p-9 flex flex-col justify-between min-h-[240px] text-white">
                <div
                  className="pointer-events-none absolute inset-0 opacity-20"
                  style={{
                    backgroundImage: 'radial-gradient(rgba(255,255,255,0.7) 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                  }}
                />
                <div className="pointer-events-none absolute -bottom-12 -end-12 h-48 w-48 rounded-full bg-[#38bdf8]/30 blur-3xl" />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3.5 py-1 text-[11px] font-black backdrop-blur-md">
                    <Sparkles size={12} className="text-amber-300" />
                    <span>{isAr ? 'الدليل المميز · الأعلى قراءة' : 'Featured Flagship Guide'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/35 px-3 py-1 text-[11px] font-bold text-sky-100">
                    <Clock size={12} />
                    {isAr ? `${featuredGuide.readingMinutes} دقائق` : `${featuredGuide.readingMinutes} min`}
                  </span>
                </div>

                <div className="relative z-10 my-6 flex items-center gap-4">
                  <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/15 border border-white/25 shadow-lg backdrop-blur-md group-hover:scale-105 transition-transform">
                    <Store size={32} className="text-sky-200" />
                  </span>
                  <div>
                    <span className="text-xs font-extrabold text-sky-200 uppercase tracking-wider">
                      {isAr ? featuredGuide.categoryAr : featuredGuide.categoryEn}
                    </span>
                    <p className="text-sm font-black text-white/95 mt-0.5">
                      {isAr ? 'دليل تطبيقي خطوة بخطوة للسوق المصري' : 'Step-by-step Egypt launch playbook'}
                    </p>
                  </div>
                </div>

                <div className="relative z-10 flex items-center gap-2 text-[11px] font-bold text-sky-100/80">
                  <Calendar size={12} />
                  <span>{isAr ? `آخر تحديث: ${formatIsoDate(featuredGuide.updatedAt, locale)}` : `Updated: ${formatIsoDate(featuredGuide.updatedAt, locale)}`}</span>
                </div>
              </div>

              {/* Editorial Copy */}
              <div className="p-6 sm:p-9 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-[#0084d6] dark:text-[#38bdf8] px-3 py-1 text-xs font-extrabold">
                    <Tag size={12} />
                    {isAr ? featuredGuide.categoryAr : featuredGuide.categoryEn}
                  </span>
                  <h2 className="text-xl sm:text-2xl lg:text-[26px] font-black text-[#071B33] dark:text-white leading-snug group-hover:text-[#0088c2] dark:group-hover:text-[#38bdf8] transition-colors">
                    {isAr ? featuredGuide.titleAr : featuredGuide.titleEn}
                  </h2>
                  <p className="text-sm text-[#4a6684] dark:text-[#9cb8d6] leading-relaxed">
                    {isAr ? featuredGuide.descAr : featuredGuide.descEn}
                  </p>
                  <div className="rounded-2xl bg-[#f4f9fe] dark:bg-[#102542] border border-[#dce8f5] dark:border-[#1e3a5f] p-3.5 text-xs text-[#233d5a] dark:text-[#c7dcf2] leading-relaxed line-clamp-3">
                    <strong className="font-black text-[#0084d6] dark:text-[#38bdf8]">
                      {isAr ? 'خلاصة سريعة: ' : 'Quick takeaway: '}
                    </strong>
                    {isAr ? featuredGuide.directAnswerAr : featuredGuide.directAnswerEn}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#ebf2fa] dark:border-[#183154]">
                  <span className="inline-flex items-center gap-2 rounded-xl bg-[#071B33] dark:bg-[#0088c2] group-hover:bg-[#0088c2] text-white px-5 py-2.5 text-xs font-black transition-colors">
                    <span>{isAr ? 'اقرأ الدليل كاملًا' : 'Read Full Guide'}</span>
                    <Arrow size={14} />
                  </span>
                  <span className="text-xs font-bold text-[#65809e] dark:text-[#8eaac7]">
                    {isAr ? `${featuredGuide.readingMinutes} دقائق قراءة` : `${featuredGuide.readingMinutes} min read`}
                  </span>
                </div>
              </div>
            </Link>
          </section>
        )}

        {/* 4. TOPIC HUBS & OBJECTIVE COMPARISONS STRIP */}
        {!hasFilter && (
          <section aria-label={isAr ? 'المراكز الموضوعية والمقارنات' : 'Topic Hubs & Comparisons'} className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-[#071B33] dark:text-white">
                  {isAr ? 'مراكز الأدلة والمقارنات الموضوعية' : 'Curated Topic Hubs & Comparisons'}
                </h2>
                <p className="text-xs sm:text-sm text-[#56718e] dark:text-[#91aecb] mt-0.5">
                  {isAr ? 'مسارات مجمّعة حسب هدفك لتصل للقرار الصحيح بسرعة.' : 'Curated collections grouped by goal so you decide faster.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {topicClusters.map((cluster, idx) => {
                const accents = [
                  'from-sky-500 to-blue-600',
                  'from-indigo-500 to-blue-700',
                  'from-emerald-500 to-teal-600',
                ]
                return (
                  <Link
                    key={cluster.slug}
                    href={`/${locale}/articles/${cluster.slug}`}
                    className="group relative overflow-hidden rounded-[22px] border border-[#dce8f5] dark:border-[#1b3457] bg-white dark:bg-[#0c1d35] hover:border-[#38bdf8] hover:-translate-y-0.5 p-5 flex flex-col justify-between gap-4 shadow-[0_6px_20px_rgba(7,27,51,0.04)] hover:shadow-[0_14px_30px_rgba(0,136,194,0.12)] transition-all"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${accents[idx % accents.length]} text-white shadow-sm`}>
                          <BookOpen size={18} />
                        </span>
                        <span className="rounded-full bg-[#f0f6fc] dark:bg-[#142c4e] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#0084d6] dark:text-[#38bdf8]">
                          {isAr ? 'مركز موضوعي' : 'Topic Hub'}
                        </span>
                      </div>
                      <h3 className="text-[15px] font-black text-[#071B33] dark:text-white group-hover:text-[#0088c2] dark:group-hover:text-[#38bdf8] leading-snug">
                        {isAr ? cluster.nameAr : cluster.nameEn}
                      </h3>
                      <p className="text-xs text-[#56718e] dark:text-[#91aecb] line-clamp-2 leading-relaxed">
                        {isAr ? cluster.subtitleAr : cluster.subtitleEn}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#0088c2] dark:text-[#38bdf8] group-hover:gap-2.5 transition-all">
                      <span>{isAr ? 'استعرض الدليل' : 'Explore Hub'}</span>
                      <Arrow size={13} />
                    </span>
                  </Link>
                )
              })}

              <Link
                href={`/${locale}/compare/ecommerce-platforms-egypt`}
                className="group relative overflow-hidden rounded-[22px] border border-[#0ea5e9]/45 bg-gradient-to-br from-[#edf8ff] via-white to-[#e6f6fc] dark:from-[#0c2644] dark:via-[#0c1d35] dark:to-[#0a2d47] hover:border-[#0284c7] hover:-translate-y-0.5 p-5 flex flex-col justify-between gap-4 shadow-[0_6px_20px_rgba(2,132,199,0.08)] hover:shadow-[0_14px_30px_rgba(2,132,199,0.16)] transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#0284c7] to-[#0891b2] text-white shadow-sm">
                      <Scale size={18} />
                    </span>
                    <span className="rounded-full bg-[#0284c7]/15 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#0369a1] dark:text-[#38bdf8]">
                      {isAr ? 'مقارنة 2026' : '2026 Comparison'}
                    </span>
                  </div>
                  <h3 className="text-[15px] font-black text-[#071B33] dark:text-white group-hover:text-[#0088c2] dark:group-hover:text-[#38bdf8] leading-snug">
                    {isAr ? 'مقارنة منصات المتاجر الإلكترونية في مصر' : 'E-Commerce Platforms in Egypt'}
                  </h3>
                  <p className="text-xs text-[#4b6785] dark:text-[#9cb8d6] line-clamp-2 leading-relaxed">
                    {isAr
                      ? 'متجري مقابل EasyOrders وسلة وويلت وShopify — الأسعار، العمولة، والتجربة.'
                      : 'Matjari vs EasyOrders, Salla, Wuilt & Shopify — fees, commissions & ease.'}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#0088c2] dark:text-[#38bdf8] group-hover:gap-2.5 transition-all">
                  <span>{isAr ? 'اقرأ المقارنة الكاملة' : 'Read Comparison'}</span>
                  <Arrow size={13} />
                </span>
              </Link>
            </div>
          </section>
        )}

        {/* 5. UNIFIED EDITORIAL GRID (Visual Guides + Dynamic CMS Articles) */}
        <section aria-label={isAr ? 'مكتبة الأدلة والمقالات' : 'Articles & Guides Library'} className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg sm:text-2xl font-black text-[#071B33] dark:text-white">
              {hasFilter
                ? isAr
                  ? `نتائج التصفية (${shownCount})`
                  : `Filtered Results (${shownCount})`
                : isAr
                  ? 'الأدلة العملية الكاملة'
                  : 'Complete Practical Guides'}
            </h2>
            <span className="text-xs font-bold text-[#5a7594] dark:text-[#8eaac7]">
              {isAr ? 'محتوى أصلي محدث للسوق المصري والعربي' : 'Original guides updated for Egypt & MENA'}
            </span>
          </div>

          {shownCount === 0 ? (
            <div className="rounded-[24px] border border-dashed border-[#c7d9ec] dark:border-[#1e3558] bg-white dark:bg-[#0c1d35] p-12 text-center space-y-4">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#e6f4fe] dark:bg-[#142c4e] text-[#0284c7] dark:text-[#38bdf8]">
                <Search size={24} />
              </span>
              <h3 className="text-base font-black text-[#071B33] dark:text-white">
                {isAr ? 'لا توجد مقالات مطابقة لبحثك حاليًا' : 'No matching guides found'}
              </h3>
              <p className="text-xs text-[#56718e] dark:text-[#91aecb]">
                {isAr ? 'جرّب كلمة بحث أبسط أو اعرض جميع التصنيفات.' : 'Try another keyword or reset category filters.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all')
                  setQuery('')
                }}
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#0088c2] px-5 text-xs font-black text-white cursor-pointer"
              >
                {isAr ? 'عرض جميع المقالات' : 'Show All Articles'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Dynamic CMS Articles (with uploaded cover photos) */}
              {filteredCms.map((article) => (
                <ArticleCard key={`cms-${article.id}`} article={article} locale={locale} />
              ))}

              {/* Static SSR Practical Guides (with bespoke category editorial cover headers) */}
              {gridGuides.map((guide) => {
                const visual = getCategoryVisual(guide.categoryAr)
                const CatIcon = visual.Icon
                return (
                  <Link
                    key={guide.slug}
                    href={`/${locale}/articles/guide/${guide.slug}`}
                    className="group rounded-[24px] bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1b3457] overflow-hidden flex flex-col h-full shadow-[0_8px_24px_rgba(7,27,51,0.05)] hover:shadow-[0_20px_44px_rgba(0,136,194,0.15)] hover:border-[#7cd4fa] dark:hover:border-[#38D5FF]/60 hover:-translate-y-1 transition-all duration-300"
                  >
                    {/* Bespoke Geometric Editorial Cover Header (Zero stock people, ultra-fast SVG/CSS) */}
                    <div className={`relative h-36 w-full overflow-hidden bg-gradient-to-br ${visual.gradient} p-5 flex flex-col justify-between`}>
                      <div
                        className="pointer-events-none absolute inset-0 opacity-20"
                        style={{
                          backgroundImage: 'radial-gradient(rgba(255,255,255,0.75) 1px, transparent 1px)',
                          backgroundSize: '18px 18px',
                        }}
                      />
                      <div className={`pointer-events-none absolute -bottom-10 -end-10 h-32 w-32 rounded-full ${visual.glow} blur-2xl`} />

                      <div className="relative z-10 flex items-center justify-between gap-2">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold backdrop-blur-md ${visual.badgeBg}`}>
                          <Tag size={11} />
                          <span>{isAr ? guide.categoryAr : guide.categoryEn}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/35 px-2.5 py-1 text-[11px] font-bold text-white/90 backdrop-blur-sm">
                          <Clock size={11} />
                          <span>{isAr ? `${guide.readingMinutes} د` : `${guide.readingMinutes}m`}</span>
                        </span>
                      </div>

                      <div className="relative z-10 flex items-center justify-between">
                        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15 border border-white/25 text-white backdrop-blur-md group-hover:scale-110 transition-transform duration-300">
                          <CatIcon size={21} />
                        </span>
                        <span className="text-[11px] font-bold text-white/75 flex items-center gap-1">
                          <Calendar size={11} />
                          <span>{formatIsoDate(guide.updatedAt, locale)}</span>
                        </span>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <h3 className="font-black text-[#071B33] dark:text-[#f0f7ff] text-[16px] sm:text-[17px] leading-snug group-hover:text-[#0088c2] dark:group-hover:text-[#38bdf8] transition-colors line-clamp-2">
                          {isAr ? guide.titleAr : guide.titleEn}
                        </h3>
                        <p className="text-xs sm:text-[13.5px] text-[#4a6684] dark:text-[#9cb8d6] leading-relaxed line-clamp-3">
                          {isAr ? guide.descAr : guide.descEn}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#ebf2fa] dark:border-[#173052] flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#0088c2] dark:text-[#38bdf8] group-hover:gap-2.5 transition-all">
                          <span>{isAr ? 'اقرأ الدليل كاملًا' : 'Read full guide'}</span>
                          <Arrow size={14} />
                        </span>
                        <span className="text-[11px] font-bold text-[#7590ad] dark:text-[#86a3c2]">
                          {isAr ? `${guide.readingMinutes} د قراءة` : `${guide.readingMinutes} min`}
                        </span>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </section>

        {/* 6. REFINED CONVERSION CTA BANNER */}
        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#071B33] via-[#0c2e57] to-[#0074b7] p-7 sm:p-10 text-white shadow-xl">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-black text-sky-100">
                <Store size={13} />
                <span>{isAr ? 'منصة متجري من دعيدر' : 'Matjari by Daidar'}</span>
              </span>
              <h2 className="text-xl sm:text-2xl font-black leading-snug">
                {isAr
                  ? 'جاهز تحوّل ما قرأته إلى متجر إلكتروني حقيقي خلال دقائق؟'
                  : 'Ready to turn these guides into a live online store in minutes?'}
              </h2>
              <p className="text-xs sm:text-sm text-sky-100/85 leading-relaxed">
                {isAr
                  ? 'ابدأ تجربة مجانية لمدة 14 يومًا — بدون دفع مقدم، بدون خصم تلقائي، و0% عمولة على مبيعاتك مع 5 تصميمات جاهزة.'
                  : 'Start a 14-day free trial — zero upfront payment, zero auto-charge, 0% sales commission, and 5 ready themes.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href={`/${locale}/hub/stores`}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-white text-[#071B33] hover:bg-sky-50 px-6 text-xs sm:text-sm font-black shadow-md transition-colors"
              >
                <Store size={16} />
                <span>{isAr ? 'ابدأ متجرك مجانًا (14 يومًا)' : 'Start Free 14-Day Trial'}</span>
              </Link>
              <Link
                href={`/${locale}/tools`}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-white/30 bg-white/10 hover:bg-white/20 text-white px-5 text-xs sm:text-sm font-bold backdrop-blur-sm transition-colors"
              >
                <Wrench size={15} />
                <span>{isAr ? 'استكشف الأدوات المجانية' : 'Free Business Tools'}</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
