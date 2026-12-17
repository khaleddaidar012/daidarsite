'use client'

import Link from 'next/link'
import { Check, Circle, ExternalLink, HelpCircle, Link2, LoaderCircle, MessageCircle, ShieldCheck } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import styles from './tracking.module.css'
import { statuses } from '@/components/shared/ProjectTracker'
import { CalmPreloader } from '@/components/ui/CalmPreloader'
import {
  buildProjectClientTrackPath,
  extractTrackTokenFromInput,
} from '../../../shared/project-tracking-url'

type PublicProject = {
  title: string
  start_date: string
  end_date: string
  status: string
  public_note: string
  updated_at: number
  remaining_piasters?: number
  payments?: { amount_piasters: number; paid_on: string | null; note: string }[]
}

const WHATSAPP_HELP_AR =
  'https://wa.me/201061532875?text=' +
  encodeURIComponent('مرحبًا، أحتاج مساعدة في الوصول إلى رابط متابعة مشروعي مع دعيدر.')
const WHATSAPP_HELP_EN =
  'https://wa.me/201061532875?text=' +
  encodeURIComponent('Hello, I need help accessing my private Daidar project tracking link.')

export default function TrackPage() {
  const [mode, setMode] = useState<'loading' | 'intro' | 'project' | 'error'>('loading')
  const [lang, setLang] = useState<'ar' | 'en'>('ar')
  const [project, setProject] = useState<PublicProject | null>(null)
  const [error, setError] = useState('')
  const [manualLink, setManualLink] = useState('')
  const [manualError, setManualError] = useState('')

  useEffect(() => {
    let active = true
    const params = new URLSearchParams(window.location.search)
    const rawLang = params.get('lang')
    if (rawLang === 'en') setLang('en')
    const token = (params.get('token') || '').trim()

    // UX-74: Public visitor without a private token sees a clear introductory guide (no error alert, no API call)
    if (!token) {
      setMode('intro')
      setError('')
      setProject(null)
      return () => {
        active = false
      }
    }

    setMode('loading')
    fetch(`/api/tracking?token=${encodeURIComponent(token)}`, {
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
    })
      .then(async (r) => {
        const d = await r.json().catch(() => ({ error: 'تعذر تحميل حالة المشروع' }))
        if (!r.ok) throw new Error(d.error || 'رابط المتابعة غير صالح أو تم تغييره')
        if (active) {
          setProject(d.project)
          setMode('project')
        }
      })
      .catch((e) => {
        if (active) {
          setError(e instanceof Error ? e.message : 'رابط المتابعة غير صالح أو تم تغييره')
          setMode('error')
        }
      })

    return () => {
      active = false
    }
  }, [])

  function openManualLink(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setManualError('')
    const token = extractTrackTokenFromInput(manualLink)
    const targetPath = buildProjectClientTrackPath(token)
    if (!targetPath) {
      setManualError(
        lang === 'ar'
          ? 'تأكد من لصق رابط المتابعة الكامل أو رمز المتابعة الذي وصلك من دعيدر.'
          : 'Please paste the complete tracking link or code sent to you by Daidar.'
      )
      return
    }
    window.location.assign(targetPath)
  }

  const isAr = lang === 'ar'

  return (
    <main
      dir={isAr ? 'rtl' : 'ltr'}
      className={`${styles.page} min-h-screen text-slate-900 p-5 flex items-center justify-center`}
    >
      <div className="w-full max-w-2xl">
        <div className="flex items-center justify-between gap-3 mb-4">
          <p className="text-sky-700 font-bold text-sm">
            {isAr ? 'دعيدر · متابعة مشروعك' : 'Daidar · Project Tracking'}
          </p>
          {mode !== 'project' && (
            <button
              type="button"
              onClick={() => setLang(isAr ? 'en' : 'ar')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-sky-400"
            >
              {isAr ? 'English' : 'العربية'}
            </button>
          )}
        </div>

        {mode === 'loading' && (
          <div className={`${styles.card} bg-white rounded-3xl p-4`}>
            <CalmPreloader
              locale={lang}
              brand="daidar"
              title={isAr ? 'جارٍ تحميل حالة المشروع' : 'Loading project status'}
              subtitle={isAr ? 'يتم التحقق من رابط المتابعة الخاص بك…' : 'Verifying your private tracking link…'}
            />
          </div>
        )}

        {/* UX-74: Friendly public introductory state when opened from Footer without a private token */}
        {mode === 'intro' && (
          <article className={`${styles.card} bg-white text-slate-900 rounded-3xl p-6 md:p-10 space-y-6`}>
            <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 border border-sky-200 px-3.5 py-1.5 text-xs font-extrabold text-sky-800">
              <ShieldCheck size={15} />
              <span>{isAr ? 'صفحة متابعة خاصة بكل عميل' : 'Private Client Tracking Portal'}</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 leading-snug">
                {isAr
                  ? 'افتح رابط المتابعة الخاص اللي وصلك من دعيدر'
                  : 'Open the private tracking link sent to you by Daidar'}
              </h1>
              <p className="text-sm md:text-base text-slate-600 leading-relaxed">
                {isAr
                  ? 'حفاظًا على خصوصية بيانات مشروعك ومواعيد التسليم، لكل مشروع رابط متابعة خاص يُرسل إليك مباشرة من فريق دعيدر ولا تُعرض المشاريع بشكل عام.'
                  : 'To protect your project details and delivery milestones, every project has its own private link sent directly by the Daidar team.'}
              </p>
            </div>

            <form onSubmit={openManualLink} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-3">
              <label className="block text-xs font-bold text-slate-700">
                <span className="inline-flex items-center gap-1.5 mb-2">
                  <Link2 size={14} className="text-sky-700" />
                  {isAr ? 'معك رابط المتابعة؟ الصقه هنا لفتح مشروعك مباشرة' : 'Have your tracking link? Paste it here to open your project'}
                </span>
                <input
                  type="text"
                  dir="ltr"
                  value={manualLink}
                  onChange={(e) => {
                    setManualLink(e.target.value)
                    if (manualError) setManualError('')
                  }}
                  placeholder="https://daidarsoluations.com/track?token=..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </label>
              {manualError && <p className="text-xs font-semibold text-amber-800">{manualError}</p>}
              <button
                type="submit"
                className="w-full sm:w-auto rounded-xl bg-sky-700 hover:bg-sky-800 px-5 py-2.5 text-sm font-extrabold text-white transition-colors"
              >
                {isAr ? 'فتح صفحة مشروعي' : 'Open My Project'}
              </button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
              <div className="flex items-start gap-2.5">
                <HelpCircle size={18} className="text-sky-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h2 className="text-sm font-extrabold text-slate-900">
                    {isAr ? 'لم تجد رابط المتابعة الخاص بك؟' : 'Cannot find your tracking link?'}
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {isAr
                      ? 'تواصل معنا عبر واتساب وسنعيد إرسال رابط المتابعة المعتمد لمشروعك فورًا.'
                      : 'Reach out via WhatsApp and our team will resend your verified tracking link.'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href={isAr ? WHATSAPP_HELP_AR : WHATSAPP_HELP_EN}
                  target="_blank"
                  rel="noopener noreferrer"
                  referrerPolicy="no-referrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors"
                >
                  <MessageCircle size={16} />
                  <span>{isAr ? 'طلب الرابط عبر واتساب' : 'Request Link on WhatsApp'}</span>
                </a>
                <Link
                  href={isAr ? '/ar' : '/en'}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 transition-colors"
                >
                  <ExternalLink size={15} />
                  <span>{isAr ? 'العودة إلى الموقع الرئيسي' : 'Back to Main Site'}</span>
                </Link>
              </div>
            </div>
          </article>
        )}

        {/* Safe error state ONLY when an explicit token was provided and rejected/rotated */}
        {mode === 'error' && (
          <article className={`${styles.card} bg-white text-slate-900 rounded-3xl p-6 md:p-10 space-y-5`}>
            <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-bold text-amber-900">
              {error || (isAr ? 'رابط المتابعة غير صالح أو تم تغييره' : 'This tracking link is invalid or has been updated')}
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {isAr
                ? 'قد يكون الرابط قديمًا بعد تحديثه أو ينقصه جزء من الرمز. تواصل معنا عبر واتساب للحصول على الرابط الصحيح لمشروعك.'
                : 'The link may have been rotated or copied partially. Contact us on WhatsApp to receive the active link for your project.'}
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={isAr ? WHATSAPP_HELP_AR : WHATSAPP_HELP_EN}
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="no-referrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition-colors"
              >
                <MessageCircle size={16} />
                <span>{isAr ? 'تواصل عبر واتساب · 01061532875' : 'WhatsApp · 01061532875'}</span>
              </a>
              <Link
                href="/track"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-700 transition-colors"
              >
                <span>{isAr ? 'الرجوع لصفحة المتابعة' : 'Back to Tracking Guide'}</span>
              </Link>
              <Link
                href={isAr ? '/ar' : '/en'}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 transition-colors"
              >
                <span>{isAr ? 'الموقع الرئيسي' : 'Main Website'}</span>
              </Link>
            </div>
          </article>
        )}

        {/* Authenticated private project card (preserved behavior) */}
        {mode === 'project' && project && (
          <article className={`${styles.card} bg-white text-slate-900 rounded-3xl p-6 md:p-10`}>
            <p className="text-sky-700 font-bold">{statuses[project.status]}</p>
            <h1 className="text-3xl font-extrabold my-4">{project.title}</h1>
            <div className="grid grid-cols-2 gap-3 my-6">
              <div className="bg-slate-50 rounded-xl p-4">
                البداية
                <p className="font-bold mt-2">{project.start_date || 'لم تُحدد بعد'}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-4">
                التسليم المتوقع
                <p className="font-bold mt-2">{project.end_date}</p>
              </div>
            </div>
            {typeof project.remaining_piasters === 'number' && (
              <section aria-label="المبلغ المتبقي" className="my-6 rounded-2xl border border-sky-200 bg-sky-50 p-5">
                <h2 className="text-sm font-bold text-sky-800">المبلغ المتبقي من حساب المشروع</h2>
                <p className="mt-2 text-2xl font-extrabold text-sky-950">
                  {(project.remaining_piasters / 100).toLocaleString('ar-EG', { maximumFractionDigits: 2 })}{' '}
                  <span className="text-sm">جنيه</span>
                </p>
              </section>
            )}
            {project.payments && (
              <section className="my-6 rounded-2xl border border-slate-200 p-5">
                <h2 className="font-bold">سجل دفعاتك</h2>
                <p className="my-3 font-bold text-emerald-700">
                  إجمالي المدفوع: {(project.payments.reduce((sum, p) => sum + p.amount_piasters, 0) / 100).toLocaleString('ar-EG')} جنيه
                </p>
                {!project.payments.length ? (
                  <p className="text-sm text-slate-500">لا توجد دفعات مسجلة بعد.</p>
                ) : (
                  <ul className="divide-y">
                    {project.payments.map((payment, index) => (
                      <li key={index} className="py-3">
                        <div className="flex justify-between gap-3">
                          <strong>{(payment.amount_piasters / 100).toLocaleString('ar-EG')} جنيه</strong>
                          <span className="text-sm text-slate-500">{payment.paid_on || 'رصيد سابق — التاريخ غير مسجل'}</span>
                        </div>
                        {payment.note && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{payment.note}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
            <ol aria-label="مراحل المشروع" className="grid grid-cols-2 md:grid-cols-4 gap-3 my-6">
              {Object.entries(statuses).map(([key, label], index) => {
                const currentIndex = Object.keys(statuses).indexOf(project.status)
                const done = index < currentIndex || project.status === 'completed'
                const current = index === currentIndex && !done
                const Icon = done ? Check : current ? LoaderCircle : Circle
                return (
                  <li
                    key={key}
                    aria-current={current ? 'step' : undefined}
                    className={`rounded-xl border p-3 text-sm ${
                      done
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : current
                          ? 'border-sky-800 bg-sky-800 text-white shadow-md shadow-sky-900/15'
                          : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    <span
                      className={`mb-3 inline-flex h-8 w-8 items-center justify-center rounded-full ${
                        done ? 'bg-emerald-600 text-white' : current ? 'bg-white/15 text-white' : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      <Icon size={18} strokeWidth={done ? 3 : 2} aria-hidden="true" />
                    </span>
                    <span className="block font-bold">{label}</span>
                    <span className={`mt-1 block text-xs ${done ? 'text-emerald-700' : current ? 'text-sky-100' : 'text-slate-500'}`}>
                      {done ? 'مكتملة' : current ? 'المرحلة الحالية' : 'لم تبدأ بعد'}
                    </span>
                  </li>
                )
              })}
            </ol>
            <h2 className="font-bold mb-2">آخر تحديث من فريق العمل</h2>
            <p className="whitespace-pre-wrap leading-8">{project.public_note || 'سنشارك معك تحديثات المشروع هنا.'}</p>
            <p className="text-slate-500 text-xs mt-6">
              آخر تحديث: {new Date(project.updated_at).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' })}
            </p>
            <button className="text-sky-700 underline mt-5" onClick={() => window.location.reload()}>
              تحديث الحالة
            </button>
            <nav aria-label="تواصل مع دعيدر" className="mt-6 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
              {[
                { label: 'صفحة فيسبوك', href: 'https://www.facebook.com/daidarsoluations/' },
                { label: 'زيارة الموقع', href: 'https://daidarsoluations.com/ar' },
                { label: 'واتساب · 01061532875', href: 'https://wa.me/201061532875' },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  referrerPolicy="no-referrer"
                  className="rounded-xl border border-sky-100 bg-sky-50 px-3 py-3 text-center text-sm font-bold text-sky-800 transition-colors hover:bg-sky-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </article>
        )}
      </div>
    </main>
  )
}
