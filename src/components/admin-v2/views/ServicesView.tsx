'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Link2,
  Plus,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import type { AdminLocale, ServiceSubscriptionRow, WorkspacePayload } from '../types'
import { adminApi } from '../api'
import { formatCairoHour, formatMoneyEGP, formatPiastersEGP } from '../i18n'
import { serviceEndDate, systemManagementPlans } from '@/lib/system-management'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import {
  ActionMenu,
  ConfirmDialog,
  DetailDrawer,
  ErrorBanner,
  FormModal,
  PageHeader,
  SectionTabs,
  StatCard,
  StatusBadge,
} from '../ui/Primitives'

type ServiceFilter = 'all' | 'active' | 'cancelled'

export function ServicesView({
  locale,
  workspace,
  initialAction,
  onClearAction,
  onDataChanged,
  notify,
}: {
  locale: AdminLocale
  workspace: WorkspacePayload | null
  initialAction?: string
  onClearAction?: () => void
  onDataChanged: () => void
  notify: (type: 'success' | 'error' | 'info' | 'warning', title: string, description?: string) => void
}) {
  const ar = locale === 'ar'
  const [rows, setRows] = useState<ServiceSubscriptionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<ServiceFilter>('all')

  // Create Drawer
  const [createOpen, setCreateOpen] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [phone, setPhone] = useState('')
  const [hours, setHours] = useState(1)
  const [startHour, setStartHour] = useState(18)
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [months, setMonths] = useState(1)
  const [paymentMethod, setPaymentMethod] = useState<'instapay' | 'vodafone' | 'manual'>('instapay')
  const [paymentReceived, setPaymentReceived] = useState(true)
  const [amountInput, setAmountInput] = useState('800')
  const [note, setNote] = useState('')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')

  // Cancel confirm
  const [cancelTarget, setCancelTarget] = useState<ServiceSubscriptionRow | null>(null)
  const [cancelBusy, setCancelBusy] = useState(false)

  // Ownership Link modal
  const [linkTarget, setLinkTarget] = useState<ServiceSubscriptionRow | null>(null)
  const [linkCustomerId, setLinkCustomerId] = useState('')
  const [linkBusy, setLinkBusy] = useState(false)

  const loadAll = async () => {
    setLoading(true)
    setError('')
    try {
      setRows(await adminApi.getServiceSubscriptions())
    } catch (e) {
      setError(e instanceof Error ? e.message : ar ? 'تعذر تحميل اشتراكات الخدمة' : 'Failed to load service subscriptions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (initialAction === 'create') {
      setCreateOpen(true)
      onClearAction?.()
    }
  }, [initialAction, onClearAction])

  const selectedPlan = systemManagementPlans.find((p) => p.hours === hours) || systemManagementPlans[0]
  const expectedTotalEgp = selectedPlan.price * months
  const computedEndDate = useMemo(() => {
    try {
      return serviceEndDate(startDate, months)
    } catch {
      return '—'
    }
  }, [startDate, months])

  const validStartHours = useMemo(() => {
    const list: number[] = []
    for (let h = 18; h + hours <= 24; h++) list.push(h)
    return list
  }, [hours])

  useEffect(() => {
    if (!validStartHours.includes(startHour)) {
      setStartHour(validStartHours[0] || 18)
    }
  }, [validStartHours, startHour])

  useEffect(() => {
    setAmountInput(String(expectedTotalEgp))
  }, [expectedTotalEgp])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateError('')
    if (!customerName.trim() || !phone.trim()) {
      setCreateError(ar ? 'أدخل اسم العميل ورقم الهاتف.' : 'Enter customer name and phone.')
      return
    }
    const amountPiasters = Math.round(Number(amountInput) * 100)
    if (paymentReceived && amountPiasters !== expectedTotalEgp * 100) {
      setCreateError(
        ar
          ? `المبلغ المستلم يجب أن يطابق الإجمالي المحسوب (${formatMoneyEGP(expectedTotalEgp, locale)}).`
          : `Amount received must match expected total (${formatMoneyEGP(expectedTotalEgp, locale)}).`
      )
      return
    }

    setCreating(true)
    try {
      await adminApi.createServiceSubscription({
        operation_key: crypto.randomUUID(),
        customer_name: customerName.trim(),
        phone: phone.trim(),
        hours,
        start_hour: startHour,
        start_date: startDate,
        months,
        payment_method: paymentMethod,
        note: note.trim(),
        payment_received: paymentReceived,
        amount_received_piasters: paymentReceived ? amountPiasters : 0,
      })
      notify('success', ar ? `تم تسجيل اشتراك خدمة «${customerName.trim()}»` : `Created subscription for "${customerName.trim()}"`)
      setCreateOpen(false)
      setCustomerName('')
      setPhone('')
      setNote('')
      await loadAll()
      onDataChanged()
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : ar ? 'تعذر حفظ الاشتراك' : 'Failed to save subscription')
    } finally {
      setCreating(false)
    }
  }

  const confirmCancel = async () => {
    if (!cancelTarget) return
    setCancelBusy(true)
    try {
      await adminApi.cancelServiceSubscription(cancelTarget.id)
      notify('success', ar ? 'تم إلغاء اشتراك الخدمة' : 'Service subscription cancelled')
      setCancelTarget(null)
      await loadAll()
      onDataChanged()
    } catch (err) {
      notify('error', ar ? 'تعذر الإلغاء' : 'Cancellation failed', err instanceof Error ? err.message : undefined)
    } finally {
      setCancelBusy(false)
    }
  }

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!linkTarget || !linkCustomerId) return
    setLinkBusy(true)
    try {
      await adminApi.linkServiceOwnership(linkCustomerId, linkTarget.id)
      notify('success', ar ? 'تم ربط ملكية الخدمة بحساب العميل صراحةً' : 'Service linked to customer account')
      setLinkTarget(null)
      setLinkCustomerId('')
      onDataChanged()
    } catch (err) {
      notify('error', ar ? 'تعذر الربط' : 'Link failed', err instanceof Error ? err.message : undefined)
    } finally {
      setLinkBusy(false)
    }
  }

  const linkedResourceIds = useMemo(() => {
    return new Set((workspace?.links || []).map((l) => l.resource_id))
  }, [workspace])

  const filtered = useMemo(() => {
    if (tab === 'active') return rows.filter((r) => r.status === 'active')
    if (tab === 'cancelled') return rows.filter((r) => r.status !== 'active')
    return rows
  }, [rows, tab])

  const columns: DataTableColumn<ServiceSubscriptionRow>[] = [
    {
      id: 'customer',
      header: ar ? 'العميل' : 'Customer',
      sortValue: (r) => r.customer_name,
      render: (r) => (
        <div>
          <p className="font-extrabold text-slate-900 dark:text-white">{r.customer_name}</p>
          <p className="font-mono text-xs text-slate-500" dir="ltr">
            {r.phone}
          </p>
        </div>
      ),
    },
    {
      id: 'schedule',
      header: ar ? 'الموعد اليومي (القاهرة)' : 'Daily Schedule (Cairo)',
      render: (r) => (
        <div className="whitespace-nowrap">
          <p className="text-xs font-extrabold text-slate-900 dark:text-white">
            {r.hours} {ar ? 'ساعة يوميًا' : 'hr/day'}
          </p>
          <p className="text-xs text-slate-500">
            {formatCairoHour(r.start_hour, locale)} ← {formatCairoHour(r.end_hour, locale)}
          </p>
        </div>
      ),
    },
    {
      id: 'period',
      header: ar ? 'فترة الاشتراك' : 'Period',
      sortValue: (r) => r.end_date,
      render: (r) => (
        <div className="whitespace-nowrap font-mono text-xs" dir="ltr">
          {r.start_date} → {r.end_date}
        </div>
      ),
    },
    {
      id: 'amount',
      header: ar ? 'الإجمالي والدفع' : 'Total & Payment',
      sortValue: (r) => r.total_piasters,
      render: (r) => (
        <div className="whitespace-nowrap">
          <p className="font-extrabold text-[#008CCF]">{formatPiastersEGP(r.total_piasters, locale)}</p>
          <div className="mt-1 flex items-center gap-1.5">
            <StatusBadge status={r.payment_status} locale={locale} />
          </div>
        </div>
      ),
    },
    {
      id: 'status',
      header: ar ? 'الحالة والربط' : 'Status & Link',
      render: (r) => (
        <div className="flex flex-col gap-1">
          <StatusBadge status={r.status} locale={locale} />
          {linkedResourceIds.has(r.id) && <StatusBadge status="linked" locale={locale} />}
        </div>
      ),
    },
    {
      id: 'actions',
      header: ar ? 'إجراءات' : 'Actions',
      align: 'end',
      render: (r) => (
        <ActionMenu
          locale={locale}
          items={[
            ...(!linkedResourceIds.has(r.id)
              ? [
                  {
                    id: 'link',
                    label: ar ? 'ربط بحساب العميل الموحد' : 'Link to Unified Account',
                    icon: <Link2 className="h-4 w-4 text-[#008CCF]" />,
                    onClick: () => {
                      setLinkTarget(r)
                      setLinkCustomerId('')
                    },
                  },
                ]
              : []),
            ...(r.status === 'active'
              ? [
                  {
                    id: 'cancel',
                    label: ar ? 'إلغاء الاشتراك' : 'Cancel Subscription',
                    icon: <XCircle className="h-4 w-4" />,
                    danger: true,
                    onClick: () => setCancelTarget(r),
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title={ar ? 'الخدمات الأخرى — إدارة السيستم' : 'Other Services — System Management'}
        description={
          ar
            ? 'المكان الوحيد والمخصص لاشتراكات خدمة إدارة السيستم (ساعات يومية بتوقيت القاهرة ٦م–١٢ص) والربط الصريح بحسابات العملاء.'
            : 'Dedicated manager for daily Cairo-time system management subscriptions and explicit ownership linking.'
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1D33] dark:text-slate-200"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{ar ? 'تحديث' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCreateError('')
                setCreateOpen(true)
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#008CCF] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#0073AC]"
            >
              <Plus className="h-4 w-4" />
              <span>{ar ? 'إضافة اشتراك جديد' : 'Add Subscription'}</span>
            </button>
          </>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadAll()} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title={ar ? 'إجمالي الاشتراكات' : 'Total Subscriptions'}
          value={rows.length}
          icon={<Clock className="h-5 w-5" />}
          tone="brand"
        />
        <StatCard
          title={ar ? 'اشتراكات نشطة' : 'Active'}
          value={rows.filter((r) => r.status === 'active').length}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          title={ar ? 'مرتبطة بحسابات موحدة' : 'Linked to Unified Accounts'}
          value={rows.filter((r) => linkedResourceIds.has(r.id)).length}
          icon={<ShieldCheck className="h-5 w-5" />}
          tone="neutral"
        />
      </div>

      <SectionTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'all', label: ar ? 'الكل' : 'All', count: rows.length },
          { id: 'active', label: ar ? 'النشطة' : 'Active', count: rows.filter((r) => r.status === 'active').length },
          { id: 'cancelled', label: ar ? 'الملغاة / المنتهية' : 'Cancelled / Ended', count: rows.filter((r) => r.status !== 'active').length },
        ]}
      />

      <DataTable
        rows={filtered}
        columns={columns}
        rowKey={(r) => r.id}
        locale={locale}
        loading={loading}
        searchPlaceholder={ar ? 'ابحث باسم العميل أو رقم الهاتف...' : 'Search customer name or phone...'}
        searchFilter={(r, q) => r.customer_name.toLowerCase().includes(q) || r.phone.toLowerCase().includes(q)}
        emptyTitle={ar ? 'لا توجد اشتراكات إدارة سيستم' : 'No system management subscriptions'}
        emptyIcon={<Clock className="h-6 w-6" />}
      />

      {/* Add Service Subscription Drawer */}
      <DetailDrawer
        open={createOpen}
        onClose={() => !creating && setCreateOpen(false)}
        title={ar ? 'تسجيل اشتراك خدمة إدارة سيستم' : 'Add System Management Subscription'}
        subtitle={ar ? 'توقيت القاهرة ٦ مساءً – ١٢ منتصف الليل · حساب السعر مطابق للخادم.' : 'Cairo 6 PM – 12 AM · server-verified pricing.'}
        footer={
          <>
            <button
              type="button"
              disabled={creating}
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              form="create-service-sub-form"
              disabled={creating}
              className="rounded-xl bg-[#008CCF] px-5 py-2 text-sm font-bold text-white hover:bg-[#0073AC] disabled:opacity-50"
            >
              {creating ? '...' : ar ? 'تسجيل الاشتراك' : 'Save Subscription'}
            </button>
          </>
        }
      >
        <form id="create-service-sub-form" onSubmit={handleCreate} className="space-y-4">
          {createError && <ErrorBanner message={createError} />}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold">
              {ar ? 'اسم العميل *' : 'Customer Name *'}
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <label className="text-sm font-bold">
              {ar ? 'رقم الهاتف *' : 'Phone *'}
              <input
                required
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01012345678"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <label className="text-sm font-bold">
              {ar ? 'باقة الساعات اليومية' : 'Daily Hours Plan'}
              <select
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
              >
                {systemManagementPlans.map((p) => (
                  <option key={p.hours} value={p.hours}>
                    {p.hours} {ar ? 'ساعة' : 'hr'} — {formatMoneyEGP(p.price, locale)}/{ar ? 'شهر' : 'mo'}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-bold">
              {ar ? 'وقت البداية (القاهرة)' : 'Start Hour (Cairo)'}
              <select
                value={startHour}
                onChange={(e) => setStartHour(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
              >
                {validStartHours.map((h) => (
                  <option key={h} value={h}>
                    {formatCairoHour(h, locale)} ← {formatCairoHour(h + hours, locale)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-bold">
              {ar ? 'تاريخ البداية' : 'Start Date'}
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <label className="text-sm font-bold">
              {ar ? 'المدة (بالأشهر)' : 'Duration (Months)'}
              <select
                value={months}
                onChange={(e) => setMonths(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
              >
                {[1, 2, 3, 6, 12].map((m) => (
                  <option key={m} value={m}>
                    {m} {ar ? 'شهر' : 'month(s)'}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-bold">
              {ar ? 'وسيلة الدفع' : 'Payment Method'}
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="instapay">InstaPay</option>
                <option value="vodafone">{ar ? 'فودافون كاش' : 'Vodafone Cash'}</option>
                <option value="manual">{ar ? 'تحصيل يدوي / نقدي' : 'Manual / Cash'}</option>
              </select>
            </label>
            <label className="text-sm font-bold">
              {ar ? 'المبلغ المستلم (ج.م)' : 'Amount Received (EGP)'}
              <input
                type="number"
                step="0.01"
                disabled={!paymentReceived}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
          </div>

          <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-bold dark:border-slate-800 dark:bg-slate-900">
            <input
              type="checkbox"
              checked={paymentReceived}
              onChange={(e) => setPaymentReceived(e.target.checked)}
              className="h-4 w-4 accent-[#008CCF]"
            />
            <span>{ar ? 'تم استلام المبلغ كاملًا وتأكيده' : 'Full payment received and verified'}</span>
          </label>

          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs dark:border-sky-900 dark:bg-sky-950/30">
            <p className="font-extrabold text-[#008CCF] dark:text-[#38BDF8]">
              {ar ? 'الإجمالي المحسوب:' : 'Calculated Total:'} {formatMoneyEGP(expectedTotalEgp, locale)}
            </p>
            <p className="mt-1 text-slate-600 dark:text-slate-300">
              {ar ? 'ينتهي في:' : 'Ends on:'} <span dir="ltr">{computedEndDate}</span>
            </p>
          </div>

          <label className="block text-sm font-bold">
            {ar ? 'ملاحظات إدارية داخلية (لا تظهر للعميل)' : 'Internal Staff Note (private)'}
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
        </form>
      </DetailDrawer>

      {/* Link Ownership Modal */}
      <FormModal
        open={!!linkTarget}
        onClose={() => !linkBusy && setLinkTarget(null)}
        title={ar ? 'ربط الخدمة بحساب العميل الموحد' : 'Link Service Ownership'}
        subtitle={ar ? 'الربط يتم صراحةً فقط بعد التحقق من ملكية العميل؛ لا يتم الربط بالاسم أو الهاتف تلقائيًا.' : 'Explicit ownership linking only — never auto-linked by name or phone.'}
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              disabled={linkBusy}
              onClick={() => setLinkTarget(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              form="link-service-form"
              disabled={linkBusy || !linkCustomerId}
              className="rounded-xl bg-[#008CCF] px-5 py-2 text-sm font-bold text-white hover:bg-[#0073AC] disabled:opacity-50"
            >
              {linkBusy ? '...' : ar ? 'تأكيد الربط' : 'Confirm Link'}
            </button>
          </>
        }
      >
        {linkTarget && (
          <form id="link-service-form" onSubmit={handleLinkSubmit} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-3.5 text-xs dark:bg-slate-900">
              <p className="font-extrabold text-slate-900 dark:text-white">{linkTarget.customer_name}</p>
              <p className="mt-0.5 text-slate-500">
                {linkTarget.hours} {ar ? 'ساعة يوميًا' : 'hr/day'} · {linkTarget.start_date} → {linkTarget.end_date}
              </p>
            </div>
            <label className="block text-sm font-bold">
              {ar ? 'اختر حساب العميل الموحد *' : 'Select Unified Customer Account *'}
              <select
                required
                value={linkCustomerId}
                onChange={(e) => setLinkCustomerId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">{ar ? '— اختر العميل —' : '— Select Customer —'}</option>
                {(workspace?.customers || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.email})
                  </option>
                ))}
              </select>
            </label>
          </form>
        )}
      </FormModal>

      <ConfirmDialog
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={confirmCancel}
        busy={cancelBusy}
        danger
        title={ar ? 'تأكيد إلغاء اشتراك الخدمة' : 'Cancel Service Subscription'}
        message={
          ar
            ? `هل تريد إلغاء اشتراك إدارة السيستم للعميل «${cancelTarget?.customer_name}»؟`
            : `Cancel system management subscription for "${cancelTarget?.customer_name}"?`
        }
        confirmLabel={ar ? 'تأكيد الإلغاء' : 'Cancel Subscription'}
        cancelLabel={ar ? 'تراجع' : 'Keep Active'}
      />
    </div>
  )
}
