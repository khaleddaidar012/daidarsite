'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight, Calendar, Clock, Tag } from 'lucide-react'
import { getTranslations } from '@/locales'
import type { Locale } from '@/types'

export interface PublicArticleSummary {
  id: string
  slug: string
  title: string
  excerpt: string
  content?: string
  reading_minutes?: number
  category_id: string
  category_slug: string
  category_name_ar: string
  category_name_en: string
  cover_url: string
  cover_alt: string
  published_at: number
  updated_at: number
}

export interface PublicArticleCategory {
  id: string
  slug: string
  name_ar: string
  name_en: string
  article_count?: number
}

export function formatArticleDate(timestamp: number, locale: Locale): string {
  return new Date(timestamp).toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-US', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function ArticleCard({
  article,
  locale,
}: {
  article: PublicArticleSummary
  locale: Locale
}) {
  const t = getTranslations(locale)
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const categoryName = isAr
    ? article.category_name_ar
    : article.category_name_en || article.category_name_ar
  const readMins =
    typeof article.reading_minutes === 'number' && article.reading_minutes > 0
      ? article.reading_minutes
      : null

  return (
    <Link
      href={`/${locale}/articles/${article.slug}`}
      className="group rounded-[24px] bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1b3457] overflow-hidden flex flex-col h-full shadow-[0_8px_26px_rgba(7,27,51,0.05)] hover:shadow-[0_20px_44px_rgba(0,153,220,0.15)] hover:border-[#7cd4fa] dark:hover:border-[#38D5FF]/60 hover:-translate-y-1 transition-all duration-300"
      aria-label={article.title}
    >
      {/* Fixed 16:10 Cover with Floating Category Pill */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#071B33] border-b border-[#e5eef7] dark:border-[#1a3357]">
        <img
          src={article.cover_url}
          alt={article.cover_alt || article.title}
          loading="lazy"
          decoding="async"
          width={800}
          height={500}
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <span className="absolute top-3.5 start-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#071B33]/90 border border-[#38D5FF]/35 px-3 py-1 text-[11px] font-extrabold text-[#e4f4ff] backdrop-blur-md shadow-sm">
          <Tag size={11} className="text-[#38D5FF]" />
          {categoryName}
        </span>
      </div>

      {/* Body */}
      <div className="p-6 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-bold text-[#5a7594] dark:text-[#8eaac7] mb-3">
            <time
              dateTime={new Date(article.published_at).toISOString()}
              className="inline-flex items-center gap-1.5"
            >
              <Calendar size={12} className="text-[#0099DC] dark:text-[#38D5FF]" />
              {formatArticleDate(article.published_at, locale)}
            </time>
            {readMins && (
              <span className="inline-flex items-center gap-1">
                <Clock size={12} className="text-[#0099DC] dark:text-[#38D5FF]" />
                {isAr ? `${readMins} د قراءة` : `${readMins} min read`}
              </span>
            )}
          </div>

          <h3 className="font-black text-[#071B33] dark:text-[#f0f7ff] text-base sm:text-[17.5px] leading-snug mb-2.5 group-hover:text-[#0099DC] dark:group-hover:text-[#38D5FF] transition-colors line-clamp-2">
            {article.title}
          </h3>

          <p className="text-xs sm:text-sm text-[#4a6684] dark:text-[#9cb8d6] leading-relaxed line-clamp-3">
            {article.excerpt}
          </p>
        </div>

        <div className="mt-5 pt-4 border-t border-[#ebf2fa] dark:border-[#173052] flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#0099DC] dark:text-[#38D5FF] group-hover:gap-2.5 transition-all">
            {t.articles.readArticle}
            <ArrowIcon size={14} />
          </span>
        </div>
      </div>
    </Link>
  )
}

export function ArticleCardSkeleton() {
  return (
    <div className="rounded-[24px] border border-[#dce8f5] dark:border-[#1b3457] bg-white dark:bg-[#0c1d35] overflow-hidden animate-pulse">
      <div className="aspect-[16/10] w-full bg-[#e4eef8] dark:bg-[#142b4c]" />
      <div className="p-6 space-y-3">
        <div className="h-4 w-28 rounded bg-[#eaf2fa] dark:bg-[#1a3052]" />
        <div className="h-5 w-4/5 rounded bg-[#e4eef8] dark:bg-[#1a3052]" />
        <div className="h-4 w-full rounded bg-[#eaf2fa] dark:bg-[#1a3052]" />
        <div className="h-4 w-2/3 rounded bg-[#eaf2fa] dark:bg-[#1a3052]" />
      </div>
    </div>
  )
}
