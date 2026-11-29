'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { AlertCircle, ArrowLeft, ArrowRight, BookOpen, RefreshCw, Sparkles } from 'lucide-react'
import { getTranslations } from '@/locales'
import type { Locale } from '@/types'
import {
  ArticleCard,
  ArticleCardSkeleton,
  type PublicArticleSummary,
} from '@/components/articles/ArticleCard'
import { ScrollReveal } from '@/components/motion/MotionPrimitives'

export function ArticlesPreview({ locale }: { locale: Locale }) {
  const t = getTranslations(locale)
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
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
      className="py-20 lg:py-28 bg-white dark:bg-[#071528] border-y border-[#e2ecf6] dark:border-[#172e4f]"
      aria-labelledby="articles-preview-heading"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 lg:mb-14">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#e6f5fd] dark:bg-[#0d2442] border border-[#bde4fb] dark:border-[#1c3d68] px-4 py-1.5 text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-4">
              <Sparkles size={13} />
              {t.articles.sectionLabel}
            </span>
            <h2
              id="articles-preview-heading"
              className="text-3xl sm:text-4xl lg:text-[44px] font-black text-[#071B33] dark:text-[#f0f7ff] leading-[1.18] tracking-tight mb-3"
            >
              {t.articles.homeTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#496583] dark:text-[#9cb8d6] leading-relaxed">
              {t.articles.homeSubtitle}
            </p>
          </div>
          <Link
            href={`/${locale}/articles`}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#c8dff4] dark:border-[#21416d] bg-[#f4f8fc] dark:bg-[#0e223d] hover:border-[#0099DC] hover:text-[#0099DC] px-5 py-3 text-sm font-extrabold text-[#071B33] dark:text-[#e8f0fb] shadow-sm transition-all whitespace-nowrap shrink-0"
          >
            <span>{t.articles.viewAll}</span>
            <ArrowIcon size={16} />
          </Link>
        </ScrollReveal>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((idx) => (
              <ArticleCardSkeleton key={idx} />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-[24px] border border-red-200 dark:border-red-900/50 bg-[#f8fbff] dark:bg-[#0c1d35] p-8 text-center max-w-lg mx-auto">
            <AlertCircle size={32} className="mx-auto text-red-500 mb-3" />
            <h3 className="font-bold text-[#071B33] dark:text-[#eef5fd] mb-1.5">
              {t.articles.errorTitle}
            </h3>
            <p className="text-sm text-[#496583] dark:text-[#9cb8d6] mb-5">{t.articles.errorDesc}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="btn-primary inline-flex items-center gap-2 text-sm cursor-pointer"
            >
              <RefreshCw size={15} />
              {t.articles.retry}
            </button>
          </div>
        ) : !articles.length ? (
          <div className="rounded-[24px] border border-dashed border-[#c7d9ec] dark:border-[#1e3558] bg-[#f4f8fc] dark:bg-[#0c1d35] p-10 text-center max-w-xl mx-auto">
            <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#e6f5fd] dark:bg-[#142c4e] text-[#0099DC] dark:text-[#38D5FF]">
              <BookOpen size={22} />
            </span>
            <h3 className="font-extrabold text-[#071B33] dark:text-[#eef5fd] text-lg mb-1.5">
              {t.articles.emptyTitle}
            </h3>
            <p className="text-sm text-[#496583] dark:text-[#9cb8d6] leading-relaxed">
              {t.articles.emptyDesc}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((article, idx) => (
              <ScrollReveal key={article.id} delay={idx * 0.04} className="h-full">
                <ArticleCard article={article} locale={locale} />
              </ScrollReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
