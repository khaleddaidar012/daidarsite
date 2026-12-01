'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Globe,
  Loader2,
  MessageSquareQuote,
  Send,
  Sparkles,
  Star,
  User,
} from 'lucide-react'
import { EASE_PREMIUM } from '@/components/motion/MotionPrimitives'

const INVITE_CODE = 'dr9x4k-7m2p'

interface SubmittedReview {
  id: string
  client_name: string
  client_role: string
  rating: number
  comment: string
  created_at: number
}

const RATING_LABELS = {
  ar: ['', 'يحتاج تحسين', 'مقبول', 'جيد', 'رائع جدًا', 'ممتاز جدًا'],
  en: ['', 'Needs Improvement', 'Fair', 'Good', 'Very Good', 'Excellent'],
}

export function HiddenReviewForm() {
  const prefersReduced = useReducedMotion()
  const [lang, setLang] = useState<'ar' | 'en'>('ar')
  const isAr = lang === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight

  const [clientName, setClientName] = useState('')
  const [clientRole, setClientRole] = useState('')
  const [rating, setRating] = useState(5)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [comment, setComment] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [submissionId, setSubmissionId] = useState(() =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : ''
  )

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState<SubmittedReview | null>(null)

  const activeRating = hoveredRating || rating

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    const name = clientName.trim()
    const role = clientRole.trim()
    const text = comment.trim()

    if (name.length < 2) {
      setError(isAr ? 'يرجى كتابة اسمك (حرفين على الأقل).' : 'Please enter your name (at least 2 characters).')
      return
    }
    if (role.length < 2) {
      setError(
        isAr
          ? 'يرجى كتابة المنصب أو اسم النشاط/الشركة.'
          : 'Please enter your role or company/store name.'
      )
      return
    }
    if (rating < 1 || rating > 5) {
      setError(isAr ? 'يرجى اختيار التقييم بالنجوم.' : 'Please choose a star rating.')
      return
    }
    if (text.length < 10) {
      setError(
        isAr
          ? 'يرجى كتابة رأيك بشكل أوضح (١٠ أحرف على الأقل).'
          : 'Please share a bit more detail (at least 10 characters).'
      )
      return
    }

    const requestId =
      submissionId ||
      (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : '')
    if (!submissionId && requestId) setSubmissionId(requestId)

    setBusy(true)
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: requestId,
          invite_code: INVITE_CODE,
          client_name: name,
          client_role: role,
          rating,
          comment: text,
          website_url: honeypot,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(
          data.error ||
            (isAr ? 'تعذر إرسال التقييم حاليًا. حاول مرة أخرى.' : 'Could not submit your review. Please try again.')
        )
      }
      setSubmitted(
        data.review || {
          id: requestId,
          client_name: name,
          client_role: role,
          rating,
          comment: text,
          created_at: Date.now(),
        }
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'حدث خطأ أثناء الاتصال. حاول مرة أخرى.'
            : 'Network error. Please try again.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#f4f8fc] dark:bg-[#061326] text-[#071B33] dark:text-[#f0f7ff] flex flex-col justify-between relative overflow-hidden"
    >
      {/* Subtle Ambient Background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 start-1/2 -translate-x-1/2 h-80 w-[38rem] rounded-full bg-[#0099DC]/15 blur-3xl dark:bg-[#38D5FF]/12" />
        <div className="absolute -bottom-32 end-0 h-72 w-72 rounded-full bg-amber-400/12 blur-3xl" />
      </div>

      {/* Minimal Clean Top Bar */}
      <header className="relative z-10 w-full border-b border-[#dce8f5] dark:border-[#183154] bg-white/85 dark:bg-[#08172b]/85 backdrop-blur-md">
        <div className="mx-auto max-w-3xl px-4 py-3.5 flex items-center justify-between gap-3">
          <Link href={`/${lang}`} className="flex items-center gap-2.5 group">
            <div className="h-10 w-10 rounded-xl bg-[#071B33] p-1.5 flex items-center justify-center shadow-sm border border-[#1d3f6e]">
              <img
                src="/logo-light.png"
                alt="Daidar Solutions"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-black text-[#071B33] dark:text-white">
                {isAr ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions'}
              </span>
              <span className="block text-[11px] font-bold text-[#0099DC] dark:text-[#38D5FF]">
                {isAr ? 'نموذج تقييم العملاء' : 'Client Feedback Form'}
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d0e2f5] dark:border-[#1f3d66] bg-white dark:bg-[#0d213d] px-3 py-2 text-xs font-extrabold text-[#071B33] dark:text-[#e8f0fb] hover:border-[#0099DC] transition-colors cursor-pointer"
          >
            <Globe size={14} className="text-[#0099DC] dark:text-[#38D5FF]" />
            <span>{isAr ? 'English' : 'العربية'}</span>
          </button>
        </div>
      </header>

      {/* Main Centered Form Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_PREMIUM }}
          className="w-full max-w-xl rounded-[28px] bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1b3457] shadow-[0_24px_60px_rgba(7,27,51,0.10)] overflow-hidden"
        >
          {/* Card Navy Header */}
          <div className="relative bg-gradient-to-br from-[#071B33] via-[#0d2d54] to-[#103C68] px-6 py-7 text-white overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -end-10 h-40 w-40 rounded-full bg-[#38D5FF]/20 blur-2xl"
            />
            <div className="relative z-10">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-[11px] font-extrabold text-[#7cd4fa] mb-3">
                <Sparkles size={12} />
                {isAr ? 'رأيك يهمنا ويشرفنا' : 'Your Feedback Matters'}
              </span>
              <h1 className="text-xl sm:text-2xl font-black leading-snug">
                {submitted
                  ? isAr
                    ? 'شكرًا لك على تقييمك الرائع!'
                    : 'Thank You for Your Review!'
                  : isAr
                    ? 'شاركنا رأيك في تجربتك مع دعيدر'
                    : 'Share Your Experience With Daidar'}
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-[#c4dff6] leading-relaxed">
                {submitted
                  ? isAr
                    ? 'تم حفظ تقييمك بنجاح وأصبح ظاهرًا الآن في قسم آراء العملاء بالموقع الرئيسي.'
                    : 'Your review has been saved and is now live in the Client Testimonials section.'
                  : isAr
                    ? 'لن يستغرق الأمر أكثر من دقيقة، ولا يتطلب تسجيل دخول.'
                    : 'Takes less than a minute — no sign-in required.'}
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            {submitted ? (
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, ease: EASE_PREMIUM }}
                className="space-y-6"
              >
                <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 p-4 text-emerald-800 dark:text-emerald-200">
                  <CheckCircle2 className="w-6 h-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <p className="text-xs sm:text-sm font-extrabold leading-relaxed">
                    {isAr
                      ? 'تم نشر رأيك بنجاح! سعداء جدًا بثقتك والعمل معك.'
                      : 'Your review is now published! Thank you for trusting Daidar Solutions.'}
                  </p>
                </div>

                {/* Live Preview of Submitted Review */}
                <div className="rounded-2xl bg-[#f7fafd] dark:bg-[#081529] border border-[#dce8f5] dark:border-[#1c385e] p-5 space-y-3">
                  <div className="flex items-center gap-1" aria-label={`${submitted.rating} / 5`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={18}
                        className={
                          star <= submitted.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }
                      />
                    ))}
                  </div>
                  <p className="text-sm text-[#1e3552] dark:text-[#d8e7f7] leading-relaxed font-medium">
                    «{submitted.comment}»
                  </p>
                  <div className="pt-3 border-t border-[#e2ecf6] dark:border-[#193254]">
                    <div className="text-sm font-black text-[#071B33] dark:text-white">
                      {submitted.client_name}
                    </div>
                    <div className="text-xs font-bold text-[#0099DC] dark:text-[#38D5FF]">
                      {submitted.client_role}
                    </div>
                  </div>
                </div>

                <Link
                  href={`/${lang}#testimonials`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0099DC] hover:bg-[#14a9ea] px-5 py-3.5 text-sm font-black text-white shadow-lg shadow-[#0099DC]/25 transition-all"
                >
                  <span>{isAr ? 'مشاهدة قسم الآراء في الموقع' : 'View Testimonials on Homepage'}</span>
                  <ArrowIcon size={16} />
                </Link>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                {/* Honeypot anti-spam field */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="website_url">Website</label>
                  <input
                    id="website_url"
                    name="website_url"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                {/* Star Rating Selector */}
                <div className="rounded-2xl bg-[#f7fafd] dark:bg-[#081529] border border-[#dce8f5] dark:border-[#1c385e] p-4 sm:p-5 text-center">
                  <label className="block text-xs sm:text-sm font-extrabold text-[#071B33] dark:text-[#e8f0fb] mb-3">
                    {isAr ? 'تقييمك العام للتجربة *' : 'Overall Rating *'}
                  </label>
                  <div
                    className="flex items-center justify-center gap-2"
                    role="radiogroup"
                    aria-label={isAr ? 'التقييم بالنجوم' : 'Star rating'}
                  >
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = star <= activeRating
                      return (
                        <motion.button
                          key={star}
                          type="button"
                          role="radio"
                          aria-checked={rating === star}
                          aria-label={isAr ? `${star} من 5 نجوم` : `${star} out of 5 stars`}
                          whileHover={prefersReduced ? undefined : { scale: 1.18 }}
                          whileTap={prefersReduced ? undefined : { scale: 0.92 }}
                          onMouseEnter={() => setHoveredRating(star)}
                          onMouseLeave={() => setHoveredRating(0)}
                          onClick={() => setRating(star)}
                          className="h-11 w-11 rounded-xl flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0099DC]"
                        >
                          <Star
                            size={30}
                            className={`transition-colors duration-150 ${
                              active
                                ? 'fill-amber-400 text-amber-400 drop-shadow-[0_2px_8px_rgba(251,191,36,0.45)]'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        </motion.button>
                      )
                    })}
                  </div>
                  <div className="mt-2 text-xs font-black text-amber-600 dark:text-amber-400">
                    {RATING_LABELS[lang][activeRating]} ({activeRating}/5)
                  </div>
                </div>

                {/* Client Name */}
                <div>
                  <label
                    htmlFor="review-client-name"
                    className="block text-xs sm:text-sm font-extrabold text-[#071B33] dark:text-[#e8f0fb] mb-1.5"
                  >
                    {isAr ? 'اسم العميل *' : 'Your Name *'}
                  </label>
                  <div className="relative">
                    <input
                      id="review-client-name"
                      type="text"
                      maxLength={100}
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder={isAr ? 'مثال: أ. أحمد محمود' : 'e.g. Ahmed Mahmoud'}
                      className="w-full rounded-2xl border border-[#c8dcf0] dark:border-[#21416d] bg-white dark:bg-[#081529] px-4 py-3 ps-11 text-sm font-medium text-[#071B33] dark:text-white placeholder:text-slate-400 focus:border-[#0099DC] focus:ring-4 focus:ring-[#0099DC]/15 outline-none transition-all"
                    />
                    <User
                      size={17}
                      className="text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                    />
                  </div>
                </div>

                {/* Client Role / Position */}
                <div>
                  <label
                    htmlFor="review-client-role"
                    className="block text-xs sm:text-sm font-extrabold text-[#071B33] dark:text-[#e8f0fb] mb-1.5"
                  >
                    {isAr ? 'المنصب أو اسم النشاط / الشركة *' : 'Role / Company or Store Name *'}
                  </label>
                  <div className="relative">
                    <input
                      id="review-client-role"
                      type="text"
                      maxLength={120}
                      required
                      value={clientRole}
                      onChange={(e) => setClientRole(e.target.value)}
                      placeholder={
                        isAr
                          ? 'مثال: مؤسس متجر ... / مدير عام شركة ...'
                          : 'e.g. Founder of ... / General Manager'
                      }
                      className="w-full rounded-2xl border border-[#c8dcf0] dark:border-[#21416d] bg-white dark:bg-[#081529] px-4 py-3 ps-11 text-sm font-medium text-[#071B33] dark:text-white placeholder:text-slate-400 focus:border-[#0099DC] focus:ring-4 focus:ring-[#0099DC]/15 outline-none transition-all"
                    />
                    <Briefcase
                      size={17}
                      className="text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                    />
                  </div>
                </div>

                {/* Review Comment */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="review-comment"
                      className="block text-xs sm:text-sm font-extrabold text-[#071B33] dark:text-[#e8f0fb]"
                    >
                      {isAr ? 'رأيك وتقييمك *' : 'Your Review *'}
                    </label>
                    <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                      {comment.length} / 1200
                    </span>
                  </div>
                  <div className="relative">
                    <textarea
                      id="review-comment"
                      rows={4}
                      maxLength={1200}
                      required
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder={
                        isAr
                          ? 'احكي لنا باختصار عن تجربتك مع فريق دعيدر وجودة العمل والتسليم...'
                          : 'Tell us briefly about your experience working with Daidar Solutions...'
                      }
                      className="w-full rounded-2xl border border-[#c8dcf0] dark:border-[#21416d] bg-white dark:bg-[#081529] px-4 py-3 ps-11 text-sm font-medium text-[#071B33] dark:text-white placeholder:text-slate-400 focus:border-[#0099DC] focus:ring-4 focus:ring-[#0099DC]/15 outline-none transition-all resize-y"
                    />
                    <MessageSquareQuote
                      size={17}
                      className="text-slate-400 absolute top-3.5 start-3.5 pointer-events-none"
                    />
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 p-3.5 text-xs sm:text-sm font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2.5"
                  >
                    <AlertCircle size={17} className="shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-[#0084d6] to-[#0099DC] hover:from-[#0073bd] hover:to-[#14a9ea] active:scale-[0.99] text-white text-sm font-black shadow-lg shadow-[#0099DC]/25 transition-all flex items-center justify-center gap-2 disabled:opacity-65 cursor-pointer"
                >
                  {busy ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>{isAr ? 'جارٍ إرسال التقييم…' : 'Submitting review…'}</span>
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      <span>{isAr ? 'إرسال التقييم الآن' : 'Submit Review Now'}</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </motion.div>
      </main>

      <footer className="relative z-10 py-4 text-center text-xs font-semibold text-slate-400">
        {isAr ? 'دعيدر للحلول البرمجية · شكرًا لثقتك بنا' : 'Daidar Solutions · Thank you for your trust'}
      </footer>
    </div>
  )
}
