'use client'

import React, { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Edit3, RefreshCw, Tag } from 'lucide-react'
import type { AdminLocale, AdminTab, HubCatalog } from '../types'
import { adminApi } from '../api'
import { formatMoneyEGP, formatPiastersEGP } from '../i18n'
import { systemManagementPlans } from '@/lib/system-management'
import {
  ErrorBanner,
  FormModal,
  PageHeader,
  SectionTabs,
  StatusBadge,
} from '../ui/Primitives'

type PricingTab = 'systems' | 'addons' | 'stores' | 'services'

const STORE_PLANS_SUMMARY = [
  { id: 'free', nameAr: 'الباقة المجانية', nameEn: 'Free Tier', monthlyEgp: 0, noteAr: 'تجربة وإنشاء متجر مع ترقية اختيارية', noteEn: 'Starter tier with optional paid upgrade' },
  { id: 'main_store', nameAr: 'المتجر الإلكتروني الأساسي', nameEn: 'Main Online Store', monthlyEgp: 350, noteAr: 'الباقة الأساسية المعتمدة على الخادم', noteEn: 'Server-enforced base store package' },
  { id: 'protection_bundle', nameAr: 'باقة الحماية + المتجر الأساسي', nameEn: 'Store + Protection Bundle', monthlyEgp: 450, noteAr: 'شاملة الحماية والأداء (معتمدة على الخادم)', noteEn: 'Includes protection add-on (server enforced)' },
]

export function PricingView({
  locale,
  onNavigate,
  onDataChanged,
  notify,
}: {
  locale: AdminLocale
  onNavigate: (tab: AdminTab) => void
  onDataChanged: () => void
  notify: (type: 'success' | 'error' | 'info' | 'warning', title: string, description?: string) => void
}) {
  const ar = locale === 'ar'
  const [catalog, setCatalog] = useState<HubCatalog | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<PricingTab>('systems')

  // Edit base system pricing modal
  const [baseModalOpen, setBaseModalOpen] = useState(false)
  const [newMonthly, setNewMonthly] = useState('')
  const [newYearly, setNewYearly] = useState('')
  const [saving, setSaving] = useState(false)

  const loadCatalog = async () => {
    setLoading(true)
    setError('')
    try {
      setCatalog(await adminApi.getHubCatalog())
    } catch (e) {
      setError(e instanceof Error ? e.message : ar ? 'تعذر تحميل الأسعار' : 'Failed to load pricing')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadCatalog()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openBasePriceModal = () => {
    if (!catalog) return
    setNewMonthly(String(catalog.billing.monthly / 100))
    setNewYearly(String(catalog.billing.yearly / 100))
    setBaseModalOpen(true)
  }

  const saveBasePricing = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!catalog) return
    const m = Math.round(Number(newMonthly) * 100)
    const y = Math.round(Number(newYearly) * 100)
    if (!Number.isSafeInteger(m) || m < 0 || !Number.isSafeInteger(y) || y < 0) {
      notify('error', ar ? 'أدخل أرقامًا صحيحة غير سالبة' : 'Invalid prices')
      return
    }
    setSaving(true)
    try {
      const res = await adminApi.saveHubCatalog({
        ...catalog,
        billing: { ...catalog.billing, monthly: m, yearly: y },
      })
      setCatalog(res.catalog)
      setBaseModalOpen(false)
      notify('success', ar ? 'تم تحديث الأسعار الأساسية للأنظمة بنجاح' : 'Base system pricing updated')
      onDataChanged()
    } catch (err) {
      notify('error', ar ? 'تعذر حفظ الأسعار' : 'Failed to save pricing', err instanceof Error ? err.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={ar ? 'إدارة التسعير المركزي' : 'Central Pricing Management'}
        description={
          ar
            ? 'مرجع موحد لأسعار الأنظمة البرمجية، الإضافات، باقات المتاجر، وخدمة إدارة السيستم — جميع التعديلات تطبق على الطلبات الجديدة فقط.'
            : 'Unified pricing matrix across software systems, add-ons, stores, and system management services.'
        }
        actions={
          <button
            type="button"
            onClick={() => void loadCatalog()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1D33] dark:text-slate-200"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{ar ? 'تحديث' : 'Refresh'}</span>
          </button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadCatalog()} />}

      <SectionTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'systems', label: ar ? 'أسعار الأنظمة (Daidar Flow)' : 'Software Systems' },
          { id: 'addons', label: ar ? 'أسعار الإضافات' : 'Add-ons Pricing', count: catalog?.modules.length || 0 },
          { id: 'stores', label: ar ? 'باقات المتاجر (متجري)' : 'Store Plans' },
          { id: 'services', label: ar ? 'الخدمات الأخرى (إدارة السيستم)' : 'Other Services' },
        ]}
      />

      {tab === 'systems' && catalog && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#008CCF]/10 text-[#008CCF]">
                <Tag className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  {ar ? 'الأسعار الأساسية لمنظومة الأنظمة البرمجية' : 'Base Software System Pricing'}
                </h2>
                <p className="text-xs text-slate-500">
                  {ar ? 'جهاز واحد · العملة المعتمدة: الجنيه المصري (EGP)' : '1 device · Currency: EGP'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openBasePriceModal}
              className="inline-flex items-center gap-2 rounded-xl bg-[#008CCF] px-4 py-2 text-sm font-bold text-white hover:bg-[#0073AC]"
            >
              <Edit3 className="h-4 w-4" />
              <span>{ar ? 'تعديل الأسعار الأساسية' : 'Edit Base Prices'}</span>
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="text-xs font-bold text-slate-500">{ar ? 'الاشتراك الشهري الأساسي' : 'Base Monthly Plan'}</p>
              <p className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
                {formatPiastersEGP(catalog.billing.monthly, locale)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {ar ? 'يشمل جميع الإضافات الأساسية (المشمولة)' : 'Includes all essential modules'}
              </p>
            </div>
            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5 dark:border-sky-900/50 dark:bg-sky-950/30">
              <p className="text-xs font-bold text-[#008CCF] dark:text-[#38BDF8]">
                {ar ? 'الاشتراك السنوي الأساسي' : 'Base Yearly Plan'}
              </p>
              <p className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
                {formatPiastersEGP(catalog.billing.yearly, locale)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {ar ? 'يُحسب السعر النهائي دائمًا على الخادم' : 'Final order price always computed server-side'}
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'addons' && catalog && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-black">{ar ? 'جدول أسعار الإضافات' : 'Add-ons Pricing Table'}</h2>
            <button
              type="button"
              onClick={() => onNavigate('systems')}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-[#008CCF] hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-900"
            >
              {ar ? 'تعديل الإضافات والاعتماديات من قسم الأنظمة ←' : 'Edit in Systems & Add-ons →'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-slate-200 text-xs font-extrabold text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-3 pe-4 text-start">{ar ? 'الإضافة' : 'Module'}</th>
                  <th className="px-4 py-3 text-start">{ar ? 'الشهري' : 'Monthly'}</th>
                  <th className="px-4 py-3 text-start">{ar ? 'السنوي' : 'Yearly'}</th>
                  <th className="ps-4 py-3 text-start">{ar ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {catalog.modules.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 pe-4 font-bold">{m.nameAr}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {m.essential ? (ar ? 'مشمولة' : 'Included') : formatPiastersEGP(m.monthlyPrice, locale)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {m.essential ? (ar ? 'مشمولة' : 'Included') : formatPiastersEGP(m.yearlyPrice, locale)}
                    </td>
                    <td className="ps-4 py-3">
                      <StatusBadge status={m.essential || m.priceStatus === 'approved' ? 'approved' : 'draft'} locale={locale} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'stores' && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33]">
          <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {ar
                ? 'باقات المتاجر محمية ومعتمدة على الخادم (Server-enforced) لضمان عدم التلاعب بالمبالغ أثناء مراجعة إيصالات التجار.'
                : 'Store subscription plan prices are server-enforced to prevent tampering during checkout.'}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {STORE_PLANS_SUMMARY.map((plan) => (
              <div key={plan.id} className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="font-black text-slate-900 dark:text-white">{ar ? plan.nameAr : plan.nameEn}</p>
                <p className="mt-2 text-2xl font-black text-[#008CCF]">{formatMoneyEGP(plan.monthlyEgp, locale)}</p>
                <p className="mt-1 text-xs text-slate-500">{ar ? plan.noteAr : plan.noteEn}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'services' && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33]">
          <h2 className="text-base font-black">{ar ? 'باقات خدمة إدارة السيستم اليومية' : 'System Management Daily Plans'}</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {systemManagementPlans.map((plan) => (
              <div key={plan.hours} className="rounded-2xl border border-slate-200 p-5 dark:border-slate-800">
                <p className="text-sm font-black text-slate-900 dark:text-white">
                  {plan.hours} {ar ? 'ساعة يوميًا (توقيت القاهرة ٦م–١٢ص)' : 'hour(s)/day (Cairo 6PM–12AM)'}
                </p>
                <p className="mt-2 text-3xl font-black text-[#008CCF]">{formatMoneyEGP(plan.price, locale)}</p>
                <p className="mt-1 text-xs text-slate-500">{ar ? 'شهريًا · يُحسب على الخادم تلقائيًا' : 'Per month · server calculated'}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Base System Pricing Modal with Old -> New comparison */}
      <FormModal
        open={baseModalOpen}
        onClose={() => !saving && setBaseModalOpen(false)}
        title={ar ? 'تعديل الأسعار الأساسية للأنظمة' : 'Update Base System Pricing'}
        subtitle={ar ? 'راجع الفرق بين السعر القديم والجديد قبل التأكيد.' : 'Review old vs new prices before saving.'}
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => setBaseModalOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              form="base-pricing-form"
              disabled={saving}
              className="rounded-xl bg-[#008CCF] px-5 py-2 text-sm font-bold text-white hover:bg-[#0073AC] disabled:opacity-50"
            >
              {saving ? '...' : ar ? 'تأكيد وحفظ الأسعار' : 'Confirm & Save'}
            </button>
          </>
        }
      >
        {catalog && (
          <form id="base-pricing-form" onSubmit={saveBasePricing} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-bold">
                {ar ? 'الشهري الجديد (ج.م)' : 'New Monthly (EGP)'}
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={newMonthly}
                  onChange={(e) => setNewMonthly(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
              <label className="text-sm font-bold">
                {ar ? 'السنوي الجديد (ج.م)' : 'New Yearly (EGP)'}
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={newYearly}
                  onChange={(e) => setNewYearly(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="font-extrabold text-slate-700 dark:text-slate-300">{ar ? 'ملخص الأثر قبل الحفظ:' : 'Change preview:'}</p>
              <p className="mt-1.5">
                {ar ? 'الشهري:' : 'Monthly:'} <span className="line-through opacity-60">{formatPiastersEGP(catalog.billing.monthly, locale)}</span>{' '}
                → <strong className="text-[#008CCF]">{formatMoneyEGP(Number(newMonthly || 0), locale)}</strong>
              </p>
              <p className="mt-1">
                {ar ? 'السنوي:' : 'Yearly:'} <span className="line-through opacity-60">{formatPiastersEGP(catalog.billing.yearly, locale)}</span>{' '}
                → <strong className="text-[#008CCF]">{formatMoneyEGP(Number(newYearly || 0), locale)}</strong>
              </p>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {ar
                  ? 'لا تتأثر الطلبات أو الاشتراكات السابقة؛ التغيير يسري على الطلبات والتجديدات الجديدة فقط.'
                  : 'Existing orders are unaffected; applies only to new orders and renewals.'}
              </span>
            </div>
          </form>
        )}
      </FormModal>
    </div>
  )
}
