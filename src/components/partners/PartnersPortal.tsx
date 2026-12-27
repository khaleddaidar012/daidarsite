'use client'

import React, { useCallback, useEffect, useState } from 'react'
import {
  LayoutDashboard,
  TrendingUp,
  GraduationCap,
  Bell,
  Copy,
  Check,
  BarChart3,
  ExternalLink,
  QrCode,
  Share2,
  BookOpen,
  FileText,
  X,
  RefreshCw,
  ShieldCheck,
  Eye,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react'
import type { PartnerJourneyPayload } from '../../../shared/partners-types'
import {
  EarningsCalculatorWidget,
  PartnerJourneySection,
  PartnerLevelCard,
} from './PartnerLevelVisuals'
import { AcademyLibrary } from './AcademyLibrary'
import { PartnerAcademyView, type AcademyPayload } from './PartnerAcademyView'
import { PartnerVerificationGate } from './PartnerVerificationGate'
import { FriendInviteCard } from './FriendInviteCard'
import { CustomerStores } from './CustomerStores'
import { CalmPreloader } from '@/components/ui/CalmPreloader'

type PartnerTab = 'overview' | 'journey' | 'academy' | 'tools' | 'notifications' | 'analytics'

const dhikr = [
  ['سبحان الله وبحمده', 'Glory and praise be to Allah'],
  ['أستغفر الله وأتوب إليه', 'I seek Allah’s forgiveness and turn to Him'],
  ['اللهم صل وسلم على نبينا محمد', 'May Allah bless and grant peace to our Prophet Muhammad'],
  ['لا حول ولا قوة إلا بالله', 'There is no power or strength except through Allah'],
]

export function PartnersPortal({ locale, applicationOnly=false }: { applicationOnly?:boolean; locale: 'ar' | 'en' }) {
  const ar = locale === 'ar'
  const [tab, setTab] = useState<PartnerTab>('overview')
  const [journey, setJourney] = useState<(PartnerJourneyPayload & { is_platform_admin?: boolean }) | null>(null)
  const [academy, setAcademy] = useState<AcademyPayload | null>(null)
  const [academyUnavailable, setAcademyUnavailable] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copiedLink, setCopiedLink] = useState(false)
  const [sharedDemo, setSharedDemo] = useState(false)
  const [reminder, setReminder] = useState(-1)
  const demoUrl = '/'+locale+'/hub/stores?view=demo'
  useEffect(() => {
    const day = Math.floor(Date.now() / 86400000)
    try { if (localStorage.getItem('daidar-dhikr-day') === String(day)) return } catch {}
    setReminder(day % dhikr.length)
  }, [])
  const [dismissedWelcome, setDismissedWelcome] = useState(false)
  const [adminPreviewMode, setAdminPreviewMode] = useState<'portal' | 'onboarding'>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === 'onboarding') {
      return 'onboarding'
    }
    return 'portal'
  })

  const loadAll = useCallback(async () => {
    try {
      setError('')
      const [jRes, aRes] = await Promise.all([
        fetch(`/api/partners/journey?locale=${locale}`, { cache: 'no-store' }),
        fetch(`/api/partners/academy?locale=${locale}`, { cache: 'no-store' }),
      ])
      const jData = await jRes.json().catch(() => ({}))
      const aData = await aRes.json().catch(() => ({}))
      if (!jRes.ok) throw new Error(jData.error || (ar ? 'تعذر تحميل بيانات شركاء دعيدر' : 'Failed to load partner data'))
      setJourney(jData)
      setAcademy(aRes.ok ? aData : null)
      setAcademyUnavailable(!aRes.ok && jData.partner?.approval_status === 'approved')
    } catch (err: any) {
      setError(err?.message || (ar ? 'تعذر تحميل بوابة الشركاء' : 'Could not load Partners Portal'))
    } finally {
      setLoading(false)
    }
  }, [locale, ar])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const copyReferralUrl = async () => {
    if (!journey?.partner.referral_url) return
    try {
      await navigator.clipboard.writeText(journey.partner.referral_url)
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 2400)
    } catch {
      // ignore
    }
  }


  const shareDemo = async () => {
    const url = new URL(demoUrl, location.origin).href
    try {
      if (navigator.share) await navigator.share({ title: ar ? 'متجر سِمت التجريبي' : 'SIMT demo store', url })
      else {
        await navigator.clipboard.writeText(url)
        setSharedDemo(true)
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      window.prompt(ar ? 'رابط متجر سِمت التجريبي' : 'SIMT demo link', url)
    }
  }

  const markNotificationsRead = async () => {
    await fetch('/api/partners/notifications/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
    await loadAll()
  }

  const dismissWelcome = async () => {
    setDismissedWelcome(true)
    await fetch('/api/partners/welcome/dismiss', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {})
  }

  if (loading && !journey) {
    return (
      <CalmPreloader
        locale={locale}
        brand="daidar"
        title={ar ? 'جارٍ تجهيز بوابة شركاء دعيدر' : 'Preparing Daidar Partners Portal'}
        subtitle={ar ? 'تحميل مستواك، عمولاتك، وأكاديمية الشركاء…' : 'Loading your level, commissions & Partner Academy…'}
      />
    )
  }

  if (error && !journey) {
    return (
      <div role="alert" className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-center space-y-3">
        <p className="text-sm font-black text-rose-800">{error}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true)
            void loadAll()
          }}
          className="rounded-xl bg-[#0084d6] px-5 py-2.5 text-xs font-black text-white cursor-pointer"
        >
          {ar ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>
    )
  }

  if (!journey) return null

  const isPlatformAdmin = Boolean(journey.is_platform_admin)
  const BackArrow = ar ? ArrowRight : ArrowLeft

  const adminPreviewBar = isPlatformAdmin ? (
    <div className="rounded-2xl border border-indigo-200 bg-gradient-to-l from-indigo-50 via-sky-50 to-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs shadow-xs">
      <div className="flex items-center gap-2 text-indigo-950 font-black">
        <Eye size={16} className="text-indigo-600 shrink-0" />
        <span>
          {adminPreviewMode === 'onboarding'
            ? ar
              ? 'وضع المعاينة الإدارية: تشاهد الآن شاشة توثيق الهوية التي تظهر للشريك الجديد قبل الموافقة'
              : 'Admin Preview: Viewing the KYC verification screen shown to new partners'
            : ar
              ? 'وضع المعاينة الإدارية: تشاهد الآن بوابة شركاء دعيدر الكاملة كما تظهر للشريك المعتمد'
              : 'Admin Preview: Viewing the full Daidar Partners Portal as an approved partner'}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setAdminPreviewMode((m) => (m === 'portal' ? 'onboarding' : 'portal'))}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-indigo-300 bg-white hover:bg-indigo-50 px-3 font-black text-indigo-800 cursor-pointer"
        >
          <ShieldCheck size={14} />
          <span>
            {adminPreviewMode === 'portal'
              ? ar
                ? 'معاينة شاشة التوثيق'
                : 'Preview KYC Form'
              : ar
                ? 'معاينة بوابة الشريك'
                : 'Preview Full Portal'}
          </span>
        </button>
        <a
          href={`/${locale}/hub/admin/partners`}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-[#081525] hover:bg-[#132c4c] px-3.5 font-black text-white"
        >
          <BackArrow size={14} />
          <span>{ar ? 'العودة لإدارة الشركاء' : 'Back to Partners Admin'}</span>
        </a>
      </div>
    </div>
  ) : null

  // Mandatory Verification & Admin Approval Gate
  if (journey.partner.status !== 'active' && journey.partner.approval_status === 'approved') return <p>{ar?'الحساب غير متاح حاليًا':'Account unavailable'}</p>
  if (applicationOnly && journey.partner.approval_status === 'approved') return <a href={`/${locale}/hub/partners`}>{ar?'تحديث صلاحيات الحساب':'Refresh account access'}</a>
  if (journey.partner.approval_status !== 'approved' || (isPlatformAdmin && adminPreviewMode === 'onboarding')) {
    return (
      <div dir={ar ? 'rtl' : 'ltr'} className="space-y-5">
        {adminPreviewBar}
        <PartnerVerificationGate
          partner={journey.partner}
          locale={locale}
          onSubmitted={loadAll}
          isAdminPreview={isPlatformAdmin && adminPreviewMode === 'onboarding'}
        />
      </div>
    )
  }

  const unreadNotifs = journey.notifications.filter((n) => n.is_read === 0).length
  const newArticlesCount = academy?.stats.new_articles_count || 0
  const showWelcome = journey.partner.academy_welcome_dismissed === 0 && !dismissedWelcome

  return (
    <div dir={ar ? 'rtl' : 'ltr'} className="space-y-6">
      {adminPreviewBar}
      {/* Top Partner Bar & Navigation (ACAD-004: Graduation Cap icon + new badge + quick nav) */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-[#0084d6]">
              {ar ? 'منظومة شركاء دعيدر' : 'Daidar Partners'}
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-[#081525] dark:text-white">
              {ar ? `أهلًا، ${journey.partner.full_name}` : `Welcome, ${journey.partner.full_name}`}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Academy Topbar Icon with New Articles Badge (ACAD-004) */}
            <button
              type="button"
              onClick={() => setTab('academy')}
              className="relative inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-sky-200 dark:border-slate-700 bg-sky-50/80 dark:bg-slate-800 px-3.5 text-xs font-black text-[#0084d6] dark:text-sky-300 hover:bg-sky-100 cursor-pointer"
            >
              <GraduationCap size={17} />
              <span>{ar ? 'أكاديمية الشركاء' : 'Partner Academy'}</span>
              {newArticlesCount > 0 && (
                <span className="rounded-full bg-emerald-600 text-white px-1.5 py-0.5 text-[10px] font-black tabular-nums">
                  {newArticlesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setTab('notifications')
                if (unreadNotifs > 0) void markNotificationsRead()
              }}
              aria-label={ar ? 'إشعارات الشريك' : 'Partner notifications'}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              <Bell size={17} />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] rounded-full bg-rose-600 text-white text-[10px] font-black grid place-items-center px-1">
                  {unreadNotifs}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => void loadAll()}
              aria-label={ar ? 'تحديث' : 'Refresh'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav aria-label={ar ? 'أقسام شركاء دعيدر' : 'Partners navigation'} className="flex flex-wrap gap-2">
          {[
            { id: 'overview' as const, label: ar ? 'لوحة الإدارة' : 'Dashboard', Icon: LayoutDashboard },
            { id: 'analytics' as const, label: ar ? 'إحصائيات وتحليل' : 'Analytics', Icon: BarChart3 },
            { id: 'journey' as const, label: ar ? 'مستواي وتطوري' : 'My Partner Journey', Icon: TrendingUp },
            { id: 'academy' as const, label: ar ? 'أكاديمية الشركاء' : 'Academy', Icon: GraduationCap, badge: newArticlesCount },
            { id: 'tools' as const, label: ar ? 'النصوص وحاسبة الأرباح' : 'Scripts & Calculator', Icon: FileText },
            { id: 'notifications' as const, label: ar ? 'الإشعارات' : 'Notifications', Icon: Bell, badge: unreadNotifs },
          ].map(({ id, label, Icon, badge }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id)
                if (id === 'analytics') void loadAll()
                if (id === 'notifications' && unreadNotifs > 0) void markNotificationsRead()
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-black transition-colors cursor-pointer ${
                tab === id
                  ? 'bg-[#081525] text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/70'
              }`}
            >
              <Icon size={15} />
              <span>{label}</span>
              {badge ? (
                <span className="rounded-full bg-[#0084d6] text-white px-1.5 py-0.5 text-[10px] font-black">{badge}</span>
              ) : null}
            </button>
          ))}
        </nav>
      </div>

      {/* Non-blocking First-Visit Academy Welcome Banner (ACAD-004) */}
      {showWelcome && (
        <section className="rounded-2xl border border-sky-200 bg-sky-50/80 dark:bg-sky-950/30 dark:border-sky-900 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0 flex-1">
            <strong className="text-xs sm:text-sm font-black text-[#081525] dark:text-white block">
              {ar ? 'أهلًا بك في شركاء دعيدر! يمكنك البدء بالتسويق فورًا أو تصفح الأكاديمية في أي وقت' : 'Welcome to Daidar Partners! Start promoting right away or explore the Academy anytime'}
            </strong>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {ar
                ? 'لا يوجد أي قفل أو شرط لإنهاء الأكاديمية قبل مشاركة رابط إحالتك — الأكاديمية متاحة لتساعدك على احتراف المبيعات والرد على الاعتراضات.'
                : 'No mandatory training lock — your referral link is active now, and the Academy is here to help you close more deals.'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setTab('academy')
                void dismissWelcome()
              }}
              className="rounded-xl bg-[#0084d6] px-3.5 py-2 text-xs font-black text-white cursor-pointer"
            >
              {ar ? 'تصفح الأكاديمية' : 'Open Academy'}
            </button>
            <button
              type="button"
              onClick={() => void dismissWelcome()}
              aria-label={ar ? 'تخطي' : 'Dismiss'}
              className="rounded-xl p-2 text-slate-500 hover:bg-white/70 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </section>
      )}

      {reminder >= 0 && <button
        type="button"
        onClick={() => {
          setReminder(-1)
          try { localStorage.setItem('daidar-dhikr-day', String(Math.floor(Date.now() / 86400000))) } catch {}
        }}
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 text-start text-sm font-bold text-emerald-950"
      >
        <span>{dhikr[reminder][ar ? 0 : 1]}</span>
        <X size={16} aria-label={ar ? 'إخفاء الذكر' : 'Dismiss reminder'} />
      </button>}

      {tab === 'analytics' && <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xl font-black">{ar ? 'إحصائيات وتحليل' : 'Partner analytics'}</h2>
        <div className="rounded-2xl border border-sky-100 bg-sky-50 p-4 dark:border-sky-900 dark:bg-sky-950">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm">{ar ? 'إجمالي زيارات رابط الإحالة' : 'Total referral visits'}</div>
              <strong className="mt-1 block text-2xl">{journey.referral_visits.total.toLocaleString(ar ? 'ar-EG' : 'en-EG')}</strong>
            </div>
            <div>
              <div className="text-sm">{ar ? 'زيارات اليوم' : 'Visits today'}</div>
              <strong className="mt-1 block text-2xl">{journey.referral_visits.today.toLocaleString(ar ? 'ar-EG' : 'en-EG')}</strong>
            </div>
          </div>
          <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
            {ar ? 'تُحسب زيارة واحدة لكل جلسة بعد الموافقة على قياس المنصة، بتوقيت القاهرة. زياراتك من حسابك مستبعدة. الزيارة وحدها لا تمنح عمولة.'
              : 'One visit per session after analytics consent, in Cairo time. Your own signed-in visits are excluded. Visits alone do not earn commission.'}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            [ar ? 'العملاء المؤهلون' : 'Qualified customers', journey.progress.qualified_count],
            [ar ? 'الدفعات المؤكدة' : 'Confirmed payments', journey.commissions_summary.transactions_count],
            [ar ? 'إجمالي المبيعات (ج.م)' : 'Total sales (EGP)', journey.commissions_summary.total_sales_egp],
            [ar ? 'العمولة المؤكدة (ج.م)' : 'Confirmed commission (EGP)', journey.commissions_summary.total_confirmed_egp],
            [ar ? 'العمولة المدفوعة (ج.م)' : 'Paid commission (EGP)', journey.commissions_summary.total_paid_egp],
            [ar ? 'العمولة المؤكدة غير المدفوعة (ج.م)' : 'Unpaid confirmed commission (EGP)', journey.commissions_summary.total_confirmed_egp - journey.commissions_summary.total_paid_egp],
          ].map(([label, amount]) => <div key={label} className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
            <div className="text-sm">{label}</div>
            <strong className="mt-2 block text-xl">{Number(amount).toLocaleString(ar ? 'ar-EG' : 'en-EG')}</strong>
          </div>)}
        </div>
      </section>}

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <PartnerLevelCard journey={journey} ar={ar} onOpenJourney={() => setTab('journey')} />

          {/* Referral Link & Share Card */}
          <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-[#081525] dark:text-white">
                  {ar ? 'رابط الإحالة الخاص بك' : 'Your Personal Partner Referral Link'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {ar ? 'شارك الرابط مع أصحاب المحلات وتابع الزيارات من إحصائياتك.' : 'Share this link with merchants and track visits in Analytics.'}
                </p>
              </div>
              <span className="rounded-xl bg-sky-50 dark:bg-sky-950 text-[#0084d6] px-3 py-1 text-xs font-mono font-black">
                {journey.partner.referral_code}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 min-w-0 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3">
                <a dir="ltr" href={journey.partner.referral_url} target="_blank" rel="noopener noreferrer" className="block break-all text-xs font-mono font-bold text-sky-700 hover:underline dark:text-sky-300">
                  {journey.partner.referral_url}
                </a>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void copyReferralUrl()}
                  className="flex-1 sm:flex-none inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-[#081525] hover:bg-[#132c4c] text-white px-4 text-xs font-black cursor-pointer"
                >
                  {copiedLink ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
                  <span>{copiedLink ? (ar ? 'تم النسخ' : 'Copied') : (ar ? 'نسخ الرابط' : 'Copy Link')}</span>
                </button>

              </div>
            </div>
          </section>

          {journey.partner.status === 'active' && journey.partner.approval_status === 'approved' && <CustomerStores locale={locale} />}
          {journey.friend_invite && <FriendInviteCard invite={journey.friend_invite} ar={ar} />}

          <section className="flex flex-wrap gap-2 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <a className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-700 px-4 text-sm font-bold text-white" href={demoUrl}><ExternalLink size={17} />{ar ? "رابط متجر تجريبي" : "Open demo store"}</a>
            <button type="button" onClick={() => void shareDemo()} className="inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-bold"><Share2 size={17} />{sharedDemo ? (ar ? "تم نسخ رابط التجربة" : "Demo link copied") : (ar ? "مشاركة الرابط التجريبي" : "Share demo link")}</button>
            <a href={demoUrl.replace("view=demo", "view=demo-qr")} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-bold"><QrCode size={17} />{ar ? "طباعة رمز QR" : "Print demo QR"}</a>
          </section>

          {/* Learning Progress Card on Dashboard (ACAD-004) */}
          {academy && (
            <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#0084d6]">
                  <BookOpen size={15} />
                  <span>{ar ? 'تقدمك في أكاديمية شركاء دعيدر' : 'Your Partner Academy Progress'}</span>
                </span>
                <h3 className="text-base font-black text-[#081525] dark:text-white">
                  {ar
                    ? `أكملت ${academy.stats.completed_articles} من ${academy.stats.total_articles} مقالًا (${academy.stats.completion_percent}%)`
                    : `Completed ${academy.stats.completed_articles} of ${academy.stats.total_articles} articles (${academy.stats.completion_percent}%)`}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {ar
                    ? `الوقت المتبقي التقريبي: ${academy.stats.remaining_minutes} دقيقة • ${academy.stats.certificates_count} شهادات داخلية`
                    : `Approx. remaining: ${academy.stats.remaining_minutes} min • ${academy.stats.certificates_count} internal certificates`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('academy')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#0084d6] hover:bg-[#0071b8] text-white px-5 text-xs font-black shrink-0 cursor-pointer"
              >
                <GraduationCap size={16} />
                <span>{academy.last_article ? (ar ? 'استكمل التعلم' : 'Resume Learning') : (ar ? 'ابدأ الأكاديمية' : 'Open Academy')}</span>
              </button>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: MY PARTNER JOURNEY (LEVEL-013) */}
      {tab === 'journey' && <PartnerJourneySection journey={journey} ar={ar} />}

      {/* TAB 3: ACADEMY (ACAD-005..020) */}
      {(tab === 'academy' || tab === 'tools') && academyUnavailable && <div role="alert" className="rounded-xl border bg-white p-4 text-sm text-slate-900">{ar ? 'تعذر تحميل الأكاديمية.' : 'Could not load the academy.'} <button type="button" className="min-h-10 underline" onClick={() => void loadAll()}>{ar ? 'أعد المحاولة' : 'Retry'}</button></div>}
      {tab === 'academy' && academy && (
        <div className="space-y-5">
          <PartnerAcademyView academy={academy} locale={locale} partnerRate={journey.current_level.commission_rate} onReload={loadAll} />
          <AcademyLibrary scope="partners" locale={locale} />
        </div>
      )}

      {/* TAB 4: SCRIPTS & CALCULATOR */}
      {tab === 'tools' && academy && (
        <div className="space-y-6">
          <EarningsCalculatorWidget
            ar={ar}
            defaultRate={journey.current_level.commission_rate}
            defaultPlanPrice={academy.live_data.matjari_plans[0]?.monthly_price_egp || 200}
          />
          <PartnerAcademyView
            academy={academy}
            locale={locale}
            partnerRate={journey.current_level.commission_rate}
            onReload={loadAll}
            initialMode="scripts"
          />
        </div>
      )}

      {/* TAB 5: NOTIFICATIONS (LEVEL-014) */}
      {tab === 'notifications' && (
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-3">
          <h3 className="text-base font-black text-[#081525] dark:text-white">
            {ar ? 'إشعارات الترقيات والتنبيهات' : 'Promotions & Notifications'}
          </h3>
          {journey.notifications.length === 0 ? (
            <p className="text-xs text-slate-500">
              {ar ? 'لا توجد إشعارات بعد — ستصلك إشعارات تلقائية عند الاقتراب من المستوى التالي وعند كل ترقية.' : 'No notifications yet — you will be notified as you approach and reach new levels.'}
            </p>
          ) : (
            <div className="space-y-2.5">
              {journey.notifications.map((n) => (
                <article
                  key={n.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm font-black text-[#081525] dark:text-white">
                      {ar ? n.title_ar : n.title_en}
                    </strong>
                    <span className="text-[11px] font-mono text-slate-500">
                      {new Date(n.created_at.replace(' ', 'T') + (n.created_at.includes('T') ? '' : 'Z')).toLocaleDateString(ar ? 'ar-EG' : 'en-US')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ar ? n.body_ar : n.body_en}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
