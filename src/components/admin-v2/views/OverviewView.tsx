'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertCircle,
  ArrowUpLeft,
  ArrowUpRight,
  Cpu,
  CreditCard,
  Globe,
  HardDrive,
  Inbox,
  KeyRound,
  Plus,
  RefreshCw,
  Repeat,
  Store,
  Users,
} from 'lucide-react'
import type {
  AdminLocale,
  AdminTab,
  PendingNotifications,
  StoreAnalyticsPayload,
  StoreFunnelPayload,
  WorkspacePayload,
} from '../types'
import { adminApi } from '../api'
import { formatDate, shortId, translateAuditAction } from '../i18n'
import { PageHeader, StatCard } from '../ui/Primitives'

type TimeRange = '7d' | '30d' | '90d' | 'all'

export function OverviewView({
  locale,
  workspace,
  storeAnalytics,
  notifications,
  loading,
  onRefresh,
  onNavigate,
}: {
  locale: AdminLocale
  workspace: WorkspacePayload | null
  storeAnalytics: StoreAnalyticsPayload | null
  notifications: PendingNotifications
  loading: boolean
  onRefresh: () => void
  onNavigate: (tab: AdminTab, filterHint?: string) => void
}) {
  const ar = locale === 'ar'
  const [range, setRange] = useState<TimeRange>('30d')
  const [funnel, setFunnel] = useState<StoreFunnelPayload | null>(null)
  const [includeTestEvents, setIncludeTestEvents] = useState(false)
  const [funnelLoading, setFunnelLoading] = useState(false)

  useEffect(() => {
    let active = true
    setFunnelLoading(true)
    adminApi
      .getStoreFunnel(range, includeTestEvents)
      .then((res) => {
        if (active) setFunnel(res)
      })
      .catch(() => {
        if (active) setFunnel(null)
      })
      .finally(() => {
        if (active) setFunnelLoading(false)
      })
    return () => {
      active = false
    }
  }, [range, includeTestEvents])

  const counts = workspace?.counts || {
    customers: 0,
    stores: 0,
    systems: 0,
    pending: 0,
    active: 0,
    expired: 0,
  }

  // Real activity timeline built strictly from actual created_at timestamps (no fabricated revenue)
  const timelineBuckets = useMemo(() => {
    const now = Date.now()
    const cutoff =
      range === '7d'
        ? now - 7 * 86400000
        : range === '30d'
          ? now - 30 * 86400000
          : range === '90d'
            ? now - 90 * 86400000
            : 0

    const stores = (workspace?.stores || []).filter((s) => {
      const ts = new Date(s.created_at).getTime()
      return !Number.isNaN(ts) && ts >= cutoff
    })
    const customers = (workspace?.customers || []).filter((c) => Number(c.created_at) >= cutoff)
    const requests = (workspace?.requests || []).filter((r) => Number(r.created_at) >= cutoff)

    const monthMap = storeAnalytics?.monthMap || {}
    const monthKeys = Object.keys(monthMap).sort().slice(-6)
    const maxVal = Math.max(1, ...monthKeys.map((k) => monthMap[k] || 0))

    return {
      newStores: stores.length,
      newCustomers: customers.length,
      newRequests: requests.length,
      months: monthKeys.map((k) => ({
        label: k,
        value: monthMap[k] || 0,
        pct: Math.round(((monthMap[k] || 0) / maxVal) * 100),
      })),
    }
  }, [workspace, storeAnalytics, range])

  const urgentItems = [
    {
      id: 'store-payments',
      label: ar ? 'إيصالات اشتراكات المتاجر بانتظار المراجعة' : 'Store subscription receipts pending',
      count: notifications.storePayments,
      tab: 'payments' as AdminTab,
      icon: <CreditCard className="h-4 w-4" />,
    },
    {
      id: 'employee-renewals',
      label: ar ? 'طلبات تجديد المتاجر المرفوعة من الموظفين' : 'Employee store renewal requests',
      count: notifications.employeeRenewals,
      tab: 'payments' as AdminTab,
      icon: <Repeat className="h-4 w-4" />,
    },
    {
      id: 'domain-requests',
      label: ar ? 'طلبات دومينات تحتاج مراجعة أو ربط' : 'Domain requests needing action',
      count: notifications.domainRequests,
      tab: 'domains' as AdminTab,
      icon: <Globe className="h-4 w-4" />,
    },
    {
      id: 'hub-orders',
      label: ar ? 'طلبات الأنظمة والاستشارات المعلقة' : 'Pending system & service orders',
      count: notifications.hubOrders,
      tab: 'requests' as AdminTab,
      icon: <Inbox className="h-4 w-4" />,
    },
    {
      id: 'transfers',
      label: ar ? 'طلبات نقل ترخيص الأجهزة' : 'Device transfer requests',
      count: notifications.deviceTransfers,
      tab: 'licenses' as AdminTab,
      icon: <KeyRound className="h-4 w-4" />,
    },
    {
      id: 'expiring',
      label: ar ? 'متاجر تنتهي صلاحيتها خلال ١٤ يومًا' : 'Stores expiring within 14 days',
      count: notifications.expiringStores,
      tab: 'stores' as AdminTab,
      icon: <AlertCircle className="h-4 w-4" />,
    },
  ]

  const recentAudit = (workspace?.audit || []).slice(0, 8)
  const ArrowIcon = ar ? ArrowUpLeft : ArrowUpRight

  return (
    <div className="space-y-6">
      <PageHeader
        title={ar ? 'لوحة القيادة التنفيذية' : 'Executive Overview'}
        description={
          ar
            ? 'أرقام حقيقية ومباشرة من قواعد بيانات دعيدر هب، منصة متجري، والأنظمة البرمجية.'
            : 'Live metrics backed strictly by Daidar Hub, Matjari, and Ecosystem databases.'
        }
        actions={
          <>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#0D1D33] dark:text-slate-200"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{ar ? 'تحديث البيانات' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('stores', 'create')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#008CCF] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#0073AC]"
            >
              <Plus className="h-4 w-4" />
              <span>{ar ? 'إنشاء متجر جديد' : 'New Store'}</span>
            </button>
          </>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title={ar ? 'إجمالي العملاء الموحدين' : 'Unified Customers'}
          value={counts.customers}
          subtitle={
            ar
              ? `${workspace?.store_customers?.length || 0} متجر قديم · ${workspace?.hub_customers?.length || 0} هب قديم`
              : `${workspace?.store_customers?.length || 0} legacy store · ${workspace?.hub_customers?.length || 0} legacy hub`
          }
          icon={<Users className="h-5 w-5" />}
          tone="brand"
          onClick={() => onNavigate('customers')}
        />
        <StatCard
          title={ar ? 'المتاجر الإلكترونية' : 'Online Stores'}
          value={counts.stores}
          subtitle={
            storeAnalytics
              ? ar
                ? `${storeAnalytics.totalProducts} منتج · ${storeAnalytics.totalOrders} طلب متاجر`
                : `${storeAnalytics.totalProducts} products · ${storeAnalytics.totalOrders} store orders`
              : ar
                ? 'منصة متجري'
                : 'Matjari platform'
          }
          icon={<Store className="h-5 w-5" />}
          tone="success"
          onClick={() => onNavigate('stores')}
        />
        <StatCard
          title={ar ? 'اشتراكات نشطة / منتهية' : 'Active / Expired'}
          value={`${counts.active} / ${counts.expired}`}
          subtitle={
            ar
              ? `${counts.systems} نظام برمجي مسجل`
              : `${counts.systems} software subscriptions`
          }
          icon={<Cpu className="h-5 w-5" />}
          tone="brand"
          onClick={() => onNavigate('subscriptions')}
        />
        <StatCard
          title={ar ? 'المهام والطلبات المعلقة' : 'Pending Actions'}
          value={notifications.total || counts.pending}
          subtitle={
            notifications.total > 0
              ? ar
                ? 'تتطلب مراجعة إدارية فورية'
                : 'Requires admin review'
              : ar
                ? 'لا توجد مهام متأخرة'
                : 'All caught up'
          }
          icon={<AlertCircle className="h-5 w-5" />}
          tone={notifications.total > 0 ? 'warning' : 'success'}
          onClick={() => onNavigate('payments')}
        />
      </div>

      {/* Main 2-Column Enterprise Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Urgent Action Center */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33] xl:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {ar ? 'مركز المهام العاجلة' : 'Urgent Action Center'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ar ? 'انتقل مباشرة لأي طابور مراجعة معلق بنقرة واحدة.' : 'Jump directly to any pending review queue.'}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                notifications.total > 0
                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800'
                  : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300'
              }`}
            >
              {notifications.total} {ar ? 'مهمة' : 'items'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {urgentItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.tab)}
                className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-start transition hover:border-[#008CCF]/50 hover:bg-sky-50/50 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-[#38BDF8]/40 dark:hover:bg-slate-800"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      item.count > 0
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="line-clamp-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                    {item.label}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={`rounded-lg px-2 py-0.5 text-xs font-black ${
                      item.count > 0
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                  <ArrowIcon className="h-4 w-4 text-slate-400 transition group-hover:text-[#008CCF]" />
                </div>
              </button>
            ))}
          </div>

          {/* Quick Actions Bar */}
          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <p className="mb-2.5 text-xs font-extrabold text-slate-500 dark:text-slate-400">
              {ar ? 'إجراءات سريعة' : 'Quick Actions'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('subscriptions', 'wizard')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-[#008CCF] hover:text-[#008CCF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Repeat className="h-3.5 w-3.5 text-[#008CCF]" />
                {ar ? 'تسجيل اشتراك يدوي' : 'Manual Subscription'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('payments')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-[#008CCF] hover:text-[#008CCF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <CreditCard className="h-3.5 w-3.5 text-emerald-600" />
                {ar ? 'مراجعة الإيصالات' : 'Review Receipts'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('releases', 'upload')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-[#008CCF] hover:text-[#008CCF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <HardDrive className="h-3.5 w-3.5 text-[#008CCF]" />
                {ar ? 'رفع إصدار جديد' : 'Upload Release'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('services', 'create')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-[#008CCF] hover:text-[#008CCF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5 text-[#008CCF]" />
                {ar ? 'إضافة اشتراك إدارة سيستم' : 'Add System Mgmt Sub'}
              </button>
            </div>
          </div>
        </section>

        {/* Real Activity Analytics (Timestamps & Store Orders by Month — No Fake Revenue) */}
        <section className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33] xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {ar ? 'نشاط المنصة الفعلي' : 'Real Platform Activity'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ar ? 'مبني على السجلات الفعلية بدون أرقام تقديرية.' : 'Calculated strictly from live database records.'}
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
              {(['7d', '30d', '90d', 'all'] as TimeRange[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    range === r
                      ? 'bg-white text-[#008CCF] shadow-sm dark:bg-[#0D1D33] dark:text-[#38BDF8]'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  }`}
                >
                  {r === 'all' ? (ar ? 'الكل' : 'All') : r}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {ar ? 'عملاء جدد' : 'New Clients'}
              </p>
              <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">{timelineBuckets.newCustomers}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {ar ? 'متاجر جديدة' : 'New Stores'}
              </p>
              <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">{timelineBuckets.newStores}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {ar ? 'طلبات مسجلة' : 'Orders'}
              </p>
              <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">{timelineBuckets.newRequests}</p>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              {ar ? 'حجم طلبات المتاجر شهريًا (آخر ٦ أشهر)' : 'Monthly store orders (last 6 months)'}
            </p>
            {timelineBuckets.months.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-700">
                {ar ? 'لا توجد بيانات شهرية مسجلة بعد.' : 'No monthly order telemetry yet.'}
              </div>
            ) : (
              <div className="flex h-36 items-end gap-2.5 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900/60">
                {timelineBuckets.months.map((m) => (
                  <div key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                    <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">{m.value}</span>
                    <div className="flex w-full flex-1 items-end">
                      <div
                        style={{ height: `${Math.max(m.pct, 8)}%` }}
                        className="w-full rounded-t-lg bg-gradient-to-t from-[#008CCF] to-[#38BDF8] transition-all"
                      />
                    </div>
                    <span className="truncate font-mono text-[10px] text-slate-500 dark:text-slate-400" dir="ltr">
                      {m.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* M15 Real Conversion Funnel & UTM Measurement Dashboard */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              {ar ? 'قمع التحويل والقياس الحقيقي — منصة متجري' : 'Real Conversion Funnel & UTM — Matjari'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {funnel?.denominator_definition ||
                (ar
                  ? 'أرقام حقيقية فقط من سجل الأحداث المركزي، مع استبعاد حركة الفريق والديمو والاختبارات.'
                  : 'Real event counts only; internal team, demo, and test events are excluded by default.')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeTestEvents}
                onChange={(e) => setIncludeTestEvents(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-[#008CCF]"
              />
              <span>{ar ? 'تضمين أحداث الاختبار' : 'Include test'}</span>
            </label>
            <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
              {(['7d', '30d', '90d', 'all'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                    range === r
                      ? 'bg-white text-[#008CCF] shadow-sm dark:bg-[#0D1D33] dark:text-[#38BDF8]'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {r === 'all' ? (ar ? 'الكل' : 'All') : r}
                </button>
              ))}
            </div>
          </div>
        </div>

        {funnelLoading && !funnel ? (
          <p className="py-4 text-center text-xs text-slate-500">{ar ? 'جارٍ تحميل قمع التحويل…' : 'Loading funnel…'}</p>
        ) : funnel ? (
          <>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {funnel.stages.map((st) => (
                <div
                  key={st.event}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                      {ar ? st.label_ar : st.label_en}
                    </span>
                    <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800">
                      {st.authoritative === 'server' ? (ar ? 'خادم' : 'Server') : ar ? 'واجهة' : 'UI'}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <strong className="text-xl font-black text-slate-900 dark:text-white">{st.count}</strong>
                    {st.conversion_pct !== null && (
                      <span className="text-[11px] font-bold text-slate-500">
                        {st.conversion_pct}% {ar ? `· تسرب ${st.dropoff_pct}%` : `· drop ${st.dropoff_pct}%`}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] font-semibold text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
              <span>
                {ar
                  ? `المستبعد تلقائيًا — فريق/إدارة: ${funnel.excluded.internal} · ديمو: ${funnel.excluded.demo} · اختبار: ${funnel.excluded.test}`
                  : `Excluded — Internal: ${funnel.excluded.internal} · Demo: ${funnel.excluded.demo} · Test: ${funnel.excluded.test}`}
              </span>
              <span>
                {ar
                  ? 'ملاحظة: نسخ الرابط ليس إثبات مشاركة خارجية، وتقديم الإيصال ليس اشتراكًا مدفوعًا قبل الاعتماد.'
                  : 'Note: copy is not proof of external share; receipt upload is not paid until approved.'}
              </span>
            </div>

            {funnel.utm_campaigns.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                      <th className="py-2 text-start font-bold">utm_source</th>
                      <th className="py-2 text-start font-bold">utm_campaign</th>
                      <th className="py-2 text-center font-bold">{ar ? 'الأحداث' : 'Events'}</th>
                      <th className="py-2 text-center font-bold">{ar ? 'متاجر أُنشئت' : 'Stores'}</th>
                      <th className="py-2 text-center font-bold">{ar ? 'مدفوع معتمد' : 'Paid'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {funnel.utm_campaigns.map((u, idx) => (
                      <tr key={`${u.utm_source}-${u.utm_campaign}-${idx}`}>
                        <td className="py-2 font-mono font-bold" dir="ltr">{u.utm_source}</td>
                        <td className="py-2 font-mono" dir="ltr">{u.utm_campaign}</td>
                        <td className="py-2 text-center font-extrabold">{u.events}</td>
                        <td className="py-2 text-center font-extrabold text-sky-700">{u.stores_created}</td>
                        <td className="py-2 text-center font-extrabold text-emerald-700">{u.paid_activated}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <p className="py-4 text-center text-xs text-slate-500">
            {ar ? 'لا تتوفر بيانات قمع تحويل في هذه الفترة.' : 'No funnel data available for this range.'}
          </p>
        )}
      </section>

      {/* Recent Audit Activity */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#008CCF]/10 text-[#008CCF] dark:text-[#38BDF8]">
              <Activity className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {ar ? 'أحدث العمليات الإدارية' : 'Latest Administrative Activity'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ar ? 'آخر ٨ عمليات مسجلة في سجل التدقيق الموحد.' : 'Most recent 8 recorded audit events.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('audit-logs')}
            className="text-xs font-extrabold text-[#008CCF] hover:underline dark:text-[#38BDF8]"
          >
            {ar ? 'عرض السجل الكامل ←' : 'View full audit log →'}
          </button>
        </div>

        {recentAudit.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            {ar ? 'لا توجد عمليات مسجلة في سجل النشاط بعد.' : 'No audit events recorded yet.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentAudit.map((row, idx) => {
              const info = translateAuditAction(row.action, locale)
              return (
                <div key={`${row.created_at}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900 dark:text-white">{info.label}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {ar ? 'بواسطة:' : 'By:'} <span dir="ltr">{shortId(row.actor, 18)}</span>
                      {row.entity ? ` · ${shortId(row.entity, 18)}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {formatDate(row.created_at, locale, true)}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
