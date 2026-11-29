'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, KeyRound, Laptop, RefreshCw, ShieldAlert, XCircle } from 'lucide-react'
import type { AdminLocale, HubCustomerWithSubs, HubTransferRequest } from '../types'
import { adminApi } from '../api'
import { formatDate } from '../i18n'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import {
  ConfirmDialog,
  CopyId,
  ErrorBanner,
  PageHeader,
  SectionTabs,
  StatCard,
  StatusBadge,
} from '../ui/Primitives'

type LicenseTab = 'transfers' | 'subscriptions'

export function LicensesView({
  locale,
  onDataChanged,
  notify,
}: {
  locale: AdminLocale
  onDataChanged: () => void
  notify: (type: 'success' | 'error' | 'info' | 'warning', title: string, description?: string) => void
}) {
  const ar = locale === 'ar'
  const [transfers, setTransfers] = useState<HubTransferRequest[]>([])
  const [customers, setCustomers] = useState<HubCustomerWithSubs[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<LicenseTab>('transfers')

  const [reviewAction, setReviewAction] = useState<{
    row: HubTransferRequest
    action: 'approve' | 'reject'
  } | null>(null)
  const [reviewBusy, setReviewBusy] = useState(false)

  const loadAll = async () => {
    setLoading(true)
    setError('')
    try {
      const [t, c] = await Promise.all([adminApi.getHubTransfers(), adminApi.getHubCustomers()])
      setTransfers(t)
      setCustomers(c)
    } catch (e) {
      setError(e instanceof Error ? e.message : ar ? 'تعذر تحميل التراخيص وطلبات النقل' : 'Failed to load licenses')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const flatLicenses = useMemo(() => {
    return customers.flatMap((c) =>
      (c.subscriptions || []).map((sub) => ({
        ...sub,
        customerName: c.name,
        customerEmail: c.email,
      }))
    )
  }, [customers])

  const executeTransferReview = async (reason: string) => {
    if (!reviewAction) return
    setReviewBusy(true)
    try {
      await adminApi.reviewHubTransfer(reviewAction.row.id, reviewAction.action, reason)
      notify(
        'success',
        reviewAction.action === 'approve'
          ? ar
            ? 'تمت الموافقة على نقل الترخيص وفك ربط الجهاز السابق'
            : 'Device transfer approved and old license revoked'
          : ar
            ? 'تم رفض طلب نقل الجهاز'
            : 'Device transfer rejected'
      )
      setReviewAction(null)
      await loadAll()
      onDataChanged()
    } catch (e) {
      notify('error', ar ? 'تعذر تنفيذ القرار' : 'Review failed', e instanceof Error ? e.message : undefined)
    } finally {
      setReviewBusy(false)
    }
  }

  const transferCols: DataTableColumn<HubTransferRequest>[] = [
    {
      id: 'customer',
      header: ar ? 'العميل' : 'Customer',
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-extrabold text-slate-900 dark:text-white">{r.name}</p>
          <p className="text-xs text-slate-500" dir="ltr">
            {r.email}
          </p>
        </div>
      ),
    },
    {
      id: 'sub',
      header: ar ? 'الاشتراك' : 'Subscription',
      render: (r) => (
        <div className="space-y-1">
          <CopyId value={r.subscription_id} locale={locale} />
          <div>
            <StatusBadge status={r.subscription_status} locale={locale} />
          </div>
        </div>
      ),
    },
    {
      id: 'reason',
      header: ar ? 'سبب طلب النقل' : 'Transfer Reason',
      render: (r) => <p className="max-w-xs text-xs leading-6 text-slate-700 dark:text-slate-300">{r.reason}</p>,
    },
    {
      id: 'date',
      header: ar ? 'تاريخ الطلب' : 'Requested',
      sortValue: (r) => r.created_at,
      render: (r) => <span className="whitespace-nowrap text-xs text-slate-500">{formatDate(r.created_at, locale, true)}</span>,
    },
    {
      id: 'actions',
      header: ar ? 'القرار' : 'Decision',
      align: 'end',
      render: (r) => (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setReviewAction({ row: r, action: 'approve' })}
            className="whitespace-nowrap rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
          >
            {ar ? 'موافقة وفك الجهاز' : 'Approve'}
          </button>
          <button
            type="button"
            onClick={() => setReviewAction({ row: r, action: 'reject' })}
            className="whitespace-nowrap rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
          >
            {ar ? 'رفض' : 'Reject'}
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title={ar ? 'التراخيص والأجهزة' : 'Licenses & Devices'}
        description={
          ar
            ? 'مراجعة طلبات نقل ترخيص الأنظمة بين الأجهزة ومتابعة اشتراكات وتراخيص العملاء الموقّعة بـ Ed25519.'
            : 'Review device transfer requests and monitor Ed25519 software licenses.'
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title={ar ? 'طلبات نقل أجهزة معلقة' : 'Pending Transfers'}
          value={transfers.length}
          icon={<ShieldAlert className="h-5 w-5" />}
          tone={transfers.length > 0 ? 'warning' : 'success'}
          onClick={() => setTab('transfers')}
        />
        <StatCard
          title={ar ? 'التراخيص النشطة' : 'Active Licenses'}
          value={flatLicenses.filter((l) => l.status === 'active').length}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
          onClick={() => setTab('subscriptions')}
        />
        <StatCard
          title={ar ? 'بانتظار أول تفعيل على جهاز' : 'Awaiting First Activation'}
          value={flatLicenses.filter((l) => l.status === 'awaiting_activation').length}
          icon={<Laptop className="h-5 w-5" />}
          tone="brand"
          onClick={() => setTab('subscriptions')}
        />
      </div>

      <SectionTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'transfers', label: ar ? 'طلبات نقل الأجهزة' : 'Device Transfer Queue', count: transfers.length },
          { id: 'subscriptions', label: ar ? 'سجل تراخيص الأنظمة' : 'System Licenses', count: flatLicenses.length },
        ]}
      />

      {tab === 'transfers' ? (
        <DataTable
          rows={transfers}
          columns={transferCols}
          rowKey={(r) => r.id}
          locale={locale}
          loading={loading}
          searchPlaceholder={ar ? 'ابحث باسم العميل أو البريد أو السبب...' : 'Search customer or reason...'}
          searchFilter={(r, q) =>
            r.name.toLowerCase().includes(q) ||
            r.email.toLowerCase().includes(q) ||
            (r.reason || '').toLowerCase().includes(q)
          }
          emptyTitle={ar ? 'لا توجد طلبات نقل أجهزة معلقة' : 'No pending device transfers'}
          emptyIcon={<KeyRound className="h-6 w-6" />}
        />
      ) : (
        <DataTable
          rows={flatLicenses}
          rowKey={(r) => r.id}
          locale={locale}
          loading={loading}
          searchPlaceholder={ar ? 'ابحث باسم العميل أو البريد أو المنتج...' : 'Search customer or product...'}
          searchFilter={(r, q) =>
            r.customerName.toLowerCase().includes(q) ||
            r.customerEmail.toLowerCase().includes(q) ||
            r.product_id.toLowerCase().includes(q)
          }
          emptyTitle={ar ? 'لا توجد تراخيص مسجلة' : 'No licenses found'}
          emptyIcon={<Laptop className="h-6 w-6" />}
          columns={[
            {
              id: 'customer',
              header: ar ? 'العميل' : 'Customer',
              sortValue: (r) => r.customerName,
              render: (r) => (
                <div>
                  <p className="font-bold">{r.customerName}</p>
                  <p className="text-xs text-slate-500" dir="ltr">
                    {r.customerEmail}
                  </p>
                </div>
              ),
            },
            {
              id: 'product',
              header: ar ? 'المنتج والنشاط' : 'Product & Activity',
              render: (r) => (
                <div>
                  <p className="font-bold">{r.snapshot?.product || r.product_id}</p>
                  <p className="text-xs text-slate-500">{r.snapshot?.activity || '—'}</p>
                </div>
              ),
            },
            {
              id: 'id',
              header: ar ? 'معرف الاشتراك' : 'License ID',
              render: (r) => <CopyId value={r.id} locale={locale} />,
            },
            {
              id: 'status',
              header: ar ? 'الحالة' : 'Status',
              render: (r) => <StatusBadge status={r.status} locale={locale} />,
            },
            {
              id: 'expiry',
              header: ar ? 'تاريخ الانتهاء' : 'Expires',
              render: (r) => (
                <span className="whitespace-nowrap text-xs text-slate-500">
                  {r.expires_at ? formatDate(r.expires_at, locale) : ar ? 'يبدأ عند أول تفعيل' : 'Starts on activation'}
                </span>
              ),
            },
          ]}
        />
      )}

      <ConfirmDialog
        open={!!reviewAction}
        onClose={() => setReviewAction(null)}
        onConfirm={executeTransferReview}
        busy={reviewBusy}
        danger={reviewAction?.action === 'reject'}
        requireReason={reviewAction?.action === 'reject'}
        reasonLabel={ar ? 'سبب رفض طلب نقل الجهاز (٤ أحرف على الأقل):' : 'Rejection reason (min 4 chars):'}
        reasonPlaceholder={ar ? 'اكتب السبب الواضح للعميل...' : 'Write a clear reason...'}
        title={
          reviewAction?.action === 'approve'
            ? ar
              ? 'تأكيد الموافقة على نقل الترخيص'
              : 'Approve Device Transfer'
            : ar
              ? 'رفض طلب نقل الجهاز'
              : 'Reject Device Transfer'
        }
        message={
          reviewAction?.action === 'approve'
            ? ar
              ? `ستؤدي الموافقة إلى فك ارتباط الجهاز القديم وإلغاء ترخيصه (revoked) للسماح للعميل «${reviewAction.row.name}» بالتفعيل على جهاز جديد.`
              : `Approving removes the old device lock and revokes its license so "${reviewAction.row.name}" can activate on a new device.`
            : ar
              ? `رفض طلب نقل الجهاز للعميل «${reviewAction?.row.name}» مع الإبقاء على الترخيص الحالي.`
              : `Reject device transfer request for "${reviewAction?.row.name}" and keep current binding.`
        }
        confirmLabel={
          reviewAction?.action === 'approve' ? (ar ? 'تأكيد النقل وفك الجهاز' : 'Approve Transfer') : ar ? 'تأكيد الرفض' : 'Reject'
        }
        cancelLabel={ar ? 'إلغاء' : 'Cancel'}
      />
    </div>
  )
}
