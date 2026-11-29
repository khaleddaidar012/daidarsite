'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight, Calendar, Tag } from 'lucide-react'
import { getTranslations } from '@/locales'
import type { Locale } from '@/types'

export interface PublicArticleSummary {
  id: string
  slug: string
  title: string
  excerpt: string
  content?: string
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
  const isRTL = locale === 'ar'
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight
  const categoryName =
    locale === 'ar' ? article.category_name_ar : article.category_name_en || article.category_name_ar

  return (
    <Link
      href={`/${locale}/articles/${article.slug}`}
      className="group rounded-2xl bg-white dark:bg-[#0f1f38] border border-[#dce7f4] dark:border-[#1e3558] overflow-hidden flex flex-col h-full
                 shadow-[0_6px_22px_rgba(10,30,60,0.06)] hover:shadow-[0_18px_40px_rgba(2,132,199,0.18)]
                 hover:border-[#7dd3fc] dark:hover:border-[#38bdf8]/60 hover:-translate-y-1 transition-all duration-300"
      aria-label={article.title}
    >
      {/* Fixed 16:10 Cover with Floating Category Pill */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#07162b] border-b border-[#e5eef7] dark:border-[#1c3355]">
        <img
          src={article.cover_url}
          alt={article.cover_alt || article.title}
          loading="lazy"
          decoding="async"
          width={800}
          height={500}
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <span className="absolute top-3 start-3 inline-flex items-center gap-1.5 rounded-full bg-[#061c3a]/85 border border-[#7dd3fc]/35 px-3 py-1 text-[11px] font-extrabold text-[#e0f2fe] backdrop-blur-md shadow-sm">
          <Tag size={11} className="text-[#38bdf8]" />
          {categoryName}
        </span>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
        <div>
          <time
            dateTime={new Date(article.published_at).toISOString()}
            className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#617a97] dark:text-[#8ea9c7] mb-2.5"
          >
            <Calendar size={12} className="text-[#0284c7] dark:text-[#38bdf8]" />
            {formatArticleDate(article.published_at, locale)}
          </time>

          <h3 className="font-extrabold text-[#0b1f3a] dark:text-[#eef5fd] text-base sm:text-[17px] leading-snug mb-2 group-hover:text-[#0284c7] dark:group-hover:text-[#38bdf8] transition-colors line-clamp-2">
            {article.title}
          </h3>

          <p className="text-xs sm:text-[13.5px] text-[#4e6682] dark:text-[#9cb6d3] leading-relaxed line-clamp-3">
            {article.excerpt}
          </p>
        </div>

        <div className="mt-5 pt-3.5 border-t border-[#ebf2fa] dark:border-[#1a3052] flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0284c7] dark:text-[#38bdf8] group-hover:gap-2.5 transition-all">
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
    <div className="rounded-2xl border border-[#dce7f4] dark:border-[#1e3558] bg-white dark:bg-[#0f1f38] overflow-hidden animate-pulse">
      <div className="aspect-[16/10] w-full bg-[#e4eef8] dark:bg-[#162a48]" />
      <div className="p-6 space-y-3">
        <div className="h-4 w-24 rounded bg-[#eaf2fa] dark:bg-[#1a3052]" />
        <div className="h-5 w-4/5 rounded bg-[#e4eef8] dark:bg-[#1a3052]" />
        <div className="h-4 w-full rounded bg-[#eaf2fa] dark:bg-[#1a3052]" />
        <div className="h-4 w-2/3 rounded bg-[#eaf2fa] dark:bg-[#1a3052]" />
      </div>
    </div>
  )
}
