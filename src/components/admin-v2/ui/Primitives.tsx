'use client'

import React, { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Info,
  MoreHorizontal,
  Search,
  X,
} from 'lucide-react'
import type { AdminLocale, ToastItem } from '../types'
import { type BadgeTone, getStatusMeta, shortId } from '../i18n'

// ---------- StatusBadge ----------
const TONE_CLASSES: Record<BadgeTone, string> = {
  success:
    'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/60',
  warning:
    'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800/60',
  danger:
    'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800/60',
  info:
    'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-800/60',
  brand:
    'bg-[#008CCF]/10 text-[#0073AC] ring-[#008CCF]/25 dark:bg-[#008CCF]/20 dark:text-[#38BDF8] dark:ring-[#38BDF8]/30',
  neutral:
    'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
}

const DOT_CLASSES: Record<BadgeTone, string> = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  info: 'bg-sky-500',
  brand: 'bg-[#008CCF]',
  neutral: 'bg-slate-400',
}

export function StatusBadge({
  status,
  locale,
  labelOverride,
  toneOverride,
}: {
  status?: string | null
  locale: AdminLocale
  labelOverride?: string
  toneOverride?: BadgeTone
}) {
  const meta = getStatusMeta(status, locale)
  const tone = toneOverride || meta.tone
  const label = labelOverride || meta.label
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${TONE_CLASSES[tone]}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_CLASSES[tone]}`} />
      {label}
    </span>
  )
}

// ---------- CopyId ----------
export function CopyId({
  value,
  locale,
  max = 14,
  label,
}: {
  value?: string | null
  locale: AdminLocale
  max?: number
  label?: string
}) {
  const [copied, setCopied] = useState(false)
  if (!value) return <span className="text-slate-400">—</span>
  const copy = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = value
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }
  return (
    <button
      type="button"
      onClick={copy}
      title={value}
      className="inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs text-slate-700 transition hover:border-[#008CCF]/40 hover:bg-sky-50 hover:text-[#008CCF] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-[#38BDF8]/40 dark:hover:text-[#38BDF8]"
    >
      <span dir="ltr">{label || shortId(value, max)}</span>
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
      ) : (
        <Copy className="h-3 w-3 shrink-0 opacity-60" />
      )}
      <span className="sr-only">{locale === 'ar' ? 'نسخ المعرف' : 'Copy ID'}</span>
    </button>
  )
}

// ---------- StatCard ----------
export function StatCard({
  title,
  value,
  subtitle,
  icon,
  tone = 'brand',
  onClick,
}: {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ReactNode
  tone?: 'brand' | 'success' | 'warning' | 'danger' | 'neutral'
  onClick?: () => void
}) {
  const iconTone: Record<string, string> = {
    brand: 'bg-[#008CCF]/10 text-[#008CCF] dark:bg-[#008CCF]/20 dark:text-[#38BDF8]',
    success: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    warning: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    danger: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    neutral: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  }
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group flex w-full items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-start shadow-sm transition dark:border-slate-800 dark:bg-[#0D1D33] ${
        onClick
          ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[#008CCF]/40 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#008CCF]/40'
          : ''
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-slate-500 dark:text-slate-400">{title}</p>
        <p className="mt-1.5 text-2xl font-black tracking-tight text-slate-900 dark:text-white">{value}</p>
        {subtitle && (
          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        )}
      </div>
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconTone[tone]}`}>
        {icon}
      </div>
    </Comp>
  )
}

// ---------- PageHeader ----------
export function PageHeader({
  title,
  description,
  actions,
  badge,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
  badge?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">{title}</h1>
          {badge}
        </div>
        {description && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

// ---------- SectionTabs ----------
export function SectionTabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ id: T; label: string; count?: number }>
  active: T
  onChange: (id: T) => void
}) {
  return (
    <div className="flex max-w-full items-center gap-1.5 overflow-x-auto pb-1">
      {tabs.map((tab) => {
        const isActive = tab.id === active
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-bold transition ${
              isActive
                ? 'bg-[#008CCF] text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0D1D33] dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

// ---------- ActionMenu (3-dot dropdown) ----------
export interface ActionMenuItem {
  id: string
  label: string
  icon?: React.ReactNode
  onClick: () => void
  danger?: boolean
  disabled?: boolean
}

export function ActionMenu({
  items,
  locale,
  align = 'end',
}: {
  items: ActionMenuItem[]
  locale: AdminLocale
  align?: 'start' | 'end'
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false)
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  const visibleItems = items.filter(Boolean)
  if (!visibleItems.length) return null

  return (
    <div ref={containerRef} className="relative inline-block" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={locale === 'ar' ? 'خيارات الإجراءات' : 'Row actions'}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute top-full z-40 mt-1.5 min-w-[205px] rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-[#0D1D33] ${
            align === 'end' ? 'end-0' : 'start-0'
          }`}
        >
          {visibleItems.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                setOpen(false)
                item.onClick()
              }}
              className={`flex w-full items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-start text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                item.danger
                  ? 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {item.icon && <span className="shrink-0">{item.icon}</span>}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------- DetailDrawer ----------
export function DetailDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  widthClass = 'max-w-2xl',
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: React.ReactNode
  footer?: React.ReactNode
  widthClass?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[90] flex justify-end bg-slate-950/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`flex h-full w-full flex-col bg-white shadow-2xl dark:bg-[#0D1D33] ${widthClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-black text-slate-900 dark:text-white">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3.5 dark:border-slate-800 dark:bg-[#071324]">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

// ---------- FormModal ----------
export function FormModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = 'max-w-xl',
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: React.ReactNode
  footer?: React.ReactNode
  maxWidth?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0D1D33] ${maxWidth}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3.5 dark:border-slate-800 dark:bg-[#071324]">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

// ---------- ConfirmDialog ----------
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  cancelLabel,
  danger = false,
  busy = false,
  requireReason = false,
  reasonLabel,
  reasonPlaceholder,
  minReasonLength = 4,
}: {
  open: boolean
  onClose: () => void
  onConfirm: (reason: string) => void | Promise<void>
  title: string
  message: string
  confirmLabel: string
  cancelLabel: string
  danger?: boolean
  busy?: boolean
  requireReason?: boolean
  reasonLabel?: string
  reasonPlaceholder?: string
  minReasonLength?: number
}) {
  const [reason, setReason] = useState('')
  useEffect(() => {
    if (open) setReason('')
  }, [open])

  if (!open) return null
  const invalidReason = requireReason && reason.trim().length < minReasonLength

  return (
    <FormModal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      maxWidth="max-w-md"
      footer={
        <>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy || invalidReason}
            onClick={() => void onConfirm(reason.trim())}
            className={`rounded-xl px-4 py-2 text-sm font-bold text-white shadow-sm transition disabled:opacity-50 ${
              danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#008CCF] hover:bg-[#0073AC]'
            }`}
          >
            {busy ? '...' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              danger
                ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                : 'bg-sky-50 text-[#008CCF] dark:bg-sky-950/60 dark:text-[#38BDF8]'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{message}</p>
        </div>
        {requireReason && (
          <label className="block text-sm font-bold text-slate-800 dark:text-slate-200">
            {reasonLabel}
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={reasonPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-normal text-slate-900 focus:border-[#008CCF] focus:outline-none focus:ring-2 focus:ring-[#008CCF]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </label>
        )}
      </div>
    </FormModal>
  )
}

// ---------- MultiSelect (searchable dropdown with chips) ----------
export interface MultiSelectOption {
  value: string
  label: string
  subtitle?: string
  disabled?: boolean
  disabledReason?: string
}

export function MultiSelect({
  label,
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder,
  emptyText,
  disabled = false,
}: {
  label?: string
  options: MultiSelectOption[]
  value: string[]
  onChange: (next: string[]) => void
  placeholder: string
  searchPlaceholder: string
  emptyText: string
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const selectedSet = new Set(value)
  const filtered = options.filter((opt) => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      opt.label.toLowerCase().includes(q) ||
      opt.value.toLowerCase().includes(q) ||
      (opt.subtitle || '').toLowerCase().includes(q)
    )
  })

  const toggle = (val: string) => {
    if (selectedSet.has(val)) {
      onChange(value.filter((v) => v !== val))
    } else {
      onChange([...value, val])
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      {label && <p className="mb-1.5 text-sm font-bold text-slate-800 dark:text-slate-200">{label}</p>}
      <div
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`flex min-h-[44px] w-full flex-wrap items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm transition dark:border-slate-700 dark:bg-slate-900 ${
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-[#008CCF]'
        }`}
      >
        {value.length === 0 ? (
          <span className="text-slate-400">{placeholder}</span>
        ) : (
          value.map((val) => {
            const opt = options.find((o) => o.value === val)
            return (
              <span
                key={val}
                className="inline-flex items-center gap-1 rounded-lg bg-[#008CCF]/10 px-2 py-0.5 text-xs font-bold text-[#0073AC] dark:bg-[#008CCF]/25 dark:text-[#38BDF8]"
              >
                <span>{opt?.label || val}</span>
                {!disabled && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      toggle(val)
                    }}
                    className="rounded hover:bg-[#008CCF]/20"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            )
          })
        )}
        <ChevronDown className="ms-auto h-4 w-4 shrink-0 text-slate-400" />
      </div>

      {open && !disabled && (
        <div className="absolute start-0 top-full z-40 mt-1.5 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-[#0D1D33]">
          <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2 dark:border-slate-800">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-sm text-slate-900 focus:outline-none dark:text-white"
            />
          </div>
          <div className="max-h-56 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-slate-500">{emptyText}</p>
            ) : (
              filtered.map((opt) => {
                const checked = selectedSet.has(opt.value)
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={opt.disabled && !checked}
                    onClick={() => toggle(opt.value)}
                    className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-start text-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:hover:bg-slate-800"
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? 'border-[#008CCF] bg-[#008CCF] text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-slate-900 dark:text-white">{opt.label}</span>
                      {(opt.disabledReason || opt.subtitle) && (
                        <span className="block text-xs text-slate-500 dark:text-slate-400">
                          {opt.disabled && opt.disabledReason ? opt.disabledReason : opt.subtitle}
                        </span>
                      )}
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ---------- EmptyState / ErrorBanner / SkeletonRows ----------
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-[#0D1D33]">
      {icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          {icon}
        </div>
      )}
      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorBanner({
  message,
  onRetry,
  retryLabel,
}: {
  message: string
  onRetry?: () => void
  retryLabel?: string
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span className="font-semibold">{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
        >
          {retryLabel || 'إعادة المحاولة'}
        </button>
      )}
    </div>
  )
}

export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0D1D33]">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 py-2">
          <div className="h-9 w-9 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-1/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100 dark:bg-slate-800/60" />
          </div>
          <div className="h-6 w-20 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
        </div>
      ))}
    </div>
  )
}

// ---------- ToastHost ----------
export function ToastHost({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
}) {
  if (!toasts.length) return null
  return (
    <div className="pointer-events-none fixed bottom-5 end-5 z-[110] flex w-full max-w-sm flex-col gap-2.5">
      {toasts.map((toast) => {
        const styles =
          toast.type === 'success'
            ? 'border-emerald-200 bg-white text-slate-900 dark:border-emerald-800 dark:bg-[#0D1D33] dark:text-white'
            : toast.type === 'error'
              ? 'border-rose-200 bg-white text-slate-900 dark:border-rose-800 dark:bg-[#0D1D33] dark:text-white'
              : toast.type === 'warning'
                ? 'border-amber-200 bg-white text-slate-900 dark:border-amber-800 dark:bg-[#0D1D33] dark:text-white'
                : 'border-sky-200 bg-white text-slate-900 dark:border-sky-800 dark:bg-[#0D1D33] dark:text-white'
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="h-5 w-5 text-rose-500" />
          ) : toast.type === 'warning' ? (
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          ) : (
            <Info className="h-5 w-5 text-[#008CCF]" />
          )
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 shadow-xl ${styles}`}
          >
            <span className="mt-0.5 shrink-0">{icon}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}

export function PaginationChevron({ dir }: { dir: 'prev' | 'next' }) {
  return dir === 'prev' ? <ChevronRight className="h-4 w-4 rtl:rotate-0 ltr:rotate-180" /> : <ChevronLeft className="h-4 w-4 rtl:rotate-0 ltr:rotate-180" />
}
