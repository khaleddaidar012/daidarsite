'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  FileQuestion,
  RefreshCw,
  Share2,
  Tag,
} from 'lucide-react'
import { getTranslations } from '@/locales'
import type { Locale } from '@/types'
import { estimateReadingMinutes } from '@/lib/article-content'
import { ArticleBody } from './ArticleBody'
import { formatArticleDate, type PublicArticleSummary } from './ArticleCard'

function resolveSlugFromLocation(): string {
  if (typeof window === 'undefined') return ''
  const params = new URLSearchParams(window.location.search)
  const fromQuery = (params.get('slug') || '').trim().toLowerCase()
  if (fromQuery) return fromQuery
  const match = window.location.pathname.match(/^\/(?:ar|en)\/articles\/([a-z0-9-]+)\/?$/i)
  if (match && match[1].toLowerCase() !== 'read') return match[1].toLowerCase()
  return ''
}

export function ArticleReaderClient({ locale }: { locale: Locale }) {
  const t = getTranslations(locale)
  const isRTL = locale === 'ar'
  const BackArrow = isRTL ? ArrowRight : ArrowLeft
  const ForwardArrow = isRTL ? ArrowLeft : ArrowRight

  const [slug, setSlug] = useState('')
  const [article, setArticle] = useState<PublicArticleSummary | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'not_found' | 'error'>('loading')
  const [copied, setCopied] = useState(false)

  const loadArticle = useCallback(async (targetSlug: string) => {
    if (!targetSlug) {
      setStatus('not_found')
      return
    }
    setStatus('loading')
    try {
      const response = await fetch(`/api/articles?slug=${encodeURIComponent(targetSlug)}`, {
        cache: 'no-store',
      })
      if (response.status === 404) {
        setArticle(null)
        setStatus('not_found')
        return
      }
      if (!response.ok) throw new Error('Failed to load article')
      const data = await response.json()
      if (!data.article) {
        setArticle(null)
        setStatus('not_found')
        return
      }
      setArticle(data.article)
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    const resolved = resolveSlugFromLocation()
    setSlug(resolved)
    void loadArticle(resolved)
  }, [loadArticle])

  useEffect(() => {
    if (!article) return
    const brand = locale === 'ar' ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions'
    document.title = `${article.title} | ${brand}`
    const metaDesc = document.querySelector('meta[name="description"]')
    if (metaDesc && article.excerpt) {
      metaDesc.setAttribute('content', article.excerpt)
    }
  }, [article, locale])

  async function copyArticleUrl() {
    if (!article) return
    const url = `${window.location.origin}/${locale}/articles/${article.slug}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f8fd] dark:bg-[#081324] pb-20">
      {/* Matching Deep-Navy-to-Cyan Top Reader Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#04142c] via-[#072959] to-[#044a8a] text-white pt-28 pb-24">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -top-24 start-1/3 h-64 w-96 rounded-full bg-[#38bdf8]/20 blur-[100px]" />
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl relative z-10">
          <Link
            href={`/${locale}/articles`}
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 px-4 py-2 text-xs sm:text-sm font-bold text-white backdrop-blur-md transition-colors mb-6"
          >
            <BackArrow size={15} />
            {t.articles.backToArticles}
          </Link>

          {status === 'ready' && article && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    href={`/${locale}/articles`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#38bdf8]/20 border border-[#7dd3fc]/40 px-3.5 py-1 text-xs font-extrabold text-[#e0f2fe]"
                  >
                    <Tag size={12} className="text-[#38bdf8]" />
                    {locale === 'ar'
                      ? article.category_name_ar
                      : article.category_name_en || article.category_name_ar}
                  </Link>
                  <time
                    dateTime={new Date(article.published_at).toISOString()}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#cde4fb]"
                  >
                    <Calendar size={14} className="text-[#38bdf8]" />
                    {formatArticleDate(article.published_at, locale)}
                  </time>
                  {article.content && (
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#cde4fb]">
                      <Clock size={14} className="text-[#38bdf8]" />
                      {(() => {
                        const mins = estimateReadingMinutes(article.content)
                        if (mins === 1) return t.articles.readingOneMinute
                        return locale === 'ar'
                          ? `${mins.toLocaleString('ar-EG')} ${t.articles.readingMinutes}`
                          : `${mins} ${t.articles.readingMinutes}`
                      })()}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void copyArticleUrl()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-md transition-colors cursor-pointer"
                >
                  {copied ? <Check size={14} className="text-[#4ade80]" /> : <Share2 size={14} />}
                  <span>{copied ? t.articles.copied : t.articles.copyLink}</span>
                </button>
              </div>

              <h1 className="text-2xl sm:text-4xl font-black text-white leading-[1.35] text-balance">
                {article.title}
              </h1>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Card Overlapping Header */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl -mt-14 relative z-20">
        {status === 'loading' ? (
          <div className="rounded-3xl border border-[#dce7f4] dark:border-[#1e3558] bg-white dark:bg-[#0f1f38] p-6 sm:p-10 space-y-6 animate-pulse shadow-lg">
            <div className="aspect-[16/10] w-full rounded-2xl bg-[#e4eef8] dark:bg-[#1a3052]" />
            <div className="space-y-3 pt-2">
              <div className="h-4 w-full rounded bg-[#eaf2fa] dark:bg-[#1a3052]" />
              <div className="h-4 w-5/6 rounded bg-[#eaf2fa] dark:bg-[#1a3052]" />
              <div className="h-4 w-4/6 rounded bg-[#eaf2fa] dark:bg-[#1a3052]" />
            </div>
          </div>
        ) : status === 'not_found' ? (
          <div className="rounded-3xl border border-[#dce7f4] dark:border-[#1e3558] bg-white dark:bg-[#0f1f38] p-10 sm:p-14 text-center shadow-lg">
            <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[#e6f4fe] dark:bg-[#142c4e] text-[#0284c7] dark:text-[#38bdf8]">
              <FileQuestion size={28} />
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b1f3a] dark:text-[#eef5fd] mb-3">
              {t.articles.notFoundTitle}
            </h1>
            <p className="text-sm sm:text-base text-[#4e6682] dark:text-[#9cb6d3] max-w-md mx-auto mb-7 leading-relaxed">
              {t.articles.notFoundDesc}
            </p>
            <Link href={`/${locale}/articles`} className="btn-primary inline-flex items-center gap-2 text-sm">
              <BackArrow size={15} />
              {t.articles.backToArticles}
            </Link>
          </div>
        ) : status === 'error' ? (
          <div className="rounded-3xl border border-red-200 dark:border-red-900/50 bg-white dark:bg-[#0f1f38] p-10 text-center shadow-lg">
            <AlertCircle size={36} className="mx-auto text-red-500 mb-3" />
            <h1 className="text-xl font-extrabold text-[#0b1f3a] dark:text-[#eef5fd] mb-2">
              {t.articles.errorTitle}
            </h1>
            <p className="text-sm text-[#4e6682] dark:text-[#9cb6d3] mb-6">{t.articles.errorDesc}</p>
            <button
              type="button"
              onClick={() => void loadArticle(slug)}
              className="btn-primary inline-flex items-center gap-2 text-sm"
            >
              <RefreshCw size={15} />
              {t.articles.retry}
            </button>
          </div>
        ) : article ? (
          <article className="space-y-8">
            <div className="rounded-3xl border border-[#dce7f4] dark:border-[#1e3558] bg-white dark:bg-[#0f1f38] overflow-hidden shadow-[0_14px_42px_rgba(8,28,58,0.09)]">
              {/* Cover Image */}
              <div className="p-4 sm:p-6 pb-0">
                <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#07162b] border border-[#e5eef7] dark:border-[#1c3355]">
                  <img
                    src={article.cover_url}
                    alt={article.cover_alt || article.title}
                    width={1200}
                    height={750}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              {/* Safe Formatted Body */}
              <div className="p-6 sm:p-10 pt-8">
                <ArticleBody content={article.content || ''} />
              </div>
            </div>

            {/* Matching Deep-Navy Bottom CTA */}
            <div className="rounded-3xl bg-gradient-to-br from-[#04142c] via-[#072959] to-[#044a8a] p-7 sm:p-9 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-xl border border-[#1a457a]">
              <div className="flex items-center gap-4 max-w-xl">
                <div className="hidden sm:grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/10 border border-white/20 p-2">
                  <img src="/logo-light.png" alt="دعيدر" className="h-full w-full object-contain" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-black">{t.articles.ctaTitle}</h2>
                  <p className="text-sm text-[#cde4fb] leading-relaxed">{t.articles.ctaDesc}</p>
                </div>
              </div>
              <Link
                href={`/${locale}/request`}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#0284c7] to-[#0ea5e9] hover:from-[#0ea5e9] hover:to-[#38bdf8] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg transition-all shrink-0"
              >
                {t.nav.requestService}
                <ForwardArrow size={16} />
              </Link>
            </div>
          </article>
        ) : null}
      </div>
    </div>
  )
}
