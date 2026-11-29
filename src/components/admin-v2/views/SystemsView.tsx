'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Cpu,
  Edit3,
  HardDrive,
  KeyRound,
  Layers,
  RefreshCw,
  Save,
  ShieldCheck,
} from 'lucide-react'
import type { AdminLocale, AdminTab, HubCatalog, HubModule } from '../types'
import { adminApi } from '../api'
import { formatPiastersEGP } from '../i18n'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import {
  DetailDrawer,
  ErrorBanner,
  MultiSelect,
  PageHeader,
  SectionTabs,
  StatCard,
  StatusBadge,
} from '../ui/Primitives'

type SystemsTab = 'products' | 'addons' | 'activities'

function detectCycle(modules: HubModule[], candidate: HubModule): boolean {
  const map = new Map(modules.map((m) => [m.id, m.id === candidate.id ? candidate : m]))
  const visiting = new Set<string>()
  const visited = new Set<string>()
  const dfs = (id: string): boolean => {
    if (visiting.has(id)) return true
    if (visited.has(id)) return false
    visiting.add(id)
    const mod = map.get(id)
    if (mod) {
      for (const req of mod.requires) {
        if (dfs(req)) return true
      }
    }
    visiting.delete(id)
    visited.add(id)
    return false
  }
  for (const id of map.keys()) {
    if (dfs(id)) return true
  }
  return false
}

export function SystemsView({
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
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<SystemsTab>('products')

  // Add-on edit drawer state
  const [editingMod, setEditingMod] = useState<HubModule | null>(null)
  const [monthlyInput, setMonthlyInput] = useState('')
  const [yearlyInput, setYearlyInput] = useState('')
  const [modError, setModError] = useState('')

  const loadCatalog = async () => {
    setLoading(true)
    setError('')
    try {
      const c = await adminApi.getHubCatalog()
      setCatalog(c)
    } catch (e) {
      setError(e instanceof Error ? e.message : ar ? 'تعذر تحميل كتالوج الأنظمة' : 'Failed to load catalog')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadCatalog()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openModuleDrawer = (mod: HubModule) => {
    setEditingMod({
      ...mod,
      availableFor: [...(mod.availableFor || [])],
      requires: [...(mod.requires || [])],
      conflicts: [...(mod.conflicts || [])],
    })
    setMonthlyInput(mod.monthlyPrice === null || mod.monthlyPrice === undefined ? '' : String(mod.monthlyPrice / 100))
    setYearlyInput(mod.yearlyPrice === null || mod.yearlyPrice === undefined ? '' : String(mod.yearlyPrice / 100))
    setModError('')
  }

  const persistCatalog = async (nextCatalog: HubCatalog, successTitle: string) => {
    setSaving(true)
    try {
      const res = await adminApi.saveHubCatalog(nextCatalog)
      setCatalog(res.catalog)
      notify('success', successTitle)
      onDataChanged()
      return true
    } catch (e) {
      const msg = e instanceof Error ? e.message : ar ? 'تعذر حفظ الكتالوج' : 'Failed to save catalog'
      notify('error', ar ? 'تعذر الحفظ' : 'Save failed', msg)
      setModError(msg)
      return false
    } finally {
      setSaving(false)
    }
  }

  const toggleProductAvailability = async (productId: string) => {
    if (!catalog) return
    const next: HubCatalog = {
      ...catalog,
      products: catalog.products.map((p) => (p.id === productId ? { ...p, available: !p.available } : p)),
    }
    await persistCatalog(next, ar ? 'تم تحديث حالة توفر المنتج' : 'Product availability updated')
  }

  const saveEditingModule = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!catalog || !editingMod) return
    setModError('')

    // Validation rules matching backend
    if (editingMod.requires.includes(editingMod.id) || editingMod.conflicts.includes(editingMod.id)) {
      setModError(ar ? 'لا يمكن أن تعتمد الإضافة على نفسها أو تتعارض مع نفسها.' : 'A module cannot require or conflict with itself.')
      return
    }
    if (editingMod.requires.some((r) => editingMod.conflicts.includes(r))) {
      setModError(ar ? 'لا يمكن وضع نفس الإضافة في الاعتماديات والتعارضات معًا.' : 'A module cannot be in both requires and conflicts.')
      return
    }
    if (detectCycle(catalog.modules, editingMod)) {
      setModError(ar ? 'تم اكتشاف دورة اعتمادية متبادلة بين الإضافات — يرجى فك التداخل قبل الحفظ.' : 'Circular dependency detected between modules.')
      return
    }

    const updated: HubModule = { ...editingMod }
    if (updated.essential) {
      updated.monthlyPrice = 0
      updated.yearlyPrice = 0
      updated.priceStatus = 'approved'
    } else if (updated.priceStatus !== 'approved') {
      updated.priceStatus = 'draft'
      updated.monthlyPrice = null
      updated.yearlyPrice = null
    } else {
      if (monthlyInput.trim() === '' || yearlyInput.trim() === '') {
        setModError(
          ar
            ? 'لا يمكن اعتماد سعر فارغ — أدخل السعر الشهري والسنوي أو احفظ الإضافة كمسودة.'
            : 'Approved modules require both monthly and yearly prices (leave as draft if unpriced).'
        )
        return
      }
      const mPiasters = Math.round(Number(monthlyInput) * 100)
      const yPiasters = Math.round(Number(yearlyInput) * 100)
      if (!Number.isSafeInteger(mPiasters) || mPiasters < 0 || !Number.isSafeInteger(yPiasters) || yPiasters < 0) {
        setModError(ar ? 'أدخل أسعارًا رقمية صحيحة غير سالبة.' : 'Enter valid non-negative numeric prices.')
        return
      }
      updated.monthlyPrice = mPiasters
      updated.yearlyPrice = yPiasters
    }

    const nextCatalog: HubCatalog = {
      ...catalog,
      modules: catalog.modules.map((m) => (m.id === updated.id ? updated : m)),
    }
    const ok = await persistCatalog(nextCatalog, ar ? `تم حفظ إعدادات إضافة «${updated.nameAr}»` : `Saved "${updated.nameAr}"`)
    if (ok) setEditingMod(null)
  }

  const modules = catalog?.modules || []
  const approvedAddons = modules.filter((m) => !m.essential && m.priceStatus === 'approved').length
  const draftAddons = modules.filter((m) => !m.essential && m.priceStatus !== 'approved').length

  const addonColumns: DataTableColumn<HubModule>[] = [
    {
      id: 'name',
      header: ar ? 'الإضافة' : 'Add-on Module',
      sortValue: (m) => m.nameAr,
      render: (m) => (
        <div className="min-w-0 md:min-w-[180px]">
          <p className="font-extrabold text-slate-900 dark:text-white">{m.nameAr}</p>
          <p className="font-mono text-[11px] text-slate-500" dir="ltr">
            {m.id}
          </p>
        </div>
      ),
    },
    {
      id: 'type',
      header: ar ? 'النوع' : 'Type',
      sortValue: (m) => (m.essential ? 0 : 1),
      render: (m) => (
        <span
          className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold ${
            m.essential
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
              : 'bg-sky-50 text-[#008CCF] dark:bg-sky-950/50 dark:text-[#38BDF8]'
          }`}
        >
          {m.essential ? (ar ? 'أساسية مشمولة' : 'Essential') : ar ? 'اختيارية' : 'Optional'}
        </span>
      ),
    },
    {
      id: 'prices',
      header: ar ? 'السعر (شهري / سنوي)' : 'Monthly / Yearly',
      render: (m) =>
        m.essential ? (
          <span className="whitespace-nowrap text-xs font-bold text-emerald-700 dark:text-emerald-400">
            {ar ? 'مشمولة مجانًا' : 'Included'}
          </span>
        ) : m.priceStatus === 'approved' ? (
          <div className="whitespace-nowrap text-xs font-extrabold">
            <span>{formatPiastersEGP(m.monthlyPrice, locale)}</span>
            <span className="mx-1 text-slate-400">/</span>
            <span className="text-[#008CCF] dark:text-[#38BDF8]">{formatPiastersEGP(m.yearlyPrice, locale)}</span>
          </div>
        ) : (
          <span className="whitespace-nowrap text-xs text-slate-400">{ar ? 'غير مسعّر' : 'Unpriced'}</span>
        ),
    },
    {
      id: 'rules',
      header: ar ? 'الاعتماديات / التعارضات' : 'Rules',
      render: (m) => (
        <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {ar ? `${m.availableFor.length} نشاط` : `${m.availableFor.length} activities`}
          </span>
          {m.requires.length > 0 && (
            <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[#008CCF] dark:bg-sky-950/50 dark:text-[#38BDF8]">
              {ar ? `تتطلب ${m.requires.length}` : `Req: ${m.requires.length}`}
            </span>
          )}
          {m.conflicts.length > 0 && (
            <span className="rounded-md bg-rose-50 px-2 py-0.5 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              {ar ? `تتعارض ${m.conflicts.length}` : `Conf: ${m.conflicts.length}`}
            </span>
          )}
        </div>
      ),
    },
    {
      id: 'status',
      header: ar ? 'حالة التسعير' : 'Pricing Status',
      sortValue: (m) => m.priceStatus,
      render: (m) => (
        <StatusBadge status={m.essential || m.priceStatus === 'approved' ? 'approved' : 'draft'} locale={locale} />
      ),
    },
    {
      id: 'actions',
      header: ar ? 'تعديل' : 'Edit',
      align: 'end',
      render: (m) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            openModuleDrawer(m)
          }}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#008CCF] hover:text-[#008CCF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <Edit3 className="h-3.5 w-3.5" />
          <span>{ar ? 'إعدادات الإضافة' : 'Configure'}</span>
        </button>
      ),
    },
  ]

  const otherModuleOptions = useMemo(() => {
    if (!catalog || !editingMod) return []
    return catalog.modules
      .filter((m) => m.id !== editingMod.id)
      .map((m) => ({
        value: m.id,
        label: m.nameAr,
        subtitle: m.essential ? (ar ? 'أساسية' : 'Essential') : m.id,
      }))
  }, [catalog, editingMod, ar])

  return (
    <div className="space-y-5">
      <PageHeader
        title={ar ? 'الأنظمة البرمجية والإضافات' : 'Software Systems & Add-ons'}
        description={
          ar
            ? 'إدارة كتالوج المنتجات البرمجية والإضافات وقواعد الاعتمادية والتعارض بدون نماذج مفتوحة مكدسة.'
            : 'Manage software products and add-on dependency/conflict matrices in a clean drawer workflow.'
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => onNavigate('releases')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1D33] dark:text-slate-200"
            >
              <HardDrive className="h-4 w-4 text-[#008CCF]" />
              {ar ? 'الإصدارات' : 'Releases'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('licenses')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1D33] dark:text-slate-200"
            >
              <KeyRound className="h-4 w-4 text-[#008CCF]" />
              {ar ? 'التراخيص والأجهزة' : 'Licenses'}
            </button>
            <button
              type="button"
              onClick={() => void loadCatalog()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1D33] dark:text-slate-200"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              {ar ? 'تحديث' : 'Refresh'}
            </button>
          </>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadCatalog()} />}

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard
          title={ar ? 'الأنظمة البرمجية' : 'Products'}
          value={catalog?.products.length || 0}
          icon={<Cpu className="h-5 w-5" />}
          tone="brand"
          onClick={() => setTab('products')}
        />
        <StatCard
          title={ar ? 'إضافات معتمدة للبيع' : 'Approved Add-ons'}
          value={approvedAddons}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
          onClick={() => setTab('addons')}
        />
        <StatCard
          title={ar ? 'إضافات مسودة' : 'Draft Add-ons'}
          value={draftAddons}
          subtitle={ar ? 'غير معروضة للبيع التجاري' : 'Not sold until approved'}
          icon={<Boxes className="h-5 w-5" />}
          tone="neutral"
          onClick={() => setTab('addons')}
        />
        <StatCard
          title={ar ? 'البيع التجاري' : 'Commercial Mode'}
          value={catalog?.commercialEnabled ? (ar ? 'مفعل' : 'Live') : ar ? 'تجريبي' : 'Demo'}
          subtitle={ar ? 'يُدار من إعدادات النظام' : 'Controlled in Settings'}
          icon={<ShieldCheck className="h-5 w-5" />}
          tone={catalog?.commercialEnabled ? 'success' : 'warning'}
          onClick={() => onNavigate('settings')}
        />
      </div>

      <SectionTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'products', label: ar ? 'المنتجات البرمجية' : 'Products', count: catalog?.products.length || 0 },
          { id: 'addons', label: ar ? 'إدارة الإضافات والاعتماديات' : 'Add-ons Manager', count: modules.length },
          { id: 'activities', label: ar ? 'الأنشطة التجارية' : 'Activities', count: catalog?.activities.length || 0 },
        ]}
      />

      {tab === 'products' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(catalog?.products || []).map((product) => (
            <div
              key={product.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#008CCF] to-[#0E2B49] text-white">
                    <Cpu className="h-5 w-5" />
                  </div>
                  <StatusBadge
                    status={product.available ? 'active' : 'draft'}
                    locale={locale}
                    labelOverride={product.available ? (ar ? 'متاح للطلب' : 'Available') : ar ? 'قريبًا / متوقف' : 'Unavailable'}
                  />
                </div>
                <h3 className="mt-4 text-lg font-black text-slate-900 dark:text-white">{product.nameAr}</h3>
                <p className="mt-0.5 font-mono text-xs text-slate-400" dir="ltr">
                  {product.id}
                </p>
                {product.descriptionAr && (
                  <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">{product.descriptionAr}</p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-500">
                  {ar ? 'الأساسي:' : 'Base:'} {formatPiastersEGP(catalog?.billing.monthly, locale)} / {ar ? 'شهر' : 'mo'}
                </span>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void toggleProductAvailability(product.id)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 hover:border-[#008CCF] hover:text-[#008CCF] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {product.available ? (ar ? 'إيقاف الإتاحة' : 'Disable') : ar ? 'إتاحة المنتج' : 'Enable'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'addons' && (
        <DataTable
          rows={modules}
          columns={addonColumns}
          rowKey={(m) => m.id}
          locale={locale}
          loading={loading}
          searchPlaceholder={ar ? 'ابحث باسم الإضافة أو المعرف...' : 'Search add-on name or ID...'}
          searchFilter={(m, q) => m.nameAr.toLowerCase().includes(q) || m.id.toLowerCase().includes(q)}
          onRowClick={(m) => openModuleDrawer(m)}
          emptyTitle={ar ? 'لا توجد إضافات في الكتالوج' : 'No modules in catalog'}
          emptyIcon={<Layers className="h-6 w-6" />}
        />
      )}

      {tab === 'activities' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(catalog?.activities || []).map((act) => {
            const count = modules.filter((m) => m.availableFor.includes(act.id)).length
            return (
              <div
                key={act.id}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0D1D33]"
              >
                <div>
                  <p className="font-extrabold text-slate-900 dark:text-white">{act.nameAr}</p>
                  <p className="font-mono text-xs text-slate-400" dir="ltr">
                    {act.id}
                  </p>
                </div>
                <span className="rounded-xl bg-sky-50 px-3 py-1 text-xs font-extrabold text-[#008CCF] dark:bg-sky-950/50 dark:text-[#38BDF8]">
                  {count} {ar ? 'إضافة' : 'modules'}
                </span>
              </div>
            )
          })}
        </div>
      )}

      {/* Add-on Edit Drawer with Searchable MultiSelect & Strict Validation */}
      <DetailDrawer
        open={!!editingMod}
        onClose={() => !saving && setEditingMod(null)}
        title={editingMod?.nameAr || ''}
        subtitle={editingMod?.id}
        footer={
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => setEditingMod(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              form="edit-module-form"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#008CCF] px-5 py-2 text-sm font-bold text-white hover:bg-[#0073AC] disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? '...' : ar ? 'حفظ التعديلات' : 'Save Changes'}</span>
            </button>
          </>
        }
      >
        {editingMod && catalog && (
          <form id="edit-module-form" onSubmit={saveEditingModule} className="space-y-5">
            {modError && <ErrorBanner message={modError} />}

            {editingMod.essential ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {ar
                    ? 'هذه إضافة أساسية مشمولة دائمًا ضمن الباقة الأساسية بسعر 0 جنيه ولا تُباع كإضافة منفصلة.'
                    : 'This is an essential module always included at 0 EGP.'}
                </span>
              </div>
            ) : (
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <label className="block text-sm font-bold">
                  {ar ? 'حالة التسعير والإتاحة للبيع' : 'Pricing Status'}
                  <select
                    value={editingMod.priceStatus === 'approved' ? 'approved' : 'draft'}
                    onChange={(e) => {
                      const st = e.target.value
                      setEditingMod({ ...editingMod, priceStatus: st })
                      if (st !== 'approved') {
                        setMonthlyInput('')
                        setYearlyInput('')
                      }
                    }}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="draft">{ar ? 'مسودة — غير متاح للبيع التجاري' : 'Draft — Not available for sale'}</option>
                    <option value="approved">{ar ? 'معتمد — متاح للبيع بالسعر المحدد' : 'Approved — Available for sale'}</option>
                  </select>
                </label>

                {editingMod.priceStatus === 'approved' ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="text-sm font-bold">
                      {ar ? 'السعر الشهري (ج.م)' : 'Monthly Price (EGP)'}
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={monthlyInput}
                        onChange={(e) => setMonthlyInput(e.target.value)}
                        placeholder="مثال: 50"
                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
                      />
                    </label>
                    <label className="text-sm font-bold">
                      {ar ? 'السعر السنوي (ج.م)' : 'Yearly Price (EGP)'}
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={yearlyInput}
                        onChange={(e) => setYearlyInput(e.target.value)}
                        placeholder="مثال: 500"
                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
                      />
                    </label>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>
                      {ar
                        ? 'الإضافات المسودة تظل أسعارها فارغة (null) ولا يمكن للعملاء طلبها حتى اعتماد تسعيرها.'
                        : 'Draft modules stay unpriced (null) and cannot be ordered until approved.'}
                    </span>
                  </div>
                )}
              </div>
            )}

            <MultiSelect
              label={ar ? 'الأنشطة المتاحة لهذه الإضافة' : 'Available For Activities'}
              value={editingMod.availableFor}
              onChange={(next) => setEditingMod({ ...editingMod, availableFor: next })}
              placeholder={ar ? 'اختر الأنشطة...' : 'Select activities...'}
              searchPlaceholder={ar ? 'ابحث في الأنشطة...' : 'Search activities...'}
              emptyText={ar ? 'لا توجد أنشطة مطابقة' : 'No matching activities'}
              options={catalog.activities.map((a) => ({ value: a.id, label: a.nameAr, subtitle: a.id }))}
            />

            <MultiSelect
              label={ar ? 'الإضافات المطلوبة (الاعتماديات — Requires)' : 'Dependencies (Requires)'}
              value={editingMod.requires}
              onChange={(next) => setEditingMod({ ...editingMod, requires: next })}
              placeholder={ar ? 'لا توجد اعتماديات...' : 'No dependencies...'}
              searchPlaceholder={ar ? 'ابحث عن إضافة...' : 'Search module...'}
              emptyText={ar ? 'لا توجد إضافات مطابقة' : 'No matching modules'}
              options={otherModuleOptions.map((opt) => ({
                ...opt,
                disabled: editingMod.conflicts.includes(opt.value),
                disabledReason: ar ? 'مختارة ضمن التعارضات' : 'Already in conflicts',
              }))}
            />

            <MultiSelect
              label={ar ? 'الإضافات المتعارضة (Conflicts)' : 'Conflicts'}
              value={editingMod.conflicts}
              onChange={(next) => setEditingMod({ ...editingMod, conflicts: next })}
              placeholder={ar ? 'لا توجد تعارضات...' : 'No conflicts...'}
              searchPlaceholder={ar ? 'ابحث عن إضافة...' : 'Search module...'}
              emptyText={ar ? 'لا توجد إضافات مطابقة' : 'No matching modules'}
              options={otherModuleOptions.map((opt) => ({
                ...opt,
                disabled: editingMod.requires.includes(opt.value),
                disabledReason: ar ? 'مختارة ضمن الاعتماديات' : 'Already in requires',
              }))}
            />
          </form>
        )}
      </DetailDrawer>
    </div>
  )
}
