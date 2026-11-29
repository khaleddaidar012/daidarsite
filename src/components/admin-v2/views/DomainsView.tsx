'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  Link2,
  RefreshCw,
  SearchCheck,
  Settings,
  ShieldCheck,
  ZoomIn,
} from 'lucide-react'
import type { AdminLocale, DomainRequestRow, DomainSettingsPayload } from '../types'
import { adminApi } from '../api'
import { formatDate, formatPiastersEGP } from '../i18n'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import {
  ActionMenu,
  ConfirmDialog,
  DetailDrawer,
  ErrorBanner,
  PageHeader,
  SectionTabs,
  StatCard,
  StatusBadge,
} from '../ui/Primitives'

type DomainTab = 'all' | 'pending' | 'approved' | 'linking' | 'active' | 'rejected' | 'settings'

export function DomainsView({
  locale,
  onDataChanged,
  notify,
}: {
  locale: AdminLocale
  onDataChanged: () => void
  notify: (type: 'success' | 'error' | 'info' | 'warning', title: string, description?: string) => void
}) {
  const ar = locale === 'ar'
  const [rows, setRows] = useState<DomainRequestRow[]>([])
  const [settingsPayload, setSettingsPayload] = useState<DomainSettingsPayload | null>(null)
  const [usdEgp, setUsdEgp] = useState(53.8626)
  const [marginEgp, setMarginEgp] = useState(150)
  const [rateDate, setRateDate] = useState('2026-11-15')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<DomainTab>('all')

  // Drawer state
  const [selected, setSelected] = useState<DomainRequestRow | null>(null)
  const [proofUrl, setProofUrl] = useState('')
  const [proofLoading, setProofLoading] = useState(false)
  const [proofZoom, setProofZoom] = useState(false)
  const [actionBusy, setActionBusy] = useState(false)
  const [availabilityNote, setAvailabilityNote] = useState('')

  // Confirm Dialog state
  const [confirmAction, setConfirmAction] = useState<{
    kind: 'approve' | 'reject' | 'link' | 'purchased'
    row: DomainRequestRow
  } | null>(null)

  const loadAll = async () => {
    setLoading(true)
    setError('')
    try {
      const [reqs, cfg] = await Promise.all([adminApi.getDomainRequests(), adminApi.getDomainSettings()])
      setRows(reqs)
      setSettingsPayload(cfg)
      if (cfg?.settings) {
        setUsdEgp(Number(cfg.settings.usd_egp) || 53.8626)
        setMarginEgp(Number(cfg.settings.margin_egp) || 150)
        setRateDate(cfg.settings.rate_date || '2026-11-15')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : ar ? 'تعذر تحميل بيانات الدومينات' : 'Failed to load domains')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openDrawer = (row: DomainRequestRow) => {
    setSelected(row)
    setProofUrl('')
    setProofZoom(false)
    setAvailabilityNote('')
  }

  const loadProofOnDemand = async (row: DomainRequestRow) => {
    setProofLoading(true)
    try {
      const res = await adminApi.domainRequestAction(row.id, 'proof')
      if (!res?.proof) {
        notify('warning', ar ? 'لا يوجد إيصال مرفوع لهذا الطلب' : 'No receipt uploaded for this request')
      } else {
        setProofUrl(res.proof)
      }
    } catch (e) {
      notify('error', ar ? 'تعذر تحميل الإيصال' : 'Failed to load receipt', e instanceof Error ? e.message : undefined)
    } finally {
      setProofLoading(false)
    }
  }

  const runDirectAction = async (row: DomainRequestRow, kind: 'check' | 'verify') => {
    setActionBusy(true)
    try {
      const data = await adminApi.domainRequestAction(row.id, kind)
      if (kind === 'check') {
        const usd = data?.domain?.pricing?.registration_cost
        const msg = ar
          ? `الدومين متاح حاليًا — سعر الشراء بالدولار: ${usd || 'غير محدد'}`
          : `Currently available — Registration USD: ${usd || 'N/A'}`
        setAvailabilityNote(msg)
        notify('success', msg)
      } else {
        notify('success', ar ? 'تم فحص تفعيل الدومين وتحديث حالته' : 'Activation checked and status refreshed')
        await loadAll()
        onDataChanged()
      }
    } catch (e) {
      notify('error', ar ? 'تعذر تنفيذ الفحص' : 'Check failed', e instanceof Error ? e.message : undefined)
    } finally {
      setActionBusy(false)
    }
  }

  const executeConfirmedAction = async (reason: string) => {
    if (!confirmAction) return
    const { kind, row } = confirmAction
    setActionBusy(true)
    try {
      if (kind === 'approve' || kind === 'reject') {
        await adminApi.domainRequestAction(row.id, 'review', {
          status: kind === 'approve' ? 'approved' : 'rejected',
          note: reason,
        })
      } else {
        await adminApi.domainRequestAction(row.id, kind, {})
      }
      notify('success', ar ? 'تم تحديث حالة طلب الدومين بنجاح' : 'Domain request updated')
      setConfirmAction(null)
      await loadAll()
      onDataChanged()
      const fresh = (await adminApi.getDomainRequests()).find((r) => r.id === row.id)
      if (fresh) setSelected(fresh)
    } catch (e) {
      notify('error', ar ? 'تعذر تحديث الطلب' : 'Failed to update request', e instanceof Error ? e.message : undefined)
    } finally {
      setActionBusy(false)
    }
  }

  const savePricingSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setActionBusy(true)
    try {
      await adminApi.saveDomainSettings({
        usd_egp: Number(usdEgp),
        margin_egp: Number(marginEgp),
        rate_date: rateDate,
      })
      notify(
        'success',
        ar ? 'تم حفظ إعدادات تسعير الدومينات' : 'Domain pricing settings saved',
        ar ? 'تُطبق الإعدادات الجديدة على عروض الأسعار القادمة فقط دون تعديل الطلبات السابقة.' : 'Applies only to new quotes; historical requests remain unchanged.'
      )
      await loadAll()
    } catch (err) {
      notify('error', ar ? 'تعذر حفظ التسعير' : 'Failed to save pricing', err instanceof Error ? err.message : undefined)
    } finally {
      setActionBusy(false)
    }
  }

  const filtered = useMemo(() => {
    if (tab === 'pending') return rows.filter((r) => r.status === 'pending' || r.status === 'quoted')
    if (tab === 'approved') return rows.filter((r) => r.status === 'approved')
    if (tab === 'linking') return rows.filter((r) => r.status === 'purchased' || r.status === 'linking')
    if (tab === 'active') return rows.filter((r) => r.status === 'active')
    if (tab === 'rejected') return rows.filter((r) => r.status === 'rejected')
    return rows
  }, [rows, tab])

  const columns: DataTableColumn<DomainRequestRow>[] = [
    {
      id: 'domain',
      header: ar ? 'الدومين' : 'Domain',
      sortValue: (r) => r.domain,
      render: (r) => (
        <div>
          <p dir="ltr" className="font-mono text-sm font-black text-slate-900 dark:text-white">
            {r.domain}
          </p>
          <p className="text-xs text-slate-500">{r.store_name || r.store_id}</p>
        </div>
      ),
    },
    {
      id: 'pricing',
      header: ar ? 'السعر وقت الطلب' : 'Quoted Price',
      sortValue: (r) => r.total_piasters,
      render: (r) => (
        <div className="whitespace-nowrap">
          <p className="font-extrabold text-[#008CCF] dark:text-[#38BDF8]">{formatPiastersEGP(r.total_piasters, locale)}</p>
          {r.registration_usd && (
            <p className="text-[11px] text-slate-500" dir="ltr">
              ${r.registration_usd} × {r.usd_egp} + {r.margin_egp} EGP
            </p>
          )}
        </div>
      ),
    },
    {
      id: 'status',
      header: ar ? 'الحالة' : 'Status',
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge status={r.status} locale={locale} />,
    },
    {
      id: 'expiry',
      header: ar ? 'صلاحية عرض السعر' : 'Quote Expiry',
      sortValue: (r) => r.quote_expires || 0,
      render: (r) => <span className="whitespace-nowrap text-xs text-slate-500">{formatDate(r.quote_expires, locale, true)}</span>,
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
              id: 'review',
              label: ar ? 'فتح لوحة المراجعة والربط' : 'Open Review Panel',
              icon: <Eye className="h-4 w-4 text-[#008CCF]" />,
              onClick: () => openDrawer(r),
            },
            ...(r.status === 'active'
              ? [
                  {
                    id: 'visit',
                    label: ar ? 'زيارة الدومين' : 'Visit Domain',
                    icon: <ExternalLink className="h-4 w-4 text-emerald-600" />,
                    onClick: () => window.open(`https://${r.domain}`, '_blank', 'noopener,noreferrer'),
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
        title={ar ? 'إدارة الدومينات' : 'Domain Management'}
        description={
          ar
            ? 'قسم مستقل لمتابعة طلبات شراء وربط الدومينات الخاصة للمتاجر وإعدادات سعر الصرف والهامش.'
            : 'Dedicated center for store custom domain requests, DNS/SSL verification, and FX pricing.'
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
          value={rows.length}
          icon={<Globe className="h-5 w-5" />}
          tone="brand"
          onClick={() => setTab('all')}
        />
        <StatCard
          title={ar ? 'إيصالات قيد المراجعة' : 'Pending Review'}
          value={rows.filter((r) => r.status === 'pending').length}
          icon={<SearchCheck className="h-5 w-5" />}
          tone="warning"
          onClick={() => setTab('pending')}
        />
        <StatCard
          title={ar ? 'بانتظار الشراء / الربط' : 'Awaiting Purchase / Link'}
          value={rows.filter((r) => ['approved', 'purchased', 'linking'].includes(r.status)).length}
          icon={<Link2 className="h-5 w-5" />}
          tone="brand"
          onClick={() => setTab('approved')}
        />
        <StatCard
          title={ar ? 'دومينات مربوطة ومفعلة' : 'Active Domains'}
          value={rows.filter((r) => r.status === 'active').length}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
          onClick={() => setTab('active')}
        />
      </div>

      <SectionTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'all', label: ar ? 'الكل' : 'All', count: rows.length },
          { id: 'pending', label: ar ? 'إيصال / عرض سعر' : 'Pending / Quoted', count: rows.filter((r) => r.status === 'pending' || r.status === 'quoted').length },
          { id: 'approved', label: ar ? 'معتمد — بانتظار الشراء' : 'Approved', count: rows.filter((r) => r.status === 'approved').length },
          { id: 'linking', label: ar ? 'تم الشراء / جارٍ الربط' : 'Purchased / Linking', count: rows.filter((r) => r.status === 'purchased' || r.status === 'linking').length },
          { id: 'active', label: ar ? 'مربوط ومفعل' : 'Active', count: rows.filter((r) => r.status === 'active').length },
          { id: 'rejected', label: ar ? 'مرفوض' : 'Rejected', count: rows.filter((r) => r.status === 'rejected').length },
          { id: 'settings', label: ar ? 'إعدادات التسعير والصرف' : 'Pricing Settings' },
        ]}
      />

      {tab === 'settings' ? (
        <form
          onSubmit={savePricingSettings}
          className="max-w-3xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {ar ? 'إعدادات تسعير الدومينات (تُطبق على الطلبات الجديدة فقط)' : 'Domain Pricing Settings (New Quotes Only)'}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {ar
                  ? 'المعادلة: سعر Cloudflare بالدولار × سعر بيع الدولار بالجنيه + الهامش الثابت بالجنيه.'
                  : 'Formula: Cloudflare USD cost × EGP selling rate + fixed EGP margin.'}
              </p>
            </div>
            <Settings className="h-5 w-5 text-[#008CCF]" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="text-sm font-bold">
              {ar ? 'سعر بيع الدولار (ج.م)' : 'USD Selling Rate (EGP)'}
              <input
                type="number"
                required
                step="0.0001"
                min="1"
                max="1000"
                value={usdEgp}
                onChange={(e) => setUsdEgp(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <label className="text-sm font-bold">
              {ar ? 'هامش الربح الثابت (ج.م)' : 'Fixed Margin (EGP)'}
              <input
                type="number"
                required
                min="0"
                max="100000"
                value={marginEgp}
                onChange={(e) => setMarginEgp(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <label className="text-sm font-bold">
              {ar ? 'تاريخ سعر الصرف' : 'Exchange Rate Date'}
              <input
                type="date"
                required
                value={rateDate}
                onChange={(e) => setRateDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex items-center gap-2">
              <ShieldCheck className={`h-4 w-4 ${settingsPayload?.connected ? 'text-emerald-600' : 'text-amber-500'}`} />
              <span className="font-bold text-slate-700 dark:text-slate-300">
                {settingsPayload?.connected
                  ? ar
                    ? 'تكامل Cloudflare مضبوط على الخادم (المفاتيح محمية ولا تُعرض في الواجهة).'
                    : 'Cloudflare integration configured server-side (credentials never exposed).'
                  : ar
                    ? 'يلزم ضبط متغيرات Cloudflare على الخادم.'
                    : 'Cloudflare server credentials not configured.'}
              </span>
            </div>
            <a
              href="https://www.cbe.org.eg/en/economic-research/statistics/cbe-exchange-rates"
              target="_blank"
              rel="noreferrer"
              className="font-extrabold text-[#008CCF] underline"
            >
              {ar ? 'مرجع البنك المركزي المصري' : 'CBE Exchange Rate Reference'}
            </a>
          </div>

          <button
            type="submit"
            disabled={actionBusy}
            className="rounded-xl bg-[#008CCF] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#0073AC] disabled:opacity-50"
          >
            {actionBusy ? '...' : ar ? 'حفظ إعدادات التسعير' : 'Save Pricing Settings'}
          </button>
        </form>
      ) : (
        <DataTable
          rows={filtered}
          columns={columns}
          rowKey={(r) => r.id}
          locale={locale}
          loading={loading}
          searchPlaceholder={ar ? 'ابحث باسم الدومين أو المتجر...' : 'Search domain or store...'}
          searchFilter={(r, q) =>
            r.domain.toLowerCase().includes(q) || (r.store_name || '').toLowerCase().includes(q)
          }
          onRowClick={(r) => openDrawer(r)}
          emptyTitle={ar ? 'لا توجد طلبات دومين في هذا التبويب' : 'No domain requests in this tab'}
          emptyIcon={<Globe className="h-6 w-6" />}
        />
      )}

      {/* Domain Review Drawer */}
      <DetailDrawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.domain || ''}
        subtitle={selected?.store_name}
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'الحالة الحالية' : 'Status'}</p>
                <div className="mt-1">
                  <StatusBadge status={selected.status} locale={locale} />
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'السعر النهائي للعميل' : 'Quoted Total'}</p>
                <p className="mt-1 text-base font-black text-[#008CCF]">
                  {formatPiastersEGP(selected.total_piasters, locale)}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'تكلفة الدولار وقت الطلب' : 'USD Cost'}</p>
                <p className="mt-1 font-mono text-sm font-bold" dir="ltr">
                  {selected.registration_usd ? `$${selected.registration_usd}` : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'سعر الصرف + الهامش' : 'FX + Margin'}</p>
                <p className="mt-1 font-mono text-xs font-bold" dir="ltr">
                  {selected.usd_egp ?? '—'} EGP · +{selected.margin_egp ?? '—'} EGP
                </p>
              </div>
            </div>

            {selected.note && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                <p className="text-xs font-extrabold">{ar ? 'ملاحظة الإدارة:' : 'Admin Note:'}</p>
                <p className="mt-1">{selected.note}</p>
              </div>
            )}

            {availabilityNote && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                {availabilityNote}
              </div>
            )}

            {/* Receipt On-Demand Preview */}
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black">{ar ? 'إيصال التحويل' : 'Transfer Receipt'}</h3>
                <button
                  type="button"
                  disabled={proofLoading}
                  onClick={() => void loadProofOnDemand(selected)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <ZoomIn className="h-3.5 w-3.5 text-[#008CCF]" />
                  {proofLoading ? '...' : proofUrl ? (ar ? 'إعادة تحميل الإيصال' : 'Reload') : ar ? 'تحميل معاينة الإيصال' : 'Load Receipt'}
                </button>
              </div>
              {proofUrl ? (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950/5 p-2">
                  <img
                    src={proofUrl}
                    alt={ar ? 'إيصال تحويل الدومين' : 'Domain transfer receipt'}
                    onClick={() => setProofZoom((v) => !v)}
                    className={`mx-auto cursor-zoom-in rounded-lg object-contain transition ${
                      proofZoom ? 'max-h-[75vh] w-full' : 'max-h-64'
                    }`}
                  />
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  {ar ? 'يُحمّل الإيصال عند الطلب فقط للحفاظ على سرعة اللوحة.' : 'Receipt loads on demand to keep the dashboard fast.'}
                </p>
              )}
            </div>

            {/* Workflow Actions */}
            <div className="space-y-2.5 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
              <h3 className="text-sm font-black">{ar ? 'إجراءات سير العمل' : 'Workflow Actions'}</h3>
              <div className="flex flex-wrap gap-2">
                {selected.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => setConfirmAction({ kind: 'approve', row: selected })}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      {ar ? 'اعتماد الدفع' : 'Approve Payment'}
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => setConfirmAction({ kind: 'reject', row: selected })}
                      className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                    >
                      {ar ? 'رفض مع توضيح' : 'Reject with Note'}
                    </button>
                  </>
                )}

                {selected.status === 'approved' && (
                  <>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void runDirectAction(selected, 'check')}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      {ar ? 'فحص التوافر قبل الشراء' : 'Check Availability'}
                    </button>
                    <a
                      href="https://dash.cloudflare.com/?to=/:account/domains/registrations"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-[#008CCF] hover:bg-sky-100"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {ar ? 'فتح Cloudflare للشراء يدويًا' : 'Open Cloudflare'}
                    </a>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => setConfirmAction({ kind: 'purchased', row: selected })}
                      className="rounded-xl bg-[#008CCF] px-4 py-2 text-xs font-bold text-white hover:bg-[#0073AC]"
                    >
                      {ar ? 'اشتريته — تحقق من الحساب' : 'Purchased — Verify'}
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => setConfirmAction({ kind: 'reject', row: selected })}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                    >
                      {ar ? 'تعذر الشراء — إغلاق مع توضيح' : 'Unavailable — Close'}
                    </button>
                  </>
                )}

                {['purchased', 'linking'].includes(selected.status) && (
                  <>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => setConfirmAction({ kind: 'link', row: selected })}
                      className="rounded-xl bg-[#008CCF] px-4 py-2 text-xs font-bold text-white hover:bg-[#0073AC]"
                    >
                      {ar ? 'ربط الدومين بالمتجر (DNS)' : 'Connect Store DNS'}
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void runDirectAction(selected, 'verify')}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      {ar ? 'فحص تفعيل الدومين والشهادة' : 'Verify Activation'}
                    </button>
                  </>
                )}

                {selected.status === 'active' && (
                  <a
                    href={`https://${selected.domain}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {ar ? 'زيارة المتجر بالدومين' : 'Visit Live Domain'}
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>

      <ConfirmDialog
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={executeConfirmedAction}
        busy={actionBusy}
        danger={confirmAction?.kind === 'reject'}
        requireReason={confirmAction?.kind === 'reject'}
        reasonLabel={ar ? 'سبب الرفض وطريقة متابعة التحويل:' : 'Rejection reason & transfer follow-up:'}
        reasonPlaceholder={ar ? 'اكتب توضيحًا واضحًا للعميل...' : 'Write a clear note for the merchant...'}
        title={
          confirmAction?.kind === 'approve'
            ? ar
              ? 'اعتماد وصول المبلغ'
              : 'Approve Transfer Payment'
            : confirmAction?.kind === 'reject'
              ? ar
                ? 'رفض أو إغلاق طلب الدومين'
                : 'Reject / Close Domain Request'
              : confirmAction?.kind === 'link'
                ? ar
                  ? 'ربط الدومين وإضافة DNS في Cloudflare'
                  : 'Connect Domain & Create DNS'
                : ar
                  ? 'تأكيد شراء الدومين'
                  : 'Confirm Domain Purchase'
        }
        message={
          confirmAction?.kind === 'approve'
            ? ar
              ? `هل تأكدت من وصول المبلغ فعليًا لطلب ${confirmAction.row.domain}؟ الاعتماد يؤكد الدفع فقط ولا يشتري الدومين تلقائيًا.`
              : `Confirm receipt of payment for ${confirmAction.row.domain}? Approval does not automatically purchase the domain.`
            : confirmAction?.kind === 'link'
              ? ar
                ? `ربط الدومين ${confirmAction.row.domain} بالمتجر «${confirmAction.row.store_name}» وإضافة سجلات DNS في Cloudflare؟`
                : `Connect ${confirmAction.row.domain} to "${confirmAction.row.store_name}" and configure DNS in Cloudflare?`
              : confirmAction?.kind === 'purchased'
                ? ar
                  ? `التحقق من وجود الدومين ${confirmAction.row.domain} داخل حساب Cloudflare بعد الشراء اليدوي؟`
                  : `Verify ${confirmAction.row.domain} is registered in your Cloudflare account?`
                : ar
                  ? `سيتم رفض طلب ${confirmAction?.row.domain} وإرسال الملاحظة للعميل.`
                  : `Reject request for ${confirmAction?.row.domain} and display your note to the merchant.`
        }
        confirmLabel={ar ? 'تأكيد التنفيذ' : 'Confirm'}
        cancelLabel={ar ? 'إلغاء' : 'Cancel'}
      />
    </div>
  )
}
