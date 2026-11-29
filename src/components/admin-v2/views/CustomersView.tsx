'use client'

import React, { useMemo, useState } from 'react'
import { Eye, Link2, RefreshCw, ShieldAlert, Trash2, UserCheck, Users } from 'lucide-react'
import type {
  AdminLocale,
  CustomerOverviewPayload,
  WorkspacePayload,
} from '../types'
import { adminApi } from '../api'
import { formatDate, formatPiastersEGP } from '../i18n'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import {
  ActionMenu,
  ConfirmDialog,
  CopyId,
  DetailDrawer,
  ErrorBanner,
  PageHeader,
  SectionTabs,
  SkeletonRows,
  StatCard,
  StatusBadge,
} from '../ui/Primitives'

type CustomerTab = 'all' | 'unified' | 'legacy_store' | 'legacy_hub' | 'unlinked'

interface CombinedCustomerRow {
  rowId: string
  kind: 'unified' | 'legacy_store' | 'legacy_hub'
  id: string
  name: string
  email: string
  active: boolean
  linked: boolean
  createdAt: number | string
  extra?: string
}

export function CustomersView({
  locale,
  workspace,
  loading,
  onRefresh,
  notify,
}: {
  locale: AdminLocale
  workspace: WorkspacePayload | null
  loading: boolean
  onRefresh: () => void
  notify: (type: 'success' | 'error' | 'info' | 'warning', title: string, description?: string) => void
}) {
  const ar = locale === 'ar'
  const [tab, setTab] = useState<CustomerTab>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedRow, setSelectedRow] = useState<CombinedCustomerRow | null>(null)
  const [overview, setOverview] = useState<CustomerOverviewPayload | null>(null)
  const [overviewLoading, setOverviewLoading] = useState(false)
  const [overviewError, setOverviewError] = useState('')
  const [deactivateTarget, setDeactivateTarget] = useState<CombinedCustomerRow | null>(null)
  const [deactivating, setDeactivating] = useState(false)

  const combinedRows = useMemo<CombinedCustomerRow[]>(() => {
    if (!workspace) return []
    const unified: CombinedCustomerRow[] = (workspace.customers || []).map((c) => ({
      rowId: `u-${c.id}`,
      kind: 'unified',
      id: c.id,
      name: c.name || '—',
      email: c.email || '—',
      active: c.active !== 0,
      linked: true,
      createdAt: c.created_at,
    }))
    const legacyStores: CombinedCustomerRow[] = (workspace.store_customers || []).map((c) => ({
      rowId: `s-${c.id}`,
      kind: 'legacy_store',
      id: c.id,
      name: c.username,
      email: c.email || '—',
      active: c.is_active !== 0,
      linked: !!c.linked,
      createdAt: c.created_at,
      extra: c.store_id || undefined,
    }))
    const legacyHub: CombinedCustomerRow[] = (workspace.hub_customers || []).map((c) => ({
      rowId: `h-${c.id}`,
      kind: 'legacy_hub',
      id: c.id,
      name: c.name || '—',
      email: c.email || '—',
      active: c.active !== 0,
      linked: !!c.linked,
      createdAt: c.created_at,
    }))
    return [...unified, ...legacyStores, ...legacyHub]
  }, [workspace])

  const filtered = useMemo(() => {
    if (tab === 'unified') return combinedRows.filter((r) => r.kind === 'unified')
    if (tab === 'legacy_store') return combinedRows.filter((r) => r.kind === 'legacy_store')
    if (tab === 'legacy_hub') return combinedRows.filter((r) => r.kind === 'legacy_hub')
    if (tab === 'unlinked') return combinedRows.filter((r) => !r.linked)
    return combinedRows
  }, [combinedRows, tab])

  const openDetails = async (row: CombinedCustomerRow) => {
    setSelectedRow(row)
    setSelectedId(row.id)
    setOverview(null)
    setOverviewError('')
    if (row.kind !== 'unified') return
    setOverviewLoading(true)
    try {
      const data = await adminApi.getCustomerOverview(row.id)
      setOverview(data)
    } catch (e) {
      setOverviewError(e instanceof Error ? e.message : ar ? 'تعذر تحميل ملف العميل' : 'Failed to load customer')
    } finally {
      setOverviewLoading(false)
    }
  }

  const confirmDeactivate = async () => {
    if (!deactivateTarget) return
    setDeactivating(true)
    try {
      await adminApi.deactivateCustomer(deactivateTarget.id)
      notify(
        'success',
        ar ? 'تم إيقاف حساب العميل بأمان' : 'Customer deactivated safely',
        ar
          ? 'تم إيقاف تسجيل الدخول مع الاحتفاظ الكامل بالسجلات والاشتراكات.'
          : 'Login disabled while retaining all subscriptions and records.'
      )
      setDeactivateTarget(null)
      if (selectedId === deactivateTarget.id) {
        setSelectedId(null)
        setSelectedRow(null)
      }
      onRefresh()
    } catch (e) {
      notify('error', ar ? 'تعذر إيقاف الحساب' : 'Deactivation failed', e instanceof Error ? e.message : undefined)
    } finally {
      setDeactivating(false)
    }
  }

  const columns: DataTableColumn<CombinedCustomerRow>[] = [
    {
      id: 'name',
      header: ar ? 'العميل' : 'Customer',
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="min-w-0 md:min-w-[160px]">
          <p className="font-bold text-slate-900 dark:text-white">{r.name}</p>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400" dir="ltr">
            {r.email}
          </p>
        </div>
      ),
    },
    {
      id: 'id',
      header: ar ? 'المعرف' : 'Account ID',
      render: (r) => <CopyId value={r.id} locale={locale} />,
    },
    {
      id: 'kind',
      header: ar ? 'نوع الحساب' : 'Account Type',
      sortValue: (r) => r.kind,
      render: (r) => (
        <span className="whitespace-nowrap rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {r.kind === 'unified'
            ? ar
              ? 'حساب موحد'
              : 'Unified'
            : r.kind === 'legacy_store'
              ? ar
                ? 'تاجر متجر قديم'
                : 'Legacy Store'
              : ar
                ? 'حساب هب قديم'
                : 'Legacy Hub'}
        </span>
      ),
    },
    {
      id: 'linking',
      header: ar ? 'حالة الربط' : 'Link Status',
      sortValue: (r) => (r.linked ? 1 : 0),
      render: (r) => <StatusBadge status={r.linked ? 'linked' : 'unlinked'} locale={locale} />,
    },
    {
      id: 'active',
      header: ar ? 'الحالة' : 'Status',
      sortValue: (r) => (r.active ? 1 : 0),
      render: (r) => <StatusBadge status={r.active ? 'active' : 'suspended'} locale={locale} />,
    },
    {
      id: 'created',
      header: ar ? 'تاريخ التسجيل' : 'Created',
      sortValue: (r) => (typeof r.createdAt === 'number' ? r.createdAt : new Date(r.createdAt).getTime() || 0),
      render: (r) => <span className="whitespace-nowrap text-xs text-slate-500">{formatDate(r.createdAt, locale)}</span>,
    },
    {
      id: 'actions',
      header: ar ? 'إجراءات' : 'Actions',
      align: 'end',
      render: (r) => (
        <ActionMenu
          locale={locale}
          items={[
            {
              id: 'view',
              label: ar ? 'عرض ملف العميل' : 'View profile',
              icon: <Eye className="h-4 w-4 text-[#008CCF]" />,
              onClick: () => void openDetails(r),
            },
            ...(r.kind === 'unified' && r.active
              ? [
                  {
                    id: 'deactivate',
                    label: ar ? 'إيقاف الحساب (حفظ السجلات)' : 'Deactivate (retain records)',
                    icon: <Trash2 className="h-4 w-4" />,
                    danger: true,
                    onClick: () => setDeactivateTarget(r),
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
        title={ar ? 'إدارة العملاء والحسابات' : 'Customers & Accounts'}
        description={
          ar
            ? 'عرض الحسابات الموحدة والقديمة وحالة الربط الصريح بدون أي دمج تلقائي غير مصرح.'
            : 'Manage unified and legacy accounts with strict explicit-proof linking.'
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={ar ? 'حسابات موحدة' : 'Unified Accounts'}
          value={workspace?.customers?.length || 0}
          icon={<UserCheck className="h-5 w-5" />}
          tone="brand"
          onClick={() => setTab('unified')}
        />
        <StatCard
          title={ar ? 'تجار متاجر قديمة' : 'Legacy Store Accounts'}
          value={workspace?.store_customers?.length || 0}
          icon={<Users className="h-5 w-5" />}
          tone="neutral"
          onClick={() => setTab('legacy_store')}
        />
        <StatCard
          title={ar ? 'حسابات هب قديمة' : 'Legacy Hub Accounts'}
          value={workspace?.hub_customers?.length || 0}
          icon={<Users className="h-5 w-5" />}
          tone="neutral"
          onClick={() => setTab('legacy_hub')}
        />
        <StatCard
          title={ar ? 'بانتظار إثبات الملكية والربط' : 'Unlinked Legacy'}
          value={combinedRows.filter((r) => !r.linked).length}
          icon={<Link2 className="h-5 w-5" />}
          tone="warning"
          onClick={() => setTab('unlinked')}
        />
      </div>

      <SectionTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'all', label: ar ? 'الكل' : 'All', count: combinedRows.length },
          { id: 'unified', label: ar ? 'الحسابات الموحدة' : 'Unified', count: workspace?.customers?.length || 0 },
          { id: 'legacy_store', label: ar ? 'حسابات المتاجر' : 'Legacy Stores', count: workspace?.store_customers?.length || 0 },
          { id: 'legacy_hub', label: ar ? 'حسابات هب' : 'Legacy Hub', count: workspace?.hub_customers?.length || 0 },
          { id: 'unlinked', label: ar ? 'بانتظار الربط' : 'Unlinked', count: combinedRows.filter((r) => !r.linked).length },
        ]}
      />

      <DataTable
        rows={filtered}
        columns={columns}
        rowKey={(r) => r.rowId}
        locale={locale}
        loading={loading && !workspace}
        searchPlaceholder={ar ? 'ابحث بالاسم، البريد، أو المعرف...' : 'Search by name, email, or ID...'}
        searchFilter={(r, q) =>
          r.name.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q)
        }
        onRowClick={(r) => void openDetails(r)}
        emptyTitle={ar ? 'لا يوجد عملاء مطابقون' : 'No matching customers'}
        emptyDescription={ar ? 'جرّب تغيير التبويب أو كلمة البحث.' : 'Try changing the active tab or search query.'}
        emptyIcon={<Users className="h-6 w-6" />}
      />

      {/* Customer Detail Drawer */}
      <DetailDrawer
        open={!!selectedRow}
        onClose={() => {
          setSelectedRow(null)
          setSelectedId(null)
        }}
        title={selectedRow?.name || (ar ? 'ملف العميل' : 'Customer Profile')}
        subtitle={selectedRow?.email}
        footer={
          selectedRow?.kind === 'unified' && selectedRow.active ? (
            <button
              type="button"
              onClick={() => setDeactivateTarget(selectedRow)}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
            >
              <Trash2 className="h-4 w-4" />
              <span>{ar ? 'إيقاف الحساب مع الاحتفاظ بالسجلات' : 'Deactivate Account'}</span>
            </button>
          ) : undefined
        }
      >
        {selectedRow && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'معرف الحساب' : 'Account ID'}</p>
                <div className="mt-1">
                  <CopyId value={selectedRow.id} locale={locale} max={24} />
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'حالة الحساب' : 'Status'}</p>
                <div className="mt-1">
                  <StatusBadge status={selectedRow.active ? 'active' : 'suspended'} locale={locale} />
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'حالة الربط' : 'Link Status'}</p>
                <div className="mt-1">
                  <StatusBadge status={selectedRow.linked ? 'linked' : 'unlinked'} locale={locale} />
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'تاريخ التسجيل' : 'Created'}</p>
                <p className="mt-1 text-sm font-bold">{formatDate(selectedRow.createdAt, locale, true)}</p>
              </div>
            </div>

            {selectedRow.kind !== 'unified' ? (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-extrabold">
                    {ar ? 'حساب محلي قديم — الربط يتطلب إثبات ملكية صريح' : 'Legacy local account — requires explicit proof'}
                  </p>
                  <p className="mt-1 text-xs leading-6">
                    {ar
                      ? 'وفق قواعد الأمان لا يتم دمج الحسابات القديمة تلقائيًا بالبريد أو الهاتف. يقوم العميل بتسجيل الدخول وإثبات ملكية الحساب بنفسه.'
                      : 'Per security rules, legacy accounts are never auto-merged by email or phone. The owner links explicitly by authenticating.'}
                  </p>
                </div>
              </div>
            ) : overviewLoading ? (
              <SkeletonRows rows={4} />
            ) : overviewError ? (
              <ErrorBanner message={overviewError} />
            ) : overview ? (
              <>
                <div>
                  <h3 className="mb-2.5 text-sm font-black text-slate-900 dark:text-white">
                    {ar ? `الخدمات والمنتجات المملوكة (${overview.services.length})` : `Owned Services (${overview.services.length})`}
                  </h3>
                  {overview.services.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-700">
                      {ar ? 'لا توجد خدمات مرتبطة بهذا العميل بعد.' : 'No linked services yet.'}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {overview.services.map((svc) => (
                        <div
                          key={`${svc.kind}-${svc.id}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white">{svc.name}</p>
                            <p className="text-xs text-slate-500">
                              {svc.plan} · {svc.expires_at ? `${ar ? 'ينتهي' : 'Ends'}: ${formatDate(svc.expires_at, locale)}` : ar ? 'غير مفعل بعد' : 'Pending start'}
                            </p>
                          </div>
                          <StatusBadge status={svc.status} locale={locale} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="mb-2.5 text-sm font-black text-slate-900 dark:text-white">
                    {ar ? `الطلبات السابقة (${overview.orders.length})` : `Order History (${overview.orders.length})`}
                  </h3>
                  {overview.orders.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-700">
                      {ar ? 'لا توجد طلبات مسجلة لهذا العميل.' : 'No orders recorded.'}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {overview.orders.map((ord) => (
                        <div
                          key={ord.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white">
                              {ord.order_number || ord.title || ord.id}
                            </p>
                            <p className="text-xs text-slate-500">
                              {formatDate(ord.created_at, locale, true)}
                              {typeof ord.total === 'number' ? ` · ${formatPiastersEGP(ord.total, locale)}` : ''}
                            </p>
                          </div>
                          <StatusBadge status={ord.status} locale={locale} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        )}
      </DetailDrawer>

      <ConfirmDialog
        open={!!deactivateTarget}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={confirmDeactivate}
        busy={deactivating}
        danger
        title={ar ? 'تأكيد إيقاف حساب العميل' : 'Confirm Customer Deactivation'}
        message={
          ar
            ? `سيتم إيقاف دخول الحساب «${deactivateTarget?.name}» (${deactivateTarget?.email}) مع الاحتفاظ الكامل بجميع اشتراكاته ومتاجره وسجلات التدقيق.`
            : `This will disable login for "${deactivateTarget?.name}" (${deactivateTarget?.email}) while retaining all subscriptions, stores, and audit records.`
        }
        confirmLabel={ar ? 'تأكيد الإيقاف' : 'Confirm Deactivate'}
        cancelLabel={ar ? 'إلغاء' : 'Cancel'}
      />
    </div>
  )
}
