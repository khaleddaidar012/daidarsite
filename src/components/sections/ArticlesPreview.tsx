'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { AlertCircle, ArrowLeft, ArrowRight, BookOpen, RefreshCw } from 'lucide-react'
import { getTranslations } from '@/locales'
import type { Locale } from '@/types'
import {
  ArticleCard,
  ArticleCardSkeleton,
  type PublicArticleSummary,
} from '@/components/articles/ArticleCard'

export function ArticlesPreview({ locale }: { locale: Locale }) {
  const t = getTranslations(locale)
  const isRTL = locale === 'ar'
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight
  const [articles, setArticles] = useState<PublicArticleSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      const response = await fetch('/api/articles?limit=6', { cache: 'no-store' })
      if (!response.ok) throw new Error('Failed to load articles')
      const data = await response.json()
      setArticles(Array.isArray(data.articles) ? data.articles : [])
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <section
      id="articles"
      className="py-16 lg:py-22 bg-white dark:bg-[#0b172a] border-y border-[#e2ecf6] dark:border-[#182c4a]"
      aria-labelledby="articles-preview-heading"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f4fe] dark:bg-[#102542] border border-[#c5e4fc] dark:border-[#1e3c66] px-3.5 py-1 text-xs font-extrabold text-[#0284c7] dark:text-[#38bdf8] mb-3">
              {t.articles.sectionLabel}
            </span>
            <h2
              id="articles-preview-heading"
              className="text-2xl sm:text-4xl font-black text-[#0b1f3a] dark:text-[#eef5fd] leading-snug mb-2"
            >
              {t.articles.homeTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#4e6682] dark:text-[#9cb6d3] max-w-xl leading-relaxed">
              {t.articles.homeSubtitle}
            </p>
          </div>
          <Link
            href={`/${locale}/articles`}
            className="inline-flex items-center gap-2 rounded-xl border border-[#c9dff4] dark:border-[#21416d] bg-[#f7fafd] dark:bg-[#10223d] hover:border-[#0284c7] hover:text-[#0284c7] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[#0b1f3a] dark:text-[#e8f0fb] shadow-sm transition-all whitespace-nowrap shrink-0"
          >
            <span>{t.articles.viewAll}</span>
            <ArrowIcon size={15} />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[0, 1, 2].map((idx) => (
              <ArticleCardSkeleton key={idx} />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 dark:border-red-900/50 bg-[#f8fbff] dark:bg-[#0f1f38] p-8 text-center max-w-lg mx-auto">
            <AlertCircle size={32} className="mx-auto text-red-500 mb-3" />
            <h3 className="font-bold text-[#0b1f3a] dark:text-[#eef5fd] mb-1.5">
              {t.articles.errorTitle}
            </h3>
            <p className="text-sm text-[#4e6682] dark:text-[#9cb6d3] mb-5">{t.articles.errorDesc}</p>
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
          <div className="rounded-2xl border border-dashed border-[#c7d9ec] dark:border-[#1e3558] bg-[#f7fafd] dark:bg-[#0f1f38] p-10 text-center max-w-xl mx-auto">
            <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#e6f4fe] dark:bg-[#142c4e] text-[#0284c7] dark:text-[#38bdf8]">
              <BookOpen size={22} />
            </span>
            <h3 className="font-extrabold text-[#0b1f3a] dark:text-[#eef5fd] text-lg mb-1.5">
              {t.articles.emptyTitle}
            </h3>
            <p className="text-sm text-[#4e6682] dark:text-[#9cb6d3] leading-relaxed">
              {t.articles.emptyDesc}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {articles.map((article) => (
              <ArticleCard key={article.id} article={article} locale={locale} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
