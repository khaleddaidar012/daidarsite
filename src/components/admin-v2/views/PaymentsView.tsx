'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Eye,
  RefreshCw,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import type {
  AdminLocale,
  DomainRequestRow,
  EmployeeRenewalRequestRow,
  HubOrder,
  StorePaymentRequestRow,
} from '../types'
import { adminApi } from '../api'
import { formatDate, formatMoneyEGP, formatPiastersEGP } from '../i18n'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import {
  ConfirmDialog,
  DetailDrawer,
  ErrorBanner,
  PageHeader,
  SectionTabs,
  StatCard,
  StatusBadge,
} from '../ui/Primitives'

type PaymentTab = 'pending' | 'approved' | 'rejected' | 'all'
type PaymentSource = 'all' | 'store_payment' | 'employee_renewal' | 'domain' | 'hub_order'

interface UnifiedPaymentRow {
  uid: string
  source: Exclude<PaymentSource, 'all'>
  id: string
  title: string
  subtitle: string
  amountLabel: string
  amountSort: number
  status: string
  normalizedGroup: 'pending' | 'approved' | 'rejected'
  createdAt: number | string
  isDemo?: boolean
  hasProof: boolean
  duplicateKey: string
  raw: any
}

export function PaymentsView({
  locale,
  onDataChanged,
  notify,
}: {
  locale: AdminLocale
  onDataChanged: () => void
  notify: (type: 'success' | 'error' | 'info' | 'warning', title: string, description?: string) => void
}) {
  const ar = locale === 'ar'
  const [storeReqs, setStoreReqs] = useState<StorePaymentRequestRow[]>([])
  const [empReqs, setEmpReqs] = useState<EmployeeRenewalRequestRow[]>([])
  const [domainReqs, setDomainReqs] = useState<DomainRequestRow[]>([])
  const [hubOrders, setHubOrders] = useState<HubOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<PaymentTab>('pending')
  const [sourceFilter, setSourceFilter] = useState<PaymentSource>('all')

  // 2-Pane Payment Review Panel (DetailDrawer max-w-4xl)
  const [selected, setSelected] = useState<UnifiedPaymentRow | null>(null)
  const [proofUrl, setProofUrl] = useState('')
  const [proofIsObjectUrl, setProofIsObjectUrl] = useState(false)
  const [proofLoading, setProofLoading] = useState(false)
  const [zoomed, setZoomed] = useState(false)
  const [reviewBusy, setReviewBusy] = useState(false)

  // Confirm Dialog for Approve / Reject / Request Info
  const [confirmDecision, setConfirmDecision] = useState<{
    row: UnifiedPaymentRow
    action: 'approve' | 'reject' | 'request-info'
  } | null>(null)

  const clearProof = () => {
    if (proofUrl && proofIsObjectUrl) {
      URL.revokeObjectURL(proofUrl)
    }
    setProofUrl('')
    setProofIsObjectUrl(false)
    setZoomed(false)
  }

  useEffect(() => {
    return () => {
      if (proofUrl && proofIsObjectUrl) URL.revokeObjectURL(proofUrl)
    }
  }, [proofUrl, proofIsObjectUrl])

  const loadAll = async () => {
    setLoading(true)
    setError('')
    try {
      const [sr, er, dr, ho] = await Promise.all([
        adminApi.getStorePaymentRequests().catch(() => []),
        adminApi.getEmployeeRenewalRequests().catch(() => []),
        adminApi.getDomainRequests().catch(() => []),
        adminApi.getHubOrders().catch(() => []),
      ])
      setStoreReqs(sr)
      setEmpReqs(er)
      setDomainReqs(dr)
      setHubOrders(ho)
    } catch (e) {
      setError(e instanceof Error ? e.message : ar ? 'تعذر تحميل طابور المدفوعات' : 'Failed to load payments')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const unified = useMemo<UnifiedPaymentRow[]>(() => {
    const items: UnifiedPaymentRow[] = []

    for (const r of storeReqs) {
      items.push({
        uid: `sp-${r.id}`,
        source: 'store_payment',
        id: r.id,
        title: r.store_name,
        subtitle: `${ar ? 'اشتراك متجر' : 'Store Plan'} · ${r.username}`,
        amountLabel: formatMoneyEGP(r.due_now, locale),
        amountSort: r.due_now || 0,
        status: r.status,
        normalizedGroup: r.status === 'approved' ? 'approved' : r.status === 'rejected' ? 'rejected' : 'pending',
        createdAt: r.created_at,
        hasProof: true,
        duplicateKey: `store-${r.store_id}-${r.due_now}`,
        raw: r,
      })
    }

    for (const r of empReqs) {
      items.push({
        uid: `er-${r.id}`,
        source: 'employee_renewal',
        id: r.id,
        title: r.store_name,
        subtitle: `${ar ? 'تجديد موظف' : 'Employee Renewal'} · ${r.employee_name} (${r.months} ${ar ? 'شهر' : 'mo'})`,
        amountLabel:
          r.source_payment_due_now != null
            ? formatMoneyEGP(r.source_payment_due_now, locale)
            : `${r.months} ${ar ? 'شهر' : 'mo'}`,
        amountSort: r.source_payment_due_now || 0,
        status: r.status,
        normalizedGroup: r.status === 'approved' ? 'approved' : r.status === 'rejected' ? 'rejected' : 'pending',
        createdAt: r.created_at,
        hasProof: true,
        duplicateKey: `emp-${r.store_id}-${r.months}`,
        raw: r,
      })
    }

    for (const r of domainReqs) {
      if (r.status === 'quoted') continue
      items.push({
        uid: `dm-${r.id}`,
        source: 'domain',
        id: r.id,
        title: r.domain,
        subtitle: `${ar ? 'دومين متجر' : 'Store Domain'} · ${r.store_name || r.store_id}`,
        amountLabel: formatPiastersEGP(r.total_piasters, locale),
        amountSort: (r.total_piasters || 0) / 100,
        status: r.status,
        normalizedGroup:
          r.status === 'pending'
            ? 'pending'
            : r.status === 'rejected'
              ? 'rejected'
              : 'approved',
        createdAt: r.quote_expires || Date.now(),
        hasProof: true,
        duplicateKey: `dom-${r.store_id}-${r.domain}`,
        raw: r,
      })
    }

    for (const o of hubOrders) {
      const kind = String(o.snapshot?.kind || '')
      if (kind === 'consultation') continue
      const isDemo = o.snapshot?.paymentMode === 'demo'
      items.push({
        uid: `ho-${o.id}`,
        source: 'hub_order',
        id: o.id,
        title: o.order_number,
        subtitle: `${o.name} · ${o.snapshot?.product || kind || 'Daidar Hub'}`,
        amountLabel: o.snapshot?.total != null ? formatPiastersEGP(o.snapshot.total, locale) : '—',
        amountSort: (o.snapshot?.total || 0) / 100,
        status: o.status,
        normalizedGroup:
          o.status === 'approved' ? 'approved' : o.status === 'rejected' ? 'rejected' : 'pending',
        createdAt: o.created_at,
        isDemo,
        hasProof: false,
        duplicateKey: `hub-${o.user_id}-${o.snapshot?.total || 0}`,
        raw: o,
      })
    }

    return items.sort((a, b) => {
      const ta = typeof a.createdAt === 'number' ? a.createdAt : new Date(a.createdAt).getTime() || 0
      const tb = typeof b.createdAt === 'number' ? b.createdAt : new Date(b.createdAt).getTime() || 0
      return tb - ta
    })
  }, [storeReqs, empReqs, domainReqs, hubOrders, ar, locale])

  const duplicateCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const item of unified) {
      if (item.normalizedGroup === 'pending') {
        map.set(item.duplicateKey, (map.get(item.duplicateKey) || 0) + 1)
      }
    }
    return map
  }, [unified])

  const filtered = useMemo(() => {
    return unified.filter((item) => {
      if (tab !== 'all' && item.normalizedGroup !== tab) return false
      if (sourceFilter !== 'all' && item.source !== sourceFilter) return false
      return true
    })
  }, [unified, tab, sourceFilter])

  const openPanel = (item: UnifiedPaymentRow) => {
    clearProof()
    setSelected(item)
  }

  const loadProof = async (item: UnifiedPaymentRow) => {
    clearProof()
    setProofLoading(true)
    try {
      if (item.source === 'store_payment') {
        const blob = await adminApi.getStorePaymentProofBlob(item.id)
        setProofUrl(URL.createObjectURL(blob))
        setProofIsObjectUrl(true)
      } else if (item.source === 'employee_renewal') {
        const blob = await adminApi.getEmployeeRenewalProofBlob(item.id)
        setProofUrl(URL.createObjectURL(blob))
        setProofIsObjectUrl(true)
      } else if (item.source === 'domain') {
        const res = await adminApi.domainRequestAction(item.id, 'proof')
        if (!res?.proof) {
          notify('warning', ar ? 'لا يوجد إيصال مرفوع لهذا الطلب' : 'No receipt uploaded')
        } else {
          setProofUrl(res.proof)
          setProofIsObjectUrl(false)
        }
      }
    } catch (e) {
      notify('error', ar ? 'تعذر تحميل الإيصال' : 'Failed to load receipt', e instanceof Error ? e.message : undefined)
    } finally {
      setProofLoading(false)
    }
  }

  const executeDecision = async (reason: string) => {
    if (!confirmDecision || reviewBusy) return
    const { row, action } = confirmDecision
    setReviewBusy(true)
    try {
      if (row.source === 'store_payment') {
        await adminApi.reviewStorePaymentRequest(row.id, action === 'approve' ? 'approved' : 'rejected')
      } else if (row.source === 'employee_renewal') {
        await adminApi.reviewEmployeeRenewalRequest(row.id, action === 'approve' ? 'approved' : 'rejected')
      } else if (row.source === 'domain') {
        await adminApi.domainRequestAction(row.id, 'review', {
          status: action === 'approve' ? 'approved' : 'rejected',
          note: reason,
        })
      } else if (row.source === 'hub_order') {
        await adminApi.reviewHubOrder(row.id, action, reason)
      }
      notify('success', ar ? 'تم تنفيذ قرار مراجعة الدفع بنجاح' : 'Payment decision recorded')
      setConfirmDecision(null)
      setSelected(null)
      clearProof()
      await loadAll()
      onDataChanged()
    } catch (e) {
      notify('error', ar ? 'تعذر تنفيذ الإجراء' : 'Review failed', e instanceof Error ? e.message : undefined)
    } finally {
      setReviewBusy(false)
    }
  }

  const sourceLabel = (s: UnifiedPaymentRow['source']) => {
    if (s === 'store_payment') return ar ? 'اشتراك متجر' : 'Store Payment'
    if (s === 'employee_renewal') return ar ? 'تجديد موظف' : 'Employee Renewal'
    if (s === 'domain') return ar ? 'دومين متجر' : 'Domain'
    return ar ? 'طلب نظام هب' : 'Hub Order'
  }

  const columns: DataTableColumn<UnifiedPaymentRow>[] = [
    {
      id: 'title',
      header: ar ? 'العميل / المتجر' : 'Entity',
      sortValue: (r) => r.title,
      render: (r) => (
        <div className="min-w-0 md:min-w-[180px]">
          <div className="flex items-center gap-2">
            <p className="font-extrabold text-slate-900 dark:text-white">{r.title}</p>
            {r.isDemo && <StatusBadge status="demo" locale={locale} />}
            {(duplicateCounts.get(r.duplicateKey) || 0) > 1 && r.normalizedGroup === 'pending' && (
              <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-black text-amber-800">
                {ar ? 'احتمال تكرار' : 'Possible dup'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">{r.subtitle}</p>
        </div>
      ),
    },
    {
      id: 'source',
      header: ar ? 'المصدر' : 'Source',
      render: (r) => (
        <span className="whitespace-nowrap rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {sourceLabel(r.source)}
        </span>
      ),
    },
    {
      id: 'amount',
      header: ar ? 'المبلغ' : 'Amount',
      sortValue: (r) => r.amountSort,
      render: (r) => <span className="whitespace-nowrap font-extrabold text-[#008CCF]">{r.amountLabel}</span>,
    },
    {
      id: 'status',
      header: ar ? 'الحالة' : 'Status',
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge status={r.status} locale={locale} />,
    },
    {
      id: 'date',
      header: ar ? 'التاريخ' : 'Date',
      render: (r) => <span className="whitespace-nowrap text-xs text-slate-500">{formatDate(r.createdAt, locale, true)}</span>,
    },
    {
      id: 'actions',
      header: ar ? 'مراجعة' : 'Review',
      align: 'end',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            openPanel(r)
          }}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#008CCF]/10 px-3 py-1.5 text-xs font-extrabold text-[#008CCF] hover:bg-[#008CCF] hover:text-white dark:bg-[#008CCF]/20 dark:text-[#38BDF8]"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>{ar ? 'فتح لوحة المراجعة' : 'Review'}</span>
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title={ar ? 'مركز مراجعة المدفوعات' : 'Payment Review Center'}
        description={
          ar
            ? 'طابور موحد لمراجعة إيصالات المتاجر، تجديدات الموظفين، الدومينات، وطلبات الأنظمة مع عارض إيصال مكبّر وحماية ضد النقرات المزدوجة.'
            : 'Unified verification hub with side-by-side receipt zoom, duplicate detection, and double-click locking.'
        }
        actions={
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1D33] dark:text-slate-200"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{ar ? 'تحديث' : 'Refresh'}</span>
          </button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadAll()} />}

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard
          title={ar ? 'بانتظار المراجعة' : 'Pending Review'}
          value={unified.filter((i) => i.normalizedGroup === 'pending').length}
          icon={<CreditCard className="h-5 w-5" />}
          tone="warning"
          onClick={() => setTab('pending')}
        />
        <StatCard
          title={ar ? 'معتمدة' : 'Approved'}
          value={unified.filter((i) => i.normalizedGroup === 'approved').length}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
          onClick={() => setTab('approved')}
        />
        <StatCard
          title={ar ? 'مرفوضة' : 'Rejected'}
          value={unified.filter((i) => i.normalizedGroup === 'rejected').length}
          icon={<XCircle className="h-5 w-5" />}
          tone="danger"
          onClick={() => setTab('rejected')}
        />
        <StatCard
          title={ar ? 'إجمالي السجلات' : 'Total Records'}
          value={unified.length}
          icon={<CreditCard className="h-5 w-5" />}
          tone="neutral"
          onClick={() => setTab('all')}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTabs
          active={tab}
          onChange={setTab}
          tabs={[
            { id: 'pending', label: ar ? 'بانتظار المراجعة' : 'Pending', count: unified.filter((i) => i.normalizedGroup === 'pending').length },
            { id: 'approved', label: ar ? 'المعتمدة' : 'Approved', count: unified.filter((i) => i.normalizedGroup === 'approved').length },
            { id: 'rejected', label: ar ? 'المرفوضة' : 'Rejected', count: unified.filter((i) => i.normalizedGroup === 'rejected').length },
            { id: 'all', label: ar ? 'الكل' : 'All', count: unified.length },
          ]}
        />
        <select
          aria-label={ar ? 'تصفية حسب المصدر' : 'Filter by source'}
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value as PaymentSource)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-[#0D1D33] dark:text-slate-200"
        >
          <option value="all">{ar ? 'كل المصادر' : 'All Sources'}</option>
          <option value="store_payment">{ar ? 'إيصالات اشتراكات المتاجر' : 'Store Subscription Receipts'}</option>
          <option value="employee_renewal">{ar ? 'تجديدات الموظفين' : 'Employee Renewals'}</option>
          <option value="domain">{ar ? 'إيصالات الدومينات' : 'Domain Receipts'}</option>
          <option value="hub_order">{ar ? 'طلبات الأنظمة البرمجية' : 'Hub System Orders'}</option>
        </select>
      </div>

      <DataTable
        rows={filtered}
        columns={columns}
        rowKey={(r) => r.uid}
        locale={locale}
        loading={loading}
        searchPlaceholder={ar ? 'ابحث باسم المتجر، الدومين، أو رقم الطلب...' : 'Search store, domain, or order number...'}
        searchFilter={(r, q) =>
          r.title.toLowerCase().includes(q) ||
          r.subtitle.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q)
        }
        onRowClick={(r) => openPanel(r)}
        emptyTitle={ar ? 'لا توجد مدفوعات في هذا العرض' : 'No payments in this view'}
        emptyIcon={<CreditCard className="h-6 w-6" />}
      />

      {/* 2-Pane Desktop PaymentReviewPanel */}
      <DetailDrawer
        open={!!selected}
        onClose={() => {
          clearProof()
          setSelected(null)
        }}
        widthClass="max-w-4xl"
        title={selected ? `${sourceLabel(selected.source)} — ${selected.title}` : ''}
        subtitle={selected?.subtitle}
      >
        {selected && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Metadata & Decision Pane */}
            <div className="space-y-4 lg:col-span-5">
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">{ar ? 'الحالة' : 'Status'}</span>
                  <StatusBadge status={selected.status} locale={locale} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">{ar ? 'المبلغ' : 'Amount'}</span>
                  <span className="text-lg font-black text-[#008CCF]">{selected.amountLabel}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">{ar ? 'التاريخ' : 'Created'}</span>
                  <span className="text-xs font-bold">{formatDate(selected.createdAt, locale, true)}</span>
                </div>
                {selected.source === 'hub_order' && selected.raw?.snapshot?.transferSourcePhone && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">{ar ? 'رقم المحوّل منه' : 'Sender Phone'}</span>
                    <span className="font-mono text-xs font-black" dir="ltr">
                      {selected.raw.snapshot.transferSourcePhone}
                    </span>
                  </div>
                )}
              </div>

              {(duplicateCounts.get(selected.duplicateKey) || 0) > 1 && selected.normalizedGroup === 'pending' && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {ar
                      ? 'تنبيه: يوجد أكثر من طلب معلق بنفس الجهة والمبلغ. تأكد من عدم اعتماد نفس التحويل مرتين.'
                      : 'Warning: Multiple pending requests share this entity & amount. Verify before approving.'}
                  </span>
                </div>
              )}

              {selected.isDemo && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {ar
                      ? 'هذا طلب تجريبي (Demo) — لا يمكن اعتماده كدفعة حقيقية وفق سياسات الأمان.'
                      : 'Demo order — cannot be approved as a real commercial payment.'}
                  </span>
                </div>
              )}

              {selected.normalizedGroup === 'pending' && (
                <div className="space-y-2 pt-2">
                  <button
                    type="button"
                    disabled={reviewBusy || selected.isDemo}
                    onClick={() => setConfirmDecision({ row: selected, action: 'approve' })}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{ar ? 'اعتماد الدفع يدويًا' : 'Approve Payment'}</span>
                  </button>
                  {selected.source === 'hub_order' && (
                    <button
                      type="button"
                      disabled={reviewBusy}
                      onClick={() => setConfirmDecision({ row: selected, action: 'request-info' })}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                    >
                      <span>{ar ? 'طلب استكمال بيانات من العميل' : 'Request Additional Info'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={reviewBusy}
                    onClick={() => setConfirmDecision({ row: selected, action: 'reject' })}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>{ar ? 'رفض الطلب' : 'Reject Payment'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Receipt Viewer Pane (Loaded On Demand Only) */}
            <div className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/50 lg:col-span-7">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  {ar ? 'معاينة إيصال التحويل' : 'Transfer Receipt Viewer'}
                </h3>
                <div className="flex items-center gap-2">
                  {proofUrl && (
                    <button
                      type="button"
                      onClick={() => setZoomed((z) => !z)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold dark:border-slate-700 dark:bg-slate-800"
                    >
                      {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
                      <span>{zoomed ? (ar ? 'تصغير' : 'Fit') : ar ? 'تكبير' : 'Zoom'}</span>
                    </button>
                  )}
                  {selected.hasProof && (
                    <button
                      type="button"
                      disabled={proofLoading}
                      onClick={() => void loadProof(selected)}
                      className="rounded-lg bg-[#008CCF] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0073AC] disabled:opacity-50"
                    >
                      {proofLoading ? '...' : proofUrl ? (ar ? 'تحديث الإيصال' : 'Reload') : ar ? 'عرض صورة الإيصال' : 'Load Receipt'}
                    </button>
                  )}
                </div>
              </div>

              <div className="flex min-h-[280px] flex-1 items-center justify-center overflow-auto rounded-xl border border-dashed border-slate-300 bg-white p-3 dark:border-slate-700 dark:bg-[#071324]">
                {!selected.hasProof ? (
                  <p className="max-w-xs text-center text-xs text-slate-500">
                    {ar
                      ? 'طلبات الأنظمة البرمجية تُراجع عبر رقم المحوّل منه وسجل التحويل البنكي / إنستاباي.'
                      : 'Hub orders are verified via transfer source phone & bank/InstaPay statement.'}
                  </p>
                ) : proofUrl ? (
                  <img
                    src={proofUrl}
                    alt={ar ? 'إيصال التحويل' : 'Transfer receipt'}
                    onClick={() => setZoomed((z) => !z)}
                    className={`cursor-zoom-in rounded-lg object-contain transition ${
                      zoomed ? 'max-w-none w-[150%]' : 'max-h-[420px] max-w-full'
                    }`}
                  />
                ) : (
                  <div className="text-center">
                    <p className="text-xs font-bold text-slate-500">
                      {ar ? 'اضغط «عرض صورة الإيصال» لتحميل الصورة عند الحاجة.' : 'Click "Load Receipt" to fetch the image on demand.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>

      <ConfirmDialog
        open={!!confirmDecision}
        onClose={() => setConfirmDecision(null)}
        onConfirm={executeDecision}
        busy={reviewBusy}
        danger={confirmDecision?.action === 'reject'}
        requireReason={
          (confirmDecision?.row.source === 'hub_order' && confirmDecision.action !== 'approve') ||
          (confirmDecision?.row.source === 'domain' && confirmDecision.action === 'reject')
        }
        reasonLabel={
          confirmDecision?.action === 'request-info'
            ? ar
              ? 'اكتب المعلومات المطلوبة من العميل (٤ أحرف على الأقل):'
              : 'Information requested from customer (min 4 chars):'
            : ar
              ? 'سبب الرفض الذي سيظهر للعميل (٤ أحرف على الأقل):'
              : 'Rejection reason shown to customer (min 4 chars):'
        }
        title={
          confirmDecision?.action === 'approve'
            ? ar
              ? 'تأكيد اعتماد الدفع'
              : 'Confirm Payment Approval'
            : confirmDecision?.action === 'request-info'
              ? ar
                ? 'طلب استكمال بيانات'
                : 'Request Info'
              : ar
                ? 'تأكيد رفض الطلب'
                : 'Confirm Rejection'
        }
        message={
          confirmDecision?.action === 'approve'
            ? ar
              ? `هل تأكدت من وصول المبلغ (${confirmDecision.row.amountLabel}) فعليًا لـ «${confirmDecision.row.title}»؟`
              : `Confirm receipt of ${confirmDecision.row.amountLabel} for "${confirmDecision.row.title}"?`
            : ar
              ? `هل تريد تنفيذ هذا القرار على طلب «${confirmDecision?.row.title}»؟`
              : `Apply this decision to "${confirmDecision?.row.title}"?`
        }
        confirmLabel={ar ? 'تأكيد القرار' : 'Confirm Decision'}
        cancelLabel={ar ? 'إلغاء' : 'Cancel'}
      />
    </div>
  )
}
