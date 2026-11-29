'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Inbox,
  RefreshCw,
  XCircle,
} from 'lucide-react'
import type { AdminLocale, HubOrder, HubRelease } from '../types'
import { adminApi } from '../api'
import { formatDate, formatPiastersEGP } from '../i18n'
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

type ReqTab = 'all' | 'under_review' | 'awaiting_transfer' | 'needs_info' | 'approved' | 'rejected'
type KindFilter = 'all' | 'system' | 'consultation' | 'system-management' | 'demo'

export function RequestsView({
  locale,
  onDataChanged,
  notify,
}: {
  locale: AdminLocale
  onDataChanged: () => void
  notify: (type: 'success' | 'error' | 'info' | 'warning', title: string, description?: string) => void
}) {
  const ar = locale === 'ar'
  const [orders, setOrders] = useState<HubOrder[]>([])
  const [releases, setReleases] = useState<HubRelease[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<ReqTab>('all')
  const [kindFilter, setKindFilter] = useState<KindFilter>('all')

  const [selected, setSelected] = useState<HubOrder | null>(null)
  const [decision, setDecision] = useState<{
    order: HubOrder
    action: 'approve' | 'reject' | 'request-info'
  } | null>(null)
  const [busy, setBusy] = useState(false)

  const loadAll = async () => {
    setLoading(true)
    setError('')
    try {
      const [o, r] = await Promise.all([adminApi.getHubOrders(), adminApi.getHubReleases().catch(() => [])])
      setOrders(o)
      setReleases(r)
    } catch (e) {
      setError(e instanceof Error ? e.message : ar ? 'تعذر تحميل الطلبات' : 'Failed to load orders')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const hasPublishedRelease = releases.some((r) => r.published === 1)

  const orderKindLabel = (o: HubOrder) => {
    const kind = String(o.snapshot?.kind || '')
    if (kind === 'consultation') return ar ? 'طلب استشارة' : 'Consultation'
    if (kind === 'system-management') return ar ? 'طلب إدارة سيستم' : 'System Mgmt Request'
    return o.snapshot?.product || (ar ? 'طلب نظام برمجي' : 'Software System Order')
  }

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (tab !== 'all' && o.status !== tab) return false
      const kind = String(o.snapshot?.kind || '')
      const isDemo = o.snapshot?.paymentMode === 'demo'
      if (kindFilter === 'consultation' && kind !== 'consultation') return false
      if (kindFilter === 'system-management' && kind !== 'system-management') return false
      if (kindFilter === 'demo' && !isDemo) return false
      if (kindFilter === 'system' && (kind === 'consultation' || kind === 'system-management')) return false
      return true
    })
  }, [orders, tab, kindFilter])

  const executeDecision = async (reason: string) => {
    if (!decision) return
    setBusy(true)
    try {
      await adminApi.reviewHubOrder(decision.order.id, decision.action, reason)
      notify('success', ar ? 'تم تحديث حالة الطلب بنجاح' : 'Order status updated')
      setDecision(null)
      setSelected(null)
      await loadAll()
      onDataChanged()
    } catch (e) {
      notify('error', ar ? 'تعذر تنفيذ القرار' : 'Action failed', e instanceof Error ? e.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  const columns: DataTableColumn<HubOrder>[] = [
    {
      id: 'num',
      header: ar ? 'رقم الطلب' : 'Order #',
      sortValue: (o) => o.order_number,
      render: (o) => (
        <div>
          <p className="font-mono text-xs font-black text-slate-900 dark:text-white" dir="ltr">
            {o.order_number}
          </p>
          <p className="text-xs text-slate-500">{orderKindLabel(o)}</p>
        </div>
      ),
    },
    {
      id: 'customer',
      header: ar ? 'العميل' : 'Customer',
      sortValue: (o) => o.name,
      render: (o) => (
        <div>
          <p className="font-bold text-slate-900 dark:text-white">{o.name}</p>
          <p className="text-xs text-slate-500" dir="ltr">
            {o.email}
          </p>
        </div>
      ),
    },
    {
      id: 'total',
      header: ar ? 'القيمة' : 'Total',
      sortValue: (o) => o.snapshot?.total || 0,
      render: (o) => (
        <div className="whitespace-nowrap">
          <p className="font-extrabold text-[#008CCF]">
            {o.snapshot?.total != null ? formatPiastersEGP(o.snapshot.total, locale) : '—'}
          </p>
          {o.snapshot?.paymentMode === 'demo' && (
            <div className="mt-1">
              <StatusBadge status="demo" locale={locale} />
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'status',
      header: ar ? 'الحالة' : 'Status',
      sortValue: (o) => o.status,
      render: (o) => <StatusBadge status={o.status} locale={locale} />,
    },
    {
      id: 'date',
      header: ar ? 'التاريخ' : 'Date',
      sortValue: (o) => o.created_at,
      render: (o) => <span className="whitespace-nowrap text-xs text-slate-500">{formatDate(o.created_at, locale, true)}</span>,
    },
    {
      id: 'actions',
      header: ar ? 'تفاصيل' : 'Details',
      align: 'end',
      render: (o) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setSelected(o)
          }}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#008CCF] hover:text-[#008CCF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>{ar ? 'مراجعة' : 'Inspect'}</span>
        </button>
      ),
    },
  ]

  const canActOnSelected =
    selected && ['under_review', 'needs_info', 'awaiting_transfer'].includes(selected.status)
  const selectedIsDemo = selected?.snapshot?.paymentMode === 'demo'
  const selectedIsServiceOnly = ['consultation', 'system-management'].includes(String(selected?.snapshot?.kind || ''))

  return (
    <div className="space-y-5">
      <PageHeader
        title={ar ? 'مركز الطلبات والاستشارات' : 'Requests & Consultations Center'}
        description={
          ar
            ? 'جميع طلبات الأنظمة البرمجية، الاستشارات، وطلبات إدارة السيستم بحالات مترجمة بالكامل وضوابط أمان كاملة.'
            : 'All Hub software orders, consultations, and service requests with full Arabic/English statuses and safety guards.'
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
          title={ar ? 'إجمالي الطلبات' : 'Total Requests'}
          value={orders.length}
          icon={<Inbox className="h-5 w-5" />}
          tone="brand"
        />
        <StatCard
          title={ar ? 'قيد المراجعة' : 'Under Review'}
          value={orders.filter((o) => o.status === 'under_review').length}
          icon={<Inbox className="h-5 w-5" />}
          tone="warning"
          onClick={() => setTab('under_review')}
        />
        <StatCard
          title={ar ? 'تم اعتمادها' : 'Approved'}
          value={orders.filter((o) => o.status === 'approved').length}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
          onClick={() => setTab('approved')}
        />
        <StatCard
          title={ar ? 'مرفوضة' : 'Rejected'}
          value={orders.filter((o) => o.status === 'rejected').length}
          icon={<XCircle className="h-5 w-5" />}
          tone="danger"
          onClick={() => setTab('rejected')}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTabs
          active={tab}
          onChange={setTab}
          tabs={[
            { id: 'all', label: ar ? 'الكل' : 'All', count: orders.length },
            { id: 'under_review', label: ar ? 'قيد المراجعة' : 'Under Review', count: orders.filter((o) => o.status === 'under_review').length },
            { id: 'awaiting_transfer', label: ar ? 'بانتظار التحويل' : 'Awaiting Transfer', count: orders.filter((o) => o.status === 'awaiting_transfer').length },
            { id: 'needs_info', label: ar ? 'استكمال بيانات' : 'Needs Info', count: orders.filter((o) => o.status === 'needs_info').length },
            { id: 'approved', label: ar ? 'معتمدة' : 'Approved', count: orders.filter((o) => o.status === 'approved').length },
            { id: 'rejected', label: ar ? 'مرفوضة' : 'Rejected', count: orders.filter((o) => o.status === 'rejected').length },
          ]}
        />
        <select
          aria-label={ar ? 'نوع الطلب' : 'Request kind'}
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as KindFilter)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-[#0D1D33] dark:text-slate-200"
        >
          <option value="all">{ar ? 'كل الأنواع' : 'All Types'}</option>
          <option value="system">{ar ? 'الأنظمة البرمجية' : 'Software Systems'}</option>
          <option value="consultation">{ar ? 'الاستشارات' : 'Consultations'}</option>
          <option value="system-management">{ar ? 'طلبات إدارة السيستم' : 'System Mgmt Requests'}</option>
          <option value="demo">{ar ? 'الطلبات التجريبية فقط' : 'Demo Orders Only'}</option>
        </select>
      </div>

      <DataTable
        rows={filtered}
        columns={columns}
        rowKey={(o) => o.id}
        locale={locale}
        loading={loading}
        searchPlaceholder={ar ? 'ابحث برقم الطلب، اسم العميل، أو البريد...' : 'Search order #, customer, or email...'}
        searchFilter={(o, q) =>
          o.order_number.toLowerCase().includes(q) ||
          o.name.toLowerCase().includes(q) ||
          o.email.toLowerCase().includes(q)
        }
        onRowClick={(o) => setSelected(o)}
        emptyTitle={ar ? 'لا توجد طلبات مطابقة' : 'No matching requests'}
        emptyIcon={<Inbox className="h-6 w-6" />}
      />

      <DetailDrawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.order_number || ''}
        subtitle={selected ? `${selected.name} (${selected.email})` : ''}
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-900/60">
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'الحالة' : 'Status'}</p>
                <div className="mt-1">
                  <StatusBadge status={selected.status} locale={locale} />
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'القيمة' : 'Total'}</p>
                <p className="mt-1 text-base font-black text-[#008CCF]">
                  {selected.snapshot?.total != null ? formatPiastersEGP(selected.snapshot.total, locale) : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'الخدمة / المنتج' : 'Product / Kind'}</p>
                <p className="mt-1 font-bold">{orderKindLabel(selected)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'تاريخ الطلب' : 'Created'}</p>
                <p className="mt-1 text-xs font-bold">{formatDate(selected.created_at, locale, true)}</p>
              </div>
              {selected.snapshot?.transferSourcePhone && (
                <div className="col-span-2">
                  <p className="text-xs font-bold text-slate-500">{ar ? 'رقم المحوّل منه' : 'Transfer Source Phone'}</p>
                  <p className="mt-1 font-mono text-sm font-black" dir="ltr">
                    {selected.snapshot.transferSourcePhone}
                  </p>
                </div>
              )}
              {selected.snapshot?.note && (
                <div className="col-span-2">
                  <p className="text-xs font-bold text-slate-500">{ar ? 'ملاحظة العميل' : 'Customer Note'}</p>
                  <p className="mt-1 text-xs leading-6">{selected.snapshot.note}</p>
                </div>
              )}
            </div>

            {selectedIsDemo && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {ar
                    ? 'طلب تجريبي (Demo) — ممنوع اعتماده كدفعة حقيقية أو إنشاء اشتراك تجاري منه.'
                    : 'Demo order — cannot be approved as a real payment or create a paid subscription.'}
                </span>
              </div>
            )}

            {!selectedIsDemo && !selectedIsServiceOnly && !hasPublishedRelease && canActOnSelected && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {ar
                    ? 'تنبيه أمان: لا يوجد إصدار منشور حاليًا في قسم «الإصدارات». انشر إصدارًا قبل اعتماد أي طلب نظام تجاري.'
                    : 'Safety gate: No published release exists. Publish a release before approving commercial software orders.'}
                </span>
              </div>
            )}

            {selected.rejection_reason && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <strong>{ar ? 'سبب الرفض:' : 'Rejection reason:'}</strong> {selected.rejection_reason}
              </div>
            )}
            {selected.admin_note && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <strong>{ar ? 'ملاحظة الإدارة:' : 'Admin note:'}</strong> {selected.admin_note}
              </div>
            )}

            {canActOnSelected && (
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  disabled={busy || selectedIsDemo || (!selectedIsServiceOnly && !hasPublishedRelease)}
                  onClick={() => setDecision({ order: selected, action: 'approve' })}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {selectedIsServiceOnly
                    ? ar
                      ? 'اعتماد الطلب (بدون تفعيل اشتراك تلقائي)'
                      : 'Approve Request (No Auto Sub)'
                    : ar
                      ? 'اعتماد الدفع وإصدار الاشتراك'
                      : 'Approve & Issue Subscription'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setDecision({ order: selected, action: 'request-info' })}
                  className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
                >
                  {ar ? 'طلب استكمال بيانات' : 'Request Info'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setDecision({ order: selected, action: 'reject' })}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                >
                  {ar ? 'رفض الطلب' : 'Reject'}
                </button>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      <ConfirmDialog
        open={!!decision}
        onClose={() => setDecision(null)}
        onConfirm={executeDecision}
        busy={busy}
        danger={decision?.action === 'reject'}
        requireReason={decision?.action !== 'approve'}
        reasonLabel={
          decision?.action === 'request-info'
            ? ar
              ? 'اكتب البيانات المطلوبة من العميل (٤ أحرف على الأقل):'
              : 'Required info message (min 4 chars):'
            : ar
              ? 'اكتب سبب الرفض ليظهر للعميل (٤ أحرف على الأقل):'
              : 'Rejection reason (min 4 chars):'
        }
        title={
          decision?.action === 'approve'
            ? ar
              ? 'تأكيد اعتماد الطلب'
              : 'Approve Request'
            : decision?.action === 'request-info'
              ? ar
                ? 'طلب استكمال بيانات'
                : 'Request Info'
              : ar
                ? 'رفض الطلب'
                : 'Reject Request'
        }
        message={
          decision?.action === 'approve'
            ? ar
              ? `تأكيد اعتماد الطلب ${decision.order.order_number} للعميل «${decision.order.name}»؟`
              : `Approve order ${decision.order.order_number} for "${decision.order.name}"?`
            : ar
              ? `تنفيذ الإجراء على الطلب ${decision?.order.order_number}؟`
              : `Apply decision to order ${decision?.order.order_number}?`
        }
        confirmLabel={ar ? 'تأكيد' : 'Confirm'}
        cancelLabel={ar ? 'إلغاء' : 'Cancel'}
      />
    </div>
  )
}
