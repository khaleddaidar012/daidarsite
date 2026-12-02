'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  Calendar,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  ShoppingBag,
  Store,
  XCircle,
} from 'lucide-react'
import type {
  AdminLocale,
  AdminTab,
  EmployeeRenewalRequestRow,
  StoreAnalyticsPayload,
  StoreMerchantDetail,
  StorePaymentRequestRow,
} from '../types'
import {openStorePreview,preferredStorefrontUrl} from '../../../../matjari/src/services/storefront-url'
import { adminApi } from '../api'
import { daysUntil, formatDate, formatMoneyEGP } from '../i18n'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import {
  ActionMenu,
  ConfirmDialog,
  CopyId,
  DetailDrawer,
  ErrorBanner,
  FormModal,
  PageHeader,
  SectionTabs,
  StatCard,
  StatusBadge,
} from '../ui/Primitives'

type StoreFilterTab = 'all' | 'active' | 'inactive' | 'expired' | 'activations' | 'renewals'

function computeProjectedEndDate(currentEnd: string | null, deltaMonths: number): string {
  const base = currentEnd && !Number.isNaN(new Date(currentEnd).getTime()) ? new Date(currentEnd) : new Date()
  const now = new Date()
  const start = deltaMonths > 0 && base < now ? now : base
  const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + deltaMonths, start.getUTCDate()))
  return d.toISOString().slice(0, 10)
}

export function StoresView({
  locale,
  initialAction,
  onClearAction,
  onNavigate,
  onDataChanged,
  notify,
}: {
  locale: AdminLocale
  initialAction?: string
  onClearAction?: () => void
  onNavigate: (tab: AdminTab) => void
  onDataChanged: () => void
  notify: (type: 'success' | 'error' | 'info' | 'warning', title: string, description?: string) => void
}) {
  const ar = locale === 'ar'
  const [merchants, setMerchants] = useState<StoreMerchantDetail[]>([])
  const [analytics, setAnalytics] = useState<StoreAnalyticsPayload | null>(null)
  const [paymentRequests, setPaymentRequests] = useState<StorePaymentRequestRow[]>([])
  const [employeeRenewals, setEmployeeRenewals] = useState<EmployeeRenewalRequestRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<StoreFilterTab>('all')

  // Create Store Modal
  const [createOpen, setCreateOpen] = useState(false)
  const [storeName, setStoreName] = useState('')
  const [activityType, setActivityType] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')

  // Renew Modal
  const [renewTarget, setRenewTarget] = useState<StoreMerchantDetail | null>(null)
  const [renewMode, setRenewMode] = useState<'add' | 'subtract'>('add')
  const [renewMonths, setRenewMonths] = useState(12)
  const [renewBusy, setRenewBusy] = useState(false)

  // Toggle Status Confirm
  const [cancelTarget,setCancelTarget]=useState<StoreMerchantDetail|null>(null)
  const [cancelBusy,setCancelBusy]=useState(false)
  const [toggleTarget, setToggleTarget] = useState<StoreMerchantDetail | null>(null)
  const [toggleBusy, setToggleBusy] = useState(false)

  // Store Detail Drawer
  const [detailTarget, setDetailTarget] = useState<StoreMerchantDetail | null>(null)

  // Quick Domain & Short Link Drawer
  const [domainTarget, setDomainTarget] = useState<StoreMerchantDetail | null>(null)
  const [shortSlug, setShortSlug] = useState('')
  const [existingDomain, setExistingDomain] = useState('')
  const [existingLinks, setExistingLinks] = useState<Array<{ domain: string; status: string }>>([])
  const [domainBusy, setDomainBusy] = useState(false)

  const loadAll = async () => {
    setLoading(true)
    setError('')
    try {
      const [m, a, pr, er] = await Promise.all([
        adminApi.getMerchants(),
        adminApi.getStoreAnalytics().catch(() => null),
        adminApi.getStorePaymentRequests().catch(() => []),
        adminApi.getEmployeeRenewalRequests().catch(() => []),
      ])
      setMerchants(m)
      setAnalytics(a)
      setPaymentRequests(pr)
      setEmployeeRenewals(er)
    } catch (e) {
      setError(e instanceof Error ? e.message : ar ? 'تعذر تحميل المتاجر' : 'Failed to load stores')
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

  const openDomainSettings = async (m: StoreMerchantDetail) => {
    setDomainTarget(m)
    setExistingDomain('')
    setShortSlug('')
    setExistingLinks([])
    setDomainBusy(true)
    try {
      const [linksRes, shortRes] = await Promise.all([
        adminApi.getExistingDomainLinks(m.store.id),
        adminApi.getStoreShortLink(m.store.id),
      ])
      setExistingLinks(linksRes.links || [])
      setShortSlug(shortRes.slug || '')
    } catch (e) {
      notify('error', ar ? 'تعذر تحميل إعدادات الدومين' : 'Failed to load domain settings', e instanceof Error ? e.message : undefined)
    } finally {
      setDomainBusy(false)
    }
  }

  const handleSaveShortLink = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!domainTarget) return
    setDomainBusy(true)
    try {
      await adminApi.saveStoreShortLink(domainTarget.store.id, shortSlug.trim().toLowerCase())
      notify('success', ar ? 'تم حفظ الرابط المختصر' : 'Short link saved')
    } catch (err) {
      notify('error', ar ? 'تعذر حفظ الرابط المختصر' : 'Failed to save short link', err instanceof Error ? err.message : undefined)
    } finally {
      setDomainBusy(false)
    }
  }

  const handleExistingDomainAction = async (domainName: string, action: 'link' | 'verify') => {
    if (!domainTarget || !domainName.trim()) return
    setDomainBusy(true)
    try {
      const res = await adminApi.existingDomainAction({
        domain: domainName.trim().toLowerCase(),
        store_id: domainTarget.store.id,
        action,
      })
      notify(
        'success',
        res.status === 'active'
          ? ar
            ? 'الدومين مربوط ومفعّل بنجاح'
            : 'Domain is active'
          : ar
            ? 'تم إرسال طلب الربط — افحص التفعيل بعد قليل'
            : 'Link submitted — verify after DNS propagation'
      )
      setExistingDomain('')
      const updated = await adminApi.getExistingDomainLinks(domainTarget.store.id)
      setExistingLinks(updated.links || [])
    } catch (err) {
      notify('error', ar ? 'تعذر تنفيذ إجراء الدومين' : 'Domain action failed', err instanceof Error ? err.message : undefined)
    } finally {
      setDomainBusy(false)
    }
  }

  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateError('')
    if (!storeName.trim() || !whatsapp.trim() || !username.trim() || !password) {
      setCreateError(ar ? 'يرجى ملء اسم المتجر، الواتساب، اسم المستخدم، وكلمة المرور.' : 'Please complete all required fields.')
      return
    }
    if (password.length < 8) {
      setCreateError(ar ? 'كلمة المرور يجب أن تكون ٨ أحرف على الأقل.' : 'Password must be at least 8 characters.')
      return
    }
    setCreating(true)
    try {
      await adminApi.createMerchant({
        store_name: storeName.trim(),
        activity_type: activityType.trim() || (ar ? 'تجارة عامة' : 'General Commerce'),
        whatsapp_number: whatsapp.trim(),
        email: email.trim() || undefined,
        username: username.trim(),
        password,
      })
      notify('success', ar ? `تم إنشاء متجر «${storeName.trim()}» بنجاح` : `Store "${storeName.trim()}" created`)
      setCreateOpen(false)
      setStoreName('')
      setActivityType('')
      setWhatsapp('')
      setEmail('')
      setUsername('')
      setPassword('')
      setShowPass(false)
      await loadAll()
      onDataChanged()
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : ar ? 'تعذر إنشاء المتجر' : 'Failed to create store')
    } finally {
      setCreating(false)
    }
  }

  const handleToggleStatus = async () => {
    if (!toggleTarget) return
    setToggleBusy(true)
    try {
      const res = await adminApi.toggleStoreStatus(toggleTarget.store.id)
      const nextState = res.is_active
      setMerchants((prev) =>
        prev.map((m) =>
          m.store.id === toggleTarget.store.id
            ? { ...m, store: { ...m.store, is_active: nextState }, user: { ...m.user, is_active: nextState } }
            : m
        )
      )
      notify(
        'success',
        nextState === 1
          ? ar
            ? `تم تفعيل متجر «${toggleTarget.store.name}»`
            : `Store "${toggleTarget.store.name}" activated`
          : ar
            ? `تم إيقاف متجر «${toggleTarget.store.name}»`
            : `Store "${toggleTarget.store.name}" suspended`
      )
      setToggleTarget(null)
      onDataChanged()
    } catch (err) {
      notify('error', ar ? 'فشل تحديث حالة المتجر' : 'Status update failed', err instanceof Error ? err.message : undefined)
    } finally {
      setToggleBusy(false)
    }
  }

  const handleRenewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!renewTarget) return
    const delta = renewMode === 'add' ? Math.abs(renewMonths) : -Math.abs(renewMonths)
    setRenewBusy(true)
    try {
      const res = await adminApi.renewStoreSubscription(renewTarget.store.id, delta)
      setMerchants((prev) =>
        prev.map((m) => (m.store.id === renewTarget.store.id ? { ...m, subscription: res.subscription } : m))
      )
      notify(
        'success',
        delta > 0
          ? ar
            ? `تم تمديد اشتراك «${renewTarget.store.name}» حتى ${res.subscription.end_date}`
            : `Extended "${renewTarget.store.name}" until ${res.subscription.end_date}`
          : ar
            ? `تم خصم ${Math.abs(delta)} شهر من اشتراك «${renewTarget.store.name}»`
            : `Deducted ${Math.abs(delta)} month(s) from "${renewTarget.store.name}"`
      )
      setRenewTarget(null)
      onDataChanged()
    } catch (err) {
      notify('error', ar ? 'تعذر تعديل الاشتراك' : 'Subscription update failed', err instanceof Error ? err.message : undefined)
    } finally {
      setRenewBusy(false)
    }
  }

  const copyStoreLink=async(storeId:string,name:string)=>{try{await navigator.clipboard.writeText(await preferredStorefrontUrl(storeId));notify('success',ar?`تم نسخ رابط متجر «${name}»`:`Copied link for ${name}`)}catch(error){notify('error',ar?'تعذر نسخ رابط المتجر':'Unable to copy store link',error instanceof Error?error.message:undefined)}}
  const previewStore=async(storeId:string)=>{try{await openStorePreview(storeId)}catch(error){notify('error',ar?'تعذر استعراض المتجر':'Unable to open store',error instanceof Error?error.message:undefined)}}
  const cancelSubscription=async()=>{if(!cancelTarget||cancelBusy)return;setCancelBusy(true);try{await adminApi.cancelStoreSubscription(cancelTarget.store.id);setCancelTarget(null);await loadAll();onDataChanged();notify('success',ar?'تم إلغاء الاشتراك مع الاحتفاظ ببيانات المتجر':'Subscription cancelled; store data retained')}catch(error){notify('error',ar?'تعذر إلغاء الاشتراك':'Cancellation failed',error instanceof Error?error.message:undefined)}finally{setCancelBusy(false)}}

  const stats = useMemo(() => {
    const active = merchants.filter((m) => m.store.effective_status?['active','trial'].includes(m.store.effective_status):m.store.is_active===1)
    const inactive = merchants.filter((m) => m.store.is_active !== 1)
    const expired = merchants.filter((m) => {
      const d = daysUntil(m.subscription?.end_date)
      return (d !== null && d <= 0) || m.subscription?.status === 'expired'
    })
    const pendingPayments = paymentRequests.filter((r) => r.status === 'pending')
    const pendingRenewals = employeeRenewals.filter((r) => r.status === 'pending')
    return { active, inactive, expired, pendingPayments, pendingRenewals }
  }, [merchants, paymentRequests, employeeRenewals])

  const filteredMerchants = useMemo(() => {
    if (tab === 'active') return stats.active
    if (tab === 'inactive') return stats.inactive
    if (tab === 'expired') return stats.expired
    return merchants
  }, [merchants, stats, tab])

  const columns: DataTableColumn<StoreMerchantDetail>[] = [
    {
      id: 'store',
      header: ar ? 'المتجر والنشاط' : 'Store & Activity',
      sortValue: (m) => m.store.name,
      render: (m) => (
        <div className="flex items-center gap-3 md:min-w-[210px]">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
            {m.store.logo_data ? (
              <img src={m.store.logo_data} alt={m.store.name} className="h-full w-full object-cover" />
            ) : (
              <Store className="h-5 w-5 text-[#008CCF]" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-extrabold text-slate-900 dark:text-white">{m.store.name}</p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {m.store.activity_type || '—'} · <span dir="ltr">{m.store.whatsapp_number}</span>
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 'owner',
      header: ar ? 'صاحب المتجر' : 'Owner',
      sortValue: (m) => m.user.username,
      render: (m) => (
        <div className="md:min-w-[140px]">
          <CopyId value={m.user.username} locale={locale} max={18} />
          {m.user.email && (
            <p className="mt-1 truncate text-[11px] text-slate-500" dir="ltr">
              {m.user.email}
            </p>
          )}
        </div>
      ),
    },
    {
      id: 'products',
      header: ar ? 'المنتجات' : 'Products',
      align: 'center',
      sortValue: (m) => m.productCount || 0,
      render: (m) => (
        <span className="inline-flex whitespace-nowrap rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-extrabold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
          {m.productCount ?? 0} {ar ? 'منتج' : 'items'}
        </span>
      ),
    },
    {
      id: 'status',
      header: ar ? 'حالة المتجر' : 'Status',
      sortValue: (m) => m.store.is_active,
      render: (m) => <StatusBadge status={m.store.effective_status||(m.store.is_active === 1 ? 'active' : 'suspended')} locale={locale} />,
    },
    {
      id: 'subscription',
      header: ar ? 'الباقة والصلاحية' : 'Plan & Expiry',
      sortValue: (m) => m.subscription?.end_date || '',
      render: (m) => {
        const remaining = daysUntil(m.subscription?.end_date)
        return (
          <div className="whitespace-nowrap md:min-w-[165px]">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
              {m.subscription?.plan_name || (ar ? 'الباقة المجانية' : 'Free Plan')}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {m.subscription?.end_date ? (
                <>
                  {ar ? 'ينتهي:' : 'Ends:'} <span dir="ltr">{m.subscription.end_date.slice(0, 10)}</span>
                  {remaining !== null && remaining <= 14 && remaining >= 0 && (
                    <span className="ms-1.5 font-bold text-amber-600">
                      ({remaining} {ar ? 'يوم' : 'd'})
                    </span>
                  )}
                  {remaining !== null && remaining < 0 && (
                    <span className="ms-1.5 font-bold text-rose-600">{ar ? '(منتهي)' : '(Expired)'}</span>
                  )}
                </>
              ) : (
                ar ? 'بانتظار التفعيل' : 'Awaiting activation'
              )}
            </p>
          </div>
        )
      },
    },
    {
      id: 'actions',
      header: ar ? 'إجراءات' : 'Actions',
      align: 'end',
      render: (m) => (
        <ActionMenu
          locale={locale}
          items={[
            {
              id: 'preview',
              label: ar ? 'استعراض المتجر' : 'Open Storefront',
              icon: <ExternalLink className="h-4 w-4 text-[#008CCF]" />,
              onClick: () => void previewStore(m.store.id),
            },
            {
              id: 'copy',
              label: ar ? 'نسخ رابط المتجر' : 'Copy Store Link',
              icon: <Copy className="h-4 w-4 text-slate-500" />,
              onClick: () => void copyStoreLink(m.store.id, m.store.name),
            },
            {
              id: 'renew',
              label: ar ? 'تمديد / تعديل الاشتراك' : 'Renew / Adjust Plan',
              icon: <Calendar className="h-4 w-4 text-emerald-600" />,
              onClick: () => {
                setRenewTarget(m)
                setRenewMode('add')
                setRenewMonths(12)
              },
            },
            {
              id: 'cancel-subscription',
              label: ar?'إلغاء الاشتراك':'Cancel Subscription',icon:<XCircle className="h-4 w-4"/>,danger:true,onClick:()=>setCancelTarget(m),
            },
            {
              id: 'domain',
              label: ar ? 'إعدادات الدومين والرابط القصير' : 'Domain & Short Link',
              icon: <Globe className="h-4 w-4 text-[#008CCF]" />,
              onClick: () => void openDomainSettings(m),
            },
            {
              id: 'details',
              label: ar ? 'تفاصيل المتجر' : 'Store Details',
              icon: <Eye className="h-4 w-4 text-slate-500" />,
              onClick: () => setDetailTarget(m),
            },
            {
              id: 'toggle',
              label: m.store.is_active === 1 ? (ar ? 'إيقاف التفعيل' : 'Suspend Store') : ar ? 'تفعيل المتجر' : 'Activate Store',
              icon: m.store.is_active === 1 ? <PauseCircle className="h-4 w-4" /> : <PlayCircle className="h-4 w-4 text-emerald-600" />,
              danger: m.store.is_active === 1,
              onClick: () => setToggleTarget(m),
            },
          ]}
        />
      ),
    },
  ]

  const projectedEnd = renewTarget
    ? computeProjectedEndDate(
        renewTarget.subscription?.end_date || null,
        renewMode === 'add' ? renewMonths : -renewMonths
      )
    : ''

  return (
    <div className="space-y-5">
      <PageHeader
        title={ar ? 'إدارة المتاجر الإلكترونية' : 'Online Stores Management'}
        description={
          ar
            ? 'جدول كامل العرض لإدارة المتاجر واشتراكاتها وحالاتها مع فصل كامل لطلبات الدومين والمدفوعات.'
            : 'Full-width store management with clean action menus and dedicated renewal controls.'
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
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#008CCF] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#0073AC]"
            >
              <Plus className="h-4 w-4" />
              <span>{ar ? 'إنشاء متجر جديد' : 'Create Store'}</span>
            </button>
          </>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadAll()} />}

      {/* 5 Compact Real KPIs */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
        <StatCard
          title={ar ? 'إجمالي المتاجر' : 'Total Stores'}
          value={merchants.length}
          icon={<Store className="h-5 w-5" />}
          tone="brand"
          onClick={() => setTab('all')}
        />
        <StatCard
          title={ar ? 'متاجر مفعلة' : 'Active'}
          value={stats.active.length}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
          onClick={() => setTab('active')}
        />
        <StatCard
          title={ar ? 'موقوفة' : 'Suspended'}
          value={stats.inactive.length}
          icon={<XCircle className="h-5 w-5" />}
          tone="danger"
          onClick={() => setTab('inactive')}
        />
        <StatCard
          title={ar ? 'منتهية الصلاحية' : 'Expired'}
          value={stats.expired.length}
          icon={<Calendar className="h-5 w-5" />}
          tone="warning"
          onClick={() => setTab('expired')}
        />
        <StatCard
          title={ar ? 'إجمالي المنتجات' : 'Total Products'}
          value={analytics?.totalProducts ?? 0}
          subtitle={ar ? `${analytics?.totalOrders ?? 0} طلب عميل` : `${analytics?.totalOrders ?? 0} orders`}
          icon={<ShoppingBag className="h-5 w-5" />}
          tone="neutral"
        />
      </div>

      {/* 6 Section Tabs */}
      <SectionTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'all', label: ar ? 'الكل' : 'All', count: merchants.length },
          { id: 'active', label: ar ? 'المفعلة' : 'Active', count: stats.active.length },
          { id: 'inactive', label: ar ? 'الموقوفة' : 'Suspended', count: stats.inactive.length },
          { id: 'expired', label: ar ? 'المنتهية' : 'Expired', count: stats.expired.length },
          { id: 'activations', label: ar ? 'طلبات التفعيل' : 'Activation Receipts', count: stats.pendingPayments.length },
          { id: 'renewals', label: ar ? 'تجديدات الموظفين' : 'Employee Renewals', count: stats.pendingRenewals.length },
        ]}
      />

      {tab === 'activations' || tab === 'renewals' ? (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1D33]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {tab === 'activations'
                  ? ar
                    ? 'طلبات تفعيل واشتراكات المتاجر'
                    : 'Store Subscription Payment Requests'
                  : ar
                    ? 'طلبات التجديد المرفوعة من الموظفين'
                    : 'Employee Store Renewal Requests'}
              </h3>
              <p className="text-xs text-slate-500">
                {ar
                  ? 'لمعاينة الإيصالات بتكبير عالٍ مع أدوات المراجعة المتكاملة، افتح مركز مراجعة المدفوعات.'
                  : 'Open the Payment Review Center for side-by-side receipt zoom and verification.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="rounded-xl bg-[#008CCF] px-4 py-2 text-xs font-bold text-white hover:bg-[#0073AC]"
            >
              {ar ? 'فتح مركز مراجعة المدفوعات ←' : 'Open Payment Center →'}
            </button>
          </div>
          {tab === 'activations' ? (
            <DataTable
              rows={paymentRequests}
              rowKey={(r) => r.id}
              locale={locale}
              emptyTitle={ar ? 'لا توجد طلبات تفعيل' : 'No activation requests'}
              columns={[
                { id: 'store', header: ar ? 'المتجر' : 'Store', render: (r) => <span className="font-bold">{r.store_name}</span> },
                { id: 'user', header: ar ? 'المستخدم' : 'User', render: (r) => <CopyId value={r.username} locale={locale} /> },
                { id: 'due', header: ar ? 'المطلوب الآن' : 'Due Now', render: (r) => <span className="font-extrabold text-[#008CCF]">{formatMoneyEGP(r.due_now, locale)}</span> },
                { id: 'status', header: ar ? 'الحالة' : 'Status', render: (r) => <StatusBadge status={r.status} locale={locale} /> },
                { id: 'date', header: ar ? 'التاريخ' : 'Date', render: (r) => <span className="text-xs text-slate-500">{formatDate(r.created_at, locale, true)}</span> },
              ]}
            />
          ) : (
            <DataTable
              rows={employeeRenewals}
              rowKey={(r) => r.id}
              locale={locale}
              emptyTitle={ar ? 'لا توجد طلبات تجديد من الموظفين' : 'No employee renewal requests'}
              columns={[
                { id: 'store', header: ar ? 'المتجر' : 'Store', render: (r) => <span className="font-bold">{r.store_name}</span> },
                { id: 'emp', header: ar ? 'الموظف' : 'Employee', render: (r) => <span className="text-sm">{r.employee_name}</span> },
                { id: 'months', header: ar ? 'المدة' : 'Months', render: (r) => <span className="font-bold">{r.months} {ar ? 'شهر' : 'mo'}</span> },
                { id: 'status', header: ar ? 'الحالة' : 'Status', render: (r) => <StatusBadge status={r.status} locale={locale} /> },
                { id: 'date', header: ar ? 'التاريخ' : 'Date', render: (r) => <span className="text-xs text-slate-500">{formatDate(r.created_at, locale, true)}</span> },
              ]}
            />
          )}
        </div>
      ) : (
        <DataTable
          rows={filteredMerchants}
          columns={columns}
          rowKey={(m) => m.store.id}
          locale={locale}
          loading={loading}
          searchPlaceholder={ar ? 'ابحث باسم المتجر، النشاط، الواتساب، أو اسم المستخدم...' : 'Search store, activity, WhatsApp, username...'}
          searchFilter={(m, q) =>
            m.store.name.toLowerCase().includes(q) ||
            (m.store.activity_type || '').toLowerCase().includes(q) ||
            (m.user.username || '').toLowerCase().includes(q) ||
            (m.store.whatsapp_number || '').toLowerCase().includes(q)
          }
          onRowClick={(m) => setDetailTarget(m)}
          renderMobileCard={(m) => (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                    {m.store.logo_data ? (
                      <img src={m.store.logo_data} alt={m.store.name} className="h-full w-full object-cover" />
                    ) : (
                      <Store className="h-5 w-5 text-[#008CCF]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-slate-900 dark:text-white">{m.store.name}</p>
                    <p className="truncate text-xs text-slate-500">{m.store.activity_type || '—'}</p>
                  </div>
                </div>
                <StatusBadge status={m.store.is_active === 1 ? 'active' : 'suspended'} locale={locale} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                <CopyId value={m.user.username} locale={locale} max={14} />
                <span className="font-bold text-slate-600 dark:text-slate-300">
                  {m.subscription?.plan_name || (ar ? 'مجاني' : 'Free')} ·{' '}
                  <span dir="ltr">{m.subscription?.end_date?.slice(0, 10) || '—'}</span>
                </span>
              </div>
            </div>
          )}
          emptyTitle={ar ? 'لا توجد متاجر في هذا العرض' : 'No stores found'}
          emptyDescription={ar ? 'يمكنك إنشاء متجر جديد من الزر بالأعلى.' : 'Create a new store using the button above.'}
          emptyIcon={<Store className="h-6 w-6" />}
        />
      )}

      {/* Create Store Modal */}
      <FormModal
        open={createOpen}
        onClose={() => !creating && setCreateOpen(false)}
        title={ar ? 'إنشاء متجر إلكتروني جديد' : 'Create New Store'}
        subtitle={ar ? 'أدخل بيانات المتجر وبيانات الدخول الخاصة بصاحب المتجر.' : 'Enter store info and merchant login credentials.'}
        footer={
          <>
            <button
              type="button"
              disabled={creating}
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              form="create-store-form"
              disabled={creating}
              className="rounded-xl bg-[#008CCF] px-5 py-2 text-sm font-bold text-white hover:bg-[#0073AC] disabled:opacity-50"
            >
              {creating ? (ar ? 'جارٍ الإنشاء...' : 'Creating...') : ar ? 'إنشاء المتجر الآن' : 'Create Store'}
            </button>
          </>
        }
      >
        <form id="create-store-form" onSubmit={handleCreateStore} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {createError && (
            <div className="sm:col-span-2">
              <ErrorBanner message={createError} />
            </div>
          )}
          <label className="text-sm font-bold">
            {ar ? 'اسم المتجر *' : 'Store Name *'}
            <input
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder={ar ? 'مثال: سيمت للملابس الرجالي' : 'e.g. SIMT Menswear'}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <label className="text-sm font-bold">
            {ar ? 'نوع النشاط' : 'Activity Type'}
            <input
              value={activityType}
              onChange={(e) => setActivityType(e.target.value)}
              placeholder={ar ? 'ملابس، عطارة، إلكترونيات...' : 'Fashion, Electronics...'}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <label className="text-sm font-bold">
            {ar ? 'رقم الواتساب *' : 'WhatsApp Number *'}
            <input
              required
              dir="ltr"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="01012345678"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <label className="text-sm font-bold">
            {ar ? 'البريد الإلكتروني (اختياري)' : 'Email (optional)'}
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="merchant@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <label className="text-sm font-bold">
            {ar ? 'اسم المستخدم للدخول *' : 'Merchant Username *'}
            <input
              required
              dir="ltr"
              maxLength={80}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="store_owner"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <label className="text-sm font-bold">
            {ar ? 'كلمة المرور (٨ أحرف على الأقل) *' : 'Password (min 8 chars) *'}
            <div className="relative mt-1.5">
              <input
                required
                dir="ltr"
                minLength={8}
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pe-10 ps-3.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>
        </form>
      </FormModal>

      {/* Renew / Adjust Subscription Modal */}
      <FormModal
        open={!!renewTarget}
        onClose={() => !renewBusy && setRenewTarget(null)}
        title={ar ? 'تعديل وتجديد اشتراك المتجر (إضافة / طرح)' : 'Renew or Adjust Store Subscription'}
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              disabled={renewBusy}
              onClick={() => setRenewTarget(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              form="renew-store-form"
              disabled={renewBusy}
              className={`rounded-xl px-5 py-2 text-sm font-bold text-white disabled:opacity-50 ${
                renewMode === 'add' ? 'bg-[#008CCF] hover:bg-[#0073AC]' : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {renewBusy
                ? '...'
                : renewMode === 'add'
                  ? ar
                    ? 'تأكيد التمديد وتحديث الصلاحية'
                    : 'Confirm Extension'
                  : ar
                    ? 'تأكيد الخصم وتحديث الصلاحية'
                    : 'Confirm Deduction'}
            </button>
          </>
        }
      >
        {renewTarget && (
          <form id="renew-store-form" onSubmit={handleRenewSubmit} className="space-y-4">
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 dark:border-sky-900/50 dark:bg-sky-950/30">
              <p className="font-black text-[#008CCF] dark:text-[#38BDF8]">{renewTarget.store.name}</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {ar ? 'الباقة الحالية:' : 'Current plan:'} {renewTarget.subscription?.plan_name || '—'}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {ar ? 'تاريخ الانتهاء الحالي:' : 'Current expiry:'}{' '}
                <span dir="ltr">{renewTarget.subscription?.end_date?.slice(0, 10) || '—'}</span>
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs font-extrabold text-slate-700 dark:text-slate-300">
                {ar ? 'نوع العملية المطلوبة:' : 'Operation Type:'}
              </p>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setRenewMode('add')}
                  className={`rounded-lg py-2 text-xs font-extrabold transition ${
                    renewMode === 'add'
                      ? 'bg-white text-[#008CCF] shadow-sm dark:bg-[#0D1D33] dark:text-[#38BDF8]'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  + {ar ? 'إضافة وتمديد مدة' : 'Add / Extend'}
                </button>
                <button
                  type="button"
                  onClick={() => setRenewMode('subtract')}
                  className={`rounded-lg py-2 text-xs font-extrabold transition ${
                    renewMode === 'subtract'
                      ? 'bg-white text-rose-600 shadow-sm dark:bg-[#0D1D33] dark:text-rose-400'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  − {ar ? 'خصم وطرح مدة' : 'Deduct'}
                </button>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-extrabold text-slate-700 dark:text-slate-300">
                {ar ? 'اختر مدة التعديل:' : 'Select Duration:'}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { m: 1, label: ar ? 'شهر واحد' : '1 Month' },
                  { m: 6, label: ar ? '٦ شهور' : '6 Months' },
                  { m: 12, label: ar ? 'سنة كاملة' : '1 Year' },
                ].map((opt) => (
                  <button
                    key={opt.m}
                    type="button"
                    onClick={() => setRenewMonths(opt.m)}
                    className={`rounded-xl border py-2.5 text-xs font-extrabold transition ${
                      renewMonths === opt.m
                        ? 'border-[#008CCF] bg-[#008CCF] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {renewMode === 'add' ? '+' : '−'} {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 dark:border-sky-900/50 dark:bg-sky-950/30">
              <span className="text-xs font-bold text-[#008CCF] dark:text-[#38BDF8]">
                {ar ? 'تاريخ الصلاحية المتوقع:' : 'Projected Expiry:'}
              </span>
              <span dir="ltr" className="rounded-lg bg-white px-2.5 py-1 font-mono text-xs font-black text-slate-900 dark:bg-slate-900 dark:text-white">
                {projectedEnd}
              </span>
            </div>
          </form>
        )}
      </FormModal>

      {/* Store Detail Drawer */}
      <DetailDrawer
        open={!!detailTarget}
        onClose={() => setDetailTarget(null)}
        title={detailTarget?.store.name || ''}
        subtitle={detailTarget?.store.activity_type}
        footer={
          detailTarget && (
            <>
              <button
                type="button"
                onClick={() => void previewStore(detailTarget.store.id)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <ExternalLink className="h-4 w-4" />
                {ar ? 'استعراض المتجر' : 'Open Store'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const t = detailTarget
                  setDetailTarget(null)
                  setRenewTarget(t)
                }}
                className="rounded-xl bg-[#008CCF] px-4 py-2 text-sm font-bold text-white hover:bg-[#0073AC]"
              >
                {ar ? 'تمديد الاشتراك' : 'Renew Plan'}
              </button>
            </>
          )
        }
      >
        {detailTarget && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'معرف المتجر' : 'Store ID'}</p>
                <div className="mt-1">
                  <CopyId value={detailTarget.store.id} locale={locale} max={24} />
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'الحالة' : 'Status'}</p>
                <div className="mt-1">
                  <StatusBadge status={detailTarget.store.effective_status||(detailTarget.store.is_active === 1 ? 'active' : 'suspended')} locale={locale} />
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'اسم المستخدم' : 'Username'}</p>
                <div className="mt-1">
                  <CopyId value={detailTarget.user.username} locale={locale} max={24} />
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'واتساب' : 'WhatsApp'}</p>
                <p className="mt-1 font-mono font-bold" dir="ltr">
                  {detailTarget.store.whatsapp_number}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'الباقة' : 'Plan'}</p>
                <p className="mt-1 font-bold">{detailTarget.subscription?.plan_name || '—'}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">{ar ? 'تاريخ الانتهاء' : 'Expires'}</p>
                <p className="mt-1 font-mono font-bold" dir="ltr">
                  {detailTarget.subscription?.end_date?.slice(0, 10) || '—'}
                </p>
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>

      {/* Quick Store Domain & Short Link Drawer */}
      <DetailDrawer
        open={!!domainTarget}
        onClose={() => setDomainTarget(null)}
        title={ar ? `الدومين والرابط المختصر — ${domainTarget?.store.name}` : `Domain & Short Link — ${domainTarget?.store.name}`}
      >
        {domainTarget && (
          <div className="space-y-6">
            <form onSubmit={handleSaveShortLink} className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
              <h3 className="text-sm font-black">{ar ? 'الرابط المختصر للمتجر' : 'Store Short Link'}</h3>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                {ar ? 'اسم الرابط (حروف إنجليزية وأرقام وشرطات)' : 'Slug (lowercase alphanumeric & dashes)'}
                <input
                  dir="ltr"
                  required
                  minLength={3}
                  maxLength={48}
                  pattern="[a-z0-9][a-z0-9-]{1,46}[a-z0-9]"
                  value={shortSlug}
                  onChange={(e) => setShortSlug(e.target.value.toLowerCase())}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
              <p dir="ltr" className="break-all font-mono text-xs text-slate-500">
                {typeof window !== 'undefined' ? window.location.origin : ''}/s/{shortSlug}
              </p>
              <button
                type="submit"
                disabled={domainBusy}
                className="rounded-xl bg-[#008CCF] px-4 py-2 text-xs font-bold text-white hover:bg-[#0073AC] disabled:opacity-50"
              >
                {ar ? 'حفظ الرابط المختصر' : 'Save Short Link'}
              </button>
            </form>

            <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
              <h3 className="text-sm font-black">{ar ? 'ربط دومين موجود داخل Cloudflare' : 'Connect Existing Cloudflare Domain'}</h3>
              <p className="text-xs text-slate-500">
                {ar
                  ? 'لربط عنوان مملوك لك داخل حساب Cloudflare بدون شراء جديد (مثال: store.daidarsoluations.com).'
                  : 'Connect a domain already owned in your Cloudflare account without purchasing.'}
              </p>
              <div className="flex gap-2">
                <input
                  dir="ltr"
                  value={existingDomain}
                  onChange={(e) => setExistingDomain(e.target.value)}
                  placeholder="my-store.daidarsoluations.com"
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <button
                  type="button"
                  disabled={domainBusy || !existingDomain.trim()}
                  onClick={() => void handleExistingDomainAction(existingDomain, 'link')}
                  className="rounded-xl bg-[#0E2B49] px-4 py-2 text-xs font-bold text-white hover:bg-[#071B33] disabled:opacity-50"
                >
                  {ar ? 'ربط الآن' : 'Connect'}
                </button>
              </div>
              {existingLinks.length > 0 && (
                <div className="space-y-2 pt-2">
                  {existingLinks.map((lnk) => (
                    <div
                      key={lnk.domain}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <span dir="ltr" className="font-mono text-xs font-bold">
                        {lnk.domain}
                      </span>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={lnk.status === 'active' ? 'active' : 'linking'} locale={locale} />
                        <button
                          type="button"
                          disabled={domainBusy}
                          onClick={() => void handleExistingDomainAction(lnk.domain, 'verify')}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
                        >
                          {ar ? 'فحص التفعيل' : 'Verify'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </DetailDrawer>

      <ConfirmDialog open={!!cancelTarget} onClose={()=>setCancelTarget(null)} onConfirm={cancelSubscription} busy={cancelBusy} danger title={ar?'إلغاء اشتراك المتجر':'Cancel store subscription'} message={ar?`إلغاء اشتراك «${cancelTarget?.store.name}» وإعادة شريط الترقية؟ سيحتفظ المتجر والحساب والطلبات والمدفوعات ببياناتها. لا يشمل ذلك استرداد أموال.`:'Cancel the subscription and restore the upgrade banner? Account, store, orders and payment history are retained. No refund is issued.'} confirmLabel={ar?'تأكيد إلغاء الاشتراك':'Confirm cancellation'} cancelLabel={ar?'رجوع':'Back'}/>
      {/* Confirm Activate/Suspend */}
      <ConfirmDialog
        open={!!toggleTarget}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleToggleStatus}
        busy={toggleBusy}
        danger={toggleTarget?.store.is_active === 1}
        title={
          toggleTarget?.store.is_active === 1
            ? ar
              ? 'إيقاف تفعيل المتجر'
              : 'Suspend Store'
            : ar
              ? 'تفعيل المتجر'
              : 'Activate Store'
        }
        message={
          toggleTarget?.store.is_active === 1
            ? ar
              ? `هل تريد إيقاف متجر «${toggleTarget.store.name}»؟ لن يتمكن العملاء من فتح المتجر حتى إعادة التفعيل.`
              : `Suspend "${toggleTarget.store.name}"? Customers will not be able to browse until reactivated.`
            : ar
              ? `تفعيل متجر «${toggleTarget?.store.name}» وإتاحته للعملاء فورًا؟`
              : `Activate "${toggleTarget?.store.name}" immediately?`
        }
        confirmLabel={toggleTarget?.store.is_active === 1 ? (ar ? 'تأكيد الإيقاف' : 'Suspend') : ar ? 'تفعيل المتجر' : 'Activate'}
        cancelLabel={ar ? 'إلغاء' : 'Cancel'}
      />
    </div>
  )
}
