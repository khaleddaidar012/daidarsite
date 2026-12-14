'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  MessageSquareQuote,
  Plus,
  Quote,
  RefreshCw,
  Share2,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { daidarProducts, projects as seedProjects } from '@/data/projects'
import type { ClientReview, Project } from '@/types'

const HIDDEN_REVIEW_PATH = '/share-review-dr9x4k'

type ReviewFormState = {
  id: string
  client_name: string
  client_role: string
  client_company: string
  company_logo: string
  rating: number
  comment: string
  comment_en: string
  project_id: string
  project_slug: string
  featured: boolean
  visible: boolean
  status: 'published' | 'hidden' | 'archived'
  sort_order: number
  source_url: string
}

const emptyReviewForm = (): ReviewFormState => ({
  id: '',
  client_name: '',
  client_role: '',
  client_company: '',
  company_logo: '',
  rating: 5,
  comment: '',
  comment_en: '',
  project_id: '',
  project_slug: '',
  featured: true,
  visible: true,
  status: 'published',
  sort_order: 10,
  source_url: '',
})

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // fallback below
  }
  try {
    const el = document.createElement('textarea')
    el.value = text
    el.style.position = 'fixed'
    el.style.opacity = '0'
    document.body.appendChild(el)
    el.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(el)
    return ok
  } catch {
    return false
  }
}

async function compressLogoFile(file: File): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error('الرجاء اختيار شعار بصيغة PNG أو JPEG أو WebP')
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error('حجم الشعار كبير جدًا (الحد الأقصى ٤ ميجابايت)')
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('تعذر قراءة الملف'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('الصورة غير صالحة'))
      img.onload = () => {
        try {
          const maxDim = 360
          let { width, height } = img
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height)
            width = Math.max(1, Math.round(width * ratio))
            height = Math.max(1, Math.round(height * ratio))
          }
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          if (!ctx) return resolve(String(reader.result))
          ctx.drawImage(img, 0, 0, width, height)
          let out = canvas.toDataURL('image/webp', 0.85)
          if (!out.startsWith('data:image/webp')) out = canvas.toDataURL('image/png')
          resolve(out)
        } catch {
          resolve(String(reader.result))
        }
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export function getHiddenReviewUrl(): string {
  if (typeof window !== 'undefined' && window.location.origin) {
    return `${window.location.origin}${HIDDEN_REVIEW_PATH}`
  }
  return `https://daidarsoluations.com${HIDDEN_REVIEW_PATH}`
}

/** Compact 1-click copy card for the Admin Overview tab */
export function AdminReviewLinkBanner({ onOpenReviews }: { onOpenReviews: () => void }) {
  const [url, setUrl] = useState(`https://daidarsoluations.com${HIDDEN_REVIEW_PATH}`)
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedMsg, setCopiedMsg] = useState(false)

  useEffect(() => {
    setUrl(getHiddenReviewUrl())
  }, [])

  const handleCopyLink = async () => {
    if (await copyText(url)) {
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 2500)
    }
  }

  const handleCopyWhatsApp = async () => {
    const msg = `السلام عليكم، سعداء جدًا بالعمل معك في دعيدر للحلول البرمجية 🌟\nيشرّفنا تقييمك ومشاركة رأيك في تجربتك معنا عبر الرابط التالي (بدون تسجيل دخول):\n${url}`
    if (await copyText(msg)) {
      setCopiedMsg(true)
      window.setTimeout(() => setCopiedMsg(false), 2500)
    }
  }

  return (
    <section
      aria-label="رابط تسجيل آراء العملاء المخفي"
      className="mb-6 rounded-2xl border border-amber-300/80 bg-gradient-to-l from-amber-50 via-white to-sky-50 p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 border border-amber-200">
            <Star size={21} className="fill-amber-500 text-amber-500" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
              رابط تسجيل آراء العملاء المخفي (بدون تسجيل دخول)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              ابعته لعملائك على واتساب عشان يكتبوا تقييمهم ويظهر تلقائيًا في قسم الآراء بالموقع الرئيسي.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <code
                dir="ltr"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono font-bold text-slate-800 select-all break-all"
              >
                {url}
              </code>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition-colors cursor-pointer"
          >
            {copiedLink ? <Check size={15} /> : <Copy size={15} />}
            <span>{copiedLink ? 'تم نسخ الرابط ✓' : 'نسخ الرابط'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyWhatsApp()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2.5 text-xs font-extrabold text-emerald-800 transition-colors cursor-pointer"
          >
            {copiedMsg ? <Check size={15} /> : <Share2 size={15} />}
            <span>{copiedMsg ? 'تم نسخ الرسالة ✓' : 'نسخ رسالة واتساب'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenReviews}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
          >
            <MessageSquareQuote size={15} />
            <span>إدارة الآراء</span>
          </button>
        </div>
      </div>
    </section>
  )
}

export default function ReviewsManager({ onUnauthorized }: { onUnauthorized?: () => void }) {
  const [url, setUrl] = useState(`https://daidarsoluations.com${HIDDEN_REVIEW_PATH}`)
  const [reviews, setReviews] = useState<ClientReview[]>([])
  const [projectOptions, setProjectOptions] = useState<Array<{ id: string; slug: string; titleAr: string }>>(
    [...seedProjects, ...daidarProducts].map((p) => ({ id: p.id, slug: p.slug, titleAr: p.titleAr }))
  )
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedMsg, setCopiedMsg] = useState(false)
  const [showEditor, setShowEditor] = useState(false)
  const [form, setForm] = useState<ReviewFormState>(emptyReviewForm)
  const [previewOpen, setPreviewOpen] = useState(false)

  useEffect(() => {
    setUrl(getHiddenReviewUrl())
  }, [])

  const loadReviews = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [revRes, projRes] = await Promise.all([
        fetch('/api/admin/reviews', { cache: 'no-store' }),
        fetch('/api/admin/projects', { cache: 'no-store' }).catch(() => null),
      ])
      const data = await revRes.json().catch(() => ({ error: 'تعذر تحميل الآراء' }))
      if (revRes.status === 401) {
        onUnauthorized?.()
        return
      }
      if (!revRes.ok) throw new Error(data.error || 'تعذر تحميل آراء العملاء')
      setReviews(Array.isArray(data.reviews) ? data.reviews : [])

      if (projRes && projRes.ok) {
        const pData = await projRes.json().catch(() => null)
        if (pData && Array.isArray(pData.projects)) {
          const merged: Array<{ id: string; slug: string; titleAr: string }> = [
            ...pData.projects.map((p: Project) => ({ id: p.id, slug: p.slug, titleAr: p.titleAr })),
            ...daidarProducts
              .filter((dp) => !pData.projects.some((p: Project) => p.slug === dp.slug))
              .map((dp) => ({ id: dp.id, slug: dp.slug, titleAr: dp.titleAr })),
          ]
          setProjectOptions(merged)
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل آراء العملاء')
    } finally {
      setLoading(false)
    }
  }, [onUnauthorized])

  useEffect(() => {
    void loadReviews()
  }, [loadReviews])

  const openCreate = () => {
    setForm({ ...emptyReviewForm(), sort_order: reviews.length + 1 })
    setShowEditor(true)
    setError('')
    setNotice('')
  }

  const openEdit = (review: ClientReview) => {
    setForm({
      id: review.id,
      client_name: review.client_name || '',
      client_role: review.client_role || '',
      client_company: review.client_company || '',
      company_logo: review.company_logo || '',
      rating: Number(review.rating) || 5,
      comment: review.comment || '',
      comment_en: review.comment_en || '',
      project_id: review.project_id || '',
      project_slug: review.project_slug || '',
      featured: Boolean(review.featured),
      visible: review.visible !== 0,
      status: review.status || (review.visible === 0 ? 'hidden' : 'published'),
      sort_order: typeof review.sort_order === 'number' ? review.sort_order : 10,
      source_url: review.source_url || '',
    })
    setShowEditor(true)
    setError('')
    setNotice('')
  }

  const saveReview = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.client_name.trim() || !form.comment.trim()) {
      setError('أدخل اسم العميل ونص التقييم بالعربية.')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const selectedProject = projectOptions.find(
        (p) => p.slug === form.project_slug || p.id === form.project_id
      )
      const payload = {
        action: form.id ? 'update' : 'create',
        id: form.id || undefined,
        client_name: form.client_name.trim(),
        client_role: form.client_role.trim() || 'عميل دعيدر',
        client_company: form.client_company.trim(),
        company_logo: form.company_logo.trim(),
        rating: form.rating,
        comment: form.comment.trim(),
        comment_en: form.comment_en.trim(),
        project_id: selectedProject?.id || form.project_id || '',
        project_slug: selectedProject?.slug || form.project_slug || '',
        featured: form.featured ? 1 : 0,
        visible: form.status === 'published' ? 1 : 0,
        status: form.status,
        sort_order: form.sort_order,
        source_url: form.source_url.trim(),
      }
      const res = await fetch('/api/admin/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => ({}))
      if (res.status === 401) {
        onUnauthorized?.()
        return
      }
      if (!res.ok) throw new Error(data.error || 'تعذر حفظ التقييم')
      await loadReviews()
      setShowEditor(false)
      setForm(emptyReviewForm())
      setNotice(form.id ? 'تم تحديث التقييم بنجاح.' : 'تم إضافة التقييم الجديد بنجاح.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ التقييم')
    } finally {
      setBusy(false)
    }
  }

  const handleCopyLink = async () => {
    if (await copyText(url)) {
      setCopiedLink(true)
      setNotice('تم نسخ رابط تسجيل الآراء بنجاح.')
      window.setTimeout(() => setCopiedLink(false), 2500)
    }
  }

  const handleCopyWhatsApp = async () => {
    const msg = `السلام عليكم، سعداء جدًا بالعمل معك في دعيدر للحلول البرمجية 🌟\nيشرّفنا تقييمك ومشاركة رأيك في تجربتك معنا عبر الرابط التالي (بدون تسجيل دخول):\n${url}`
    if (await copyText(msg)) {
      setCopiedMsg(true)
      setNotice('تم نسخ رسالة الدعوة الجاهزة للواتساب.')
      window.setTimeout(() => setCopiedMsg(false), 2500)
    }
  }

  const toggleVisibility = async (review: ClientReview) => {
    const nextVisible = review.visible === 1 ? 0 : 1
    setBusyId(review.id)
    setError('')
    setNotice('')
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle', id: review.id, visible: nextVisible }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.status === 401) {
        onUnauthorized?.()
        return
      }
      if (!res.ok) throw new Error(data.error || 'تعذر تحديث حالة الرأي')
      await loadReviews()
      setNotice(nextVisible === 1 ? 'تم نشر التقييم في الموقع الرئيسي.' : 'تم إخفاء التقييم من الموقع الرئيسي.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث حالة الرأي')
    } finally {
      setBusyId(null)
    }
  }

  const archiveReview = async (review: ClientReview) => {
    setBusyId(review.id)
    setError('')
    setNotice('')
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'archive', id: review.id }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.status === 401) {
        onUnauthorized?.()
        return
      }
      if (!res.ok) throw new Error(data.error || 'تعذر أرشفة التقييم')
      await loadReviews()
      setNotice('تم أرشفة التقييم وإخفاؤه من الموقع.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر أرشفة التقييم')
    } finally {
      setBusyId(null)
    }
  }

  const deleteReview = async (review: ClientReview) => {
    if (!window.confirm(`حذف تقييم «${review.client_name}» نهائيًا؟`)) return
    setBusyId(review.id)
    setError('')
    setNotice('')
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id: review.id }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.status === 401) {
        onUnauthorized?.()
        return
      }
      if (!res.ok) throw new Error(data.error || 'تعذر حذف الرأي')
      setReviews((prev) => prev.filter((item) => item.id !== review.id))
      setNotice('تم حذف التقييم بنجاح.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حذف الرأي')
    } finally {
      setBusyId(null)
    }
  }

  const moveOrder = async (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= reviews.length) return
    const next = [...reviews]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    setReviews(next)
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reorder', ids: next.map((r) => r.id) }),
      })
      if (res.status === 401) {
        onUnauthorized?.()
        return
      }
      if (!res.ok) throw new Error('تعذر حفظ ترتيب التقييمات')
      setNotice('تم تحديث ترتيب التقييمات بنجاح.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ الترتيب')
      await loadReviews()
    } finally {
      setBusy(false)
    }
  }

  const handleUploadLogo = async (file?: File) => {
    if (!file) return
    setError('')
    try {
      const dataUrl = await compressLogoFile(file)
      setForm((f) => ({ ...f, company_logo: dataUrl }))
      setNotice('تم رفع شعار الشركة وضغطه بنجاح.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر رفع الشعار')
    }
  }

  const visibleReviews = reviews.filter((r) => r.visible === 1 && r.status !== 'archived')
  const averageRating = visibleReviews.length
    ? (visibleReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / visibleReviews.length).toFixed(1)
    : '0.0'

  const inputClass =
    'w-full rounded-xl border border-slate-300 bg-white text-slate-900 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500'

  return (
    <div className="space-y-6">
      {/* Secret Invite Link Card */}
      <section className="rounded-2xl border border-amber-300 bg-gradient-to-br from-[#071B33] via-[#0d2d54] to-[#103C68] p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-xs font-extrabold text-amber-200">
              <Star size={13} className="fill-amber-300 text-amber-300" />
              إدارة تقييمات العملاء · رابط مخفي خاص للعملاء
            </span>
            <h2 className="text-xl font-black text-white">إدارة تقييمات العملاء</h2>
            <p className="text-xs sm:text-sm text-sky-100/85 max-w-2xl leading-relaxed">
              أضف أو عدّل تقييمات العملاء، اربطها بالمشاريع، ارفع شعار الشركة، وتحكم في الترتيب والنشر الفوري — أو شارك الرابط المخفي ليكتب العميل تقييمه مباشرة بدون تسجيل دخول.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#08bde1] hover:bg-[#00a3c7] text-[#081525] px-4 py-2.5 text-xs font-black shadow-md transition-colors cursor-pointer"
            >
              <Plus size={16} />
              <span>إضافة تقييم جديد</span>
            </button>
            <a
              href={HIDDEN_REVIEW_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2.5 text-xs font-extrabold text-white transition-colors"
            >
              <ExternalLink size={15} />
              <span>نموذج العملاء</span>
            </a>
          </div>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            readOnly
            dir="ltr"
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="رابط تسجيل الآراء المخفي"
            className="flex-1 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-xs sm:text-sm font-mono font-bold text-white placeholder:text-white/60 focus:outline-none focus:ring-2 focus:ring-amber-300 !mt-0"
          />

          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#071B33] px-5 py-3 text-xs sm:text-sm font-black shadow-md transition-colors cursor-pointer shrink-0"
          >
            {copiedLink ? <Check size={16} /> : <Copy size={16} />}
            <span>{copiedLink ? 'تم النسخ ✓' : 'نسخ الرابط'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyWhatsApp()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white px-4 py-3 text-xs sm:text-sm font-black shadow-md transition-colors cursor-pointer shrink-0"
          >
            {copiedMsg ? <Check size={16} /> : <Share2 size={16} />}
            <span>{copiedMsg ? 'تم النسخ ✓' : 'نسخ رسالة واتساب'}</span>
          </button>
        </div>
      </section>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm font-bold text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-bold text-emerald-700">
          {notice}
        </p>
      )}

      {/* Create / Edit Review Form */}
      {showEditor && (
        <section className="bg-white border-2 border-sky-200 rounded-2xl p-5 sm:p-7 shadow-md space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <h3 className="text-lg font-black text-slate-900">
              {form.id ? `تعديل تقييم: ${form.client_name}` : 'إضافة تقييم عميل جديد'}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3.5 py-2 text-xs font-extrabold text-sky-800 cursor-pointer"
              >
                <Eye size={14} />
                <span>معاينة التقييم</span>
              </button>
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="h-9 w-9 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 grid place-items-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <form onSubmit={(e) => void saveReview(e)} className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-extrabold text-slate-700">اسم العميل *</span>
              <input
                required
                className={inputClass}
                maxLength={80}
                value={form.client_name}
                onChange={(e) => setForm((f) => ({ ...f, client_name: e.target.value }))}
                placeholder="مثال: عبدالله عبداللطيف"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-extrabold text-slate-700">اسم الشركة أو الجهة (اختياري)</span>
              <input
                className={inputClass}
                maxLength={120}
                value={form.client_company}
                onChange={(e) => setForm((f) => ({ ...f, client_company: e.target.value }))}
                placeholder="مثال: شركة الساحة ترافيل"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-extrabold text-slate-700">المسمى الوظيفي</span>
              <input
                className={inputClass}
                maxLength={80}
                value={form.client_role}
                onChange={(e) => setForm((f) => ({ ...f, client_role: e.target.value }))}
                placeholder="مثال: مدير شركة الساحة ترافيل"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-extrabold text-slate-700">ربط التقييم بمشروع (اختياري)</span>
              <select
                className={inputClass}
                value={form.project_slug}
                onChange={(e) => {
                  const slug = e.target.value
                  const match = projectOptions.find((p) => p.slug === slug)
                  setForm((f) => ({ ...f, project_slug: slug, project_id: match?.id || '' }))
                }}
              >
                <option value="">— بدون ربط بمشروع محدد —</option>
                {projectOptions.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.titleAr}
                  </option>
                ))}
              </select>
            </label>

            {/* Star Rating Picker */}
            <div className="space-y-1.5">
              <span className="text-xs font-extrabold text-slate-700 block">عدد النجوم</span>
              <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, rating: star }))}
                    className="p-1 cursor-pointer"
                    aria-label={`${star} نجوم`}
                  >
                    <Star
                      size={22}
                      className={
                        star <= form.rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300 hover:text-amber-300'
                      }
                    />
                  </button>
                ))}
                <span className="ms-2 text-xs font-black text-slate-700">{form.rating} / 5</span>
              </div>
            </div>

            {/* Publish Status */}
            <label className="block space-y-1.5">
              <span className="text-xs font-extrabold text-slate-700">حالة النشر</span>
              <select
                className={inputClass}
                value={form.status}
                onChange={(e) => {
                  const st = e.target.value as ReviewFormState['status']
                  setForm((f) => ({ ...f, status: st, visible: st === 'published' }))
                }}
              >
                <option value="published">منشور بالموقع</option>
                <option value="hidden">مخفي (مسودة)</option>
                <option value="archived">مؤرشف</option>
              </select>
            </label>

            {/* Arabic Comment */}
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-extrabold text-slate-700">نص التقييم بالعربية *</span>
              <textarea
                required
                rows={4}
                maxLength={1200}
                className={inputClass}
                value={form.comment}
                onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
                placeholder="اكتب نص التقييم كما ورد من العميل بدقة…"
              />
            </label>

            {/* English Comment */}
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-extrabold text-slate-700">نص التقييم بالإنجليزية (اختياري)</span>
              <textarea
                dir="ltr"
                rows={3}
                maxLength={1200}
                className={inputClass}
                value={form.comment_en}
                onChange={(e) => setForm((f) => ({ ...f, comment_en: e.target.value }))}
                placeholder="Optional English version for EN visitors…"
              />
            </label>

            {/* Company Logo Upload (No people photos) */}
            <div className="sm:col-span-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <Building2 size={14} className="text-sky-600" />
                    <span>لوجو الشركة (اختياري — شعارات شركات فقط دون صور أشخاص)</span>
                  </div>
                </div>
                <label className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-300 hover:border-sky-500 px-3.5 py-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <Upload size={14} />
                  <span>رفع لوجو الشركة</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => void handleUploadLogo(e.target.files?.[0])}
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {form.company_logo && (
                  <div className="relative h-14 w-14 rounded-xl border border-slate-200 bg-white p-1.5 grid place-items-center shrink-0">
                    <img src={form.company_logo} alt="شعار الشركة" className="max-h-full max-w-full object-contain" />
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, company_logo: '' }))}
                      className="absolute -top-2 -left-2 h-5 w-5 rounded-full bg-red-600 text-white grid place-items-center cursor-pointer"
                    >
                      <X size={11} />
                    </button>
                  </div>
                )}
                <input
                  dir="ltr"
                  type="text"
                  placeholder="أو الصق رابط شعار الشركة (/portfolio/... أو https://...)"
                  className={`${inputClass} flex-1 min-w-[220px]`}
                  value={form.company_logo.startsWith('data:') ? '' : form.company_logo}
                  onChange={(e) => setForm((f) => ({ ...f, company_logo: e.target.value }))}
                />
              </div>
            </div>

            {/* Featured Toggle & Source URL */}
            <div className="sm:col-span-2 flex flex-wrap items-center gap-6 rounded-xl bg-slate-50 border border-slate-200 p-4">
              <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                  className="h-4 w-4 accent-amber-500"
                />
                <span>تمييز هذا التقييم (Featured)</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 flex-1 min-w-[220px]">
                <span className="shrink-0">الرابط الأصلي للتقييم (اختياري):</span>
                <input
                  dir="ltr"
                  type="url"
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  value={form.source_url}
                  onChange={(e) => setForm((f) => ({ ...f, source_url: e.target.value }))}
                  placeholder="https://daidarsoluations.com/ar#testimonials"
                />
              </label>
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white px-6 py-3 text-sm font-black shadow-sm cursor-pointer disabled:opacity-50"
              >
                <Check size={16} />
                <span>{busy ? 'جارٍ الحفظ…' : form.id ? 'حفظ التعديلات' : 'حفظ التقييم'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-4 py-3 text-xs font-extrabold cursor-pointer"
              >
                <Eye size={14} />
                <span>معاينة قبل النشر</span>
              </button>
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="ms-auto rounded-xl px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Summary Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border rounded-2xl p-5">
          <div className="text-xs font-bold text-slate-500">إجمالي التقييمات</div>
          <div className="text-3xl font-black text-slate-900 mt-2 tabular-nums">
            {reviews.length.toLocaleString('ar-EG')}
          </div>
        </div>
        <div className="bg-white border rounded-2xl p-5">
          <div className="text-xs font-bold text-slate-500">التقييمات الظاهرة بالموقع</div>
          <div className="text-3xl font-black text-emerald-600 mt-2 tabular-nums">
            {visibleReviews.length.toLocaleString('ar-EG')}
          </div>
        </div>
        <div className="bg-white border rounded-2xl p-5">
          <div className="text-xs font-bold text-slate-500">متوسط التقييم</div>
          <div className="text-3xl font-black text-amber-500 mt-2 flex items-center gap-2 tabular-nums">
            <span>{averageRating}</span>
            <Star size={22} className="fill-amber-400 text-amber-400" />
          </div>
        </div>
      </section>

      {/* Reviews List & Moderation */}
      <section className="bg-white border rounded-2xl p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">التقييمات المسجلة</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              رتّب التقييمات، اربطها بالمشاريع، عدّل نصوصها، أو انشرها وأخفها فورًا دون تعديل الكود.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadReviews()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>تحديث</span>
          </button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">جارٍ تحميل آراء العملاء…</p>
        ) : reviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
            <MessageSquareQuote size={32} className="mx-auto text-slate-300 mb-3" />
            <p className="text-sm font-bold text-slate-700">لا توجد آراء مسجلة بعد.</p>
            <p className="text-xs text-slate-500 mt-1">
              أضف تقييمًا جديدًا من الزر بالأعلى أو شارك الرابط المخفي مع عملائك.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review, index) => {
              const isBusy = busyId === review.id || busy
              const isVisible = review.visible === 1 && review.status !== 'archived'
              const linkedProject = projectOptions.find(
                (p) => p.slug === review.project_slug || p.id === review.project_id
              )
              return (
                <article
                  key={review.id}
                  className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
                    review.status === 'archived'
                      ? 'border-slate-200 bg-slate-50 opacity-75'
                      : isVisible
                        ? 'border-slate-200 bg-white'
                        : 'border-amber-200 bg-amber-50/40'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {/* Order Controls */}
                      <div className="flex flex-col gap-1 shrink-0 pt-0.5">
                        <button
                          type="button"
                          disabled={isBusy || index === 0}
                          onClick={() => void moveOrder(index, -1)}
                          className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          title="تقديم لأعلى"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || index === reviews.length - 1}
                          onClick={() => void moveOrder(index, 1)}
                          className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          title="تأخير لأسفل"
                        >
                          <ArrowDown size={12} />
                        </button>
                      </div>

                      {review.company_logo && (
                        <div className="h-12 w-12 rounded-xl border border-slate-200 bg-white p-1.5 grid place-items-center shrink-0">
                          <img src={review.company_logo} alt="" className="max-h-full max-w-full object-contain" />
                        </div>
                      )}

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                            {review.client_name}
                          </h3>
                          {review.client_company && (
                            <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                              {review.client_company}
                            </span>
                          )}
                          <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-bold text-sky-700">
                            {review.client_role}
                          </span>
                          {review.featured ? (
                            <span className="rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 text-[10px] font-extrabold">
                              مميز
                            </span>
                          ) : null}
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              review.status === 'archived'
                                ? 'bg-slate-200 text-slate-700'
                                : isVisible
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-100 text-amber-800 border border-amber-300'
                            }`}
                          >
                            {review.status === 'archived' ? 'مؤرشف' : isVisible ? 'منشور بالموقع' : 'مخفي'}
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                size={15}
                                className={
                                  star <= review.rating
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-200'
                                }
                              />
                            ))}
                          </div>
                          {linkedProject && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-bold">
                              <Link2 size={11} />
                              <span>مرتبط بـ: {linkedProject.titleAr}</span>
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400">
                            {new Date(review.created_at).toLocaleString('ar-EG', {
                              timeZone: 'Africa/Cairo',
                            })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEdit(review)}
                        className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-2 text-xs font-extrabold text-sky-800 cursor-pointer disabled:opacity-50"
                      >
                        <Edit3 size={13} />
                        <span>تعديل</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void toggleVisibility(review)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-50"
                      >
                        {isVisible ? <EyeOff size={13} /> : <Eye size={13} />}
                        <span>{isVisible ? 'إخفاء' : 'نشر'}</span>
                      </button>

                      {review.status !== 'archived' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void archiveReview(review)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-600 cursor-pointer disabled:opacity-50"
                          title="أرشفة التقييم"
                        >
                          <Archive size={13} />
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void deleteReview(review)}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-2.5 py-2 text-xs font-bold text-red-700 cursor-pointer disabled:opacity-50"
                        title="حذف نهائي"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-slate-700 leading-7 whitespace-pre-wrap break-words">
                    «{review.comment}»
                  </p>
                  {review.comment_en && (
                    <p dir="ltr" className="mt-2 text-xs text-slate-500 italic">
                      “{review.comment_en}”
                    </p>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm p-4 grid place-items-center"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 bg-[#081525] text-white">
              <span className="text-sm font-black">معاينة كارت التقييم قبل النشر</span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-6 space-y-4 relative">
              <Quote size={34} className="absolute top-6 left-6 text-[#08bde1]/15" />
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={16}
                    className={star <= form.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}
                  />
                ))}
                <span className="ms-2 text-xs font-black text-amber-600">{form.rating}.0</span>
              </div>
              <p className="text-sm text-[#11263c] leading-8 font-medium whitespace-pre-line">
                «{form.comment || 'نص التقييم سيظهر هنا…'}»
              </p>
              <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
                {form.company_logo ? (
                  <img
                    src={form.company_logo}
                    alt=""
                    className="h-11 w-11 rounded-xl border border-slate-200 object-contain p-1 bg-white"
                  />
                ) : (
                  <div className="h-11 w-11 rounded-xl bg-[#081525] text-[#08bde1] font-black text-sm grid place-items-center">
                    {(form.client_company || form.client_name || 'د').slice(0, 2)}
                  </div>
                )}
                <div>
                  <div className="text-sm font-black text-[#081525]">{form.client_name || 'اسم العميل'}</div>
                  <div className="text-xs font-bold text-[#0088c2]">
                    {[form.client_role, form.client_company].filter(Boolean).join(' · ') || 'عميل دعيدر'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
