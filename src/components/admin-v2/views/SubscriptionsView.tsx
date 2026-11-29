'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  PauseCircle,
  Plus,
  RefreshCw,
  Repeat,
  Search,
} from 'lucide-react'
import type {
  AdminLocale,
  EntitlementRow,
  HubCatalog,
  HubCustomerWithSubs,
  ServiceSubscriptionRow,
} from '../types'
import { adminApi } from '../api'
import { formatDate, formatPiastersEGP } from '../i18n'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import {
  ActionMenu,
  ConfirmDialog,
  CopyId,
  ErrorBanner,
  FormModal,
  PageHeader,
  SectionTabs,
  StatCard,
  StatusBadge,
} from '../ui/Primitives'

type SubTab = 'all' | 'store' | 'systems' | 'services' | 'active' | 'expired'

interface UnifiedSubRow {
  rowId: string
  category: 'store' | 'systems' | 'services'
  system: string
  resourceId: string
  ownerLabel: string
  plan: string
  status: string
  expiresAt: number | string | null
  canManageEntitlement: boolean
}

export function SubscriptionsView({
  locale,
  initialAction,
  onClearAction,
  onDataChanged,
  notify,
}: {
  locale: AdminLocale
  initialAction?: string
  onClearAction?: () => void
  onDataChanged: () => void
  notify: (type: 'success' | 'error' | 'info' | 'warning', title: string, description?: string) => void
}) {
  const ar = locale === 'ar'
  const [entitlements, setEntitlements] = useState<EntitlementRow[]>([])
  const [usersMap, setUsersMap] = useState<Map<string, { name: string; email: string }>>(new Map())
  const [services, setServices] = useState<ServiceSubscriptionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<SubTab>('all')

  // Entitlement action confirm
  const [entAction, setEntAction] = useState<{
    row: UnifiedSubRow
    action: 'renew' | 'suspend'
    months: number
  } | null>(null)
  const [entBusy, setEntBusy] = useState(false)

  // 5-Step Manual Subscription Wizard
  const [wizardOpen, setWizardOpen] = useState(false)
  const [step, setStep] = useState(1)
  const [catalog, setCatalog] = useState<HubCatalog | null>(null)
  const [hubCustomers, setHubCustomers] = useState<HubCustomerWithSubs[]>([])
  const [custSearch, setCustSearch] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [renewalId, setRenewalId] = useState('')
  const [productId, setProductId] = useState('daidar-flow')
  const [activityId, setActivityId] = useState('general')
  const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly')
  const [addonIds, setAddonIds] = useState<string[]>([])
  const [amountReceived, setAmountReceived] = useState('')
  const [wizardBusy, setWizardBusy] = useState(false)
  const [wizardError, setWizardError] = useState('')

  const loadAll = async () => {
    setLoading(true)
    setError('')
    try {
      const [eco, svc] = await Promise.all([
        adminApi.getEcosystemAdmin(),
        adminApi.getServiceSubscriptions().catch(() => []),
      ])
      setEntitlements(eco.entitlements || [])
      const map = new Map<string, { name: string; email: string }>()
      for (const u of eco.users || []) map.set(u.id, { name: u.name || '—', email: u.email || '—' })
      setUsersMap(map)
      setServices(svc)
    } catch (e) {
      setError(e instanceof Error ? e.message : ar ? 'تعذر تحميل الاشتراكات' : 'Failed to load subscriptions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openWizard = async () => {
    setWizardOpen(true)
    setStep(1)
    setWizardError('')
    setAmountReceived('')
    setRenewalId('')
    try {
      const [cat, custs] = await Promise.all([adminApi.getHubCatalog(), adminApi.getHubCustomers()])
      setCatalog(cat)
      setHubCustomers(custs)
    } catch (e) {
      setWizardError(e instanceof Error ? e.message : ar ? 'تعذر تحميل بيانات الكتالوج' : 'Failed to load catalog')
    }
  }

  useEffect(() => {
    if (initialAction === 'wizard') {
      void openWizard()
      onClearAction?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAction])

  const searchHubCustomers = async () => {
    try {
      setHubCustomers(await adminApi.getHubCustomers(custSearch))
    } catch (e) {
      setWizardError(e instanceof Error ? e.message : 'Error')
    }
  }

  const selectedCustomer = hubCustomers.find((c) => c.id === customerId)
  const selectedRenewal = selectedCustomer?.subscriptions.find((s) => s.id === renewalId)
  const availableModules = useMemo(
    () => (catalog?.modules || []).filter((m) => m.availableFor.includes(activityId)),
    [catalog, activityId]
  )
  const chosenModules = useMemo(
    () => availableModules.filter((m) => m.essential || addonIds.includes(m.id)),
    [availableModules, addonIds]
  )
  const totalPiasters = useMemo(() => {
    if (!catalog) return 0
    return chosenModules.reduce(
      (sum, m) => sum + (m.essential ? 0 : (period === 'yearly' ? m.yearlyPrice : m.monthlyPrice) || 0),
      catalog.billing[period] || 0
    )
  }, [catalog, chosenModules, period])

  const priceReady = chosenModules.every(
    (m) => m.essential || (m.priceStatus === 'approved' && m.monthlyPrice !== null && m.yearlyPrice !== null)
  )

  useEffect(() => {
    if (selectedRenewal) {
      setProductId(selectedRenewal.product_id)
      setActivityId(String(selectedRenewal.snapshot?.activityId || 'general'))
      setAddonIds((selectedRenewal.snapshot?.addons || []).map((a: any) => String(a.id)))
    }
  }, [selectedRenewal])

  const submitWizard = async () => {
    setWizardError('')
    const receivedPiasters = Math.round(Number(amountReceived) * 100)
    if (!selectedCustomer || !priceReady || receivedPiasters !== totalPiasters) {
      setWizardError(
        ar
          ? 'راجع العميل والأسعار المعتمدة وتأكد أن المبلغ المستلم يطابق الإجمالي الظاهر تمامًا.'
          : 'Verify customer, approved prices, and that received amount matches the server total.'
      )
      return
    }
    setWizardBusy(true)
    try {
      await adminApi.createManualHubSubscription({
        operationKey: crypto.randomUUID(),
        userId: selectedCustomer.id,
        productId,
        activityId,
        period,
        addons: addonIds,
        renewalSubscriptionId: renewalId || null,
        amountReceived: receivedPiasters,
      })
      notify(
        'success',
        ar
          ? `تم تسجيل الدفعة وإنشاء ${selectedRenewal ? 'التجديد' : 'الاشتراك'} بنجاح`
          : `Manual ${selectedRenewal ? 'renewal' : 'subscription'} recorded`,
        ar ? 'تبدأ مدة الاستخدام عند أول تفعيل ناجح.' : 'Duration starts on first successful activation.'
      )
      setWizardOpen(false)
      await loadAll()
      onDataChanged()
    } catch (e) {
      setWizardError(e instanceof Error ? e.message : ar ? 'تعذر تسجيل الاشتراك' : 'Failed to create subscription')
    } finally {
      setWizardBusy(false)
    }
  }

  const executeEntAction = async () => {
    if (!entAction) return
    setEntBusy(true)
    try {
      await adminApi.updateEntitlement({
        operation_id: crypto.randomUUID(),
        system: entAction.row.system,
        resource_id: entAction.row.resourceId,
        action: entAction.action,
        months: entAction.action === 'renew' ? entAction.months : undefined,
      })
      notify(
        'success',
        entAction.action === 'renew'
          ? ar
            ? `تم تمديد الاشتراك لمدة ${entAction.months} شهر`
            : `Renewed for ${entAction.months} month(s)`
          : ar
            ? 'تم إيقاف صلاحية الاشتراك'
            : 'Subscription suspended'
      )
      setEntAction(null)
      await loadAll()
      onDataChanged()
    } catch (e) {
      notify('error', ar ? 'تعذر تحديث الاشتراك' : 'Update failed', e instanceof Error ? e.message : undefined)
    } finally {
      setEntBusy(false)
    }
  }

  const combinedRows = useMemo<UnifiedSubRow[]>(() => {
    const fromEco: UnifiedSubRow[] = entitlements.map((e) => {
      const user = usersMap.get(e.user_id)
      const cat: 'store' | 'systems' = e.system === 'store' ? 'store' : 'systems'
      return {
        rowId: `${e.system}-${e.resource_id}`,
        category: cat,
        system: e.system,
        resourceId: e.resource_id,
        ownerLabel: user ? `${user.name} (${user.email})` : e.user_id,
        plan: e.plan || e.system,
        status: e.status,
        expiresAt: e.expires_at ?? null,
        canManageEntitlement: true,
      }
    })
    const fromSvc: UnifiedSubRow[] = services.map((s) => ({
      rowId: `svc-${s.id}`,
      category: 'services',
      system: 'system-management',
      resourceId: s.id,
      ownerLabel: `${s.customer_name} (${s.phone})`,
      plan: ar ? `إدارة سيستم — ${s.hours} ساعة/يوم` : `System Mgmt — ${s.hours}h/day`,
      status: s.status,
      expiresAt: s.end_date,
      canManageEntitlement: false,
    }))
    return [...fromEco, ...fromSvc]
  }, [entitlements, usersMap, services, ar])

  const filtered = useMemo(() => {
    if (tab === 'store') return combinedRows.filter((r) => r.category === 'store')
    if (tab === 'systems') return combinedRows.filter((r) => r.category === 'systems')
    if (tab === 'services') return combinedRows.filter((r) => r.category === 'services')
    if (tab === 'active') return combinedRows.filter((r) => r.status === 'active')
    if (tab === 'expired') return combinedRows.filter((r) => r.status === 'expired' || r.status === 'suspended')
    return combinedRows
  }, [combinedRows, tab])

  const columns: DataTableColumn<UnifiedSubRow>[] = [
    {
      id: 'owner',
      header: ar ? 'العميل' : 'Customer',
      sortValue: (r) => r.ownerLabel,
      render: (r) => <p className="max-w-[240px] truncate font-bold text-slate-900 dark:text-white">{r.ownerLabel}</p>,
    },
    {
      id: 'cat',
      header: ar ? 'النوع والباقة' : 'Type & Plan',
      sortValue: (r) => r.plan,
      render: (r) => (
        <div>
          <p className="font-bold text-slate-900 dark:text-white">{r.plan}</p>
          <p className="text-xs text-slate-500">
            {r.category === 'store'
              ? ar
                ? 'متجر إلكتروني'
                : 'Store'
              : r.category === 'systems'
                ? ar
                  ? 'نظام برمجي'
                  : 'Software System'
                : ar
                  ? 'خدمة إدارة سيستم'
                  : 'System Mgmt'}
          </p>
        </div>
      ),
    },
    {
      id: 'res',
      header: ar ? 'معرف الاشتراك' : 'Resource ID',
      render: (r) => <CopyId value={r.resourceId} locale={locale} />,
    },
    {
      id: 'status',
      header: ar ? 'الحالة' : 'Status',
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge status={r.status} locale={locale} />,
    },
    {
      id: 'expiry',
      header: ar ? 'تاريخ الانتهاء' : 'Expires',
      render: (r) => (
        <span className="whitespace-nowrap text-xs text-slate-500">
          {r.expiresAt ? formatDate(r.expiresAt, locale) : ar ? 'بانتظار التفعيل' : 'Awaiting start'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: ar ? 'إجراءات' : 'Actions',
      align: 'end',
      render: (r) =>
        r.canManageEntitlement ? (
          <ActionMenu
            locale={locale}
            items={[
              {
                id: 'renew-1',
                label: ar ? 'تمديد شهر واحد (+1)' : 'Renew +1 Month',
                icon: <Repeat className="h-4 w-4 text-emerald-600" />,
                onClick: () => setEntAction({ row: r, action: 'renew', months: 1 }),
              },
              {
                id: 'renew-12',
                label: ar ? 'تمديد سنة كاملة (+12)' : 'Renew +12 Months',
                icon: <Repeat className="h-4 w-4 text-[#008CCF]" />,
                onClick: () => setEntAction({ row: r, action: 'renew', months: 12 }),
              },
              {
                id: 'suspend',
                label: ar ? 'إيقاف الاشتراك' : 'Suspend Subscription',
                icon: <PauseCircle className="h-4 w-4" />,
                danger: true,
                onClick: () => setEntAction({ row: r, action: 'suspend', months: 0 }),
              },
            ]}
          />
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
  ]

  const NextIcon = ar ? ChevronLeft : ChevronRight
  const PrevIcon = ar ? ChevronRight : ChevronLeft

  return (
    <div className="space-y-5">
      <PageHeader
        title={ar ? 'مركز الاشتراكات الموحد' : 'Unified Subscription Center'}
        description={
          ar
            ? 'إدارة جميع اشتراكات المتاجر والأنظمة والخدمات، مع معالج متعدد الخطوات لتسجيل الاشتراكات اليدوية بأمان.'
            : 'Manage all store, software, and service subscriptions plus the 5-step manual subscription wizard.'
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
              onClick={() => void openWizard()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#008CCF] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#0073AC]"
            >
              <Plus className="h-4 w-4" />
              <span>{ar ? 'تسجيل اشتراك يدوي' : 'Manual Subscription Wizard'}</span>
            </button>
          </>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadAll()} />}

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard
          title={ar ? 'إجمالي الاشتراكات' : 'Total Subscriptions'}
          value={combinedRows.length}
          icon={<Repeat className="h-5 w-5" />}
          tone="brand"
        />
        <StatCard
          title={ar ? 'نشطة حاليًا' : 'Active'}
          value={combinedRows.filter((r) => r.status === 'active').length}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          title={ar ? 'اشتراكات المتاجر' : 'Stores'}
          value={combinedRows.filter((r) => r.category === 'store').length}
          icon={<Repeat className="h-5 w-5" />}
          tone="neutral"
        />
        <StatCard
          title={ar ? 'الأنظمة والخدمات' : 'Systems & Services'}
          value={combinedRows.filter((r) => r.category !== 'store').length}
          icon={<Repeat className="h-5 w-5" />}
          tone="neutral"
        />
      </div>

      <SectionTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'all', label: ar ? 'الكل' : 'All', count: combinedRows.length },
          { id: 'store', label: ar ? 'المتاجر' : 'Stores', count: combinedRows.filter((r) => r.category === 'store').length },
          { id: 'systems', label: ar ? 'الأنظمة' : 'Systems', count: combinedRows.filter((r) => r.category === 'systems').length },
          { id: 'services', label: ar ? 'الخدمات الأخرى' : 'Services', count: combinedRows.filter((r) => r.category === 'services').length },
          { id: 'active', label: ar ? 'نشطة' : 'Active', count: combinedRows.filter((r) => r.status === 'active').length },
          { id: 'expired', label: ar ? 'منتهية / موقوفة' : 'Expired / Suspended', count: combinedRows.filter((r) => r.status === 'expired' || r.status === 'suspended').length },
        ]}
      />

      <DataTable
        rows={filtered}
        columns={columns}
        rowKey={(r) => r.rowId}
        locale={locale}
        loading={loading}
        searchPlaceholder={ar ? 'ابحث باسم العميل، الباقة، أو المعرف...' : 'Search customer, plan, or ID...'}
        searchFilter={(r, q) =>
          r.ownerLabel.toLowerCase().includes(q) ||
          r.plan.toLowerCase().includes(q) ||
          r.resourceId.toLowerCase().includes(q)
        }
        emptyTitle={ar ? 'لا توجد اشتراكات مطابقة' : 'No matching subscriptions'}
        emptyIcon={<Repeat className="h-6 w-6" />}
      />

      {/* 5-Step Manual Subscription Wizard Modal */}
      <FormModal
        open={wizardOpen}
        onClose={() => !wizardBusy && setWizardOpen(false)}
        title={ar ? 'معالج تسجيل دفعة واشتراك دعيدر هب' : 'Daidar Hub Manual Subscription Wizard'}
        subtitle={
          ar
            ? `الخطوة ${step} من 5 — السعر يتحسب على الخادم ولا تبدأ المدة إلا عند أول تفعيل ناجح.`
            : `Step ${step} of 5 — Server-verified pricing; duration begins on first activation.`
        }
        maxWidth="max-w-2xl"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <button
              type="button"
              disabled={step === 1 || wizardBusy}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <PrevIcon className="h-4 w-4" />
              <span>{ar ? 'السابق' : 'Back'}</span>
            </button>
            {step < 5 ? (
              <button
                type="button"
                disabled={(step === 1 && !customerId) || (step === 3 && !priceReady)}
                onClick={() => setStep((s) => Math.min(5, s + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#008CCF] px-5 py-2 text-sm font-bold text-white hover:bg-[#0073AC] disabled:opacity-40"
              >
                <span>{ar ? 'التالي' : 'Next'}</span>
                <NextIcon className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={wizardBusy || !customerId || !priceReady}
                onClick={() => void submitWizard()}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {wizardBusy ? '...' : ar ? 'تأكيد استلام الدفعة وتسجيل الاشتراك' : 'Confirm Payment & Save'}
              </button>
            )}
          </div>
        }
      >
        <div className="space-y-5">
          {/* Stepper Indicator */}
          <div className="grid grid-cols-5 gap-1.5">
            {[
              ar ? '١. العميل' : '1. Client',
              ar ? '٢. المنتج' : '2. Product',
              ar ? '٣. الإضافات' : '3. Add-ons',
              ar ? '٤. الدفع' : '4. Payment',
              ar ? '٥. التأكيد' : '5. Review',
            ].map((label, idx) => {
              const s = idx + 1
              return (
                <div
                  key={label}
                  className={`rounded-xl px-2 py-2 text-center text-[11px] font-extrabold transition ${
                    step === s
                      ? 'bg-[#008CCF] text-white'
                      : step > s
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {label}
                </div>
              )
            })}
          </div>

          {wizardError && <ErrorBanner message={wizardError} />}

          {step === 1 && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={custSearch}
                    onChange={(e) => setCustSearch(e.target.value)}
                    placeholder={ar ? 'ابحث باسم العميل أو البريد...' : 'Search Hub customer...'}
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pe-3 ps-9 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void searchHubCustomers()}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
                >
                  {ar ? 'بحث' : 'Search'}
                </button>
              </div>
              <label className="block text-sm font-bold">
                {ar ? 'اختر حساب العميل في دعيدر هب *' : 'Select Hub Customer *'}
                <select
                  value={customerId}
                  onChange={(e) => {
                    setCustomerId(e.target.value)
                    setRenewalId('')
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="">{ar ? '— اختر العميل —' : '— Select —'}</option>
                  {hubCustomers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.email}
                    </option>
                  ))}
                </select>
              </label>
              {selectedCustomer && selectedCustomer.subscriptions.length > 0 && (
                <label className="block text-sm font-bold">
                  {ar ? 'اشتراك جديد أم تجديد اشتراك قائم؟' : 'New or Renewal?'}
                  <select
                    value={renewalId}
                    onChange={(e) => setRenewalId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="">{ar ? 'اشتراك جديد' : 'New subscription'}</option>
                    {selectedCustomer.subscriptions
                      .filter((s) => ['active', 'awaiting_activation', 'expired'].includes(s.status))
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {ar ? 'تجديد:' : 'Renew:'} {s.product_id} ({s.status})
                        </option>
                      ))}
                  </select>
                </label>
              )}
            </div>
          )}

          {step === 2 && catalog && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-sm font-bold">
                {ar ? 'المنتج البرمجي' : 'Software Product'}
                <select
                  disabled={!!selectedRenewal}
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
                >
                  {catalog.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nameAr}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-bold">
                {ar ? 'نوع النشاط التجاري' : 'Business Activity'}
                <select
                  disabled={!!selectedRenewal}
                  value={activityId}
                  onChange={(e) => {
                    setActivityId(e.target.value)
                    setAddonIds([])
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
                >
                  {catalog.activities.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nameAr}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {step === 3 && catalog && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {(['monthly', 'yearly'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className={`rounded-2xl border p-3.5 text-start transition ${
                      period === p
                        ? 'border-[#008CCF] bg-sky-50/70 dark:bg-sky-950/30'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <p className="text-sm font-black">{p === 'monthly' ? (ar ? 'اشتراك شهري' : 'Monthly') : ar ? 'اشتراك سنوي' : 'Yearly'}</p>
                    <p className="mt-1 text-xs font-bold text-[#008CCF]">{formatPiastersEGP(catalog.billing[p], locale)}</p>
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-slate-600 dark:text-slate-300">
                  {ar ? 'الإضافات المتاحة لهذا النشاط:' : 'Available modules:'}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {availableModules.map((mod) => {
                    const locked = mod.essential || !!selectedRenewal || mod.priceStatus !== 'approved'
                    const checked = mod.essential || addonIds.includes(mod.id)
                    return (
                      <label
                        key={mod.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                          locked ? 'border-slate-200 bg-slate-50 opacity-75 dark:border-slate-800 dark:bg-slate-900' : 'cursor-pointer border-slate-200 hover:border-[#008CCF] dark:border-slate-700'
                        }`}
                      >
                        <span className="flex items-center gap-2 font-bold">
                          <input
                            type="checkbox"
                            disabled={locked}
                            checked={checked}
                            onChange={(e) =>
                              setAddonIds((ids) =>
                                e.target.checked ? [...ids, mod.id] : ids.filter((id) => id !== mod.id)
                              )
                            }
                            className="h-4 w-4 accent-[#008CCF]"
                          />
                          <span>{mod.nameAr}</span>
                        </span>
                        <span className="whitespace-nowrap font-bold text-slate-500">
                          {mod.essential
                            ? ar
                              ? 'أساسية'
                              : 'Essential'
                            : mod.priceStatus === 'approved'
                              ? formatPiastersEGP(period === 'yearly' ? mod.yearlyPrice : mod.monthlyPrice, locale)
                              : ar
                                ? 'مسودة'
                                : 'Draft'}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 dark:border-sky-900 dark:bg-sky-950/30">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {ar ? 'الإجمالي المطلوب استلامه (محسوب من الكتالوج):' : 'Server-calculated total due:'}
                </p>
                <p className="mt-1 text-2xl font-black text-[#008CCF]">{formatPiastersEGP(totalPiasters, locale)}</p>
              </div>
              <label className="block text-sm font-bold">
                {ar ? 'أدخل المبلغ المستلم فعليًا للتأكيد (ج.م) *' : 'Enter exact received amount (EGP) *'}
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(e.target.value)}
                  placeholder={String(totalPiasters / 100)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-900/60">
              <p className="font-black text-slate-900 dark:text-white">{ar ? 'ملخص المراجعة النهائية' : 'Final Review Summary'}</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <span className="text-slate-500">{ar ? 'العميل:' : 'Customer:'}</span>
                <span className="font-bold">{selectedCustomer?.name} ({selectedCustomer?.email})</span>
                <span className="text-slate-500">{ar ? 'المنتج والنشاط:' : 'Product / Activity:'}</span>
                <span className="font-bold">
                  {catalog?.products.find((p) => p.id === productId)?.nameAr} ·{' '}
                  {catalog?.activities.find((a) => a.id === activityId)?.nameAr}
                </span>
                <span className="text-slate-500">{ar ? 'المدة:' : 'Billing Period:'}</span>
                <span className="font-bold">{period === 'yearly' ? (ar ? 'سنوي' : 'Yearly') : ar ? 'شهري' : 'Monthly'}</span>
                <span className="text-slate-500">{ar ? 'المبلغ المستلم:' : 'Amount Received:'}</span>
                <span className="font-extrabold text-emerald-600">{formatPiastersEGP(totalPiasters, locale)}</span>
              </div>
            </div>
          )}
        </div>
      </FormModal>

      <ConfirmDialog
        open={!!entAction}
        onClose={() => setEntAction(null)}
        onConfirm={executeEntAction}
        busy={entBusy}
        danger={entAction?.action === 'suspend'}
        title={
          entAction?.action === 'renew'
            ? ar
              ? `تمديد الاشتراك (+${entAction.months} شهر)`
              : `Renew Subscription (+${entAction?.months} mo)`
            : ar
              ? 'إيقاف صلاحية الاشتراك'
              : 'Suspend Subscription'
        }
        message={
          entAction?.action === 'renew'
            ? ar
              ? `تمديد صلاحية الاشتراك (${entAction.row.plan}) للعميل ${entAction.row.ownerLabel} لمدة ${entAction.months} شهر؟`
              : `Extend "${entAction.row.plan}" for ${entAction.row.ownerLabel} by ${entAction.months} month(s)?`
            : ar
              ? `هل تريد إيقاف صلاحية الاشتراك (${entAction?.row.plan})؟`
              : `Suspend "${entAction?.row.plan}"?`
        }
        confirmLabel={ar ? 'تأكيد' : 'Confirm'}
        cancelLabel={ar ? 'إلغاء' : 'Cancel'}
      />
    </div>
  )
}
