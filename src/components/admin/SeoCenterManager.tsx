'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Compass,
  FileSearch,
  Globe,
  History,
  KeyRound,
  Lightbulb,
  Link2,
  MapPin,
  Newspaper,
  RefreshCw,
  Search,
  ShieldCheck,
  Target,
  TrendingUp,
} from 'lucide-react'
import { DAIDAR_BRAND_ENTITY } from '@/data/brand-entity'
import { CONTENT_HUB_CLUSTERS } from '@/data/content-hub'
import { INDUSTRY_SOLUTIONS } from '@/data/industries'
import { STATIC_SEO_ARTICLES } from '@/data/static-articles'
import { LISTED_FREE_TOOLS } from '@/data/tools'

type Props = {
  onUnauthorized?: () => void
  onOpenArticles?: () => void
}

type SubTab =
  | 'overview'
  | 'keywords'
  | 'pages'
  | 'content'
  | 'audits'
  | 'local'
  | 'competitors'
  | 'recommendations'

type IntegrationCard = {
  provider: 'gsc' | 'ga4' | 'pagespeed' | 'bing' | 'clarity'
  label_ar: string
  label_en: string
  status: 'not_connected' | 'connected' | 'error' | 'disabled'
  credentials_configured: boolean
  requires_access: boolean
  account_label: string
  property_uri: string
  last_sync_at: number | null
  last_error: string
  freshness_note: string
}

type OverviewPayload = {
  integrations: IntegrationCard[]
  conversions: {
    period_days: number
    provider: 'first_party'
    totals: {
      all_events: number
      confirmed_server_events: number
      organic_events: number
      egypt_events: number
    }
    by_event: Array<{ event_name: string; event_source: string; total: number }>
    by_source: Array<{ source_type: string; country: string; total: number }>
    top_paths: Array<{ path: string; total: number }>
  }
  inventory: {
    seo_pages: number
    seo_keywords: number
    seo_clusters: number
    mapped_public_owners: number
    open_audit_issues: number
    pending_recommendations: number
    articles_total: number
    articles_published: number
    articles_draft: number
  }
  latest_snapshots: Array<{
    provider: string
    metric_date: string
    device: string
    path: string
    created_at: number
    metrics: Record<string, any>
  }>
  data_honesty_notice: string
}

type SeoCluster = {
  id: string
  name_ar: string
  name_en: string
  pillar_path: string
  primary_intent: string
  priority: string
}

type SeoKeyword = {
  id: string
  keyword: string
  locale: 'ar' | 'en'
  register: string
  brand_type: string
  keyword_role: string
  cluster_id: string
  search_intent: string
  target_url: string
  priority: string
  volume_source: string
}

type SeoPage = {
  id: string
  locale: 'ar' | 'en'
  path: string
  page_type: string
  title: string
  description: string
  canonical_url: string
  robots: string
  h1: string
  schema_type: string
  status: string
  revision: number
  updated_at: number
}

type SeoRevision = {
  id: string
  entity_id: string
  revision_number: number
  change_note: string
  actor_name: string
  created_at: number
}

type SeoAuditRun = {
  id: string
  source: string
  status: string
  summary_json: string
  created_at: number
}

type SeoAuditIssue = {
  id: string
  severity: string
  category: string
  path: string
  summary: string
  status: string
}

type SeoRedirect = {
  id: string
  from_path: string
  to_path: string
  status_code: number
  note: string
  active: number
}

type SeoRecommendation = {
  id: string
  path: string
  source: string
  priority: 'P0' | 'P1' | 'P2'
  title: string
  action_plan: string
  status: 'pending' | 'approved' | 'implemented' | 'dismissed'
  updated_at: number
}

type CompetitorObservation = {
  id: string
  observed_date: string
  locale: string
  target_daidar_path: string
  competitor_name: string
  source_url: string
  gap_summary: string
  opportunity_type: string
}

const SUB_TABS: Array<{ id: SubTab; label: string; icon: typeof Search }> = [
  { id: 'overview', label: 'النظرة العامة والتكاملات', icon: TrendingUp },
  { id: 'keywords', label: 'الكلمات المفتاحية', icon: KeyRound },
  { id: 'pages', label: 'الصفحات ومعاينة SERP', icon: FileSearch },
  { id: 'content', label: 'سير عمل المحتوى', icon: Newspaper },
  { id: 'audits', label: 'الفحص التقني وPSI', icon: Activity },
  { id: 'local', label: 'SEO المحلي (مصر/دمياط)', icon: MapPin },
  { id: 'competitors', label: 'المنافسون والفجوات', icon: Target },
  { id: 'recommendations', label: 'التوصيات بالأدلة', icon: Lightbulb },
]

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  connected: { label: 'متصل (Connected)', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  not_connected: { label: 'غير متصل (Not Connected)', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  error: { label: 'خطأ تكامل (Error)', cls: 'bg-red-50 text-red-700 border-red-200' },
  disabled: { label: 'معطّل بالخصوصية (Disabled)', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
}

async function seoApi(path: string, method = 'GET', body?: unknown) {
  const res = await fetch(`/api/admin/seo${path ? `/${path}` : ''}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  })
  const data = await res.json().catch(() => ({ error: 'تعذر الاتصال بخدمة مركز SEO' }))
  if (!res.ok) throw Object.assign(new Error(data.error || 'تعذر تنفيذ الطلب'), { status: res.status })
  return data
}

export default function SeoCenterManager({ onUnauthorized, onOpenArticles }: Props) {
  const [tab, setTab] = useState<SubTab>('overview')
  const [days, setDays] = useState(30)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [overview, setOverview] = useState<OverviewPayload | null>(null)
  const [clusters, setClusters] = useState<SeoCluster[]>([])
  const [keywords, setKeywords] = useState<SeoKeyword[]>([])
  const [pages, setPages] = useState<SeoPage[]>([])
  const [revisions, setRevisions] = useState<SeoRevision[]>([])
  const [urlMap, setUrlMap] = useState<Array<{ subPath: string; role: string; primaryIntent: string }>>([])
  const [auditRuns, setAuditRuns] = useState<SeoAuditRun[]>([])
  const [auditIssues, setAuditIssues] = useState<SeoAuditIssue[]>([])
  const [redirects, setRedirects] = useState<SeoRedirect[]>([])
  const [recommendations, setRecommendations] = useState<SeoRecommendation[]>([])
  const [competitors, setCompetitors] = useState<CompetitorObservation[]>([])

  // Filters & Form States
  const [kwSearch, setKwSearch] = useState('')
  const [kwLocale, setKwLocale] = useState<'all' | 'ar' | 'en'>('all')
  const [psiPath, setPsiPath] = useState('/ar')
  const [psiStrategy, setPsiStrategy] = useState<'mobile' | 'desktop'>('mobile')

  // Page Editor + Live SERP Preview state
  const [editingPageId, setEditingPageId] = useState<string | undefined>(undefined)
  const [editingRev, setEditingRev] = useState<number | undefined>(undefined)
  const [pageLocale, setPageLocale] = useState<'ar' | 'en'>('ar')
  const [pagePath, setPagePath] = useState('/ar/pricing')
  const [pageType, setPageType] = useState('pillar')
  const [pageTitle, setPageTitle] = useState('أسعار إنشاء متجر إلكتروني والأنظمة في مصر | دعيدر')
  const [pageDesc, setPageDesc] = useState('اطّلع على باقات متجري الرسمية بالجنيه المصري وتكلفة تطوير المواقع والأنظمة المخصصة في مصر بوضوح كامل.')
  const [pageH1, setPageH1] = useState('')
  const [pageRobots, setPageRobots] = useState('index, follow')
  const [pageNote, setPageNote] = useState('')

  const handleErr = (e: unknown) => {
    const err = e as Error & { status?: number }
    setError(err.message || 'حدث خطأ غير متوقع')
    if (err.status === 401 && onUnauthorized) onUnauthorized()
  }

  async function loadOverview(period = days) {
    const data = await seoApi(`overview?days=${period}`)
    setOverview(data)
  }

  async function loadTabData(currentTab: SubTab) {
    setError('')
    try {
      if (currentTab === 'overview' || !overview) {
        await loadOverview(days)
      }
      if (currentTab === 'keywords') {
        const data = await seoApi('keywords')
        setClusters(data.clusters || [])
        setKeywords(data.keywords || [])
      } else if (currentTab === 'pages') {
        const data = await seoApi('pages')
        setPages(data.pages || [])
        setRevisions(data.revisions || [])
        setUrlMap(data.url_map || [])
      } else if (currentTab === 'audits') {
        const [a, r] = await Promise.all([seoApi('audits'), seoApi('redirects')])
        setAuditRuns(a.runs || [])
        setAuditIssues(a.issues || [])
        setRedirects(r.redirects || [])
      } else if (currentTab === 'recommendations') {
        const data = await seoApi('recommendations')
        setRecommendations(data.recommendations || [])
      } else if (currentTab === 'competitors') {
        const data = await seoApi('competitors')
        setCompetitors(data.observations || [])
      }
    } catch (e) {
      handleErr(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadTabData(tab)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, days])

  const filteredKeywords = useMemo(() => {
    return keywords.filter((k) => {
      if (kwLocale !== 'all' && k.locale !== kwLocale) return false
      if (kwSearch.trim() && !k.keyword.toLowerCase().includes(kwSearch.trim().toLowerCase()) && !k.target_url.toLowerCase().includes(kwSearch.trim().toLowerCase())) {
        return false
      }
      return true
    })
  }, [keywords, kwLocale, kwSearch])

  async function triggerSync(action: 'sync_gsc' | 'sync_ga4' | 'sync_bing' | 'run_psi') {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const payload =
        action === 'run_psi'
          ? { action, path: psiPath, strategy: psiStrategy }
          : { action, days: 28 }
      const res = await seoApi('integrations', 'POST', payload)
      if (res.ok) {
        setNotice(res.cached ? 'تم عرض نتيجة PageSpeed المحفوظة ضمن نافذة الكاش (60 دقيقة) لحماية الحصة.' : 'تمت المزامنة وحفظ اللقطة المؤرخة بنجاح.')
      } else {
        setNotice(res.error || 'التكامل غير متصل بعد.')
      }
      await loadOverview(days)
    } catch (e) {
      handleErr(e)
    } finally {
      setBusy(false)
    }
  }

  async function saveCluster(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true); setError(''); setNotice('')
    const fd = new FormData(e.currentTarget)
    try {
      await seoApi('keywords', 'POST', {
        kind: 'cluster',
        name_ar: fd.get('name_ar'),
        name_en: fd.get('name_en'),
        pillar_path: fd.get('pillar_path'),
        primary_intent: fd.get('primary_intent'),
        priority: fd.get('priority'),
      })
      e.currentTarget.reset()
      setNotice('تم حفظ المجموعة الموضوعية بنجاح.')
      await loadTabData('keywords')
    } catch (err) {
      handleErr(err)
    } finally {
      setBusy(false)
    }
  }

  async function saveKeyword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true); setError(''); setNotice('')
    const fd = new FormData(e.currentTarget)
    try {
      await seoApi('keywords', 'POST', {
        keyword: fd.get('keyword'),
        locale: fd.get('locale'),
        cluster_id: fd.get('cluster_id'),
        target_url: fd.get('target_url'),
        search_intent: fd.get('search_intent'),
        brand_type: fd.get('brand_type'),
        priority: fd.get('priority'),
      })
      e.currentTarget.reset()
      setNotice('تم حفظ الكلمة المفتاحية وربطها بالمسار المعتمد.')
      await loadTabData('keywords')
    } catch (err) {
      handleErr(err)
    } finally {
      setBusy(false)
    }
  }

  async function savePageMeta(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true); setError(''); setNotice('')
    try {
      const res = await seoApi('pages', 'POST', {
        id: editingPageId,
        expected_revision: editingRev,
        locale: pageLocale,
        path: pagePath,
        page_type: pageType,
        title: pageTitle,
        description: pageDesc,
        h1: pageH1,
        robots: pageRobots,
        change_note: pageNote || 'تحديث من DAIDAR SEO Center',
      })
      setEditingPageId(res.id)
      setEditingRev(res.revision)
      setPageNote('')
      setNotice(`تم حفظ بيانات الصفحة (النسخة رقم ${res.revision}) في سجل المراجعات.`)
      await loadTabData('pages')
    } catch (err) {
      handleErr(err)
    } finally {
      setBusy(false)
    }
  }

  async function restoreRevision(pageId: string, revNumber: number) {
    setBusy(true); setError(''); setNotice('')
    try {
      const res = await seoApi('pages/restore', 'POST', { page_id: pageId, revision_number: revNumber })
      setNotice(`تم استرجاع النسخة رقم ${revNumber} بنجاح (الإصدار الحالي ${res.revision}).`)
      await loadTabData('pages')
    } catch (err) {
      handleErr(err)
    } finally {
      setBusy(false)
    }
  }

  async function saveRedirect(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true); setError(''); setNotice('')
    const fd = new FormData(e.currentTarget)
    try {
      await seoApi('redirects', 'POST', {
        from_path: fd.get('from_path'),
        to_path: fd.get('to_path'),
        status_code: Number(fd.get('status_code') || 301),
        note: fd.get('note'),
      })
      e.currentTarget.reset()
      setNotice('تم حفظ قاعدة التحويل بعد التحقق من عدم وجود حلقة مفرغة.')
      await loadTabData('audits')
    } catch (err) {
      handleErr(err)
    } finally {
      setBusy(false)
    }
  }

  async function updateIssueStatus(issueId: string, status: string) {
    setBusy(true); setError('')
    try {
      await seoApi('audits', 'POST', { issue_id: issueId, status })
      await loadTabData('audits')
    } catch (err) {
      handleErr(err)
    } finally {
      setBusy(false)
    }
  }

  async function saveCompetitorObservation(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true); setError(''); setNotice('')
    const fd = new FormData(e.currentTarget)
    try {
      await seoApi('competitors', 'POST', {
        competitor_name: fd.get('competitor_name'),
        source_url: fd.get('source_url'),
        target_daidar_path: fd.get('target_daidar_path'),
        opportunity_type: fd.get('opportunity_type'),
        gap_summary: fd.get('gap_summary'),
      })
      e.currentTarget.reset()
      setNotice('تم حفظ ملاحظة المنافس والفجوة الموثّقة.')
      await loadTabData('competitors')
    } catch (err) {
      handleErr(err)
    } finally {
      setBusy(false)
    }
  }

  async function saveRecommendation(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true); setError(''); setNotice('')
    const fd = new FormData(e.currentTarget)
    try {
      await seoApi('recommendations', 'POST', {
        title: fd.get('title'),
        path: fd.get('path'),
        priority: fd.get('priority'),
        source: fd.get('source'),
        action_plan: fd.get('action_plan'),
      })
      e.currentTarget.reset()
      setNotice('تمت إضافة التوصية بنجاح.')
      await loadTabData('recommendations')
    } catch (err) {
      handleErr(err)
    } finally {
      setBusy(false)
    }
  }

  async function reviewRecommendation(id: string, status: 'approved' | 'implemented' | 'dismissed') {
    setBusy(true); setError('')
    try {
      await seoApi('recommendations', 'POST', { id, status })
      await loadTabData('recommendations')
    } catch (err) {
      handleErr(err)
    } finally {
      setBusy(false)
    }
  }

  const inputCls = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500'
  const btnPrimary = 'inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-50'
  const btnSecondary = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50'

  if (loading && !overview) {
    return <div className="rounded-2xl border bg-white p-8 text-center text-slate-500">جارٍ تحميل DAIDAR SEO Center…</div>
  }

  return (
    <section className="space-y-6" aria-label="محركات البحث والتسويق بالمحتوى">
      {/* Honesty & Architecture Banner */}
      <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <ShieldCheck className="text-sky-700 shrink-0 mt-0.5" size={20} />
          <div className="text-sm text-slate-800">
            <strong className="font-extrabold">محركات البحث والتسويق بالمحتوى — النطاق الرسمي: https://daidarsoluations.com</strong>
            <p className="text-xs text-slate-600 mt-0.5">
              {overview?.data_honesty_notice || 'كل البيانات تعتمد على مصادر حقيقية متصلة فقط؛ لا توجد أرقام تجريبية أو وهمية.'}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="rounded-full bg-white border border-sky-200 px-2.5 py-0.5 text-sky-800">
                أدلة ثابتة مفهرسة: {STATIC_SEO_ARTICLES.length} (AR/EN)
              </span>
              <span className="rounded-full bg-white border border-sky-200 px-2.5 py-0.5 text-sky-800">
                صفحات الأنشطة التجارية: {INDUSTRY_SOLUTIONS.length}
              </span>
              <span className="rounded-full bg-white border border-sky-200 px-2.5 py-0.5 text-sky-800">
                أدوات مجانية: {LISTED_FREE_TOOLS.length}
              </span>
              <a
                href="/ar/hub/admin/analytics"
                className="rounded-full bg-sky-600 px-2.5 py-0.5 text-white hover:bg-sky-700 transition-colors"
              >
                فتح تحليلات متجري والتحويلات ↗
              </a>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="فترة التحويلات"
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            <option value={7}>آخر 7 أيام</option>
            <option value={30}>آخر 30 يومًا</option>
            <option value={90}>آخر 90 يومًا</option>
            <option value={365}>آخر 365 يومًا</option>
          </select>
          <button type="button" className={btnSecondary} disabled={busy} onClick={() => void loadTabData(tab)}>
            <RefreshCw size={14} className={busy ? 'animate-spin' : ''} /> تحديث
          </button>
        </div>
      </div>

      {/* Sub-Tabs Navigation */}
      <nav aria-label="أقسام مركز SEO" className="flex flex-wrap gap-2">
        {SUB_TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => { setTab(id); setError(''); setNotice('') }}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
              tab === id
                ? 'border-sky-600 bg-sky-600 text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50/40'
            }`}
          >
            <Icon size={15} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">{notice}</p>}

      {/* TAB 1: OVERVIEW & INTEGRATIONS (SEO-061 / Task 149) */}
      {tab === 'overview' && overview && (
        <div className="space-y-6">
          {/* First-Party Conversions & Inventory KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border bg-white p-4">
              <div className="text-xs font-bold text-slate-500">تحويلات الطرف الأول ({overview.conversions.period_days} يومًا)</div>
              <div className="text-3xl font-black text-sky-700 mt-2">{overview.conversions.totals.all_events.toLocaleString('ar-EG')}</div>
              <div className="text-xs text-slate-500 mt-1">
                منها {overview.conversions.totals.confirmed_server_events.toLocaleString('ar-EG')} مؤكد على الخادم
              </div>
            </div>
            <div className="rounded-2xl border bg-white p-4">
              <div className="text-xs font-bold text-slate-500">إشارات مصر والبحث العضوي</div>
              <div className="text-3xl font-black text-emerald-700 mt-2">{overview.conversions.totals.egypt_events.toLocaleString('ar-EG')}</div>
              <div className="text-xs text-slate-500 mt-1">
                عضوي مباشر: {overview.conversions.totals.organic_events.toLocaleString('ar-EG')} (بدون PII)
              </div>
            </div>
            <div className="rounded-2xl border bg-white p-4">
              <div className="text-xs font-bold text-slate-500">المسارات والكلمات المدارة</div>
              <div className="text-3xl font-black text-slate-900 mt-2">{overview.inventory.mapped_public_owners}</div>
              <div className="text-xs text-slate-500 mt-1">
                {overview.inventory.seo_pages} صفحة بـ D1 · {overview.inventory.seo_keywords} كلمة مفتاحية
              </div>
            </div>
            <div className="rounded-2xl border bg-white p-4">
              <div className="text-xs font-bold text-slate-500">التدقيق والتوصيات</div>
              <div className="text-3xl font-black text-amber-700 mt-2">{overview.inventory.pending_recommendations}</div>
              <div className="text-xs text-slate-500 mt-1">
                توصيات بانتظار المراجعة · {overview.inventory.open_audit_issues} ملاحظة تدقيق مفتوحة
              </div>
            </div>
          </div>

          {/* Integrations Grid */}
          <div className="rounded-2xl border bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">حالة تكاملات SEO الرسمية (Server-Only)</h2>
                <p className="text-xs text-slate-500">معزولة تمامًا عن تسجيل دخول عملاء Daidar Hub؛ الأسرار في Cloudflare Pages فقط.</p>
              </div>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {overview.integrations.map((item) => {
                const badge = STATUS_BADGE[item.status] || STATUS_BADGE.not_connected
                return (
                  <article key={item.provider} className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-sm text-slate-900">{item.label_ar}</h3>
                        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                      {item.property_uri && (
                        <p className="text-xs text-slate-600 font-mono truncate" dir="ltr">{item.property_uri}</p>
                      )}
                      <p className="text-xs text-slate-500 leading-relaxed">{item.freshness_note}</p>
                      {item.last_sync_at && (
                        <p className="text-[11px] text-emerald-700">
                          آخر مزامنة: {new Date(item.last_sync_at).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' })}
                        </p>
                      )}
                      {item.last_error && (
                        <p className="text-[11px] text-amber-800 bg-amber-50 rounded-lg p-2">{item.last_error}</p>
                      )}
                    </div>
                    <div className="pt-2 border-t flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500">
                        {item.provider === 'clarity'
                          ? 'قرار SEO-060: معطّل'
                          : item.credentials_configured
                            ? 'أسرار الخادم مهيأة'
                            : item.provider === 'pagespeed'
                              ? 'متاح عند الطلب'
                              : 'Requires Access'}
                      </span>
                      {item.provider === 'gsc' && (
                        <button type="button" className={btnSecondary} disabled={busy} onClick={() => void triggerSync('sync_gsc')}>
                          مزامنة GSC
                        </button>
                      )}
                      {item.provider === 'ga4' && (
                        <button type="button" className={btnSecondary} disabled={busy} onClick={() => void triggerSync('sync_ga4')}>
                          مزامنة GA4
                        </button>
                      )}
                      {item.provider === 'bing' && (
                        <button type="button" className={btnSecondary} disabled={busy} onClick={() => void triggerSync('sync_bing')}>
                          مزامنة Bing
                        </button>
                      )}
                      {item.provider === 'pagespeed' && (
                        <button type="button" className={btnSecondary} disabled={busy} onClick={() => void triggerSync('run_psi')}>
                          فحص سريع
                        </button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          </div>

          {/* First-Party Conversion Breakdown */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-2xl border bg-white p-5">
              <h3 className="font-bold text-sm mb-3">توزيع أحداث التحويل (First-Party)</h3>
              {!overview.conversions.by_event.length ? (
                <p className="text-xs text-slate-500">لم تُسجّل أحداث تحويل خلال الفترة المختارة بعد.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {overview.conversions.by_event.map((row) => (
                    <li key={`${row.event_name}-${row.event_source}`} className="flex items-center justify-between border-b pb-1.5">
                      <span className="font-mono">{row.event_name} <span className="text-slate-400">({row.event_source})</span></span>
                      <strong className="text-sky-700">{row.total}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="rounded-2xl border bg-white p-5">
              <h3 className="font-bold text-sm mb-3">أحدث اللقطات المؤرخة (GSC / GA4 / PSI / Bing)</h3>
              {!overview.latest_snapshots.length ? (
                <p className="text-xs text-slate-500">لا توجد لقطات مزامنة بعد. أضف أسرار الخادم أو شغّل فحص PageSpeed من تبويب الفحص التقني.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {overview.latest_snapshots.slice(0, 6).map((snap, idx) => (
                    <li key={idx} className="flex items-center justify-between border-b pb-1.5">
                      <span>
                        <strong className="uppercase">{snap.provider}</strong> · {snap.path || 'site-wide'} ({snap.device})
                      </span>
                      <span className="text-slate-500">{snap.metric_date}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: KEYWORD & CLUSTER MANAGER (SEO-062 / Task 150) */}
      {tab === 'keywords' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-5">
            <form onSubmit={saveCluster} className="rounded-2xl border bg-white p-5 space-y-3">
              <h2 className="font-extrabold text-sm">إضافة مجموعة موضوعية (Topic Cluster)</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <input name="name_ar" required placeholder="اسم المجموعة بالعربية" className={inputCls} />
                <input name="name_en" placeholder="Cluster Name (EN)" className={inputCls} dir="ltr" />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <input name="pillar_path" required placeholder="/ar/pricing" className={inputCls} dir="ltr" />
                <select name="primary_intent" className={inputCls}>
                  <option value="commercial">commercial</option>
                  <option value="transactional">transactional</option>
                  <option value="informational">informational</option>
                  <option value="local">local</option>
                  <option value="navigational">navigational</option>
                </select>
                <select name="priority" className={inputCls}>
                  <option value="P0">P0</option>
                  <option value="P1">P1</option>
                  <option value="P2">P2</option>
                </select>
              </div>
              <button type="submit" disabled={busy} className={btnPrimary}>حفظ المجموعة</button>
            </form>

            <form onSubmit={saveKeyword} className="rounded-2xl border bg-white p-5 space-y-3">
              <h2 className="font-extrabold text-sm">إضافة كلمة مفتاحية وربطها بمسار واحد</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <input name="keyword" required placeholder="مثال: انشاء متجر الكتروني في مصر" className={inputCls} />
                <input name="target_url" required placeholder="/ar/products/matjari" className={inputCls} dir="ltr" />
              </div>
              <div className="grid sm:grid-cols-4 gap-2">
                <select name="cluster_id" required className={inputCls}>
                  <option value="">اختر المجموعة…</option>
                  {clusters.map((c) => <option key={c.id} value={c.id}>{c.name_ar}</option>)}
                </select>
                <select name="locale" className={inputCls}>
                  <option value="ar">ar</option>
                  <option value="en">en</option>
                </select>
                <select name="brand_type" className={inputCls}>
                  <option value="non_branded">غير براند</option>
                  <option value="branded">براند دعيدر</option>
                </select>
                <select name="priority" className={inputCls}>
                  <option value="P0">P0</option>
                  <option value="P1">P1</option>
                  <option value="P2">P2</option>
                </select>
              </div>
              <input type="hidden" name="search_intent" value="commercial" />
              <button type="submit" disabled={busy || !clusters.length} className={btnPrimary}>حفظ الكلمة</button>
              {!clusters.length && <p className="text-[11px] text-amber-700">أنشئ مجموعة موضوعية أولًا قبل إضافة كلمات جديدة.</p>}
            </form>
          </div>

          <div className="rounded-2xl border bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-bold text-sm">بنك الكلمات المفتاحية ({filteredKeywords.length})</h3>
              <div className="flex items-center gap-2">
                <input value={kwSearch} onChange={(e) => setKwSearch(e.target.value)} placeholder="بحث في الكلمات أو المسار…" className="rounded-xl border px-3 py-1.5 text-xs" />
                <select value={kwLocale} onChange={(e) => setKwLocale(e.target.value as 'all' | 'ar' | 'en')} className="rounded-xl border px-3 py-1.5 text-xs">
                  <option value="all">كل اللغات</option>
                  <option value="ar">العربية</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>
            {!filteredKeywords.length ? (
              <p className="text-xs text-slate-500">لا توجد كلمات مسجلة في D1 بعد؛ مرجع الـ 1000+ كلمة الكامل محفوظ في مستودع الكود بـ <code>data/seo/egypt-keyword-bank.csv</code>.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right">
                  <thead className="border-b text-slate-500">
                    <tr>
                      <th className="py-2">الكلمة</th>
                      <th className="py-2">اللغة</th>
                      <th className="py-2">النوع</th>
                      <th className="py-2">المسار المستهدف</th>
                      <th className="py-2">الأولوية</th>
                      <th className="py-2">مصدر الحجم</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredKeywords.map((k) => (
                      <tr key={k.id} className="border-b last:border-0">
                        <td className="py-2 font-bold">{k.keyword}</td>
                        <td className="py-2">{k.locale}</td>
                        <td className="py-2">{k.brand_type}</td>
                        <td className="py-2 font-mono" dir="ltr">{k.target_url}</td>
                        <td className="py-2">{k.priority}</td>
                        <td className="py-2 text-slate-500">{k.volume_source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PAGE SEO MANAGER & LIVE GOOGLE SERP PREVIEW (SEO-063 / Task 151) */}
      {tab === 'pages' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-5">
            <form onSubmit={savePageMeta} className="rounded-2xl border bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-sm">محرر بيانات SEO للصفحة (مع حفظ النسخ)</h2>
                {editingPageId && (
                  <button type="button" className="text-xs text-sky-700 font-bold" onClick={() => { setEditingPageId(undefined); setEditingRev(undefined) }}>
                    + سجل جديد
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select value={pageLocale} onChange={(e) => setPageLocale(e.target.value as 'ar' | 'en')} className={inputCls}>
                  <option value="ar">ar</option>
                  <option value="en">en</option>
                </select>
                <input value={pagePath} onChange={(e) => setPagePath(e.target.value)} required placeholder="/ar/pricing" className={`${inputCls} col-span-2`} dir="ltr" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={pageType} onChange={(e) => setPageType(e.target.value)} className={inputCls}>
                  <option value="pillar">pillar</option>
                  <option value="service">service</option>
                  <option value="product">product</option>
                  <option value="industry">industry</option>
                  <option value="local">local</option>
                  <option value="comparison">comparison</option>
                  <option value="tool">tool</option>
                  <option value="article">article</option>
                </select>
                <input value={pageRobots} onChange={(e) => setPageRobots(e.target.value)} placeholder="index, follow" className={inputCls} dir="ltr" />
              </div>
              <label className="block text-xs font-bold text-slate-700">
                Meta Title ({pageTitle.length} حرفًا — الموصى به 50–60)
                <input value={pageTitle} onChange={(e) => setPageTitle(e.target.value)} required className={`${inputCls} mt-1`} />
              </label>
              <label className="block text-xs font-bold text-slate-700">
                Meta Description ({pageDesc.length} حرفًا — الموصى به 120–160)
                <textarea value={pageDesc} onChange={(e) => setPageDesc(e.target.value)} required rows={3} className={`${inputCls} mt-1`} />
              </label>
              <input value={pageH1} onChange={(e) => setPageH1(e.target.value)} placeholder="عنوان H1 اختياري" className={inputCls} />
              <input value={pageNote} onChange={(e) => setPageNote(e.target.value)} placeholder="ملاحظة التعديل لسجل النسخ" className={inputCls} />
              <button type="submit" disabled={busy} className={btnPrimary}>حفظ بيانات الصفحة</button>
            </form>

            {/* Live Google SERP Preview */}
            <div className="rounded-2xl border bg-white p-5 space-y-4">
              <h3 className="font-extrabold text-sm flex items-center gap-2"><Globe size={16} /> معاينة نتيجة البحث في Google (SERP Preview)</h3>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5" dir={pageLocale === 'ar' ? 'rtl' : 'ltr'}>
                <div className="text-xs text-slate-600 font-mono truncate" dir="ltr">
                  https://daidarsoluations.com{pagePath.startsWith('/') ? pagePath : `/${pagePath}`}
                </div>
                <div className="text-lg font-bold text-[#1a0dab] leading-snug line-clamp-2">
                  {pageTitle || 'عنوان الصفحة'}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed line-clamp-3">
                  {pageDesc || 'الوصف التعريفي للصفحة كما سيظهر في نتائج البحث.'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className={`rounded-xl border p-3 ${pageTitle.length > 65 || pageTitle.length < 25 ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
                  طول العنوان: <strong>{pageTitle.length}</strong> حرفًا
                </div>
                <div className={`rounded-xl border p-3 ${pageDesc.length > 165 || pageDesc.length < 80 ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
                  طول الوصف: <strong>{pageDesc.length}</strong> حرفًا
                </div>
              </div>
              <div className="border-t pt-3">
                <h4 className="text-xs font-bold text-slate-600 mb-2">استيراد سريع من خريطة المسارات العامة ({urlMap.length})</h4>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {urlMap.map((u) => (
                    <button
                      key={u.subPath || 'root'}
                      type="button"
                      onClick={() => {
                        setEditingPageId(undefined)
                        setEditingRev(undefined)
                        setPagePath(`/${pageLocale}${u.subPath}`)
                      }}
                      className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-mono hover:border-sky-400"
                      dir="ltr"
                    >
                      /{pageLocale}{u.subPath}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Saved SEO Pages + Revisions Restore */}
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="rounded-2xl border bg-white p-5 space-y-3">
              <h3 className="font-bold text-sm">الصفحات المحفوظة في D1 ({pages.length})</h3>
              {!pages.length ? (
                <p className="text-xs text-slate-500">لا توجد تخصيصات محفوظة في D1 بعد؛ استخدم المحرر أعلاه لحفظ أي صفحة.</p>
              ) : (
                <div className="space-y-2">
                  {pages.map((p) => (
                    <div key={p.id} className="rounded-xl border p-3 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-mono font-bold text-slate-900 truncate" dir="ltr">{p.path} ({p.locale}) · rev {p.revision}</div>
                        <div className="text-slate-600 truncate">{p.title}</div>
                      </div>
                      <button
                        type="button"
                        className={btnSecondary}
                        onClick={() => {
                          setEditingPageId(p.id)
                          setEditingRev(p.revision)
                          setPageLocale(p.locale)
                          setPagePath(p.path)
                          setPageType(p.page_type)
                          setPageTitle(p.title)
                          setPageDesc(p.description)
                          setPageH1(p.h1)
                          setPageRobots(p.robots)
                        }}
                      >
                        تعديل
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border bg-white p-5 space-y-3">
              <h3 className="font-bold text-sm flex items-center gap-2"><History size={15} /> سجل النسخ القابل للاسترجاع ({revisions.length})</h3>
              {!revisions.length ? (
                <p className="text-xs text-slate-500">كل تعديل على صفحة يُنشئ نسخة مؤرشفة يمكن استرجاعها بضغطة واحدة.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {revisions.map((r) => (
                    <div key={r.id} className="rounded-xl border p-2.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <strong>نسخة #{r.revision_number}</strong> · {r.change_note}
                        <div className="text-[11px] text-slate-500">{r.actor_name} · {new Date(r.created_at).toLocaleString('ar-EG')}</div>
                      </div>
                      <button type="button" disabled={busy} className={btnSecondary} onClick={() => void restoreRevision(r.entity_id, r.revision_number)}>
                        استرجاع
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CONTENT WORKFLOW & EDITORIAL HUB (SEO-064 / Task 152) */}
      {tab === 'content' && (
        <div className="space-y-5">
          <div className="rounded-2xl border bg-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-extrabold text-base">سير عمل مركز المعرفة والمقالات</h2>
              <p className="text-xs text-slate-600 mt-1">
                المقالات المنشورة في D1: <strong>{overview?.inventory.articles_published ?? 0}</strong> · المسودات: <strong>{overview?.inventory.articles_draft ?? 0}</strong> · خطة 100 مقال موثقة في <code>docs/SEO_027_EDITORIAL_PLAN_100_ARTICLES.md</code>.
              </p>
            </div>
            {onOpenArticles && (
              <button type="button" className={btnPrimary} onClick={onOpenArticles}>
                <Newspaper size={15} /> فتح إدارة المقالات
              </button>
            )}
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {CONTENT_HUB_CLUSTERS.map((cluster) => (
              <article key={cluster.slug} className="rounded-2xl border bg-white p-5 space-y-2">
                <span className="inline-block rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700">Content Cluster</span>
                <h3 className="font-extrabold text-sm text-slate-900">{cluster.nameAr}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{cluster.introAr}</p>
                <a href={`/ar/articles/${cluster.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 hover:underline" dir="ltr">
                  /ar/articles/{cluster.slug}
                </a>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: TECHNICAL AUDIT, PAGESPEED & REDIRECTS (SEO-065 / Task 153) */}
      {tab === 'audits' && (
        <div className="space-y-6">
          {/* On-demand PageSpeed runner */}
          <div className="rounded-2xl border bg-white p-5 space-y-3">
            <h2 className="font-extrabold text-sm">تشغيل فحص PageSpeed Insights (Lab vs Field CrUX)</h2>
            <p className="text-xs text-slate-500">محمي بكاش 60 دقيقة لمنع استهلاك الحصة، ولا يقبل أي مسار خاص. غياب CrUX لا يُحسب كصفر أو نجاح.</p>
            <div className="flex flex-wrap gap-3">
              <input value={psiPath} onChange={(e) => setPsiPath(e.target.value)} className={`${inputCls} max-w-xs`} dir="ltr" placeholder="/ar/pricing" />
              <select value={psiStrategy} onChange={(e) => setPsiStrategy(e.target.value as 'mobile' | 'desktop')} className={`${inputCls} max-w-[160px]`}>
                <option value="mobile">Mobile</option>
                <option value="desktop">Desktop</option>
              </select>
              <button type="button" disabled={busy} className={btnPrimary} onClick={() => void triggerSync('run_psi')}>
                <Activity size={15} /> تشغيل فحص PSI
              </button>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            {/* Redirects Manager */}
            <form onSubmit={saveRedirect} className="rounded-2xl border bg-white p-5 space-y-3">
              <h3 className="font-bold text-sm flex items-center gap-2"><Link2 size={15} /> إدارة التحويلات (Redirects مع منع الحلقات)</h3>
              <div className="grid sm:grid-cols-2 gap-2">
                <input name="from_path" required placeholder="/old-path" className={inputCls} dir="ltr" />
                <input name="to_path" required placeholder="/ar/pricing" className={inputCls} dir="ltr" />
              </div>
              <div className="grid sm:grid-cols-3 gap-2">
                <select name="status_code" className={inputCls}>
                  <option value={301}>301 Permanent</option>
                  <option value={302}>302 Temporary</option>
                  <option value={410}>410 Gone</option>
                </select>
                <input name="note" placeholder="سبب التحويل" className={`${inputCls} sm:col-span-2`} />
              </div>
              <button type="submit" disabled={busy} className={btnPrimary}>حفظ التحويل</button>
              {redirects.length > 0 && (
                <ul className="pt-2 border-t space-y-1.5 text-xs">
                  {redirects.map((r) => (
                    <li key={r.id} className="font-mono flex justify-between" dir="ltr">
                      <span>{r.from_path} → {r.to_path}</span>
                      <span className="text-slate-500">{r.status_code}</span>
                    </li>
                  ))}
                </ul>
              )}
            </form>

            {/* Technical Audit Issues */}
            <div className="rounded-2xl border bg-white p-5 space-y-3">
              <h3 className="font-bold text-sm flex items-center gap-2"><AlertTriangle size={15} /> سجل الفحوصات التقنية ({auditRuns.length}) والمشكلات ({auditIssues.length})</h3>
              {!auditIssues.length ? (
                <p className="text-xs text-slate-500">لا توجد مشكلات تدقيق مفتوحة في D1. شغّل بوابة الجودة المحلية <code>scripts/seo-quality-gate.mjs</code> قبل كل إصدار.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {auditIssues.map((issue) => (
                    <div key={issue.id} className="rounded-xl border p-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-slate-900">[{issue.severity}] {issue.path}</strong>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px]">{issue.status}</span>
                      </div>
                      <p className="text-slate-600">{issue.summary}</p>
                      {issue.status !== 'resolved' && (
                        <button type="button" disabled={busy} className={btnSecondary} onClick={() => void updateIssueStatus(issue.id, 'resolved')}>
                          <CheckCircle2 size={13} /> تعليم كمحلولة
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: LOCAL SEO EGYPT & DAMIETTA DASHBOARD (SEO-066 / Task 154) */}
      {tab === 'local' && (
        <div className="space-y-5">
          <div className="rounded-2xl border bg-white p-5 space-y-3">
            <h2 className="font-extrabold text-base flex items-center gap-2"><MapPin size={17} /> هوية NAP المحلية المعتمدة (مصر ودمياط)</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl border p-3"><div className="text-slate-500">الاسم العربي</div><strong className="mt-1 block">{DAIDAR_BRAND_ENTITY.nameAr}</strong></div>
              <div className="rounded-xl border p-3"><div className="text-slate-500">الاسم الإنجليزي</div><strong className="mt-1 block">{DAIDAR_BRAND_ENTITY.nameEn}</strong></div>
              <div className="rounded-xl border p-3"><div className="text-slate-500">النطاق الرسمي</div><strong className="mt-1 block font-mono" dir="ltr">{DAIDAR_BRAND_ENTITY.canonicalUrl}</strong></div>
              <div className="rounded-xl border p-3"><div className="text-slate-500">النطاق الجغرافي</div><strong className="mt-1 block">دمياط ومصر (بدون فروع وهمية)</strong></div>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <strong>Requires Manual Action:</strong> توثيق ملف Google Business Profile وBing Places يتم يدويًا بواسطة المالك وفق الدليل المجهّز في <code>docs/SEO_025_GBP_BING_READINESS_PACK.md</code>؛ لا توجد عناوين شارع أو فروع وهمية.
            </div>
          </div>

          <div className="rounded-2xl border bg-white p-5 space-y-3">
            <h3 className="font-bold text-sm flex items-center gap-2"><Compass size={15} /> الصفحات المحلية والقطاعية النشطة</h3>
            <div className="flex flex-wrap gap-2 text-xs">
              <a href="/ar/local/damietta" target="_blank" rel="noreferrer" className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 font-bold text-sky-800">/ar/local/damietta</a>
              <a href="/en/local/damietta" target="_blank" rel="noreferrer" className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 font-bold text-sky-800">/en/local/damietta</a>
              {INDUSTRY_SOLUTIONS.map((ind) => (
                <a key={ind.slug} href={`/ar/industries/${ind.slug}`} target="_blank" rel="noreferrer" className="rounded-xl border px-3 py-1.5 hover:border-sky-400">
                  {ind.nameAr}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: COMPETITOR & CONTENT GAP ANALYSIS (SEO-067 / Task 155) */}
      {tab === 'competitors' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <form onSubmit={saveCompetitorObservation} className="rounded-2xl border bg-white p-5 space-y-3">
            <h2 className="font-extrabold text-sm">تسجيل ملاحظة منافس وفجوة محتوى موثّقة</h2>
            <p className="text-xs text-slate-500">سجّل فقط ملاحظات حقيقية من صفحات عامة منشورة؛ لا تخمّن زيارات أو أسعارًا غير منشورة.</p>
            <input name="competitor_name" required placeholder="اسم المنافس أو المنصة" className={inputCls} />
            <input name="source_url" placeholder="رابط الصفحة العامة المصدر (https://...)" className={inputCls} dir="ltr" />
            <div className="grid grid-cols-2 gap-2">
              <input name="target_daidar_path" defaultValue="/ar/compare/ecommerce-platforms-egypt" className={inputCls} dir="ltr" />
              <select name="opportunity_type" className={inputCls}>
                <option value="content_gap">فجوة محتوى</option>
                <option value="local_egp_clarity">وضوح الأسعار بالجنيه</option>
                <option value="tool_opportunity">فرصة أداة مجانية</option>
                <option value="industry_depth">عمق قطاعي</option>
              </select>
            </div>
            <textarea name="gap_summary" required rows={3} placeholder="ملخص الفجوة والفرصة العملية لدعيدر…" className={inputCls} />
            <button type="submit" disabled={busy} className={btnPrimary}>حفظ الملاحظة</button>
          </form>

          <div className="rounded-2xl border bg-white p-5 space-y-3">
            <h3 className="font-bold text-sm">سجل ملاحظات المنافسين ({competitors.length})</h3>
            {!competitors.length ? (
              <p className="text-xs text-slate-500">لا توجد ملاحظات مسجلة بعد.</p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {competitors.map((obs) => (
                  <article key={obs.id} className="rounded-xl border p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <strong>{obs.competitor_name}</strong>
                      <span className="text-slate-400">{obs.observed_date}</span>
                    </div>
                    <p className="text-slate-700">{obs.gap_summary}</p>
                    <div className="text-[11px] text-slate-500 font-mono" dir="ltr">Target: {obs.target_daidar_path}</div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 8: EVIDENCE-BASED RECOMMENDATIONS (SEO-068 / Task 156) */}
      {tab === 'recommendations' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <form onSubmit={saveRecommendation} className="rounded-2xl border bg-white p-5 space-y-3">
            <h2 className="font-extrabold text-sm">إضافة توصية تحسين مبنية على دليل</h2>
            <input name="title" required placeholder="عنوان التوصية (مثال: تحسين وصف صفحة الأسعار)" className={inputCls} />
            <div className="grid grid-cols-3 gap-2">
              <input name="path" required defaultValue="/ar/pricing" className={inputCls} dir="ltr" />
              <select name="priority" className={inputCls}>
                <option value="P0">P0</option>
                <option value="P1">P1</option>
                <option value="P2">P2</option>
              </select>
              <input name="source" defaultValue="crawl_audit" placeholder="المصدر (gsc / psi / crawl)" className={inputCls} dir="ltr" />
            </div>
            <textarea name="action_plan" required rows={3} placeholder="خطة التنفيذ الواضحة ومؤشر التحقق…" className={inputCls} />
            <button type="submit" disabled={busy} className={btnPrimary}>حفظ التوصية</button>
          </form>

          <div className="rounded-2xl border bg-white p-5 space-y-3">
            <h3 className="font-bold text-sm">قائمة التوصيات ({recommendations.length})</h3>
            {!recommendations.length ? (
              <p className="text-xs text-slate-500">لا توجد توصيات مسجلة بعد. أضف أي توصية مستندة إلى بيانات GSC أو PSI أو فحص الزحف.</p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {recommendations.map((rec) => (
                  <article key={rec.id} className="rounded-xl border p-3 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <strong>[{rec.priority}] {rec.title}</strong>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px]">{rec.status}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono" dir="ltr">{rec.path} · source: {rec.source}</div>
                    <p className="text-slate-700">{rec.action_plan}</p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={busy} className={btnSecondary} onClick={() => void reviewRecommendation(rec.id, 'approved')}>اعتماد</button>
                      <button type="button" disabled={busy} className={btnSecondary} onClick={() => void reviewRecommendation(rec.id, 'implemented')}>تم التنفيذ</button>
                      <button type="button" disabled={busy} className={btnSecondary} onClick={() => void reviewRecommendation(rec.id, 'dismissed')}>تجاهل</button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
