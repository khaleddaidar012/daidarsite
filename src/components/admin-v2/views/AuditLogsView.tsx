'use client'

import React, { useMemo, useState } from 'react'
import { Activity, Eye, RefreshCw, ShieldCheck } from 'lucide-react'
import type { AdminLocale, AuditRow, WorkspacePayload } from '../types'
import { formatDate, translateAuditAction } from '../i18n'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import { CopyId, DetailDrawer, PageHeader, SectionTabs } from '../ui/Primitives'

type AuditCategory = 'all' | 'stores' | 'customers' | 'systems' | 'subscriptions' | 'requests' | 'other'

function sanitizeDetail(raw: string): string {
  if (!raw) return '{}'
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      const clean: Record<string, unknown> = {}
      for (const [k, v] of Object.entries(parsed)) {
        if (/pass|secret|token|key|hash|cookie|auth/i.test(k)) {
          clean[k] = '[REDACTED]'
        } else {
          clean[k] = v
        }
      }
      return JSON.stringify(clean, null, 2)
    }
  } catch {
    // Plain text detail
  }
  return raw.replace(/(token|password|secret|key)\s*[:=]\s*\S+/gi, '$1=[REDACTED]')
}

export function AuditLogsView({
  locale,
  workspace,
  loading,
  onRefresh,
}: {
  locale: AdminLocale
  workspace: WorkspacePayload | null
  loading: boolean
  onRefresh: () => void
}) {
  const ar = locale === 'ar'
  const [category, setCategory] = useState<AuditCategory>('all')
  const [selected, setSelected] = useState<AuditRow | null>(null)

  const enriched = useMemo(() => {
    return (workspace?.audit || []).map((row, idx) => {
      const translated = translateAuditAction(row.action, locale)
      return {
        ...row,
        rowId: `${row.created_at}-${row.action}-${idx}`,
        humanLabel: translated.label,
        category: translated.category,
      }
    })
  }, [workspace, locale])

  const filtered = useMemo(() => {
    if (category === 'all') return enriched
    if (category === 'other') {
      return enriched.filter((r) => !['stores', 'customers', 'systems', 'subscriptions', 'requests'].includes(r.category))
    }
    return enriched.filter((r) => r.category === category)
  }, [enriched, category])

  const columns: DataTableColumn<(typeof enriched)[number]>[] = [
    {
      id: 'desc',
      header: ar ? 'العملية الإدارية' : 'Activity Description',
      sortValue: (r) => r.humanLabel,
      render: (r) => (
        <div className="min-w-0 md:min-w-[220px]">
          <p className="font-bold text-slate-900 dark:text-white">{r.humanLabel}</p>
          <p className="font-mono text-[11px] text-slate-400" dir="ltr">
            {r.action}
          </p>
        </div>
      ),
    },
    {
      id: 'actor',
      header: ar ? 'المنفّذ' : 'Actor',
      sortValue: (r) => r.actor,
      render: (r) => <CopyId value={r.actor} locale={locale} max={18} />,
    },
    {
      id: 'entity',
      header: ar ? 'الكيان المتأثر' : 'Entity / Target',
      render: (r) => <CopyId value={r.entity} locale={locale} max={20} />,
    },
    {
      id: 'time',
      header: ar ? 'التوقيت' : 'Timestamp',
      sortValue: (r) => r.created_at,
      render: (r) => <span className="whitespace-nowrap text-xs text-slate-500">{formatDate(r.created_at, locale, true)}</span>,
    },
    {
      id: 'actions',
      header: ar ? 'تفاصيل' : 'Details',
      align: 'end',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setSelected(r)
          }}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#008CCF] hover:text-[#008CCF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>{ar ? 'عرض' : 'Inspect'}</span>
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title={ar ? 'سجل النشاط والتدقيق' : 'Audit Logs'}
        description={
          ar
            ? 'سجل واضح ومقروء بالعربية لكل العمليات الإدارية، مع إمكانية فحص التفاصيل التقنية الكاملة بأمان بدون عرض أي أسرار.'
            : 'Human-readable audit trail with technical detail inspection and automatic secret redaction.'
        }
        actions={
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1D33] dark:text-slate-200"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{ar ? 'تحديث' : 'Refresh'}</span>
          </button>
        }
      />

      <SectionTabs
        active={category}
        onChange={setCategory}
        tabs={[
          { id: 'all', label: ar ? 'الكل' : 'All', count: enriched.length },
          { id: 'stores', label: ar ? 'المتاجر' : 'Stores', count: enriched.filter((r) => r.category === 'stores').length },
          { id: 'customers', label: ar ? 'العملاء' : 'Customers', count: enriched.filter((r) => r.category === 'customers').length },
          { id: 'systems', label: ar ? 'الأنظمة' : 'Systems', count: enriched.filter((r) => r.category === 'systems').length },
          { id: 'subscriptions', label: ar ? 'الاشتراكات' : 'Subscriptions', count: enriched.filter((r) => r.category === 'subscriptions').length },
          { id: 'requests', label: ar ? 'الطلبات' : 'Requests', count: enriched.filter((r) => r.category === 'requests').length },
          { id: 'other', label: ar ? 'أخرى' : 'Other' },
        ]}
      />

      <DataTable
        rows={filtered}
        columns={columns}
        rowKey={(r) => r.rowId}
        locale={locale}
        loading={loading && !workspace}
        searchPlaceholder={ar ? 'ابحث باسم العملية، المنفذ، أو المعرف...' : 'Search action, actor, or entity ID...'}
        searchFilter={(r, q) =>
          r.humanLabel.toLowerCase().includes(q) ||
          r.action.toLowerCase().includes(q) ||
          (r.actor || '').toLowerCase().includes(q) ||
          (r.entity || '').toLowerCase().includes(q) ||
          (r.detail || '').toLowerCase().includes(q)
        }
        onRowClick={(r) => setSelected(r)}
        emptyTitle={ar ? 'لا توجد سجلات نشاط مطابقة' : 'No matching audit logs'}
        emptyIcon={<Activity className="h-6 w-6" />}
      />

      <DetailDrawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? translateAuditAction(selected.action, locale).label : ''}
        subtitle={selected ? formatDate(selected.created_at, locale, true) : ''}
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-900/60 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'الحدث التقني' : 'Action Key'}</p>
                <p className="mt-1 font-mono text-xs font-bold" dir="ltr">
                  {selected.action}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'التوقيت الدقيق' : 'Timestamp'}</p>
                <p className="mt-1 text-xs font-bold">{formatDate(selected.created_at, locale, true)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'معرف المنفّذ' : 'Actor ID'}</p>
                <div className="mt-1">
                  <CopyId value={selected.actor} locale={locale} max={28} />
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'الكيان المستهدف' : 'Target Entity'}</p>
                <div className="mt-1">
                  <CopyId value={selected.entity} locale={locale} max={28} />
                </div>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-extrabold text-slate-600 dark:text-slate-300">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>{ar ? 'التفاصيل التقنية (مُنقّاة تلقائيًا من أي أسرار)' : 'Sanitized Technical Payload'}</span>
              </div>
              <pre
                dir="ltr"
                className="max-h-96 overflow-auto rounded-2xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-sky-300 dark:border-slate-800"
              >
                {sanitizeDetail(selected.detail)}
              </pre>
            </div>
          </div>
        )}
      </DetailDrawer>
    </div>
  )
}
