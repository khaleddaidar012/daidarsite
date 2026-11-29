'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, BookOpen, RefreshCw, Search, Sparkles } from 'lucide-react'
import clsx from 'clsx'
import { getTranslations } from '@/locales'
import type { Locale } from '@/types'
import {
  ArticleCard,
  ArticleCardSkeleton,
  type PublicArticleCategory,
  type PublicArticleSummary,
} from './ArticleCard'

export function ArticlesIndexClient({ locale }: { locale: Locale }) {
  const t = getTranslations(locale)
  const isAr = locale === 'ar'
  const [articles, setArticles] = useState<PublicArticleSummary[]>([])
  const [categories, setCategories] = useState<PublicArticleCategory[]>([])
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      const response = await fetch('/api/articles?limit=100', { cache: 'no-store' })
      if (!response.ok) throw new Error('Failed to fetch articles')
      const data = await response.json()
      setArticles(Array.isArray(data.articles) ? data.articles : [])
      setCategories(Array.isArray(data.categories) ? data.categories : [])
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return articles.filter((item) => {
      if (selectedCategory !== 'all' && item.category_slug !== selectedCategory) return false
      if (!q) return true
      return (
        item.title.toLowerCase().includes(q) ||
        item.excerpt.toLowerCase().includes(q) ||
        item.category_name_ar.toLowerCase().includes(q) ||
        item.category_name_en.toLowerCase().includes(q)
      )
    })
  }, [articles, selectedCategory, query])

  return (
    <div className="min-h-screen bg-[#f4f8fd] dark:bg-[#081324] pb-20">
      {/* Deep-Navy-to-Cyan Cinematic Header Banner (Matches New Hero Aesthetic) */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#04142c] via-[#072959] to-[#044a8a] text-white pt-28 sm:pt-32 pb-20">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage: 'radial-gradient(rgba(186,230,253,0.65) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
            }}
          />
          <div className="absolute -top-24 start-1/3 h-64 w-96 rounded-full bg-[#38bdf8]/25 blur-[100px]" />
          <div className="absolute -bottom-24 end-1/4 h-56 w-80 rounded-full bg-[#0284c7]/25 blur-[90px]" />
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-bold text-[#e0f2fe] backdrop-blur-md mb-4">
              <Sparkles size={13} className="text-[#38bdf8]" />
              <span>{t.articles.sectionLabel} · {isAr ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions'}</span>
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight mb-3">
              {isAr ? (
                <>
                  مكتبة <span className="text-[#38bdf8]">المقالات التقنية</span> ودراسات الحالة
                </>
              ) : (
                <>
                  Technical <span className="text-[#38bdf8]">Articles</span> &amp; Case Studies
                </>
              )}
            </h1>
            <p className="text-sm sm:text-lg text-[#cfe5fb] leading-relaxed">
              {t.articles.pageSubtitle}
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Overlapping Floating Filter & Search Bar */}
        {!error && (categories.length > 0 || articles.length > 0) && (
          <div className="-mt-8 relative z-20 mb-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-[#dce7f4] dark:border-[#1e3558] bg-white dark:bg-[#0f1f38] p-4 shadow-[0_14px_38px_rgba(8,28,58,0.1)]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={clsx(
                  'rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer',
                  selectedCategory === 'all'
                    ? 'bg-gradient-to-l from-[#0284c7] to-[#0ea5e9] text-white shadow-sm'
                    : 'bg-[#f1f7fd] dark:bg-[#142a48] text-[#435b78] dark:text-[#a8c3e0] hover:bg-[#e3f1fc] dark:hover:bg-[#1c375d]'
                )}
              >
                {t.articles.allCategories}
              </button>
              {categories.map((cat) => {
                const active = selectedCategory === cat.slug
                const label = locale === 'ar' ? cat.name_ar : cat.name_en || cat.name_ar
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={clsx(
                      'rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer',
                      active
                        ? 'bg-gradient-to-l from-[#0284c7] to-[#0ea5e9] text-white shadow-sm'
                        : 'bg-[#f1f7fd] dark:bg-[#142a48] text-[#435b78] dark:text-[#a8c3e0] hover:bg-[#e3f1fc] dark:hover:bg-[#1c375d]'
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>

            <div className="relative w-full lg:w-72 shrink-0">
              <Search
                size={16}
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 text-[#7a92ae]"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.articles.searchPlaceholder}
                className="w-full rounded-xl border border-[#dce7f4] dark:border-[#1e3558] bg-[#f7fafd] dark:bg-[#0a182d] ps-10 pe-3.5 py-2.5 text-sm text-[#0b1f3a] dark:text-[#eef5fd] placeholder:text-[#7a92ae] focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
              />
            </div>
          </div>
        )}

        {/* Grid / States */}
        <div className={error || (!categories.length && !articles.length) ? 'pt-10' : ''}>
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <ArticleCardSkeleton key={idx} />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-200 dark:border-red-900/50 bg-white dark:bg-[#0f1f38] p-10 text-center max-w-lg mx-auto">
              <AlertCircle size={36} className="mx-auto text-red-500 mb-3" />
              <h2 className="font-extrabold text-[#0b1f3a] dark:text-[#eef5fd] text-lg mb-2">
                {t.articles.errorTitle}
              </h2>
              <p className="text-sm text-[#4e6682] dark:text-[#9cb6d3] mb-6">{t.articles.errorDesc}</p>
              <button
                type="button"
                onClick={() => void load()}
                className="btn-primary inline-flex items-center gap-2 text-sm"
              >
                <RefreshCw size={15} />
                {t.articles.retry}
              </button>
            </div>
          ) : !articles.length ? (
            <div className="rounded-2xl border border-dashed border-[#c7d9ec] dark:border-[#1e3558] bg-white dark:bg-[#0f1f38] p-12 text-center max-w-xl mx-auto">
              <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[#e6f4fe] dark:bg-[#142c4e] text-[#0284c7] dark:text-[#38bdf8]">
                <BookOpen size={26} />
              </span>
              <h2 className="font-extrabold text-[#0b1f3a] dark:text-[#eef5fd] text-xl mb-2">
                {t.articles.emptyTitle}
              </h2>
              <p className="text-sm text-[#4e6682] dark:text-[#9cb6d3] leading-relaxed">
                {t.articles.emptyDesc}
              </p>
            </div>
          ) : !filtered.length ? (
            <div className="rounded-2xl border border-dashed border-[#c7d9ec] dark:border-[#1e3558] bg-white dark:bg-[#0f1f38] p-10 text-center max-w-xl mx-auto">
              <p className="text-sm font-bold text-[#4e6682] dark:text-[#9cb6d3] mb-4">
                {t.articles.emptyFiltered}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all')
                  setQuery('')
                }}
                className="btn-secondary text-sm"
              >
                {t.articles.allCategories}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((article) => (
                <ArticleCard key={article.id} article={article} locale={locale} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
