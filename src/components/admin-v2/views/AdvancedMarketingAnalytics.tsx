'use client'

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Filter,
  GitBranch,
  Lightbulb,
  Megaphone,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react'
import { FUNNEL_RANGES, funnelRangeLabel, type FunnelRange } from '../../../../shared/funnel-analytics'
import {
  ACCOUNT_CLASSIFICATIONS,
  MARKETING_CHANNELS,
  TRIAL_CRM_SEGMENTS,
  type AccountClassification,
  type MarketingChannel,
  type TrialCrmSegment,
} from '../../../../shared/marketing-analytics'
import { adminApi } from '../api'
import type { AdminLocale } from '../types'

type TabId = 'overview' | 'campaigns' | 'funnel' | 'behavior' | 'crm' | 'errors' | 'recommendations'

const STEP_LABELS_AR: Record<string, string> = {
  landing: 'صفحة الهبوط الأولى',
  video: 'مشاهدة الفيديو',
  features: 'قسم المميزات',
  pricing: 'قسم الأسعار والباقات',
  reviews: 'تقييمات العملاء',
  demo: 'فتح المتجر التجريبي',
  start_free: 'الضغط على ابدأ مجانًا',
  auth: 'شاشة تسجيل الدخول',
  store_setup: 'إعداد المتجر',
  products: 'إضافة المنتجات',
  checkout: 'شاشة الاشتراك والدفع',
}

export function AdvancedMarketingAnalytics({
  locale,
  orders,
  revenue,
}: {
  locale: AdminLocale
  orders: ReactNode
  revenue: ReactNode
}) {
  const ar = locale === 'ar'
  const tr = (a: string, e: string) => (ar ? a : e)

  const [tab, setTab] = useState<TabId>('overview')
  const [range, setRange] = useState<FunnelRange>('30d')
  const [source, setSource] = useState<string>('all')
  const [campaign, setCampaign] = useState<string>('all')
  const [device, setDevice] = useState<string>('all')
  const [internalMode, setInternalMode] = useState<'exclude' | 'only' | 'include'>('exclude')

  const [report, setReport] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null)
  const [crmSegmentFilter, setCrmSegmentFilter] = useState<TrialCrmSegment | 'all'>('all')
  const [showClassificationPanel, setShowClassificationPanel] = useState(false)
  const [savingSpend, setSavingSpend] = useState(false)
  const [spendNotice, setSpendNotice] = useState('')
  const [classNotice, setClassNotice] = useState('')

  const loadReport = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await adminApi.getMarketingAnalytics({
        range,
        source,
        campaign,
        device,
        internal: internalMode,
      })
      if (!data) throw new Error(tr('تعذر تحميل بيانات التحليلات التسويقية', 'Could not load marketing analytics'))
      setReport(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : tr('تعذر تحميل البيانات', 'Failed to load analytics'))
    } finally {
      setLoading(false)
    }
  }, [range, source, campaign, device, internalMode, ar])

  useEffect(() => {
    void loadReport()
  }, [loadReport])

  const num = useMemo(() => new Intl.NumberFormat(ar ? 'ar-EG' : 'en-GB', { maximumFractionDigits: 2 }), [ar])
  const fmt = (v: number | null | undefined, suffix = '') =>
    v === null || v === undefined ? tr('غير متاح', 'N/A') : `${num.format(v)}${suffix}`

  const selectedCampaign = useMemo(() => {
    if (!report?.campaigns?.length) return null
    return report.campaigns.find((c: any) => c.id === selectedCampaignId) || report.campaigns[0]
  }, [report, selectedCampaignId])

  async function handleSaveCampaign(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (savingSpend) return
    const fd = new FormData(e.currentTarget)
    setSavingSpend(true)
    setSpendNotice('')
    try {
      await adminApi.saveCampaignAnalytics({
        source: String(fd.get('source') || '').trim(),
        campaign: String(fd.get('campaign') || '').trim(),
        day: String(fd.get('day') || '').trim(),
        spend_piasters: Math.round((Number(fd.get('spend')) || 0) * 100),
        impressions: fd.get('impressions') ? Number(fd.get('impressions')) : null,
        clicks: fd.get('clicks') ? Number(fd.get('clicks')) : null,
        meta_leads: fd.get('meta_leads') ? Number(fd.get('meta_leads')) : null,
        notes: String(fd.get('notes') || '').trim(),
      })
      setSpendNotice(tr('تم حفظ مصاريف ونتائج الحملة بنجاح.', 'Campaign spend & Meta metrics saved.'))
      e.currentTarget.reset()
      await loadReport()
    } catch (err) {
      setSpendNotice(err instanceof Error ? err.message : tr('تعذر حفظ البيانات', 'Could not save data'))
    } finally {
      setSavingSpend(false)
    }
  }

  async function handleClassify(userId: string, classification: AccountClassification) {
    setClassNotice('')
    try {
      await adminApi.classifyMarketingAccount({ user_id: userId, classification })
      setClassNotice(tr('تم تحديث تصنيف الحساب وإعادة احتساب الإحصائيات.', 'Account classification updated.'))
      await loadReport()
    } catch (err) {
      setClassNotice(err instanceof Error ? err.message : tr('تعذر تحديث التصنيف', 'Failed to update classification'))
    }
  }

  const tabs: Array<{ id: TabId; label: string; icon: typeof BarChart3; badge?: number }> = [
    { id: 'overview', label: tr('نظرة عامة', 'Overview'), icon: BarChart3 },
    { id: 'campaigns', label: tr('الحملات الإعلانية', 'Campaigns'), icon: Megaphone, badge: report?.campaigns?.length || 0 },
    { id: 'funnel', label: tr('رحلة العميل', 'Conversion Funnel'), icon: GitBranch },
    { id: 'behavior', label: tr('سلوك الزوار', 'Visitor Behavior'), icon: Activity },
    { id: 'crm', label: tr('متابعة العملاء', 'Trial CRM'), icon: Users, badge: report?.trial_crm?.items?.length || 0 },
    { id: 'errors', label: tr('الأخطاء التقنية', 'Technical Errors'), icon: AlertOctagon, badge: report?.tech_errors?.total_errors || 0 },
    { id: 'recommendations', label: tr('التوصيات', 'Recommendations'), icon: Lightbulb, badge: report?.insights?.length || 0 },
  ]

  const cardCls = 'rounded-2xl border border-[#dfe7ed] bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-[#0D1D33]'

  return (
    <section
      dir={ar ? 'rtl' : 'ltr'}
      aria-label={tr('تحليلات متجري التسويقية المتقدمة', 'Matjari Advanced Marketing Analytics')}
      className="space-y-5"
    >
      {/* Header & Global Filters */}
      <header className="rounded-3xl border border-[#dfe7ed] bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#081525] text-[#08bde1]">
              <TrendingUp size={24} />
            </span>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0088c2] dark:text-[#08bde1]">
                {tr('متجري · التحليلات التسويقية المتقدمة', 'DAIDAR MATGARY · ADVANCED MARKETING ANALYTICS')}
              </p>
              <h1 className="mt-0.5 text-xl font-black text-[#081525] dark:text-white sm:text-2xl">
                {tr('تشخيص الحملات ورحلة تحوّل العملاء', 'Campaign Diagnostics & Conversion Funnel')}
              </h1>
              <p className="mt-1 max-w-2xl text-xs leading-6 text-slate-500 dark:text-slate-400">
                {tr(
                  'بيانات فعلية من الخادم والمتصفح — استبعاد تلقائي لحسابات الفريق والاختبار، تتبع المصادر، تحليل سلوك الزائر، وكشف أكبر نقطة تسرب قبل إنفاق المزيد على الإعلانات.',
                  'Server-verified milestones & real engagement data — internal accounts excluded by default, attribution, behavior, errors, and actionable recommendations.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowClassificationPanel((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfe7ed] bg-[#f6f8fa] px-3 py-2 text-xs font-bold text-[#081525] hover:border-[#08bde1] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <UserCheck size={14} className="text-[#0088c2]" />
              {tr('تصنيف الحسابات الداخلية', 'Classify Internal Accounts')}
            </button>
            <button
              type="button"
              onClick={() => void loadReport()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#081525] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#11263c] disabled:opacity-50 dark:bg-[#08bde1] dark:text-[#081525]"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              {tr('تحديث', 'Refresh')}
            </button>
          </div>
        </div>

        {/* Filters Row */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-500">
            <Filter size={13} />
            {tr('الفلاتر:', 'Filters:')}
          </span>

          {/* Date Range */}
          <div className="flex flex-wrap gap-1" role="group" aria-label={tr('الفترة الزمنية', 'Date Range')}>
            {FUNNEL_RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                  range === r
                    ? 'border-[#0088c2] bg-[#0088c2] text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-[#08bde1] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {funnelRangeLabel(r, ar)}
              </button>
            ))}
          </div>

          {/* Source Filter */}
          <select
            aria-label={tr('المصدر', 'Source')}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="all">{tr('كل المصادر', 'All Sources')}</option>
            {(Object.keys(MARKETING_CHANNELS) as MarketingChannel[]).map((ch) => (
              <option key={ch} value={ch}>
                {ar ? MARKETING_CHANNELS[ch].labelAr : MARKETING_CHANNELS[ch].labelEn}
              </option>
            ))}
          </select>

          {/* Campaign Filter */}
          <select
            aria-label={tr('الحملة', 'Campaign')}
            value={campaign}
            onChange={(e) => setCampaign(e.target.value)}
            className="max-w-[180px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="all">{tr('كل الحملات', 'All Campaigns')}</option>
            {(report?.filters_available?.campaigns || []).map((c: string) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          {/* Device Filter */}
          <select
            aria-label={tr('الجهاز', 'Device')}
            value={device}
            onChange={(e) => setDevice(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="all">{tr('كل الأجهزة', 'All Devices')}</option>
            <option value="mobile">{tr('موبايل', 'Mobile')}</option>
            <option value="desktop">{tr('كمبيوتر', 'Desktop')}</option>
            <option value="tablet">{tr('تابلت', 'Tablet')}</option>
          </select>

          {/* Internal Mode */}
          <select
            aria-label={tr('الحسابات الداخلية', 'Internal Accounts')}
            value={internalMode}
            onChange={(e) => setInternalMode(e.target.value as 'exclude' | 'only' | 'include')}
            className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-extrabold text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200"
          >
            <option value="exclude">{tr('عملاء حقيقيون فقط (استبعاد الداخلي)', 'Real customers only (exclude internal)')}</option>
            <option value="only">{tr('الإحصائيات الداخلية والاختبار فقط', 'Internal & test only')}</option>
            <option value="include">{tr('الكل (مع الداخلي)', 'All (including internal)')}</option>
          </select>
        </div>

        {/* Internal Accounts Quick Classification Drawer */}
        {showClassificationPanel && report?.classifications && (
          <div className="mt-4 rounded-2xl border border-sky-200 bg-[#edf8fc]/60 p-4 dark:border-sky-900 dark:bg-slate-900/70">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-black text-[#081525] dark:text-white">
                  {tr('إدارة تصنيف الحسابات (استبعاد الفريق والمطورين والتجارب)', 'Account Classification (Exclude Staff, Devs & Test)')}
                </h2>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {tr(
                    `عميل حقيقي: ${report.internal_summary.account_counts.real_customer} · موظف: ${report.internal_summary.account_counts.employee} · مطور: ${report.internal_summary.account_counts.developer} · تجريبي: ${report.internal_summary.account_counts.test_account} — جميع البيانات التاريخية محفوظة ولا تُحذف.`,
                    `Real: ${report.internal_summary.account_counts.real_customer} · Staff: ${report.internal_summary.account_counts.employee} · Dev: ${report.internal_summary.account_counts.developer} · Test: ${report.internal_summary.account_counts.test_account}`
                  )}
                </p>
              </div>
              {classNotice && <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{classNotice}</span>}
            </div>
            <div className="max-h-60 overflow-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#081525]">
              <table className="w-full text-start text-xs">
                <thead className="sticky top-0 bg-slate-50 text-slate-500 dark:bg-slate-900">
                  <tr>
                    <th className="p-2.5 text-start">{tr('المستخدم', 'User')}</th>
                    <th className="p-2.5 text-start">{tr('البريد', 'Email')}</th>
                    <th className="p-2.5 text-start">{tr('الدور', 'Role')}</th>
                    <th className="p-2.5 text-start">{tr('التصنيف التسويقي', 'Classification')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {report.classifications.map((u: any) => (
                    <tr key={u.user_id}>
                      <td className="p-2.5 font-bold">{u.name}</td>
                      <td className="p-2.5 font-mono text-[11px] text-slate-500" dir="ltr">{u.email || '—'}</td>
                      <td className="p-2.5 text-slate-500">{u.role}</td>
                      <td className="p-2.5">
                        <select
                          value={u.classification}
                          onChange={(e) => void handleClassify(u.user_id, e.target.value as AccountClassification)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
                        >
                          {ACCOUNT_CLASSIFICATIONS.map((c) => (
                            <option key={c.id} value={c.id}>{ar ? c.labelAr : c.labelEn}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </header>

      {/* 7-Tab Navigation */}
      <nav
        aria-label={tr('أقسام التحليلات التسويقية', 'Marketing Analytics Sections')}
        className="flex flex-wrap gap-1.5 rounded-2xl border border-[#dfe7ed] bg-white p-2 dark:border-slate-800 dark:bg-[#0D1D33]"
      >
        {tabs.map(({ id, label, icon: Icon, badge }) => {
          const active = tab === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-extrabold transition ${
                active
                  ? 'bg-[#081525] text-white shadow-sm dark:bg-[#08bde1] dark:text-[#081525]'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Icon size={15} />
              <span>{label}</span>
              {typeof badge === 'number' && badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                    active
                      ? 'bg-white/20 text-white dark:bg-[#081525]/20 dark:text-[#081525]'
                      : id === 'errors'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {num.format(badge)}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Error / Loading states */}
      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading && !report ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
          ))}
        </div>
      ) : report ? (
        <div className="space-y-5">
          {internalMode === 'only' && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              {tr('أنت تعرض الآن الإحصائيات الداخلية وحسابات الاختبار فقط (معزولة تمامًا عن بيانات العملاء الحقيقيين).', 'Viewing internal & test activity only.')}
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  { label: tr('زيارات الإعلان والموقع', 'Visits'), val: fmt(report.overview.visits), sub: tr('عملاء مؤهلون', 'Eligible visits') },
                  { label: tr('الحسابات الجديدة', 'New Accounts'), val: fmt(report.overview.new_accounts), sub: tr('موثق من الخادم', 'Server-verified') },
                  { label: tr('المتاجر التجريبية', 'Trial Stores'), val: fmt(report.overview.trial_stores), sub: tr('متاجر مُنشأة', 'Stores created') },
                  { label: tr('المشتركون المدفوعون', 'Paid Subscribers'), val: fmt(report.overview.paid_subscribers), sub: tr('إيصالات/دفع معتمد', 'Approved payments') },
                  { label: tr('إجمالي المصروف الإعلاني', 'Total Ad Spend'), val: fmt(report.overview.total_spend_egp, ar ? ' ج.م' : ' EGP'), sub: tr('إدخال يدوي موثق', 'Manual spend log') },
                  { label: tr('إيرادات الحملات المسجلة', 'Attributed Revenue'), val: fmt(report.overview.total_revenue_egp, ar ? ' ج.م' : ' EGP'), sub: tr('مدفوعات وتجديدات', 'Paid + renewals') },
                  { label: tr('العائد على الإنفاق (ROAS)', 'Overall ROAS'), val: fmt(report.overview.overall_roas, 'x'), sub: tr('يُحسب فقط عند توفر المصروف والإيراد', 'Computed only with verified spend & rev') },
                  { label: tr('الأحداث الداخلية المستبعدة', 'Excluded Internal Events'), val: fmt(report.internal_summary.excluded_events), sub: tr('فريق ومطورون واختبار', 'Staff, dev & test') },
                ].map((k) => (
                  <div key={k.label} className={cardCls}>
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{k.label}</p>
                    <p className="mt-2 text-2xl font-black text-[#081525] dark:text-white tabular-nums">{k.val}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{k.sub}</p>
                  </div>
                ))}
              </div>

              {/* Channel Attribution Breakdown */}
              <div className={cardCls}>
                <h2 className="text-base font-black text-[#081525] dark:text-white">
                  {tr('مصادر الزيارات والتسجيلات (أول وآخر زيارة مؤهلة للإسناد)', 'Traffic & Acquisition Channels')}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {tr('يشمل إعلانات فيسبوك وإنستجرام وجوجل وواتساب والتسويق بالعمولة والزيارات المباشرة.', 'Includes Facebook Ads, Instagram Ads, Google Ads/Search, WhatsApp, Affiliate, Direct & Unknown.')}
                </p>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[620px] text-start text-xs">
                    <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-700">
                      <tr>
                        <th className="py-2.5 text-start">{tr('المصدر', 'Channel')}</th>
                        <th className="py-2.5 text-center">{tr('الزيارات', 'Visits')}</th>
                        <th className="py-2.5 text-center">{tr('الحسابات', 'Accounts')}</th>
                        <th className="py-2.5 text-center">{tr('المتاجر', 'Stores')}</th>
                        <th className="py-2.5 text-center">{tr('المدفوع', 'Paid')}</th>
                        <th className="py-2.5 text-end">{tr('الإيرادات', 'Revenue')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {report.overview.channels.map((ch: any) => (
                        <tr key={ch.channel}>
                          <td className="py-2.5 font-bold">
                            <span className="inline-flex items-center gap-2">
                              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: ch.color }} />
                              {ar ? ch.label_ar : ch.label_en}
                            </span>
                          </td>
                          <td className="py-2.5 text-center font-bold tabular-nums">{num.format(ch.visits)}</td>
                          <td className="py-2.5 text-center tabular-nums">{num.format(ch.accounts)}</td>
                          <td className="py-2.5 text-center tabular-nums">{num.format(ch.stores)}</td>
                          <td className="py-2.5 text-center font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">{num.format(ch.paid)}</td>
                          <td className="py-2.5 text-end font-bold tabular-nums">{fmt(ch.revenue_egp, ar ? ' ج.م' : ' EGP')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Existing Approved Revenue & Store Orders preserved */}
              <div className="grid gap-5 lg:grid-cols-2">
                <div>{revenue}</div>
                <div>{orders}</div>
              </div>
            </div>
          )}

          {/* TAB 2: CAMPAIGNS */}
          {tab === 'campaigns' && (
            <div className="space-y-5">
              {/* Manual Spend & Meta Entry Form */}
              <div className={cardCls}>
                <h2 className="text-base font-black text-[#081525] dark:text-white">
                  {tr('إدخال مصاريف الحملة ونتائج Meta يدويًا', 'Manual Campaign Spend & Meta Results Entry')}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {tr('استخدم هذا النموذج لتسجيل المصروف اليومي ونتائج Meta عند عدم توفر الربط المباشر. لن تُحسب أي مؤشرات ROAS أو CAC دون بيانات موثقة.', 'Log daily spend and Meta metrics manually. ROAS & CAC stay N/A unless verified spend exists.')}
                </p>
                <form onSubmit={handleSaveCampaign} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <select name="source" required className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-900">
                    <option value="facebook">Facebook Ads</option>
                    <option value="instagram">Instagram Ads</option>
                    <option value="google_ads">Google Ads</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="affiliate">Affiliate</option>
                  </select>
                  <input name="campaign" required maxLength={80} placeholder={tr('اسم الحملة (utm_campaign)', 'Campaign name / ID')} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
                  <input name="day" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
                  <input name="spend" type="number" min="0" step="0.01" required placeholder={tr('المبلغ المصروف (ج.م)', 'Spend (EGP)')} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
                  <input name="impressions" type="number" min="0" placeholder={tr('الظهور في Meta (اختياري)', 'Meta Impressions (opt)')} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
                  <input name="clicks" type="number" min="0" placeholder={tr('نقرات Meta (اختياري)', 'Meta Clicks (opt)')} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
                  <input name="meta_leads" type="number" min="0" placeholder={tr('نتائج Meta المسجلة (اختياري)', 'Meta Leads (opt)')} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
                  <button type="submit" disabled={savingSpend} className="rounded-xl bg-[#0088c2] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#0073a6] disabled:opacity-50">
                    {savingSpend ? tr('جارٍ الحفظ…', 'Saving…') : tr('حفظ بيانات الحملة', 'Save Campaign Data')}
                  </button>
                </form>
                {spendNotice && <p className="mt-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">{spendNotice}</p>}
              </div>

              {/* Campaign Cards Grid */}
              {report.campaigns.length === 0 ? (
                <div className={cardCls}>
                  <p className="text-sm text-slate-500">
                    {tr('لا توجد حملات مسجلة في هذه الفترة بعد. أضف حملة عبر النموذج أعلاه أو أرسل زيارات بوسوم UTM.', 'No campaigns recorded in this window yet.')}
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-12">
                  <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
                    {report.campaigns.map((c: any) => {
                      const active = selectedCampaign?.id === c.id
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedCampaignId(c.id)}
                          className={`rounded-2xl border p-4 text-start transition ${
                            active
                              ? 'border-[#0088c2] bg-[#edf8fc]/70 ring-1 ring-[#0088c2] dark:bg-sky-950/40'
                              : 'border-[#dfe7ed] bg-white hover:border-[#08bde1] dark:border-slate-800 dark:bg-[#0D1D33]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-[#081525] px-2.5 py-0.5 text-[10px] font-extrabold text-[#08bde1]">
                              {c.channel_label_ar}
                            </span>
                            <span className="text-[11px] font-bold text-slate-500">
                              {fmt(c.spend_egp, ar ? ' ج.م' : ' EGP')}
                            </span>
                          </div>
                          <h3 className="mt-2 truncate text-sm font-black text-[#081525] dark:text-white">
                            {c.campaign === 'none' ? tr('(بدون اسم حملة)', '(No campaign tag)') : c.campaign}
                          </h3>
                          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
                            <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-900">
                              <span className="block text-slate-400">{tr('زيارات', 'Visits')}</span>
                              <strong className="text-sm font-black">{num.format(c.visits)}</strong>
                            </div>
                            <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-900">
                              <span className="block text-slate-400">{tr('متاجر', 'Trials')}</span>
                              <strong className="text-sm font-black">{num.format(c.trial_stores)}</strong>
                            </div>
                            <div className="rounded-lg bg-emerald-50 p-2 dark:bg-emerald-950/30">
                              <span className="block text-emerald-700 dark:text-emerald-300">{tr('مدفوع', 'Paid')}</span>
                              <strong className="text-sm font-black text-emerald-800 dark:text-emerald-200">{num.format(c.paid_subscribers)}</strong>
                            </div>
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  {/* Selected Campaign Deep Dive */}
                  {selectedCampaign && (
                    <div className={`${cardCls} lg:col-span-5 space-y-4`}>
                      <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
                        <span className="text-[11px] font-extrabold text-[#0088c2]">{selectedCampaign.channel_label_ar}</span>
                        <h3 className="text-lg font-black text-[#081525] dark:text-white">
                          {selectedCampaign.campaign === 'none' ? tr('حملة عامة', 'General') : selectedCampaign.campaign}
                        </h3>
                      </div>
                      <dl className="grid grid-cols-2 gap-3 text-xs">
                        {[
                          [tr('المبلغ المصروف', 'Spend'), fmt(selectedCampaign.spend_egp, ar ? ' ج.م' : ' EGP')],
                          [tr('عدد الزيارات', 'Visits'), num.format(selectedCampaign.visits)],
                          [tr('الحسابات الجديدة', 'New Accounts'), num.format(selectedCampaign.new_accounts)],
                          [tr('المتاجر التجريبية', 'Trial Stores'), num.format(selectedCampaign.trial_stores)],
                          [tr('المشتركون الفعليون', 'Paid Subscribers'), num.format(selectedCampaign.paid_subscribers)],
                          [tr('الإيرادات', 'Revenue'), fmt(selectedCampaign.revenue_egp, ar ? ' ج.م' : ' EGP')],
                          [tr('تكلفة الزيارة', 'Cost / Visit'), fmt(selectedCampaign.cost_per_visit, ar ? ' ج.م' : ' EGP')],
                          [tr('تكلفة متجر تجريبي', 'Cost / Trial Store'), fmt(selectedCampaign.cost_per_trial, ar ? ' ج.م' : ' EGP')],
                          [tr('تكلفة مشترك مدفوع (CAC)', 'Cost / Paid (CAC)'), fmt(selectedCampaign.cost_per_paid, ar ? ' ج.م' : ' EGP')],
                          [tr('معدل التحويل للمدفوع', 'Paid Conversion Rate'), fmt(selectedCampaign.conversion_rate_pct, '%')],
                          [tr('العائد الإعلاني (ROAS)', 'ROAS'), fmt(selectedCampaign.roas, 'x')],
                          [tr('نقرات / ظهور Meta', 'Meta Clicks / Impr.'), selectedCampaign.meta_clicks != null ? `${num.format(selectedCampaign.meta_clicks)} / ${num.format(selectedCampaign.meta_impressions || 0)}` : tr('غير مسجل', 'Not entered')],
                        ].map(([k, v]) => (
                          <div key={k} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/60">
                            <dt className="text-[11px] text-slate-500">{k}</dt>
                            <dd className="mt-1 text-sm font-black text-[#081525] dark:text-white tabular-nums">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: 14-STAGE CONVERSION FUNNEL */}
          {tab === 'funnel' && (
            <div className={cardCls}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-black text-[#081525] dark:text-white">
                    {tr('رحلة العميل الكاملة (14 مرحلة من الإعلان حتى تجديد الاشتراك)', '14-Stage Conversion Funnel')}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {tr(
                      'تُميَّز أكبر نقطة تسرب تلقائيًا باللون الأحمر. المراحل الاختيارية (الأسعار والديمو) لا تشوّه نسب المراحل التالية، ومراحل إنشاء المتجر والدفع موثقة من الخادم.',
                      'Biggest drop-off is automatically highlighted in red. Optional stages do not distort downstream ratios.'
                    )}
                  </p>
                </div>
                {report.funnel.biggestDropoffStageId && (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-rose-100 px-3 py-1.5 text-xs font-black text-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
                    <AlertTriangle size={14} />
                    {tr(`أكبر تسرب: ${report.funnel.biggestDropoffPct}%`, `Biggest Drop-off: ${report.funnel.biggestDropoffPct}%`)}
                  </span>
                )}
              </div>

              <div className="mt-5 space-y-2.5">
                {(() => {
                  const maxVal = Math.max(1, ...report.funnel.stages.map((s: any) => s.count))
                  return report.funnel.stages.map((st: any) => {
                    const widthPct = Math.max(st.count > 0 ? 4 : 0, Math.round((st.count / maxVal) * 100))
                    const isRed = Boolean(st.is_biggest_dropoff)
                    return (
                      <div
                        key={st.id}
                        className={`rounded-xl border p-3.5 transition ${
                          isRed
                            ? 'border-rose-500 bg-rose-50/90 dark:border-rose-600 dark:bg-rose-950/40'
                            : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/40'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`text-xs sm:text-sm font-black ${isRed ? 'text-rose-800 dark:text-rose-200' : 'text-[#081525] dark:text-white'}`}>
                              {ar ? st.labelAr : st.labelEn}
                            </span>
                            <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                              st.authoritative === 'server'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                            }`}>
                              {st.authoritative === 'server' ? tr('خادم موثق', 'Server') : tr('واجهة', 'Client')}
                            </span>
                            {st.optional && (
                              <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {tr('مرحلة اختيارية', 'Optional')}
                              </span>
                            )}
                            {isRed && (
                              <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-black text-white">
                                {tr('أكبر نقطة تسرب', 'BIGGEST DROP-OFF')}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                            <strong className="text-base font-black text-[#081525] dark:text-white">{num.format(st.count)}</strong>
                            {st.conversion_from_prev_pct !== null && (
                              <span className="font-bold text-emerald-700 dark:text-emerald-300">
                                {tr('تحويل:', 'Conv:')} {st.conversion_from_prev_pct}%
                              </span>
                            )}
                            {st.dropoff_from_prev_pct !== null && (
                              <span className={`font-extrabold ${isRed ? 'text-rose-700 dark:text-rose-300' : 'text-slate-500'}`}>
                                {tr('تسرب:', 'Drop:')} {st.dropoff_from_prev_pct}% ({num.format(st.dropoff_count || 0)})
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isRed ? 'bg-rose-600' : st.optional ? 'bg-sky-400' : 'bg-gradient-to-l from-[#08bde1] to-[#0088c2]'
                            }`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })
                })()}
              </div>
            </div>
          )}

          {/* TAB 4: VISITOR BEHAVIOR */}
          {tab === 'behavior' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  [tr('الجلسات المقاسة', 'Measured Sessions'), num.format(report.behavior.total_sessions)],
                  [tr('متوسط التفاعل الفعلي', 'Avg Active Time'), fmt(report.behavior.avg_active_seconds, ar ? ' ث' : 's')],
                  [tr('متوسط الصفحات المشاهدة', 'Avg Pages Viewed'), fmt(report.behavior.avg_pages_viewed)],
                  [tr('متوسط نسبة التمرير', 'Avg Max Scroll'), fmt(report.behavior.avg_scroll_pct, '%')],
                ].map(([label, val]) => (
                  <div key={label} className={cardCls}>
                    <p className="text-xs font-bold text-slate-500">{label}</p>
                    <p className="mt-2 text-2xl font-black text-[#081525] dark:text-white tabular-nums">{val}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                {/* 6 Duration Buckets Bar Chart */}
                <div className={cardCls}>
                  <h2 className="flex items-center gap-2 text-sm font-black text-[#081525] dark:text-white">
                    <Clock3 size={16} className="text-[#0088c2]" />
                    {tr('توزيع مدة التفاعل الفعلي (6 شرائح)', 'Active Engagement Duration Buckets')}
                  </h2>
                  <div className="mt-4 space-y-3">
                    {(() => {
                      const maxB = Math.max(1, ...report.behavior.duration_buckets.map((b: any) => b.count))
                      return report.behavior.duration_buckets.map((b: any) => (
                        <div key={b.id}>
                          <div className="mb-1 flex justify-between text-xs font-bold">
                            <span>{ar ? b.label_ar : b.label_en}</span>
                            <span className="tabular-nums">
                              {num.format(b.count)} {b.pct !== null ? `(${b.pct}%)` : ''}
                            </span>
                          </div>
                          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className={`h-full rounded-full ${
                                b.id === 'lt_5s' || b.id === '5_15s' ? 'bg-rose-500' : 'bg-[#0088c2]'
                              }`}
                              style={{ width: `${b.count > 0 ? Math.max(4, Math.round((b.count / maxB) * 100)) : 0}%` }}
                            />
                          </div>
                        </div>
                      ))
                    })()}
                  </div>
                </div>

                {/* Section Interactions & Last Step Before Exit */}
                <div className="space-y-5">
                  <div className={cardCls}>
                    <h2 className="text-sm font-black text-[#081525] dark:text-white">
                      {tr('تفاعل الزوار مع أقسام الصفحة', 'Page Section Engagement')}
                    </h2>
                    <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                      {[
                        [tr('شاهد الفيديو', 'Watched Video'), report.behavior.interactions.watched_video],
                        [tr('شاهد الأسعار', 'Viewed Pricing'), report.behavior.interactions.viewed_pricing],
                        [tr('شاهد المميزات', 'Viewed Features'), report.behavior.interactions.viewed_features],
                        [tr('شاهد التقييمات', 'Viewed Reviews'), report.behavior.interactions.viewed_reviews],
                        [tr('فتح المتجر التجريبي', 'Opened Demo'), report.behavior.interactions.opened_demo],
                        [tr('ضغط ابدأ مجانًا', 'Clicked Start Free'), report.behavior.interactions.clicked_start_free],
                      ].map(([label, count]) => (
                        <div key={String(label)} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                          <span className="font-bold text-slate-600 dark:text-slate-300">{label}</span>
                          <strong className="text-base font-black text-[#0088c2] tabular-nums">{num.format(Number(count))}</strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={cardCls}>
                    <h2 className="text-sm font-black text-[#081525] dark:text-white">
                      {tr('آخر خطوة قبل المغادرة', 'Last Step Before Exit')}
                    </h2>
                    {report.behavior.last_steps.length === 0 ? (
                      <p className="mt-2 text-xs text-slate-500">{tr('لا توجد جلسات سلوك مسجلة بعد.', 'No behavior sessions recorded yet.')}</p>
                    ) : (
                      <ul className="mt-3 space-y-2 text-xs">
                        {report.behavior.last_steps.map((s: any) => (
                          <li key={s.step} className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
                            <span className="font-bold">{ar ? (STEP_LABELS_AR[s.step] || s.step) : s.step}</span>
                            <span className="font-black tabular-nums">{num.format(s.count)} ({s.pct ?? 0}%)</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: FREE-TRIAL CRM */}
          {tab === 'crm' && (
            <div className="space-y-4">
              {/* 7 Segment Pills */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCrmSegmentFilter('all')}
                  className={`rounded-xl border px-3 py-2 text-xs font-extrabold ${
                    crmSegmentFilter === 'all'
                      ? 'border-[#081525] bg-[#081525] text-white dark:border-[#08bde1] dark:bg-[#08bde1] dark:text-[#081525]'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {tr('الكل', 'All')} ({num.format(report.trial_crm.items.length)})
                </button>
                {(Object.keys(TRIAL_CRM_SEGMENTS) as TrialCrmSegment[]).map((seg) => {
                  const meta = TRIAL_CRM_SEGMENTS[seg]
                  const active = crmSegmentFilter === seg
                  return (
                    <button
                      key={seg}
                      type="button"
                      onClick={() => setCrmSegmentFilter(seg)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                        active
                          ? 'border-[#0088c2] bg-[#0088c2] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-[#08bde1] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {ar ? meta.labelAr : meta.labelEn} ({num.format(report.trial_crm.counts[seg] || 0)})
                    </button>
                  )
                })}
              </div>

              <div className={cardCls}>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-start text-xs">
                    <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-700">
                      <tr>
                        <th className="py-2.5 text-start">{tr('العميل / المتجر', 'Customer / Store')}</th>
                        <th className="py-2.5 text-start">{tr('الحالة', 'Stage')}</th>
                        <th className="py-2.5 text-start">{tr('المصدر', 'Source')}</th>
                        <th className="py-2.5 text-center">{tr('الأيام المتبقية', 'Days Left')}</th>
                        <th className="py-2.5 text-start">{tr('آخر نشاط', 'Last Activity')}</th>
                        <th className="py-2.5 text-end">{tr('تواصل سريع', 'Contact')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {report.trial_crm.items
                        .filter((item: any) => crmSegmentFilter === 'all' || item.segment === crmSegmentFilter)
                        .map((item: any) => {
                          const segMeta = TRIAL_CRM_SEGMENTS[item.segment as TrialCrmSegment]
                          const waClean = item.whatsapp ? String(item.whatsapp).replace(/[^\d]/g, '') : ''
                          return (
                            <tr key={item.id}>
                              <td className="py-3">
                                <strong className="block font-extrabold text-[#081525] dark:text-white">{item.store_name || item.name}</strong>
                                {item.store_name && <span className="text-[11px] text-slate-400">{item.name}</span>}
                              </td>
                              <td className="py-3">
                                <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                                  segMeta.tone === 'emerald'
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                    : segMeta.tone === 'rose'
                                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                      : segMeta.tone === 'amber'
                                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                        : 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                                }`}>
                                  {ar ? segMeta.labelAr : segMeta.labelEn}
                                </span>
                              </td>
                              <td className="py-3">
                                <span className="font-bold">{item.source_label_ar}</span>
                                {item.campaign && <span className="block text-[10px] text-slate-400">{item.campaign}</span>}
                              </td>
                              <td className="py-3 text-center font-black tabular-nums">
                                {item.trial_days_left === null ? '—' : item.trial_days_left <= 0 ? tr('منتهية', 'Expired') : `${item.trial_days_left} ${tr('يوم', 'd')}`}
                              </td>
                              <td className="py-3 text-slate-500">
                                {item.last_activity_at ? String(item.last_activity_at).slice(0, 16).replace('T', ' ') : '—'}
                              </td>
                              <td className="py-3 text-end">
                                <div className="inline-flex items-center gap-1.5">
                                  {waClean && (
                                    <a
                                      href={`https://wa.me/${waClean}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                                    >
                                      <MessageCircle size={12} />
                                      {tr('واتساب', 'WhatsApp')}
                                    </a>
                                  )}
                                  {item.email && (
                                    <a
                                      href={`mailto:${item.email}`}
                                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#08bde1] dark:border-slate-700 dark:text-slate-200"
                                    >
                                      <ExternalLink size={11} />
                                      {tr('إيميل', 'Email')}
                                    </a>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: TECHNICAL ERRORS */}
          {tab === 'errors' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className={cardCls}>
                  <p className="text-xs font-bold text-slate-500">{tr('إجمالي المشكلات التقنية', 'Total Technical Errors')}</p>
                  <p className="mt-2 text-2xl font-black text-rose-600 tabular-nums">{num.format(report.tech_errors.total_errors)}</p>
                </div>
                <div className={cardCls}>
                  <p className="text-xs font-bold text-slate-500">{tr('الجلسات المتأثرة', 'Affected Sessions')}</p>
                  <p className="mt-2 text-2xl font-black text-[#081525] dark:text-white tabular-nums">{num.format(report.tech_errors.affected_sessions)}</p>
                </div>
                <div className={cardCls}>
                  <p className="text-xs font-bold text-slate-500">{tr('نسبة التأثير على رحلة الزوار', 'Estimated Funnel Impact')}</p>
                  <p className="mt-2 text-2xl font-black text-amber-600 tabular-nums">{fmt(report.tech_errors.impact_rate_pct, '%')}</p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {report.tech_errors.by_type.map((e: any) => (
                  <div key={e.type} className={cardCls}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#081525] dark:text-white">{ar ? e.label_ar : e.label_en}</span>
                      <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                        e.severity === 'high' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {e.severity === 'high' ? tr('عالي التأثير', 'High') : tr('متوسط', 'Medium')}
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-black tabular-nums">{num.format(e.count)}</p>
                  </div>
                ))}
              </div>

              <div className={cardCls}>
                <h2 className="text-sm font-black text-[#081525] dark:text-white">
                  {tr('سجل الأخطاء التقنية الأخيرة (خالٍ من البيانات الحساسة)', 'Recent Scrubbed Error Log (Zero PII)')}
                </h2>
                {report.tech_errors.recent.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">{tr('لا توجد أخطاء تقنية مسجلة في هذه الفترة.', 'No technical errors recorded in this period.')}</p>
                ) : (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[560px] text-start text-xs">
                      <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-700">
                        <tr>
                          <th className="py-2 text-start">{tr('النوع', 'Type')}</th>
                          <th className="py-2 text-start">{tr('المسار', 'Route')}</th>
                          <th className="py-2 text-center">{tr('الكود / المدة', 'Status / ms')}</th>
                          <th className="py-2 text-start">{tr('الجهاز', 'Device')}</th>
                          <th className="py-2 text-end">{tr('الوقت', 'Time')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {report.tech_errors.recent.map((r: any) => (
                          <tr key={r.id}>
                            <td className="py-2 font-bold">{r.error_type}</td>
                            <td className="py-2 font-mono text-[11px]" dir="ltr">{r.route_path}</td>
                            <td className="py-2 text-center font-mono text-[11px]">
                              {r.status_code ? `HTTP ${r.status_code}` : r.load_ms ? `${r.load_ms}ms` : r.code_hint || '—'}
                            </td>
                            <td className="py-2">{r.device}</td>
                            <td className="py-2 text-end text-slate-500">{String(r.created_at || '').slice(0, 16).replace('T', ' ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 7: AUTOMATED RECOMMENDATIONS */}
          {tab === 'recommendations' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-sky-200 bg-[#edf8fc]/70 p-4 text-xs leading-6 text-[#081525] dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-100">
                <strong className="inline-flex items-center gap-1.5 font-black">
                  <ShieldCheck size={15} className="text-[#0088c2]" />
                  {tr('محرك تحليل آلي محلي يعتمد على البيانات الفعلية فقط (بدون AI API مدفوع).', 'Deterministic local rule engine powered strictly by real data (zero paid AI APIs).')}
                </strong>
                <p className="mt-1 text-slate-600 dark:text-slate-300">
                  {tr('كل توصية مرتبطة بدليل رقمي ودرجة ثقة حسب حجم العينة لتجنب قرارات متسرعة.', 'Every recommendation displays quantitative evidence and sample-size confidence.')}
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {report.insights.map((ins: any) => (
                  <article
                    key={ins.id}
                    className={`rounded-2xl border p-5 ${
                      ins.severity === 'critical'
                        ? 'border-rose-300 bg-rose-50/70 dark:border-rose-900 dark:bg-rose-950/30'
                        : ins.severity === 'warning'
                          ? 'border-amber-300 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30'
                          : ins.severity === 'positive'
                            ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30'
                            : 'border-sky-200 bg-white dark:border-slate-800 dark:bg-[#0D1D33]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-black">
                        {ins.severity === 'positive' ? <CheckCircle2 size={15} className="text-emerald-600" /> : <AlertTriangle size={15} className={ins.severity === 'critical' ? 'text-rose-600' : 'text-amber-600'} />}
                        {ar ? ins.titleAr : ins.titleEn}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        ins.confidence === 'high'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ins.confidence === 'medium'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-slate-200 text-slate-700'
                      }`}>
                        {ins.confidence === 'high'
                          ? tr('ثقة عالية', 'High confidence')
                          : ins.confidence === 'medium'
                            ? tr('ثقة متوسطة', 'Medium confidence')
                            : tr('ثقة منخفضة (عينة صغيرة)', 'Low confidence (small sample)')}
                        {' · '}n={num.format(ins.sampleSize)}
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs leading-6 text-slate-700 dark:text-slate-200">
                      <strong>{tr('الدليل:', 'Evidence:')}</strong> {ar ? ins.evidenceAr : ins.evidenceEn}
                    </p>
                    <p className="mt-2 rounded-xl bg-white/80 p-3 text-xs font-bold leading-6 text-[#081525] dark:bg-slate-900/70 dark:text-white">
                      {tr('التوصية:', 'Action:')} {ar ? ins.actionAr : ins.actionEn}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </section>
  )
}
