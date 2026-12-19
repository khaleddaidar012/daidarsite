'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AcademyArticleContent } from './AcademyArticleContent'
import {
  BookOpen,
  GraduationCap,
  Search,
  Bookmark,
  CheckCircle2,
  Clock,
  ArrowLeft,
  ArrowRight,
  Copy,
  Check,
  Award,
  Sparkles,
  FileText,
  AlertTriangle,
  ExternalLink,
  ListChecks,
} from 'lucide-react'
import { EarningsCalculatorWidget } from './PartnerLevelVisuals'

export interface AcademyPayload {
  stats: {
    total_articles: number
    completed_articles: number
    in_progress_articles: number
    new_articles_count: number
    bookmarked_count: number
    completion_percent: number
    remaining_minutes: number
    certificates_count: number
  }
  last_article: { id: string; slug: string; title_ar: string; title_en: string; track_id: string } | null
  tracks: Array<{
    id: string
    slug: string
    track_number: number
    title_ar: string
    title_en: string
    description_ar: string
    description_en: string
    difficulty: string
    estimated_minutes: number
    articles_count: number
    completed_count: number
    progress_percent: number
    has_new: boolean
  }>
  articles: Array<{
    id: string
    track_id: string
    slug: string
    title_ar: string
    title_en: string
    summary_ar: string
    summary_en: string
    content_ar: string
    content_en: string
    reading_minutes: number
    difficulty: string
    dynamic_widgets: string[]
    is_new: boolean
    bookmarked: boolean
    progress: {
      status: string
      scroll_percent: number
      last_position: number
      active_seconds: number
      completed_at: string | null
    } | null
  }>
  quizzes: Array<{
    id: string
    track_id: string
    title_ar: string
    title_en: string
    passing_score: number
    questions: Array<{
      id: string
      question_type: string
      prompt_ar: string
      prompt_en: string
      options: Array<{ id: string; ar: string; en: string }>
      review_article_slug: string | null
    }>
    attempts_count: number
    best_score: number | null
    passed: boolean
  }>
  certificates: Array<{
    id: string
    track_id: string
    certificate_code: string
    best_score: number
    issued_at: string
  }>
  scripts: Array<{
    id: string
    channel: string
    stage: string
    industry: string
    title_ar: string
    title_en: string
    body_ar: string
    body_en: string
    wrong_example_ar: string | null
    wrong_example_en: string | null
  }>
  checklist: Array<{
    key: string
    week: number
    title_ar: string
    title_en: string
    default_target: number
    custom_target: number
    unit_ar: string
    unit_en: string
    is_completed: boolean
  }>
  live_data: {
    matjari_plans: Array<{
      id: string
      name_ar: string
      name_en: string
      monthly_price_egp: number
      product_limit: number
      staff_seats: number
      csv_import: boolean
      reports: boolean
      order_export: boolean
    }>
    trial_days: number
    sales_commission_percent: number
    themes_count: number
    partner_levels: Array<{
      id: string
      level_number: number
      name_ar: string
      name_en: string
      commission_rate: number
      min_qualified_customers: number
      max_qualified_customers: number | null
    }>
    withdrawal_methods: Array<{
      id: string
      name_ar: string
      name_en: string
      min_amount_egp: number
      processing_window_ar: string
      processing_window_en: string
    }>
    review_hold_days: number
    portfolio_items: Array<{ slug: string; title_ar: string; title_en: string; category: string }>
  }
}

export function PartnerAcademyView({
  academy,
  locale,
  partnerRate,
  onReload,
  initialMode = 'tracks',
}: {
  academy: AcademyPayload
  locale: 'ar' | 'en'
  partnerRate: number
  onReload: () => Promise<void>
  initialMode?: 'tracks' | 'scripts'
}) {
  const ar = locale === 'ar'
  const [subMode, setSubMode] = useState<'tracks' | 'scripts' | 'quizzes'>(initialMode === 'scripts' ? 'scripts' : 'tracks')
  const [search, setSearch] = useState('')
  const [filterMode, setFilterMode] = useState<'all' | 'new' | 'bookmarked' | 'in_progress'>('all')
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null)
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null)
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md')
  const [savingProgress, setSavingProgress] = useState(false)
  const [progressError, setProgressError] = useState('')
  const [readingPercent, setReadingPercent] = useState(0)
  const readingBody = useRef<HTMLDivElement>(null)

  // Quiz state
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null)
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({})
  const [quizResult, setQuizResult] = useState<any>(null)
  const [submittingQuiz, setSubmittingQuiz] = useState(false)

  // Scripts state
  const [scriptChannel, setScriptChannel] = useState<string>('all')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const selectedArticle = useMemo(
    () => academy.articles.find((a) => a.id === selectedArticleId) || null,
    [academy.articles, selectedArticleId]
  )


  const articleId = selectedArticle?.id
  const savedPercent = selectedArticle?.progress?.scroll_percent || 0
  useEffect(() => {
    if (!articleId) return
    let last = Date.now()
    let seconds = 0
    let largest = 0
    const update = () => {
      const body = readingBody.current
      if (!body) return
      const bounds = body.getBoundingClientRect()
      const percent = Math.max(0, Math.min(100, Math.round((window.innerHeight - bounds.top) / Math.max(bounds.height, 1) * 100)))
      largest = Math.max(largest, percent)
      setReadingPercent(largest)
    }
    const tick = () => {
      const now = Date.now()
      if (document.visibilityState === 'visible') seconds += Math.min(15, Math.max(0, Math.round((now-last)/1000)))
      last = now
      update()
    }
    const persist = () => {
      const payload = { article_id: articleId, scroll_percent: largest, active_seconds_delta: seconds }
      seconds = 0
      void fetch('/api/partners/academy/progress', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(()=>{})
    }
    const flush = () => { tick(); persist() }
    const timer = window.setInterval(flush,15000)
    window.addEventListener('scroll',update,{passive:true})
    window.addEventListener('resize',update)
    window.addEventListener('pagehide',flush)
    document.addEventListener('visibilitychange',flush)
    update()
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('scroll',update)
      window.removeEventListener('resize',update)
      window.removeEventListener('pagehide',flush)
      document.removeEventListener('visibilitychange',flush)
      if (seconds > 0 || largest > 0) persist()
    }
  }, [articleId])

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase()
    return academy.articles.filter((a) => {
      if (selectedTrackId && a.track_id !== selectedTrackId) return false
      if (filterMode === 'new' && !a.is_new) return false
      if (filterMode === 'bookmarked' && !a.bookmarked) return false
      if (filterMode === 'in_progress' && a.progress?.status !== 'in_progress') return false
      if (
        q &&
        !a.title_ar.toLowerCase().includes(q) &&
        !a.title_en.toLowerCase().includes(q) &&
        !a.summary_ar.toLowerCase().includes(q) &&
        !a.summary_en.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [academy.articles, selectedTrackId, filterMode, search])

  const openArticle = async (articleId: string) => {
    setProgressError('')
    setSelectedArticleId(articleId)
    requestAnimationFrame(() => document.getElementById('academy-reader')?.focus())
    setSubMode('tracks')
    // Record opened / in_progress cross-device (never auto-completes on open!)
    fetch('/api/partners/academy/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ article_id: articleId, scroll_percent: 0, active_seconds_delta: 0 }),
    })
      .then(() => void onReload())
      .catch(() => {})
  }

  const markArticleCompleted = async (articleId: string) => {
    setSavingProgress(true)
    setProgressError('')
    try {
      const response = await fetch('/api/partners/academy/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ article_id: articleId, mark_completed: true, scroll_percent: 100, active_seconds_delta: 0 }),
      })
      if (!response.ok) throw new Error()
      await onReload()
    } catch {
      setProgressError(ar ? 'تعذر حفظ إكمال القراءة. حاول مرة أخرى.' : 'Could not save reading completion. Please retry.')
    } finally {
      setSavingProgress(false)
    }
  }

  const toggleBookmark = async (articleId: string) => {
    await fetch('/api/partners/academy/bookmark', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ article_id: articleId }),
    })
    await onReload()
  }

  const toggleChecklist = async (itemKey: string, isCompleted: boolean, customTarget?: number) => {
    await fetch('/api/partners/academy/checklist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item_key: itemKey, is_completed: isCompleted, custom_target: customTarget }),
    })
    await onReload()
  }

  const submitQuiz = async (quizId: string) => {
    setSubmittingQuiz(true)
    try {
      const res = await fetch('/api/partners/academy/quiz/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quiz_id: quizId, answers: quizAnswers }),
      })
      const data = await res.json()
      if (res.ok && data.result) {
        setQuizResult(data.result)
        await onReload()
      }
    } finally {
      setSubmittingQuiz(false)
    }
  }

  const copyScript = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      window.setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 2200)
    } catch {
      // ignore
    }
  }

  const renderDynamicWidgets = (widgets: string[]) => {
    const ld = academy.live_data
    return widgets.map((w) => {
      if (w === 'matjari_plans') {
        return (
          <div key={w} className="rounded-2xl border border-sky-200 dark:border-slate-700 bg-sky-50/50 dark:bg-slate-800/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm font-black text-[#081525] dark:text-white">
                {ar
                  ? `الباقات والأسعار الحية لمتجري (${ld.trial_days} يومًا مجانًا • ${ld.sales_commission_percent}% عمولة • ${ld.themes_count} تصميمات)`
                  : `Live Matjari Plans (${ld.trial_days}-day free trial • ${ld.sales_commission_percent}% commission • ${ld.themes_count} themes)`}
              </strong>
              <span className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
                {ar ? 'مربوطة بالتسعير المركزي' : 'Live central pricing'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ld.matjari_plans.map((p) => (
                <div key={p.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3.5 space-y-1.5">
                  <h5 className="font-black text-sm text-[#081525] dark:text-white">{ar ? p.name_ar : p.name_en}</h5>
                  <p className="text-xl font-black font-mono text-[#0084d6]">
                    {p.monthly_price_egp} <span className="text-xs font-bold">{ar ? 'ج.م / شهريًا' : 'EGP/mo'}</span>
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold">
                    {ar ? `حتى ${p.product_limit} منتج نشط • ${p.staff_seats} موظف` : `Up to ${p.product_limit} products • ${p.staff_seats} staff`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )
      }
      if (w === 'partner_levels') {
        return (
          <div key={w} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 overflow-x-auto">
            <h5 className="text-xs font-black text-[#081525] dark:text-white mb-2.5">
              {ar ? 'جدول المستويات الخمسة الحي من قاعدة البيانات' : 'Live 5 Partner Levels (Database Synced)'}
            </h5>
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                  <th className="py-2 px-2 text-start">{ar ? 'المستوى' : 'Tier'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'العملاء المؤهلون' : 'Qualified Customers'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'العمولة' : 'Commission'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {ld.partner_levels.map((lvl) => (
                  <tr key={lvl.id}>
                    <td className="py-2 px-2 font-black text-[#081525] dark:text-white">
                      {ar ? lvl.name_ar : lvl.name_en}
                    </td>
                    <td className="py-2 px-2 font-mono">
                      {lvl.max_qualified_customers !== null ? `${lvl.min_qualified_customers} – ${lvl.max_qualified_customers}` : `${lvl.min_qualified_customers}+`}
                    </td>
                    <td className="py-2 px-2 font-mono font-black text-emerald-600">{lvl.commission_rate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
      if (w === 'withdrawal_methods') {
        return (
          <div key={w} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {ld.withdrawal_methods.map((m) => (
              <div key={m.id} className="rounded-2xl border border-emerald-200 dark:border-slate-700 bg-emerald-50/40 dark:bg-slate-800/60 p-4 space-y-1">
                <strong className="text-sm font-black text-[#081525] dark:text-white">{ar ? m.name_ar : m.name_en}</strong>
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {ar ? `الحد الأدنى للسحب: ${m.min_amount_egp} ج.م` : `Min payout: ${m.min_amount_egp} EGP`}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">{ar ? m.processing_window_ar : m.processing_window_en}</p>
              </div>
            ))}
          </div>
        )
      }
      if (w === 'earnings_calculator') {
        return (
          <EarningsCalculatorWidget
            key={w}
            ar={ar}
            defaultRate={partnerRate}
            defaultPlanPrice={ld.matjari_plans[0]?.monthly_price_egp || 200}
          />
        )
      }
      if (w === 'checklist_30d') {
        return (
          <div key={w} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm font-black text-[#081525] dark:text-white flex items-center gap-2">
                <ListChecks size={17} className="text-[#0084d6]" />
                <span>{ar ? 'قائمة مهام خطة أول 30 يومًا (تُحفظ في حسابك)' : '30-Day Action Checklist (Saved to Your Account)'}</span>
              </strong>
              <span className="text-xs font-mono font-black text-emerald-600">
                {academy.checklist.filter((c) => c.is_completed).length}/{academy.checklist.length}
              </span>
            </div>
            {[1, 2, 3, 4].map((wk) => (
              <div key={wk} className="space-y-2">
                <h6 className="text-xs font-black text-[#0084d6]">
                  {ar ? `الأسبوع ${wk}` : `Week ${wk}`}
                </h6>
                <div className="space-y-1.5">
                  {academy.checklist
                    .filter((c) => c.week === wk)
                    .map((item) => (
                      <label
                        key={item.key}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={item.is_completed}
                            onChange={(e) => void toggleChecklist(item.key, e.target.checked, item.custom_target)}
                            className="h-4 w-4 rounded border-slate-300 text-[#0084d6]"
                          />
                          <span className={item.is_completed ? 'line-through text-slate-400 font-semibold' : 'font-bold text-slate-800 dark:text-slate-100'}>
                            {ar ? item.title_ar : item.title_en}
                          </span>
                        </span>
                        <span className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            min={1}
                            max={500}
                            value={item.custom_target}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => void toggleChecklist(item.key, item.is_completed, Math.max(1, Number(e.target.value) || 1))}
                            aria-label={ar ? 'الهدف القابل للتعديل' : 'Custom target'}
                            className="w-14 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-center font-mono font-black text-[11px]"
                          />
                          <span className="text-[11px] text-slate-500">{ar ? item.unit_ar : item.unit_en}</span>
                        </span>
                      </label>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )
      }
      if (w === 'portfolio_links' && ld.portfolio_items.length > 0) {
        return (
          <div key={w} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 p-4 space-y-2">
            <h5 className="text-xs font-black text-[#081525] dark:text-white">
              {ar ? 'أعمال حقيقية من معرض مشاريع دعيدر' : 'Real Projects from Daidar Portfolio'}
            </h5>
            <div className="flex flex-wrap gap-2">
              {ld.portfolio_items.map((item) => (
                <a
                  key={item.slug}
                  href={`/${locale}/portfolio/${item.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-[#0084d6] hover:underline"
                >
                  <span>{ar ? item.title_ar : item.title_en}</span>
                  <ExternalLink size={12} />
                </a>
              ))}
            </div>
          </div>
        )
      }
      return null
    })
  }

  // ── ARTICLE READER VIEW (ACAD-006 & ACAD-007) ──
  if (selectedArticle) {
    const track = academy.tracks.find((t) => t.id === selectedArticle.track_id)
    const trackArticles = academy.articles.filter((a) => a.track_id === selectedArticle.track_id)
    const idx = trackArticles.findIndex((a) => a.id === selectedArticle.id)
    const prevArt = idx > 0 ? trackArticles[idx - 1] : null
    const nextArt = idx >= 0 && idx < trackArticles.length - 1 ? trackArticles[idx + 1] : null
    const trackQuiz = academy.quizzes.find((q) => q.track_id === selectedArticle.track_id)
    const isCompleted = selectedArticle.progress?.status === 'completed'

    return (
      <article id="academy-reader" tabIndex={-1} className="scroll-mt-24 outline-none rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <button
            type="button"
            onClick={() => setSelectedArticleId(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-black text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
          >
            {ar ? <ArrowRight size={15} /> : <ArrowLeft size={15} />}
            <span>{ar ? 'العودة إلى الأكاديمية' : 'Back to Academy'}</span>
          </button>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 text-xs font-black">
              {(['sm', 'md', 'lg'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontSize(sz)}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${fontSize === sz ? 'bg-[#081525] text-white' : 'text-slate-600 dark:text-slate-300'}`}
                >
                  {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void toggleBookmark(selectedArticle.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black cursor-pointer ${
                selectedArticle.bookmarked
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Bookmark size={14} className={selectedArticle.bookmarked ? 'fill-current' : ''} />
              <span>{selectedArticle.bookmarked ? (ar ? 'محفوظ' : 'Saved') : (ar ? 'حفظ' : 'Save')}</span>
            </button>
          </div>
        </div>

        <header className="space-y-2">
          {track && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-[#0084d6] px-3 py-1 text-xs font-black">
              {ar ? `المسار ${track.track_number}: ${track.title_ar}` : `Track ${track.track_number}: ${track.title_en}`}
            </span>
          )}
          <h2 className="text-xl sm:text-2xl font-black text-[#081525] dark:text-white leading-snug">
            {ar ? selectedArticle.title_ar : selectedArticle.title_en}
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Clock size={14} />
              {ar ? `${selectedArticle.reading_minutes} دقائق قراءة` : `${selectedArticle.reading_minutes} min read`}
            </span>
            {isCompleted && (
              <span className="inline-flex items-center gap-1 text-emerald-600 font-black">
                <CheckCircle2 size={14} />
                {ar ? 'تمت القراءة' : 'Completed'}
              </span>
            )}
          </div>
        </header>

        <div className="space-y-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
          <div className="flex items-center justify-between text-sm font-bold"><span>{ar ? 'تقدم قراءة المقال' : 'Reading progress'}</span><span>{Math.max(readingPercent,savedPercent)}%</span></div>
          <progress className="block h-2 w-full accent-sky-600" max={100} value={Math.max(readingPercent,savedPercent)} />
        </div>
        {selectedArticle.summary_ar && <p className="rounded-xl border-s-4 border-sky-500 bg-sky-50 p-4 text-base font-medium leading-relaxed text-slate-800 dark:bg-sky-950 dark:text-slate-100">{ar ? selectedArticle.summary_ar : selectedArticle.summary_en}</p>}
        <div ref={readingBody}><AcademyArticleContent content={ar ? selectedArticle.content_ar : selectedArticle.content_en} size={fontSize} /></div>

        {selectedArticle.dynamic_widgets.length > 0 && (
          <div className="space-y-4 pt-2">{renderDynamicWidgets(selectedArticle.dynamic_widgets)}</div>
        )}

        {progressError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{progressError}</p>}
        {/* Confirmation + Navigation Footer */}
        <footer className="pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={isCompleted || savingProgress}
            onClick={() => void markArticleCompleted(selectedArticle.id)}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-black transition-all cursor-pointer disabled:cursor-default ${
              isCompleted
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
            }`}
          >
            <CheckCircle2 size={16} />
            <span>
              {isCompleted
                ? ar
                  ? 'تم تأكيد قراءة هذا المقال'
                  : 'Marked as Completed'
                : savingProgress
                  ? ar
                    ? 'جارٍ الحفظ…'
                    : 'Saving…'
                  : ar
                    ? 'تأكيد: تمت القراءة'
                    : 'Confirm: Mark as Read'}
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {trackQuiz && (
              <button
                type="button"
                onClick={() => {
                  setSelectedArticleId(null)
                  setSubMode('quizzes')
                  setActiveQuizId(trackQuiz.id)
                  setQuizAnswers({})
                  setQuizResult(null)
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0084d6] hover:bg-[#0071b8] text-white px-4 text-xs font-black cursor-pointer"
              >
                <GraduationCap size={15} />
                <span>{ar ? 'اختبر فهمك في هذا المسار' : 'Take Track Quiz'}</span>
              </button>
            )}
            {prevArt && (
              <button
                type="button"
                onClick={() => void openArticle(prevArt.id)}
                className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-bold cursor-pointer"
              >
                {ar ? 'المقال السابق' : 'Previous'}
              </button>
            )}
            {nextArt && (
              <button
                type="button"
                onClick={() => void openArticle(nextArt.id)}
                className="inline-flex min-h-[42px] items-center gap-1 rounded-xl bg-[#081525] text-white px-4 text-xs font-black cursor-pointer"
              >
                {ar ? 'المقال التالي' : 'Next'}
              </button>
            )}
          </div>
        </footer>
      </article>
    )
  }

  return (
    <div className="space-y-6">
      {/* Academy Stats & Quick Resume Header */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#0084d6] text-white shadow-sm">
              <GraduationCap size={22} />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#081525] dark:text-white">
                {ar ? 'أكاديمية شركاء دعيدر' : 'Daidar Partners Academy'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ar
                  ? '12 مسارًا عمليًا، اختبارات تدريبية، مكتبة نصوص جاهزة، وحاسبة أرباح — للتأهيل المهني (منفصلة عن الرتب المالية).'
                  : '12 practical tracks, self-assessment quizzes, copy-ready scripts & calculator — training only (separate from financial tiers).'}
              </p>
            </div>
          </div>

          {academy.last_article && (
            <button
              type="button"
              onClick={() => void openArticle(academy.last_article!.id)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl bg-[#081525] hover:bg-[#122b4a] text-white px-4 text-xs font-black cursor-pointer"
            >
              <BookOpen size={15} />
              <span>{ar ? 'استكمل التعلم' : 'Resume Learning'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3.5">
            <span className="text-[11px] font-bold text-slate-500">{ar ? 'نسبة الإكمال' : 'Completion'}</span>
            <p className="text-xl font-black font-mono text-[#0084d6] mt-0.5">{academy.stats.completion_percent}%</p>
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3.5">
            <span className="text-[11px] font-bold text-slate-500">{ar ? 'المقالات المكتملة' : 'Completed'}</span>
            <p className="text-xl font-black font-mono text-emerald-600 mt-0.5">
              {academy.stats.completed_articles}/{academy.stats.total_articles}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3.5">
            <span className="text-[11px] font-bold text-slate-500">{ar ? 'الوقت المتبقي التقريبي' : 'Est. Remaining'}</span>
            <p className="text-xl font-black font-mono text-[#081525] dark:text-white mt-0.5">
              {academy.stats.remaining_minutes} {ar ? 'د' : 'm'}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3.5">
            <span className="text-[11px] font-bold text-slate-500">{ar ? 'الشهادات الداخلية' : 'Certificates'}</span>
            <p className="text-xl font-black font-mono text-amber-600 mt-0.5">{academy.stats.certificates_count}</p>
          </div>
        </div>

        {/* Sub-navigation */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {[
            { id: 'tracks' as const, label: ar ? 'المسارات الـ 12 والمقالات' : '12 Tracks & Articles', Icon: BookOpen },
            { id: 'scripts' as const, label: ar ? 'مكتبة النصوص والاعتراضات' : 'Marketing Scripts & Objections', Icon: FileText },
            { id: 'quizzes' as const, label: ar ? 'الاختبارات والشهادات الداخلية' : 'Quizzes & Certificates', Icon: Award },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubMode(id)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 text-xs font-black border transition-colors cursor-pointer ${
                subMode === id
                  ? 'bg-[#0084d6] text-white border-[#0084d6]'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#0084d6]'
              }`}
            >
              <Icon size={15} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* SUB-MODE 1: 12 TRACKS & ARTICLES */}
      {subMode === 'tracks' && (
        <div className="space-y-5">
          {/* Search & Quick Filters */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search size={16} className="absolute start-3.5 top-3 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={ar ? 'ابحث في المسارات والمقالات…' : 'Search tracks and articles…'}
                className="w-full min-h-[42px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 ps-10 pe-4 text-xs font-semibold"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all' as const, label: ar ? 'الكل' : 'All' },
                { id: 'new' as const, label: ar ? `جديد (${academy.stats.new_articles_count})` : `New (${academy.stats.new_articles_count})` },
                { id: 'bookmarked' as const, label: ar ? `المحفوظات (${academy.stats.bookmarked_count})` : `Saved (${academy.stats.bookmarked_count})` },
                { id: 'in_progress' as const, label: ar ? 'قيد القراءة' : 'In progress' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterMode(f.id)}
                  className={`min-h-[40px] rounded-xl px-3 text-xs font-extrabold border cursor-pointer ${
                    filterMode === f.id
                      ? 'bg-[#081525] text-white border-[#081525]'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* 12 Track Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {academy.tracks.map((track) => {
              const active = selectedTrackId === track.id
              return (
                <button
                  key={track.id}
                  type="button"
                  aria-expanded={active}
                  aria-controls="academy-articles"
                  onClick={() => {
                    if (!active && track.articles_count === 1) {
                      const article = academy.articles.find((item) => item.track_id === track.id)
                      if (article) { void openArticle(article.id); return }
                    }
                    setSelectedTrackId(active ? null : track.id)
                    if (!active) requestAnimationFrame(() => document.getElementById('academy-articles')?.focus())
                  }}
                  className={`text-start rounded-2xl border p-4 transition-all cursor-pointer space-y-2.5 ${
                    active
                      ? 'border-[#0084d6] bg-sky-50/70 dark:bg-sky-950/30 ring-2 ring-[#0084d6]/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-sky-100 dark:bg-sky-950 text-[#0084d6] px-2.5 py-0.5 text-[11px] font-black">
                      {ar ? `المسار ${track.track_number}` : `Track ${track.track_number}`}
                    </span>
                    {track.has_new && (
                      <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-black">
                        {ar ? 'جديد' : 'New'}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-black text-[#081525] dark:text-white">
                    {ar ? track.title_ar : track.title_en}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {ar ? track.description_ar : track.description_en}
                  </p>
                  <div className="pt-1 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                      <span>{ar ? `${track.completed_count}/${track.articles_count} مكتمل` : `${track.completed_count}/${track.articles_count} done`}</span>
                      <span>{track.estimated_minutes} {ar ? 'د' : 'min'}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${track.progress_percent}%` }} />
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Articles List */}
          <section id="academy-articles" tabIndex={-1} className="scroll-mt-24 space-y-3 outline-none">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-[#081525] dark:text-white">
                {selectedTrackId
                  ? ar
                    ? 'مقالات المسار المختار'
                    : 'Selected Track Articles'
                  : ar
                    ? `جميع المقالات التدريبية (${filteredArticles.length})`
                    : `All Training Articles (${filteredArticles.length})`}
              </h3>
              {selectedTrackId && (
                <button
                  type="button"
                  onClick={() => setSelectedTrackId(null)}
                  className="text-xs font-black text-[#0084d6] underline cursor-pointer"
                >
                  {ar ? 'عرض كل المسارات' : 'Show all tracks'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredArticles.map((art) => {
                const done = art.progress?.status === 'completed'
                const inProg = art.progress?.status === 'in_progress'
                return (
                  <article
                    key={art.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3 hover:border-sky-300 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                          <Clock size={12} />
                          {art.reading_minutes} {ar ? 'دقائق' : 'min'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {done && (
                            <span className="rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-black">
                              {ar ? 'مكتمل ✓' : 'Done ✓'}
                            </span>
                          )}
                          {inProg && (
                            <span className="rounded-full bg-amber-50 text-amber-800 px-2 py-0.5 text-[10px] font-black">
                              {ar ? 'قيد القراءة' : 'In progress'}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => void toggleBookmark(art.id)}
                            aria-label={ar ? 'حفظ المقال' : 'Bookmark article'}
                            className="p-1 text-slate-400 hover:text-amber-600 cursor-pointer"
                          >
                            <Bookmark size={14} className={art.bookmarked ? 'fill-amber-500 text-amber-500' : ''} />
                          </button>
                        </div>
                      </div>
                      <h4 className="text-sm font-black text-[#081525] dark:text-white leading-snug">
                        {ar ? art.title_ar : art.title_en}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {ar ? art.summary_ar : art.summary_en}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void openArticle(art.id)}
                      className="w-full min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-[#0084d6] hover:text-white text-xs font-black text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
                    >
                      {done ? (ar ? 'مراجعة المقال' : 'Review Article') : (ar ? 'اقرأ المقال الآن' : 'Read Article')}
                    </button>
                  </article>
                )
              })}
            </div>
          </section>
        </div>
      )}

      {/* SUB-MODE 2: READY MARKETING SCRIPTS & OBJECTIONS (ACAD-009) */}
      {subMode === 'scripts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: ar ? 'الكل' : 'All' },
              { id: 'whatsapp', label: 'WhatsApp' },
              { id: 'facebook', label: 'Facebook' },
              { id: 'tiktok', label: 'Reels / TikTok' },
              { id: 'objection', label: ar ? 'ردود الاعتراضات' : 'Objections' },
            ].map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setScriptChannel(ch.id)}
                className={`min-h-[38px] rounded-full px-3.5 text-xs font-black border cursor-pointer ${
                  scriptChannel === ch.id
                    ? 'bg-[#081525] text-white border-[#081525]'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {academy.scripts
              .filter((s) => scriptChannel === 'all' || s.channel === scriptChannel)
              .map((s) => {
                const body = ar ? s.body_ar : s.body_en
                const wrong = ar ? s.wrong_example_ar : s.wrong_example_en
                return (
                  <article
                    key={s.id}
                    className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-sky-50 dark:bg-sky-950 text-[#0084d6] px-2.5 py-0.5 text-[11px] font-black uppercase">
                          {s.channel} · {s.industry}
                        </span>
                      </div>
                      <h4 className="text-sm font-black text-[#081525] dark:text-white">{ar ? s.title_ar : s.title_en}</h4>
                      <div className="rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900 p-3.5 text-xs leading-6 text-slate-800 dark:text-slate-100 whitespace-pre-line font-medium">
                        {body}
                      </div>
                      {wrong && (
                        <div className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900 p-3 text-[11.5px] leading-5 text-rose-900 dark:text-rose-200">
                          <strong className="flex items-center gap-1 font-black mb-1">
                            <AlertTriangle size={13} />
                            {ar ? 'أسلوب خاطئ تجنبه:' : 'Avoid this weak approach:'}
                          </strong>
                          <span>{wrong}</span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => void copyScript(s.id, body)}
                      className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0084d6] hover:bg-[#0070b8] text-white text-xs font-black cursor-pointer"
                    >
                      {copiedId === s.id ? <Check size={15} /> : <Copy size={15} />}
                      <span>
                        {copiedId === s.id
                          ? ar
                            ? 'تم النسخ مع رابط الإحالة الخاص بك ✓'
                            : 'Copied with your referral link ✓'
                          : ar
                            ? 'نسخ النص الجاهز (مدمج به رابط إحالتك)'
                            : 'Copy Ready Script (with your referral link)'}
                      </span>
                    </button>
                  </article>
                )
              })}
          </div>
        </div>
      )}

      {/* SUB-MODE 3: QUIZZES & INTERNAL CERTIFICATES (ACAD-008) */}
      {subMode === 'quizzes' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 dark:bg-amber-950/30 dark:border-amber-900 p-4 text-xs font-bold text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
            <Sparkles size={16} className="shrink-0 mt-0.5 text-amber-600" />
            <span>
              {ar
                ? 'تنبيه شفاف: الاختبارات والشهادات الداخلية للتدريب والتأهيل فقط، وهي منفصلة 100% عن المستويات المالية ونسب العمولات (التي ترتفع بالمبيعات الحقيقية للعملاء المؤهلين فقط).'
                : 'Transparency note: Quizzes and internal certificates recognize training only and are 100% separate from financial tiers and commission percentages.'}
            </span>
          </div>

          {academy.quizzes.length === 0 && <p className="rounded-2xl border bg-white p-4 text-sm dark:bg-slate-900">{ar ? 'تظهر الاختبارات هنا عند نشرها من الإدارة.' : 'Quizzes appear here when published by an administrator.'}</p>}
          {academy.certificates.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {academy.certificates.map((cert) => {
                const tr = academy.tracks.find((t) => t.id === cert.track_id)
                return (
                  <div
                    key={cert.id}
                    className="rounded-2xl border border-emerald-300 bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/30 dark:to-slate-900 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <Award size={26} className="text-emerald-600 shrink-0" />
                      <div>
                        <strong className="text-xs font-black text-[#081525] dark:text-white block">
                          {ar ? `إنجاز تدريبي: ${tr?.title_ar || cert.track_id}` : `Training Certificate: ${tr?.title_en || cert.track_id}`}
                        </strong>
                        <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                          {cert.certificate_code} · {cert.best_score}%
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {activeQuizId ? (
            (() => {
              const qz = academy.quizzes.find((q) => q.id === activeQuizId)
              if (!qz) return null
              return (
                <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <h3 className="text-base font-black text-[#081525] dark:text-white">
                      {ar ? qz.title_ar : qz.title_en}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveQuizId(null)
                        setQuizResult(null)
                      }}
                      className="text-xs font-bold text-slate-500 underline cursor-pointer"
                    >
                      {ar ? 'إغلاق' : 'Close'}
                    </button>
                  </div>

                  {quizResult && (
                    <div
                      className={`rounded-2xl border p-4 space-y-2 ${
                        quizResult.passed
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                          : 'border-amber-300 bg-amber-50 text-amber-950'
                      }`}
                    >
                      <p className="text-sm font-black">
                        {quizResult.passed
                          ? ar
                            ? `أحسنت! اجتزت الاختبار بنسبة ${quizResult.score_percent}% (${quizResult.correct_count}/${quizResult.total_questions})`
                            : `Well done! Passed with ${quizResult.score_percent}% (${quizResult.correct_count}/${quizResult.total_questions})`
                          : ar
                            ? `نتيجتك ${quizResult.score_percent}% (درجة النجاح ${quizResult.passing_score}%) — راجع الشرح بالأسفل وأعد المحاولة بحرية.`
                            : `Score: ${quizResult.score_percent}% (pass mark ${quizResult.passing_score}%) — review explanations below and retry anytime.`}
                      </p>
                      {quizResult.certificate_code && (
                        <p className="text-xs font-mono font-bold">
                          {ar ? `رمز الشهادة الداخلية: ${quizResult.certificate_code}` : `Internal certificate code: ${quizResult.certificate_code}`}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="space-y-4">
                    {qz.questions.map((q, idx) => {
                      const fb = quizResult?.feedback?.find((f: any) => f.question_id === q.id)
                      return (
                        <div key={q.id} className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-2.5">
                          <p className="text-xs sm:text-sm font-black text-[#081525] dark:text-white">
                            {idx + 1}. {ar ? q.prompt_ar : q.prompt_en}
                          </p>
                          <div className="space-y-2">
                            {q.options.map((opt) => (
                              <label
                                key={opt.id}
                                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold cursor-pointer ${
                                  quizAnswers[q.id] === opt.id
                                    ? 'border-[#0084d6] bg-sky-50 dark:bg-sky-950/40'
                                    : 'border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={q.id}
                                  checked={quizAnswers[q.id] === opt.id}
                                  onChange={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                                />
                                <span>{ar ? opt.ar : opt.en}</span>
                              </label>
                            ))}
                          </div>
                          {fb && (
                            <div
                              className={`rounded-xl p-3 text-xs font-semibold ${
                                fb.is_correct ? 'bg-emerald-50 text-emerald-900' : 'bg-rose-50 text-rose-900'
                              }`}
                            >
                              <p>{ar ? fb.explanation_ar : fb.explanation_en}</p>
                              {!fb.is_correct && fb.review_article_slug && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const targetArt = academy.articles.find((a) => a.slug === fb.review_article_slug)
                                    if (targetArt) void openArticle(targetArt.id)
                                  }}
                                  className="mt-1.5 font-black underline cursor-pointer"
                                >
                                  {ar ? 'راجع المقال المرتبط بهذا السؤال' : 'Review related article'}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={submittingQuiz}
                    onClick={() => void submitQuiz(qz.id)}
                    className="min-h-[44px] rounded-2xl bg-[#0084d6] hover:bg-[#0071b8] text-white px-6 text-xs font-black cursor-pointer disabled:opacity-50"
                  >
                    {submittingQuiz ? (ar ? 'جارٍ التصحيح…' : 'Grading…') : (ar ? 'تسليم الإجابات' : 'Submit Answers')}
                  </button>
                </section>
              )
            })()
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {academy.quizzes.map((qz) => (
                <div
                  key={qz.id}
                  className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-500">
                        {qz.questions.length} {ar ? 'أسئلة' : 'questions'} · {ar ? `النجاح ${qz.passing_score}%` : `Pass ${qz.passing_score}%`}
                      </span>
                      {qz.passed && (
                        <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[11px] font-black">
                          {ar ? `ناجح (${qz.best_score}%)` : `Passed (${qz.best_score}%)`}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm sm:text-base font-black text-[#081525] dark:text-white">
                      {ar ? qz.title_ar : qz.title_en}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveQuizId(qz.id)
                      setQuizAnswers({})
                      setQuizResult(null)
                    }}
                    className="min-h-[42px] rounded-xl bg-[#081525] hover:bg-[#132d4c] text-white text-xs font-black cursor-pointer"
                  >
                    {qz.attempts_count > 0 ? (ar ? 'إعادة الاختبار' : 'Retake Quiz') : (ar ? 'ابدأ الاختبار الآن' : 'Start Quiz')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
