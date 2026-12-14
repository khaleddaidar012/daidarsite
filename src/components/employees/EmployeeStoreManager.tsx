'use client'

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  MessageCircle,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Store,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import {
  buildStoreWhatsAppUrl,
  META_BUSINESS_WHATSAPP_INBOX_URL,
  normalizeWhatsAppPhone,
} from '../../../shared/whatsapp'
import { openStorePreview, preferredStorefrontUrl } from '../../../matjari/src/services/storefront-url'

export interface EmployeeStorePermissions {
  view: boolean
  create: boolean
  renew: boolean
  toggle: boolean
  trial: boolean
  domains: boolean
  cancel: boolean
  delete: boolean
}

type Merchant = {
  store: {
    id: string
    name: string
    activity_type?: string
    whatsapp_number?: string
    logo_data?: string
    is_active: number
    effective_status?: string
  }
  user: { username: string; email?: string; is_active?: number }
  subscription: {
    status: string
    end_date: string | null
    plan_name: string
    is_trial?: boolean
    remaining_days?: number | null
  } | null
  productCount?: number
  trial_eligible?: boolean
  deleted_at?: string | null
  retention_until?: string | null
  customer_payment_tracking_available?: boolean
  customer_subscription_request?: {
    id: string
    status: 'pending' | 'approved' | 'rejected'
    created_at: string
    has_receipt: boolean
  } | null
}

type RenewalRequest = {
  id: string
  store_id: string
  months: number
  status: 'pending' | 'approved' | 'rejected'
  source_payment_status?: 'pending' | 'approved' | 'rejected' | null
  created_at: string
  reviewed_at?: string | null
}

const blank = {
  store_name: '',
  activity_type: '',
  whatsapp_number: '',
  email: '',
  username: '',
  password: '',
  activate_trial: false,
}

const field = 'mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm'

function statusInfo(m: Merchant) {
  const state = m.store.effective_status || (m.store.is_active === 1 ? 'active' : 'awaiting_activation')
  if (state === 'trial') return { label: 'تجربة مجانية', cls: 'bg-sky-50 text-sky-800 border-sky-200', state }
  if (state === 'active') return { label: 'نشط', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200', state }
  if (state === 'expired') return { label: 'منتهي', cls: 'bg-rose-50 text-rose-800 border-rose-200', state }
  if (state === 'suspended') return { label: 'موقوف', cls: 'bg-rose-50 text-rose-800 border-rose-200', state }
  if (state === 'cancelled') return { label: 'ملغي', cls: 'bg-slate-100 text-slate-700 border-slate-200', state }
  return { label: 'بانتظار التفعيل', cls: 'bg-amber-50 text-amber-800 border-amber-200', state }
}

export default function EmployeeStoreManager({ permissions }: { permissions: EmployeeStorePermissions }) {
  const [form, setForm] = useState(blank)
  const [merchants, setMerchants] = useState<Merchant[]>([])
  const [deletedMerchants, setDeletedMerchants] = useState<Merchant[]>([])
  const [renewalRequests, setRenewalRequests] = useState<RenewalRequest[]>([])
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive' | 'expired' | 'deleted'>('all')
  const [query, setQuery] = useState('')
  const [months, setMonths] = useState(1)

  const [detailTarget, setDetailTarget] = useState<Merchant | null>(null)
  const [renewalFor, setRenewalFor] = useState<Merchant | null>(null)
  const [receiptSource, setReceiptSource] = useState<'customer_receipt' | 'device_upload'>('customer_receipt')
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null)

  // Trial extension modal
  const [extendTarget, setExtendTarget] = useState<Merchant | null>(null)
  const [extendDays, setExtendDays] = useState(7)
  const [extendReason, setExtendReason] = useState('')

  // Domain & short link modal
  const [domainTarget, setDomainTarget] = useState<Merchant | null>(null)
  const [shortSlug, setShortSlug] = useState('')
  const [existingDomain, setExistingDomain] = useState('')
  const [existingLinks, setExistingLinks] = useState<Array<{ domain: string; status: string }>>([])
  const [domainBusy, setDomainBusy] = useState(false)

  // Soft-delete modal
  const [deleteTarget, setDeleteTarget] = useState<Merchant | null>(null)
  const [deleteConfirmName, setDeleteConfirmName] = useState('')
  const [deleteReason, setDeleteReason] = useState('')

  const [loading, setLoading] = useState(permissions.view)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const api = useCallback(async (path: string, method = 'GET', body?: unknown) => {
    const response = await fetch(`/api/employee/${path}`, {
      method,
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || 'تعذر تنفيذ العملية')
    return data
  }, [])

  const load = useCallback(async () => {
    if (!permissions.view) return
    setLoading(true)
    setError('')
    try {
      const [mainData, delData] = await Promise.all([
        api('store-admin'),
        permissions.delete ? api('store-admin?deleted=1').catch(() => ({ merchants: [] })) : Promise.resolve({ merchants: [] }),
      ])
      setMerchants(mainData.merchants || [])
      setRenewalRequests(mainData.renewal_requests || [])
      setDeletedMerchants(delData.merchants || [])
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [api, permissions.delete, permissions.view])

  useEffect(() => {
    void load()
  }, [load])

  const openWhatsApp = (phone: string | undefined, storeName: string) => {
    const url = buildStoreWhatsAppUrl(
      phone,
      `السلام عليكم، نتواصل معك من فريق دعيدر للحلول البرمجية بخصوص متجر «${storeName}».`
    )
    if (!url) {
      setError('رقم الواتساب غير صالح لهذا المتجر.')
      return
    }
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const openMetaBusinessWhatsApp = async (phone: string | undefined) => {
    const normalized = normalizeWhatsAppPhone(phone)
    const copyVal = normalized ? `+${normalized}` : String(phone || '').trim()
    if (copyVal) {
      try {
        await navigator.clipboard.writeText(copyVal)
      } catch {
        // ignore clipboard error
      }
    }
    setNotice(
      `تم نسخ الرقم (${copyVal || '—'}) — الصقه في بحث رسائل واتساب داخل Meta Business Suite.`
    )
    window.open(META_BUSINESS_WHATSAPP_INBOX_URL, '_blank', 'noopener,noreferrer')
  }

  const copyLink = async (storeId: string, name: string) => {
    try {
      const url = await preferredStorefrontUrl(storeId)
      await navigator.clipboard.writeText(url)
      setNotice(`تم نسخ رابط متجر «${name}».`)
    } catch {
      setError('تعذر نسخ رابط المتجر.')
    }
  }

  const previewStore = async (storeId: string) => {
    try {
      await openStorePreview(storeId)
    } catch {
      setError('تعذر فتح معاينة المتجر.')
    }
  }

  async function create(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api('store-admin', 'POST', {
        ...form,
        activate_trial: permissions.trial ? form.activate_trial : false,
      })
      const createdName = form.store_name.trim()
      const withTrial = permissions.trial && form.activate_trial
      setForm(blank)
      setNotice(
        withTrial
          ? `تم إنشاء متجر «${createdName}» وتفعيل التجربة المجانية 14 يومًا.`
          : `تم إنشاء متجر «${createdName}» بنجاح.`
      )
      await load()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function openRenew(merchant: Merchant) {
    setError('')
    setNotice('')
    setRenewalFor(merchant)
    setMonths(1)
    setReceiptSource(
      merchant.customer_subscription_request?.status === 'pending' &&
        merchant.customer_subscription_request.has_receipt
        ? 'customer_receipt'
        : 'device_upload'
    )
    setProofFile(null)
  }

  async function downloadCustomerReceipt(merchant: Merchant) {
    setDownloadingReceiptId(merchant.store.id)
    setError('')
    try {
      const response = await fetch(
        `/api/employee/store-admin/${encodeURIComponent(merchant.store.id)}/subscription-receipt`,
        { cache: 'no-store' }
      )
      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || 'تعذر تحميل إيصال العميل')
      }
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `إيصال-اشتراك-${merchant.user.username}.${
        blob.type === 'image/jpeg' ? 'jpg' : blob.type.split('/')[1] || 'png'
      }`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setDownloadingReceiptId(null)
    }
  }

  async function submitRenewal(e: FormEvent) {
    e.preventDefault()
    if (!renewalFor) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      let proof: string | undefined
      if (receiptSource === 'device_upload') {
        if (!proofFile) throw new Error('اختار صورة إيصال التحويل من جهازك.')
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(proofFile.type)) {
          throw new Error('ارفع صورة بصيغة PNG أو JPG أو WEBP.')
        }
        if (proofFile.size > 1024 * 1024) throw new Error('حجم الإيصال يجب ألا يتجاوز 1 ميجابايت.')
        proof = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () =>
            typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('تعذر قراءة الإيصال'))
          reader.onerror = () => reject(new Error('تعذر قراءة الإيصال'))
          reader.readAsDataURL(proofFile)
        })
      }
      await api(`store-admin/${encodeURIComponent(renewalFor.store.id)}/renew-subscription`, 'POST', {
        months,
        receipt_source: receiptSource,
        proof,
      })
      setRenewalFor(null)
      setNotice(`تم إرسال طلب تجديد «${renewalFor.store.name}» للإدارة مع إيصال التحويل.`)
      await load()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function handleToggle(m: Merchant) {
    const turningOff = m.store.is_active === 1
    if (!window.confirm(turningOff ? `إيقاف متجر «${m.store.name}» مؤقتًا؟` : `تفعيل متجر «${m.store.name}» الآن؟`)) {
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const res = await api(`store-admin/${encodeURIComponent(m.store.id)}/toggle-status`, 'PUT', {})
      setNotice(res.is_active === 1 ? `تم تفعيل متجر «${m.store.name}».` : `تم إيقاف متجر «${m.store.name}».`)
      await load()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function handleActivateTrial(m: Merchant) {
    if (!window.confirm(`تفعيل التجربة المجانية 14 يومًا لمتجر «${m.store.name}»؟`)) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api(`store-admin/${encodeURIComponent(m.store.id)}/activate-trial`, 'POST', {})
      setNotice(`تم تفعيل التجربة المجانية 14 يومًا لمتجر «${m.store.name}».`)
      await load()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function handleExtendTrial(e: FormEvent) {
    e.preventDefault()
    if (!extendTarget) return
    if (extendReason.trim().length < 3) {
      setError('يجب كتابة سبب واضح للتمديد الاستثنائي.')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const res = await api(`store-admin/${encodeURIComponent(extendTarget.store.id)}/extend-trial`, 'POST', {
        days: extendDays,
        reason: extendReason.trim(),
      })
      setExtendTarget(null)
      setExtendReason('')
      setNotice(`تم تمديد تجربة «${extendTarget.store.name}» حتى ${res.subscription?.end_date?.slice(0, 10) || ''}.`)
      await load()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function openDomains(m: Merchant) {
    setDomainTarget(m)
    setShortSlug('')
    setExistingDomain('')
    setExistingLinks([])
    setDomainBusy(true)
    setError('')
    try {
      const [linksRes, shortRes] = await Promise.all([
        api(`store-admin/domains/existing?store_id=${encodeURIComponent(m.store.id)}`),
        api(`store-admin/domains/short-link?store_id=${encodeURIComponent(m.store.id)}`),
      ])
      setExistingLinks(linksRes.links || [])
      setShortSlug(shortRes.slug || '')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setDomainBusy(false)
    }
  }

  async function saveShortLink(e: FormEvent) {
    e.preventDefault()
    if (!domainTarget) return
    setDomainBusy(true)
    setError('')
    try {
      await api('store-admin/domains/short-link', 'PUT', {
        store_id: domainTarget.store.id,
        slug: shortSlug.trim().toLowerCase(),
      })
      setNotice(`تم حفظ الرابط المختصر لمتجر «${domainTarget.store.name}».`)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setDomainBusy(false)
    }
  }

  async function domainAction(domain: string, action: 'link' | 'verify') {
    if (!domainTarget || !domain.trim()) return
    setDomainBusy(true)
    setError('')
    try {
      const res = await api('store-admin/domains/existing', 'POST', {
        domain: domain.trim().toLowerCase(),
        store_id: domainTarget.store.id,
        action,
      })
      setExistingDomain('')
      const updated = await api(`store-admin/domains/existing?store_id=${encodeURIComponent(domainTarget.store.id)}`)
      setExistingLinks(updated.links || [])
      setNotice(res.status === 'active' ? 'الدومين مربوط ومفعّل بنجاح.' : 'تم تنفيذ إجراء الدومين — افحص التفعيل بعد قليل.')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setDomainBusy(false)
    }
  }

  async function handleCancelSub(m: Merchant) {
    if (!window.confirm(`إلغاء اشتراك متجر «${m.store.name}» مع الاحتفاظ ببياناته؟`)) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api(`store-admin/${encodeURIComponent(m.store.id)}/cancel-subscription`, 'POST', {})
      setNotice(`تم إلغاء اشتراك «${m.store.name}».`)
      await load()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function handleSoftDelete(e: FormEvent) {
    e.preventDefault()
    if (!deleteTarget) return
    if (deleteConfirmName.trim() !== deleteTarget.store.name.trim()) {
      setError('اكتب اسم المتجر بدقة لتأكيد الحذف.')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api(`store-admin/${encodeURIComponent(deleteTarget.store.id)}/soft-delete`, 'POST', {
        confirm_name: deleteConfirmName.trim(),
        reason: deleteReason.trim() || undefined,
      })
      setNotice(`تم حذف متجر «${deleteTarget.store.name}» مؤقتًا (قابل للاستعادة خلال 30 يومًا).`)
      setDeleteTarget(null)
      setDeleteConfirmName('')
      setDeleteReason('')
      await load()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function handleRestore(m: Merchant) {
    if (!window.confirm(`استعادة متجر «${m.store.name}»؟`)) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api(`store-admin/${encodeURIComponent(m.store.id)}/restore`, 'POST', {})
      setNotice(`تمت استعادة متجر «${m.store.name}» بنجاح.`)
      await load()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const filteredList = useMemo(() => {
    const source = filter === 'deleted' ? deletedMerchants : merchants
    const q = query.trim().toLowerCase()
    return source.filter((m) => {
      if (filter === 'active' && !['active', 'trial'].includes(statusInfo(m).state)) return false
      if (filter === 'inactive' && m.store.is_active === 1) return false
      if (filter === 'expired' && statusInfo(m).state !== 'expired') return false
      if (!q) return true
      return (
        m.store.name.toLowerCase().includes(q) ||
        (m.store.activity_type || '').toLowerCase().includes(q) ||
        (m.store.whatsapp_number || '').toLowerCase().includes(q) ||
        m.user.username.toLowerCase().includes(q)
      )
    })
  }, [deletedMerchants, filter, merchants, query])

  const grantedLabels = [
    permissions.view && 'مشاهدة المتاجر والتواصل',
    permissions.create && 'إنشاء متجر',
    permissions.renew && 'تجديد الاشتراكات',
    permissions.toggle && 'تفعيل/إيقاف',
    permissions.trial && 'التجربة المجانية',
    permissions.domains && 'الدومينات والروابط',
    permissions.cancel && 'إلغاء الاشتراك',
    permissions.delete && 'حذف/استعادة',
  ].filter(Boolean)

  return (
    <section dir="rtl" className="space-y-6">
      <div className="rounded-2xl border border-sky-200 bg-sky-50/60 px-4 py-3 text-xs font-bold text-sky-900">
        صلاحياتك في إدارة المتاجر: {grantedLabels.join(' · ') || '—'}
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
          {notice}
        </p>
      )}

      {permissions.create && (
        <section className="rounded-2xl border bg-white p-5 sm:p-7">
          <h2 className="text-xl font-extrabold">إنشاء متجر جديد</h2>
          <p className="mt-1 text-sm text-slate-500">
            أدخل بيانات المتجر وحساب التاجر. {permissions.trial ? 'يمكنك تفعيل التجربة المجانية 14 يومًا مباشرة.' : ''}
          </p>
          <form onSubmit={create} className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold">
              اسم المتجر
              <input className={field} required maxLength={160} value={form.store_name} onChange={(e) => setForm({ ...form, store_name: e.target.value })} />
            </label>
            <label className="text-sm font-bold">
              نوع النشاط
              <input className={field} required maxLength={100} value={form.activity_type} onChange={(e) => setForm({ ...form, activity_type: e.target.value })} />
            </label>
            <label className="text-sm font-bold">
              رقم واتساب
              <input className={field} required type="tel" dir="ltr" pattern="\+?[0-9]{8,15}" value={form.whatsapp_number} onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })} />
            </label>
            <label className="text-sm font-bold">
              البريد الإلكتروني (اختياري)
              <input className={field} type="email" dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="text-sm font-bold">
              اسم مستخدم المتجر
              <input className={field} required maxLength={80} autoComplete="off" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
            </label>
            <label className="text-sm font-bold">
              كلمة مرور حساب المتجر
              <input className={field} required type="password" minLength={8} maxLength={256} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </label>
            {permissions.trial && (
              <label className="sm:col-span-2 flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50/50 p-3 text-sm font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={form.activate_trial}
                  onChange={(e) => setForm({ ...form, activate_trial: e.target.checked })}
                />
                <span>تفعيل الفترة التجريبية المجانية (14 يومًا) فورًا مع إنشاء المتجر</span>
              </label>
            )}
            <div className="sm:col-span-2">
              <button disabled={busy} className="rounded-xl bg-sky-700 hover:bg-sky-800 px-6 py-3 text-sm font-bold text-white disabled:opacity-50 cursor-pointer">
                {busy ? 'جارٍ إنشاء المتجر…' : 'إنشاء المتجر'}
              </button>
            </div>
          </form>
        </section>
      )}

      {permissions.view && (
        <section className="rounded-2xl border bg-white p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold flex items-center gap-2">
                <Store size={20} className="text-sky-600" />
                <span>المتاجر المسجلة ({merchants.length})</span>
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                تواصل مع أصحاب المتاجر عبر واتساب أو ميتا بيزنس وأدِر المتاجر وفق صلاحياتك.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {permissions.renew && (
                <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
                  <span>مدة التجديد:</span>
                  <select
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold"
                    value={months}
                    onChange={(e) => setMonths(Number(e.target.value))}
                  >
                    {[1, 3, 6, 12].map((v) => (
                      <option key={v} value={v}>
                        {v} شهر
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button
                type="button"
                disabled={busy || loading}
                onClick={() => void load()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                <span>تحديث</span>
              </button>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', `الكل (${merchants.length})`],
                  ['active', 'النشطة'],
                  ['inactive', 'بانتظار / موقوفة'],
                  ['expired', 'المنتهية'],
                  ...(permissions.delete ? [['deleted', `المحذوفة (${deletedMerchants.length})`]] : []),
                ] as Array<[typeof filter, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    filter === key
                      ? 'bg-sky-700 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search size={15} className="absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="بحث بالاسم، النشاط، الواتساب..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 ps-9 pe-3 text-xs font-medium focus:border-sky-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {loading ? (
            <p className="py-6 text-center text-sm text-slate-500">جارٍ تحميل المتاجر…</p>
          ) : filteredList.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
              لا توجد متاجر مطابقة لهذا العرض.
            </p>
          ) : (
            <div className="space-y-3">
              {filteredList.map((merchant) => {
                const st = statusInfo(merchant)
                const isDeleted = filter === 'deleted'
                const req = renewalRequests.find((item) => item.store_id === merchant.store.id)
                const customerReq = merchant.customer_subscription_request
                const hasValidWa = Boolean(normalizeWhatsAppPhone(merchant.store.whatsapp_number))

                return (
                  <article
                    key={merchant.store.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-extrabold text-slate-900">{merchant.store.name}</h3>
                          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}>
                            {st.label}
                          </span>
                          {merchant.store.activity_type && (
                            <span className="text-xs text-slate-500">{merchant.store.activity_type}</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span dir="ltr" className="font-mono">{merchant.user.username}</span>
                          {merchant.store.whatsapp_number && (
                            <>
                              <span>·</span>
                              <span dir="ltr" className="font-mono font-bold text-slate-700">
                                {merchant.store.whatsapp_number}
                              </span>
                            </>
                          )}
                          <span>·</span>
                          <span>{merchant.subscription?.plan_name || 'الباقة المجانية'}</span>
                          {merchant.subscription?.end_date && (
                            <>
                              <span>·</span>
                              <span>ينتهي {merchant.subscription.end_date.slice(0, 10)}</span>
                            </>
                          )}
                        </p>

                        {permissions.renew && !isDeleted && customerReq && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span className="text-xs font-bold text-amber-700">
                              طلب عميل ({customerReq.status === 'pending' ? 'بانتظار المراجعة' : customerReq.status === 'approved' ? 'معتمد' : 'مرفوض'})
                            </span>
                            {customerReq.has_receipt && (
                              <button
                                type="button"
                                disabled={downloadingReceiptId === merchant.store.id}
                                onClick={() => void downloadCustomerReceipt(merchant)}
                                className="rounded-lg border border-sky-200 px-2.5 py-1 text-[11px] font-bold text-sky-800 cursor-pointer disabled:opacity-50"
                              >
                                {downloadingReceiptId === merchant.store.id ? 'جارٍ التحميل…' : 'تحميل الإيصال'}
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Quick Contact & Primary Actions */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!hasValidWa}
                          onClick={() => openWhatsApp(merchant.store.whatsapp_number, merchant.store.name)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer disabled:opacity-40"
                        >
                          <MessageCircle size={14} />
                          <span>واتساب</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void openMetaBusinessWhatsApp(merchant.store.whatsapp_number)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          <MessageSquare size={14} />
                          <span>ميتا بيزنس</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailTarget(merchant)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
                        >
                          <Eye size={14} />
                          <span>تفاصيل</span>
                        </button>
                        {!isDeleted && (
                          <>
                            <button
                              type="button"
                              onClick={() => void previewStore(merchant.store.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
                            >
                              <ExternalLink size={13} />
                              <span>معاينة</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void copyLink(merchant.store.id, merchant.store.name)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
                            >
                              <Copy size={13} />
                              <span>الرابط</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Permission-Gated Management Controls */}
                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                      {isDeleted ? (
                        permissions.delete && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleRestore(merchant)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                          >
                            <RotateCcw size={13} />
                            <span>استعادة المتجر</span>
                          </button>
                        )
                      ) : (
                        <>
                          {permissions.renew && (
                            <button
                              type="button"
                              disabled={busy || req?.status === 'pending'}
                              onClick={() => openRenew(merchant)}
                              className="rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 text-xs font-bold text-sky-800 cursor-pointer disabled:opacity-50"
                            >
                              {req?.status === 'pending' ? 'طلب تجديد قيد المراجعة' : `طلب تجديد (${months} شهر)`}
                            </button>
                          )}
                          {permissions.toggle && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleToggle(merchant)}
                              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50 ${
                                merchant.store.is_active === 1
                                  ? 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              }`}
                            >
                              {merchant.store.is_active === 1 ? <PauseCircle size={13} /> : <PlayCircle size={13} />}
                              <span>{merchant.store.is_active === 1 ? 'إيقاف المتجر' : 'تفعيل المتجر'}</span>
                            </button>
                          )}
                          {permissions.trial && merchant.trial_eligible && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleActivateTrial(merchant)}
                              className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-white hover:bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 cursor-pointer disabled:opacity-50"
                            >
                              <Sparkles size={13} />
                              <span>تفعيل تجربة 14 يومًا</span>
                            </button>
                          )}
                          {permissions.trial && (merchant.subscription?.is_trial || merchant.subscription?.status === 'trial') && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setExtendTarget(merchant)
                                setExtendDays(7)
                                setExtendReason('')
                              }}
                              className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-white hover:bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 cursor-pointer disabled:opacity-50"
                            >
                              <Clock size={13} />
                              <span>تمديد التجربة</span>
                            </button>
                          )}
                          {permissions.domains && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void openDomains(merchant)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-50"
                            >
                              <Globe size={13} />
                              <span>الدومين والرابط المختصر</span>
                            </button>
                          )}
                          {permissions.cancel && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleCancelSub(merchant)}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 cursor-pointer disabled:opacity-50"
                            >
                              <XCircle size={13} />
                              <span>إلغاء الاشتراك</span>
                            </button>
                          )}
                          {permissions.delete && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setDeleteTarget(merchant)
                                setDeleteConfirmName('')
                                setDeleteReason('')
                              }}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 text-xs font-bold text-rose-700 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 size={13} />
                              <span>حذف</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* Store Details Modal with WhatsApp + Meta Business Suite */}
      {detailTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDetailTarget(null)
          }}
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">{detailTarget.store.name}</h3>
                <p className="text-xs text-slate-500">{detailTarget.store.activity_type || '—'}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="h-9 w-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X size={17} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div>
                <p className="text-xs font-bold text-slate-500">معرف المتجر</p>
                <p className="mt-1 font-mono text-xs font-bold break-all" dir="ltr">{detailTarget.store.id}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">الحالة</p>
                <span className={`mt-1 inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${statusInfo(detailTarget).cls}`}>
                  {statusInfo(detailTarget).label}
                </span>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">اسم المستخدم</p>
                <p className="mt-1 font-mono text-xs font-bold" dir="ltr">{detailTarget.user.username}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">واتساب</p>
                <p className="mt-1 font-mono text-xs font-bold" dir="ltr">{detailTarget.store.whatsapp_number || '—'}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">الباقة</p>
                <p className="mt-1 text-xs font-bold">{detailTarget.subscription?.plan_name || 'الباقة المجانية'}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">تاريخ الانتهاء</p>
                <p className="mt-1 font-mono text-xs font-bold" dir="ltr">{detailTarget.subscription?.end_date?.slice(0, 10) || '—'}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!normalizeWhatsAppPhone(detailTarget.store.whatsapp_number)}
                onClick={() => openWhatsApp(detailTarget.store.whatsapp_number, detailTarget.store.name)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white cursor-pointer disabled:opacity-40"
              >
                <MessageCircle size={16} />
                <span>تواصل عبر واتساب</span>
              </button>
              <button
                type="button"
                onClick={() => void openMetaBusinessWhatsApp(detailTarget.store.whatsapp_number)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white cursor-pointer"
              >
                <MessageSquare size={16} />
                <span>ميتا بيزنس (واتساب)</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              زر «ميتا بيزنس (واتساب)» ينسخ رقم العميل تلقائيًا ويفتح بريد واتساب داخل Meta Business Suite لتلصقه في البحث فورًا.
            </p>
          </div>
        </div>
      )}

      {/* Renewal Request Modal */}
      {renewalFor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) setRenewalFor(null)
          }}
        >
          <form onSubmit={submitRenewal} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-5 shadow-2xl">
            <h3 className="text-lg font-black">طلب تجديد اشتراك «{renewalFor.store.name}»</h3>
            <label className="block text-sm font-bold">
              مدة الاشتراك
              <select
                className={field}
                value={months}
                onChange={(e) => setMonths(Number(e.target.value))}
                disabled={receiptSource === 'customer_receipt'}
              >
                {(receiptSource === 'customer_receipt' ? [1] : [1, 3, 6, 12]).map((v) => (
                  <option key={v} value={v}>
                    {v} شهر
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="space-y-3 rounded-xl border p-4">
              <legend className="px-1 font-bold text-sm">إيصال التحويل</legend>
              <label className="flex items-start gap-2.5 text-sm">
                <input
                  type="radio"
                  name="receipt-source"
                  checked={receiptSource === 'customer_receipt'}
                  onChange={() => {
                    setReceiptSource('customer_receipt')
                    setMonths(1)
                  }}
                  disabled={
                    !(
                      renewalFor.customer_subscription_request?.status === 'pending' &&
                      renewalFor.customer_subscription_request.has_receipt
                    )
                  }
                />
                <span>استخدام الإيصال المرفوع من العميل</span>
              </label>
              <label className="flex items-start gap-2.5 text-sm">
                <input
                  type="radio"
                  name="receipt-source"
                  checked={receiptSource === 'device_upload'}
                  onChange={() => setReceiptSource('device_upload')}
                />
                <span>رفع صورة الإيصال من الجهاز</span>
              </label>
              {receiptSource === 'device_upload' && (
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  required
                  onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                  className="block w-full rounded-xl border p-2.5 text-xs"
                />
              )}
            </fieldset>
            <div className="flex justify-end gap-2">
              <button type="button" disabled={busy} onClick={() => setRenewalFor(null)} className="rounded-xl border px-4 py-2 text-sm font-bold">
                إلغاء
              </button>
              <button type="submit" disabled={busy} className="rounded-xl bg-sky-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                {busy ? 'جارٍ الإرسال…' : 'إرسال للإدارة'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Extend Trial Modal */}
      {extendTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) setExtendTarget(null)
          }}
        >
          <form onSubmit={handleExtendTrial} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-5 shadow-2xl">
            <h3 className="text-lg font-black">تمديد تجربة «{extendTarget.store.name}»</h3>
            <label className="block text-sm font-bold">
              عدد الأيام الإضافية
              <input
                type="number"
                min={1}
                max={30}
                required
                value={extendDays}
                onChange={(e) => setExtendDays(Number(e.target.value))}
                className={field}
              />
            </label>
            <label className="block text-sm font-bold">
              سبب التمديد الاستثنائي *
              <textarea
                rows={3}
                required
                minLength={3}
                value={extendReason}
                onChange={(e) => setExtendReason(e.target.value)}
                className={field}
              />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" disabled={busy} onClick={() => setExtendTarget(null)} className="rounded-xl border px-4 py-2 text-sm font-bold">
                إلغاء
              </button>
              <button type="submit" disabled={busy} className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                تأكيد التمديد
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Domain & Short Link Modal */}
      {domainTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !domainBusy) setDomainTarget(null)
          }}
        >
          <div className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black">الدومين والرابط المختصر — {domainTarget.store.name}</h3>
              <button type="button" onClick={() => setDomainTarget(null)} className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={saveShortLink} className="space-y-3 rounded-xl border p-4">
              <label className="block text-xs font-bold text-slate-600">
                الرابط المختصر (/s/slug)
                <input
                  dir="ltr"
                  required
                  minLength={3}
                  maxLength={48}
                  value={shortSlug}
                  onChange={(e) => setShortSlug(e.target.value.toLowerCase())}
                  className={field}
                />
              </label>
              <button type="submit" disabled={domainBusy} className="rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
                حفظ الرابط المختصر
              </button>
            </form>
            <div className="space-y-3 rounded-xl border p-4">
              <div className="flex gap-2">
                <input
                  dir="ltr"
                  value={existingDomain}
                  onChange={(e) => setExistingDomain(e.target.value)}
                  placeholder="store.daidarsoluations.com"
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={domainBusy || !existingDomain.trim()}
                  onClick={() => void domainAction(existingDomain, 'link')}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  ربط
                </button>
              </div>
              {existingLinks.map((lnk) => (
                <div key={lnk.domain} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                  <span dir="ltr" className="font-mono font-bold">{lnk.domain}</span>
                  <button
                    type="button"
                    disabled={domainBusy}
                    onClick={() => void domainAction(lnk.domain, 'verify')}
                    className="rounded-lg border bg-white px-2.5 py-1 font-bold"
                  >
                    فحص التفعيل
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Soft-Delete Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) setDeleteTarget(null)
          }}
        >
          <form onSubmit={handleSoftDelete} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-5 shadow-2xl">
            <h3 className="text-lg font-black text-rose-700">حذف متجر «{deleteTarget.store.name}»</h3>
            <p className="text-xs text-slate-600">
              سيُحذف المتجر مؤقتًا مع إمكانية استعادته خلال 30 يومًا. اكتب اسم المتجر بالضبط للتأكيد:
            </p>
            <input
              type="text"
              required
              placeholder={deleteTarget.store.name}
              value={deleteConfirmName}
              onChange={(e) => setDeleteConfirmName(e.target.value)}
              className={field}
            />
            <input
              type="text"
              placeholder="سبب الحذف (اختياري)"
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              className={field}
            />
            <div className="flex justify-end gap-2">
              <button type="button" disabled={busy} onClick={() => setDeleteTarget(null)} className="rounded-xl border px-4 py-2 text-sm font-bold">
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busy || deleteConfirmName.trim() !== deleteTarget.store.name.trim()}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                تأكيد الحذف
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
