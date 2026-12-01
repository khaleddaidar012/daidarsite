'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  MessageSquareQuote,
  RefreshCw,
  Share2,
  Star,
  Trash2,
} from 'lucide-react'

const HIDDEN_REVIEW_PATH = '/share-review-dr9x4k'

interface AdminReviewRow {
  id: string
  client_name: string
  client_role: string
  rating: number
  comment: string
  visible: number
  created_at: number
}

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
  const [reviews, setReviews] = useState<AdminReviewRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedMsg, setCopiedMsg] = useState(false)

  useEffect(() => {
    setUrl(getHiddenReviewUrl())
  }, [])

  const loadReviews = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/admin/reviews', { cache: 'no-store' })
      const data = await res.json().catch(() => ({ error: 'تعذر تحميل الآراء' }))
      if (res.status === 401) {
        onUnauthorized?.()
        return
      }
      if (!res.ok) throw new Error(data.error || 'تعذر تحميل آراء العملاء')
      setReviews(Array.isArray(data.reviews) ? data.reviews : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل آراء العملاء')
    } finally {
      setLoading(false)
    }
  }, [onUnauthorized])

  useEffect(() => {
    void loadReviews()
  }, [loadReviews])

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

  const toggleVisibility = async (review: AdminReviewRow) => {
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
      setReviews((prev) =>
        prev.map((item) => (item.id === review.id ? { ...item, visible: nextVisible } : item))
      )
      setNotice(nextVisible === 1 ? 'تم إظهار الرأي في الموقع الرئيسي.' : 'تم إخفاء الرأي من الموقع الرئيسي.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث حالة الرأي')
    } finally {
      setBusyId(null)
    }
  }

  const deleteReview = async (review: AdminReviewRow) => {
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

  const visibleReviews = reviews.filter((r) => r.visible === 1)
  const averageRating = visibleReviews.length
    ? (visibleReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / visibleReviews.length).toFixed(1)
    : '0.0'

  return (
    <div className="space-y-6">
      {/* Secret Invite Link Card */}
      <section className="rounded-2xl border border-amber-300 bg-gradient-to-br from-[#071B33] via-[#0d2d54] to-[#103C68] p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-xs font-extrabold text-amber-200">
              <Star size={13} className="fill-amber-300 text-amber-300" />
              رابط مخفي خاص للعملاء فقط
            </span>
            <h2 className="text-xl font-black text-white">رابط تسجيل آراء العملاء</h2>
            <p className="text-xs sm:text-sm text-sky-100/85 max-w-2xl leading-relaxed">
              هذا الرابط غير ظاهر في الموقع أو محركات البحث، ولا يحتاج العميل لتسجيل دخول. انسخه وأرسله لعملائك ليضيفوا تقييمهم بالاسم والمنصب والنجوم.
            </p>
          </div>

          <a
            href={HIDDEN_REVIEW_PATH}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2.5 text-xs font-extrabold text-white transition-colors"
          >
            <ExternalLink size={15} />
            <span>فتح نموذج التسجيل</span>
          </a>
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

      {/* Summary Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border rounded-2xl p-5">
          <div className="text-xs font-bold text-slate-500">إجمالي الآراء المسجلة</div>
          <div className="text-3xl font-black text-slate-900 mt-2 tabular-nums">
            {reviews.length.toLocaleString('ar-EG')}
          </div>
        </div>
        <div className="bg-white border rounded-2xl p-5">
          <div className="text-xs font-bold text-slate-500">الآراء الظاهرة بالموقع</div>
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
              يمكنك إخفاء أو إظهار أي تقييم على الموقع الرئيسي أو حذفه نهائيًا.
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
              انسخ الرابط المخفي بالأعلى وأرسله لأول عميل لتظهر تقييماته هنا وفي الموقع الرئيسي فورًا.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => {
              const isBusy = busyId === review.id
              const isVisible = review.visible === 1
              return (
                <article
                  key={review.id}
                  className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
                    isVisible ? 'border-slate-200 bg-white' : 'border-amber-200 bg-amber-50/40'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                          {review.client_name}
                        </h3>
                        <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-bold text-sky-700">
                          {review.client_role}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            isVisible
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                          }`}
                        >
                          {isVisible ? 'ظاهر بالموقع' : 'مخفي'}
                        </span>
                      </div>

                      <div className="mt-2 flex items-center gap-1">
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
                        <span className="ms-2 text-[11px] text-slate-400">
                          {new Date(review.created_at).toLocaleString('ar-EG', {
                            timeZone: 'Africa/Cairo',
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void toggleVisibility(review)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-50"
                      >
                        {isVisible ? <EyeOff size={14} /> : <Eye size={14} />}
                        <span>{isVisible ? 'إخفاء' : 'إظهار'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void deleteReview(review)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-2 text-xs font-bold text-red-700 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                        <span>حذف</span>
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-slate-700 leading-7 whitespace-pre-wrap break-words">
                    «{review.comment}»
                  </p>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
