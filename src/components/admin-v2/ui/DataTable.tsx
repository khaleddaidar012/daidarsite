'use client'

import React, { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, Search, X } from 'lucide-react'
import type { AdminLocale } from '../types'
import { EmptyState, PaginationChevron, SkeletonRows } from './Primitives'

export interface DataTableColumn<T> {
  id: string
  header: string
  render: (row: T) => React.ReactNode
  sortValue?: (row: T) => string | number
  widthClass?: string
  align?: 'start' | 'center' | 'end'
  hideOnMobileCard?: boolean
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  locale,
  loading = false,
  searchPlaceholder,
  searchFilter,
  toolbarExtra,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  onRowClick,
  renderMobileCard,
  defaultPageSize = 25,
}: {
  rows: T[]
  columns: DataTableColumn<T>[]
  rowKey: (row: T) => string
  locale: AdminLocale
  loading?: boolean
  searchPlaceholder?: string
  searchFilter?: (row: T, query: string) => boolean
  toolbarExtra?: React.ReactNode
  emptyTitle: string
  emptyDescription?: string
  emptyIcon?: React.ReactNode
  onRowClick?: (row: T) => void
  renderMobileCard?: (row: T) => React.ReactNode
  defaultPageSize?: number
}) {
  const ar = locale === 'ar'
  const [query, setQuery] = useState('')
  const [sortCol, setSortCol] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(defaultPageSize)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || !searchFilter) return rows
    return rows.filter((row) => searchFilter(row, q))
  }, [rows, query, searchFilter])

  const sorted = useMemo(() => {
    if (!sortCol) return filtered
    const col = columns.find((c) => c.id === sortCol)
    if (!col?.sortValue) return filtered
    return [...filtered].sort((a, b) => {
      const va = col.sortValue!(a)
      const vb = col.sortValue!(b)
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va
      }
      return sortDir === 'asc'
        ? String(va).localeCompare(String(vb), ar ? 'ar' : 'en')
        : String(vb).localeCompare(String(va), ar ? 'ar' : 'en')
    })
  }, [filtered, sortCol, sortDir, columns, ar])

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return sorted.slice(start, start + pageSize)
  }, [sorted, safePage, pageSize])

  const toggleSort = (id: string) => {
    if (sortCol !== id) {
      setSortCol(id)
      setSortDir('asc')
    } else if (sortDir === 'asc') {
      setSortDir('desc')
    } else {
      setSortCol(null)
    }
    setPage(1)
  }

  return (
    <div className="space-y-3">
      {(searchFilter || toolbarExtra) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {searchFilter ? (
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(1)
                }}
                placeholder={searchPlaceholder || (ar ? 'ابحث في الجدول...' : 'Search table...')}
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pe-9 ps-10 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-[#008CCF] focus:outline-none focus:ring-2 focus:ring-[#008CCF]/20 dark:border-slate-700 dark:bg-[#0D1D33] dark:text-white"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setPage(1)
                  }}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div />
          )}
          {toolbarExtra && <div className="flex flex-wrap items-center gap-2">{toolbarExtra}</div>}
        </div>
      )}

      {loading ? (
        <SkeletonRows rows={6} />
      ) : sorted.length === 0 ? (
        <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />
      ) : (
        <>
          {/* Desktop / Tablet Full-Width Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0D1D33] md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/95 text-xs font-extrabold text-slate-600 dark:border-slate-800 dark:bg-[#091628] dark:text-slate-300">
                  <tr>
                    {columns.map((col) => {
                      const alignCls =
                        col.align === 'center'
                          ? 'text-center'
                          : col.align === 'end'
                            ? 'text-end'
                            : 'text-start'
                      return (
                        <th
                          key={col.id}
                          className={`whitespace-nowrap px-4 py-3.5 ${alignCls} ${col.widthClass || ''}`}
                        >
                          {col.sortValue ? (
                            <button
                              type="button"
                              onClick={() => toggleSort(col.id)}
                              className="inline-flex items-center gap-1.5 font-extrabold hover:text-[#008CCF]"
                            >
                              <span>{col.header}</span>
                              {sortCol === col.id ? (
                                sortDir === 'asc' ? (
                                  <ArrowUp className="h-3.5 w-3.5 text-[#008CCF]" />
                                ) : (
                                  <ArrowDown className="h-3.5 w-3.5 text-[#008CCF]" />
                                )
                              ) : (
                                <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
                              )}
                            </button>
                          ) : (
                            col.header
                          )}
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {paginated.map((row) => (
                    <tr
                      key={rowKey(row)}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={`transition hover:bg-sky-50/40 dark:hover:bg-slate-800/50 ${
                        onRowClick ? 'cursor-pointer' : ''
                      }`}
                    >
                      {columns.map((col) => {
                        const alignCls =
                          col.align === 'center'
                            ? 'text-center'
                            : col.align === 'end'
                              ? 'text-end'
                              : 'text-start'
                        return (
                          <td
                            key={col.id}
                            className={`px-4 py-3.5 align-middle text-slate-800 dark:text-slate-200 ${alignCls} ${
                              col.widthClass || ''
                            }`}
                          >
                            {col.render(row)}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Compact Cards */}
          <div className="space-y-2.5 md:hidden">
            {paginated.map((row) =>
              renderMobileCard ? (
                <div
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33]"
                >
                  {renderMobileCard(row)}
                </div>
              ) : (
                <div
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className="space-y-2.5 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33]"
                >
                  {columns
                    .filter((c) => !c.hideOnMobileCard)
                    .map((col) => (
                      <div key={col.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="shrink-0 text-xs font-bold text-slate-500 dark:text-slate-400">
                          {col.header}
                        </span>
                        <div className="min-w-0 max-w-full">{col.render(row)}</div>
                      </div>
                    ))}
                </div>
              )
            )}
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-[#0D1D33] dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span>
                {ar
                  ? `عرض ${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, sorted.length)} من أصل ${sorted.length}`
                  : `Showing ${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, sorted.length)} of ${sorted.length}`}
              </span>
              <select
                aria-label={ar ? 'عدد الصفوف في الصفحة' : 'Rows per page'}
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value))
                  setPage(1)
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {[10, 25, 50, 100].map((n) => (
                  <option key={n} value={n}>
                    {n} / {ar ? 'صفحة' : 'page'}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <PaginationChevron dir="prev" />
              </button>
              <span className="px-2 font-bold text-slate-900 dark:text-white">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <PaginationChevron dir="next" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
