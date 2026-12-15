'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Calculator, FileSpreadsheet, Search, Store, Wrench } from 'lucide-react'
import type { Locale } from '@/types'
import { LISTED_FREE_TOOLS, TOOL_CATEGORIES, type ToolCategoryId } from '@/data/tools'

function CategoryIcon({ id }: { id: ToolCategoryId }) {
  if (id === 'cost') return <Store size={18} />
  if (id === 'commerce') return <Calculator size={18} />
  if (id === 'practical') return <Wrench size={18} />
  return <FileSpreadsheet size={18} />
}

export function ToolsHubClient({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight
  const [selectedCat, setSelectedCat] = useState<'all' | ToolCategoryId>('all')
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase()
  const matches = (t: (typeof LISTED_FREE_TOOLS)[number]) => {
    if (selectedCat !== 'all' && t.categoryId !== selectedCat) return false
    if (!q) return true
    return (
      t.titleAr.toLowerCase().includes(q) ||
      t.titleEn.toLowerCase().includes(q) ||
      t.shortDescAr.toLowerCase().includes(q) ||
      t.shortDescEn.toLowerCase().includes(q)
    )
  }

  const visibleCategories = TOOL_CATEGORIES.filter((c) => selectedCat === 'all' || c.id === selectedCat)

  return (
    <div className="space-y-10">
      {/* Search + Category Pills */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1d36] p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search
            size={18}
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 text-slate-400"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr
                ? 'ابحث عن أداة... (مثال: هامش الربح، واتساب، QR، فاتورة، Excel)'
                : 'Search tools... (e.g., profit margin, WhatsApp, QR, invoice, Excel)'
            }
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] ps-11 pe-4 py-3 text-sm font-medium text-[#071B33] dark:text-white focus:border-[#0099DC] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-bold border transition-colors ${
              selectedCat === 'all'
                ? 'bg-[#0099DC] text-white border-[#0099DC]'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#0099DC]'
            }`}
          >
            {isAr ? `الكل (${LISTED_FREE_TOOLS.length})` : `All (${LISTED_FREE_TOOLS.length})`}
          </button>
          {TOOL_CATEGORIES.map((cat) => {
            const count = LISTED_FREE_TOOLS.filter((t) => t.categoryId === cat.id).length
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCat(cat.id)}
                className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-bold border transition-colors ${
                  selectedCat === cat.id
                    ? 'bg-[#0099DC] text-white border-[#0099DC]'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#0099DC]'
                }`}
              >
                {isAr ? `${cat.labelAr} (${count})` : `${cat.labelEn} (${count})`}
              </button>
            )
          })}
        </div>
      </div>

      {/* Categorized Tool Grids */}
      <div className="space-y-12">
        {visibleCategories.map((cat) => {
          const catTools = LISTED_FREE_TOOLS.filter((t) => t.categoryId === cat.id && matches(t))
          if (!catTools.length) return null
          return (
            <section key={cat.id} id={cat.id}>
              <div className="flex items-center gap-3 mb-5">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#0099DC]/10 text-[#0099DC] dark:text-[#38D5FF]">
                  <CategoryIcon id={cat.id} />
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-[#071B33] dark:text-white">
                  {isAr ? cat.labelAr : cat.labelEn}
                </h2>
                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-bold text-slate-500">
                  {catTools.length}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {catTools.map((tool) => (
                  <Link
                    key={tool.slug}
                    href={`/${locale}/tools/${tool.slug}`}
                    className="group flex flex-col justify-between rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1d36] p-5 hover:border-[#0099DC] hover:shadow-lg transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                          {isAr ? tool.badgeAr : tool.badgeEn}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-black text-[#071B33] dark:text-white mb-2 group-hover:text-[#0099DC] transition-colors">
                        {isAr ? tool.titleAr : tool.titleEn}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {isAr ? tool.shortDescAr : tool.shortDescEn}
                      </p>
                    </div>
                    <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0099DC] dark:text-[#38D5FF]">
                      <span>{isAr ? 'افتح الأداة' : 'Open Tool'}</span>
                      <Arrow size={15} />
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
