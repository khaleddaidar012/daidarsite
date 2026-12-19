'use client'

import { AcademyProgressAdmin } from './AcademyProgressAdmin'
import { PublicAssessmentsAdmin } from './PublicAssessmentsAdmin'
import { AcademyLibraryAdmin } from './AcademyLibraryAdmin'

import React, { useCallback, useEffect, useState } from 'react'
import {
  TrendingUp,
  Settings2,
  Users,
  GraduationCap,
  Gift,
  Eye,
  Save,
  RefreshCw,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Plus,
  Copy,
  Check,
  ExternalLink,
  Link2,
  ShieldCheck,
  MessageCircle,
  Search,
  BarChart3,
  Clock3,
  IdCard,
} from 'lucide-react'
import type { AdminLocale } from '../types'
import type { PartnerLevel, PartnerSystemSettings } from '../../../../shared/partners-types'
import { PARTNER_COMMISSION_MAX, PARTNER_COMMISSION_MIN } from '../../../../shared/partners-types'
import { PartnerAdminDetailPanel } from './PartnerAdminDetailPanel'

type SubTab = 'approvals' | 'reports' | 'levels' | 'partners' | 'academy' | 'store_referrals'

const APPROVAL_BADGE: Record<string, { ar: string; en: string; cls: string }> = {
  pending_verification: { ar: 'لم يوثق بعد', en: 'Awaiting KYC', cls: 'bg-slate-100 text-slate-700' },
  pending_approval: { ar: 'بانتظار موافقتك', en: 'Pending Approval', cls: 'bg-amber-100 text-amber-900' },
  approved: { ar: 'معتمد ونشط', en: 'Approved', cls: 'bg-emerald-100 text-emerald-900' },
  rejected: { ar: 'مرفوض', en: 'Rejected', cls: 'bg-rose-100 text-rose-900' },
  suspended: { ar: 'موقوف', en: 'Suspended', cls: 'bg-rose-100 text-rose-950' },
}

export function PartnersAdminView({
  locale,
  onNotify,
}: {
  locale: AdminLocale
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void
}) {
  const ar = locale === 'ar'
  const [subTab, setSubTab] = useState<SubTab>('reports')
  const [loading, setLoading] = useState(true)
  const [report, setReport] = useState<any>(null)
  const [academyAdmin, setAcademyAdmin] = useState<any>(null)
  const [storeReferrals, setStoreReferrals] = useState<{ referrals: any[]; rewards: any[] }>({ referrals: [], rewards: [] })
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null)
  const [copiedRegLink, setCopiedRegLink] = useState(false)
  const [partnerSearch, setPartnerSearch] = useState('')
  const [approvalFilter, setApprovalFilter] = useState<'pending_approval' | 'all' | 'approved' | 'pending_verification' | 'rejected'>('pending_approval')
  const [quickApprovingId, setQuickApprovingId] = useState<string | null>(null)

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://daidarsoluations.com'
  const partnerRegistrationUrl = `${origin}/${locale}/hub/partners`
  const partnerPortalPreviewUrl = `/${locale}/hub/partners`
  const partnerOnboardingPreviewUrl = `/${locale}/hub/partners?preview=onboarding`

  // Editable Levels & Versioning Draft (LEVEL-015 & LEVEL-016)
  const [draftLevels, setDraftLevels] = useState<PartnerLevel[]>([])
  const [draftSettings, setDraftSettings] = useState<PartnerSystemSettings | null>(null)
  const [versionNote, setVersionNote] = useState('')
  const [impactPreview, setImpactPreview] = useState<any>(null)
  const [savingRules, setSavingRules] = useState(false)

  // Override / Fraud state
  const [overrideReason, setOverrideReason] = useState<Record<string, string>>({})
  const [overrideTarget, setOverrideTarget] = useState<Record<string, string>>({})

  // Academy article quick creator (ACAD-021)
  const [newArtTrack, setNewArtTrack] = useState('track-3')
  const [newArtSlug, setNewArtSlug] = useState('')
  const [newArtTitleAr, setNewArtTitleAr] = useState('')
  const [newArtTitleEn, setNewArtTitleEn] = useState('')
  const [newArtSummaryAr, setNewArtSummaryAr] = useState('')
  const [newArtContentAr, setNewArtContentAr] = useState('')
  const [savingArticle, setSavingArticle] = useState(false)

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [repRes, acadRes, refRes] = await Promise.all([
        fetch('/api/partners/admin/report', { cache: 'no-store' }),
        fetch('/api/partners/admin/academy', { cache: 'no-store' }),
        fetch('/api/store/admin/referrals', { cache: 'no-store' }).catch(() => null),
      ])
      if (repRes.ok) {
        const d = await repRes.json()
        setReport(d)
        setDraftLevels(d.levels || [])
        setDraftSettings(d.settings || null)
      }
      if (acadRes.ok) {
        setAcademyAdmin(await acadRes.json())
      }
      if (refRes && refRes.ok) {
        const rd = await refRes.json()
        setStoreReferrals({ referrals: rd.referrals || [], rewards: rd.rewards || [] })
      }
    } catch (err: any) {
      onNotify('error', ar ? 'تعذر تحميل بيانات الشركاء' : 'Failed to load partners admin', err?.message)
    } finally {
      setLoading(false)
    }
  }, [ar, onNotify])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const runImpactPreview = async () => {
    if (!draftSettings) return
    const res = await fetch('/api/partners/admin/levels/preview-impact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ levels: draftLevels, settings: draftSettings }),
    })
    const data = await res.json()
    if (!res.ok) {
      onNotify('error', ar ? 'خطأ في القواعد' : 'Validation error', data.error)
      return
    }
    setImpactPreview(data.preview)
    onNotify('info', ar ? 'تمت معاينة أثر التعديل بنجاح' : 'Impact preview ready')
  }

  const commitVersionedRules = async () => {
    if (!draftSettings) return
    setSavingRules(true)
    try {
      const res = await fetch('/api/partners/admin/levels', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ levels: draftLevels, settings: draftSettings, summary_note: versionNote }),
      })
      const data = await res.json()
      if (!res.ok) {
        onNotify('error', ar ? 'تعذر حفظ الإصدار' : 'Save failed', data.error)
        return
      }
      setVersionNote('')
      setImpactPreview(null)
      onNotify('success', ar ? `تم اعتماد الإصدار #${data.rule_version.version_number} بنجاح` : `Rule version #${data.rule_version.version_number} saved`)
      await loadAll()
    } finally {
      setSavingRules(false)
    }
  }

  const applyPartnerOverride = async (partnerId: string, fraudFlag?: boolean) => {
    const reason = (overrideReason[partnerId] || '').trim()
    if (reason.length < 4) {
      onNotify('error', ar ? 'السبب الموثق مطلوب (4 أحرف على الأقل)' : 'Documented reason required (min 4 chars)')
      return
    }
    const res = await fetch(`/api/partners/admin/partners/${encodeURIComponent(partnerId)}/override`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target_level_id: overrideTarget[partnerId] || undefined,
        fraud_review_flag: fraudFlag,
        reason,
      }),
    })
    const data = await res.json()
    if (!res.ok) {
      onNotify('error', ar ? 'تعذر تنفيذ الإجراء' : 'Action failed', data.error)
      return
    }
    onNotify('success', ar ? 'تم تسجيل الإجراء وإشعار المسوّق' : 'Override logged & partner notified')
    setOverrideReason((p) => ({ ...p, [partnerId]: '' }))
    await loadAll()
  }

  const reviewStoreReferral = async (id: string, decision: 'qualified' | 'rejected') => {
    const res = await fetch(`/api/store/admin/referrals/${encodeURIComponent(id)}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision,
        note: decision === 'qualified' ? 'تمت المراجعة والاعتماد من لوحة الإدارة' : 'تم الرفض بعد المراجعة الإدارية',
      }),
    })
    const data = await res.json()
    if (!res.ok) {
      onNotify('error', ar ? 'تعذرت مراجعة الإحالة' : 'Review failed', data.error)
      return
    }
    onNotify(
      'success',
      decision === 'qualified'
        ? data.reward_granted
          ? ar
            ? 'تم اعتماد الإحالة ومنح مكافأة الشهر المجاني (+30 يومًا) تلقائيًا!'
            : 'Approved & 30-day free month granted automatically!'
          : ar
            ? 'تم اعتماد الإحالة كمؤهلة'
            : 'Referral marked qualified'
        : ar
          ? 'تم رفض الإحالة'
          : 'Referral rejected'
    )
    await loadAll()
  }

  const saveNewAcademyArticle = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingArticle(true)
    try {
      const res = await fetch('/api/partners/admin/academy/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          track_id: newArtTrack,
          slug: newArtSlug,
          title_ar: newArtTitleAr,
          title_en: newArtTitleEn || newArtTitleAr,
          summary_ar: newArtSummaryAr,
          summary_en: newArtSummaryAr,
          content_ar: newArtContentAr,
          content_en: newArtContentAr,
          is_published: true,
          is_new: true,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        onNotify('error', ar ? 'تعذر حفظ المقال' : 'Could not save article', data.error)
        return
      }
      setNewArtSlug('')
      setNewArtTitleAr('')
      setNewArtTitleEn('')
      setNewArtSummaryAr('')
      setNewArtContentAr('')
      onNotify('success', ar ? 'تم نشر المقال في أكاديمية الشركاء' : 'Academy article published')
      await loadAll()
    } finally {
      setSavingArticle(false)
    }
  }

  const copyPartnerRegistrationLink = async () => {
    try {
      await navigator.clipboard.writeText(partnerRegistrationUrl)
      setCopiedRegLink(true)
      onNotify('success', ar ? 'تم نسخ رابط تسجيل شركاء دعيدر' : 'Partner signup link copied')
      window.setTimeout(() => setCopiedRegLink(false), 2400)
    } catch {
      onNotify('error', ar ? 'تعذر نسخ الرابط تلقائيًا' : 'Could not copy link')
    }
  }

  const sharePartnerRegistrationWhatsApp = () => {
    const msg = ar
      ? `انضم الآن لبرنامج شركاء دعيدر بعمولة تبدأ من 20% وتصل إلى 30%:\nسجّل ووثّق حسابك من هنا:\n${partnerRegistrationUrl}`
      : `Join Daidar Partners and earn 20%–30% commissions! Register and verify your account here:\n${partnerRegistrationUrl}`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
  }

  const quickApprovePartner = async (partnerId: string) => {
    setQuickApprovingId(partnerId)
    try {
      const res = await fetch(`/api/partners/admin/partners/${encodeURIComponent(partnerId)}/approval`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision: 'approve' }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        onNotify('error', ar ? 'تعذر اعتماد الحساب' : 'Approval failed', data.error)
        return
      }
      onNotify('success', ar ? 'تمت الموافقة على الشريك وتفعيل حسابه ورابط الإحالة!' : 'Partner approved & activated!')
      await loadAll()
    } finally {
      setQuickApprovingId(null)
    }
  }

  const pendingApprovalCount = Number(report?.summary?.pending_approval_count || 0)

  if (selectedPartnerId) {
    return (
      <PartnerAdminDetailPanel
        partnerId={selectedPartnerId}
        levels={report?.levels || []}
        locale={locale}
        onBack={() => setSelectedPartnerId(null)}
        onChanged={loadAll}
        onNotify={onNotify}
      />
    )
  }

  const allPartners: any[] = report?.partners || []
  const searchLower = partnerSearch.trim().toLowerCase()
  const filterPartnersByQuery = (list: any[]) =>
    !searchLower
      ? list
      : list.filter((p) =>
          `${p.full_name || ''} ${p.email || ''} ${p.phone || ''} ${p.referral_code || ''} ${p.city || ''}`
            .toLowerCase()
            .includes(searchLower)
        )

  const filteredApprovalList = filterPartnersByQuery(
    allPartners.filter((p) => {
      if (approvalFilter === 'all') return true
      if (approvalFilter === 'pending_verification') return !p.approval_status || p.approval_status === 'pending_verification'
      return p.approval_status === approvalFilter
    })
  )

  return (
    <div className="space-y-5">
      {/* QUICK LINKS & PORTAL PREVIEW BAR (Registration Link + Copy + Partner Portal Preview) */}
      <section className="rounded-2xl border border-sky-200/80 bg-gradient-to-l from-[#f0f8ff] via-white to-[#f5f3ff] p-4 sm:p-5 shadow-sm space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#0084d6] text-white shadow-xs shrink-0">
              <Link2 size={18} />
            </span>
            <div>
              <h2 className="text-sm font-black text-[#081525]">
                {ar ? 'رابط تسجيل شركاء دعيدر ومعاينة بوابة الشركاء' : 'Partner Registration Link & Portal Preview'}
              </h2>
              <p className="text-[11px] font-semibold text-slate-600">
                {ar
                  ? 'شارك رابط التسجيل مع المسوّقين الجدد — يسجلون ويوثقون هويتهم، ثم تراجع وتوافق عليهم من هنا.'
                  : 'Share this link with prospective partners — they sign up, upload ID verification, and wait for your approval here.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={partnerPortalPreviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#081525] hover:bg-[#142c4c] text-white px-4 text-xs font-black shadow-xs transition-colors"
            >
              <ExternalLink size={14} />
              <span>{ar ? 'فتح بوابة شركاء دعيدر (معاينة)' : 'Open Partners Portal'}</span>
            </a>
            <a
              href={partnerOnboardingPreviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-white hover:bg-indigo-50 text-indigo-800 px-3.5 text-xs font-black transition-colors"
            >
              <IdCard size={14} />
              <span>{ar ? 'معاينة شاشة التوثيق' : 'Preview KYC Screen'}</span>
            </a>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-slate-500 shrink-0">
              {ar ? 'رابط التسجيل:' : 'Signup URL:'}
            </span>
            <span dir="ltr" className="truncate font-mono text-xs font-bold text-[#0084d6]">
              {partnerRegistrationUrl}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void copyPartnerRegistrationLink()}
              className="flex-1 sm:flex-none inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#0084d6] hover:bg-[#0071b8] text-white px-4 text-xs font-black cursor-pointer"
            >
              {copiedRegLink ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedRegLink ? (ar ? 'تم النسخ!' : 'Copied!') : (ar ? 'نسخ رابط التسجيل' : 'Copy Signup Link')}</span>
            </button>
            <button
              type="button"
              onClick={sharePartnerRegistrationWhatsApp}
              className="flex-1 sm:flex-none inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5b] text-white px-3.5 text-xs font-black cursor-pointer"
            >
              <MessageCircle size={14} />
              <span>{ar ? 'واتساب' : 'WhatsApp'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Header & Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'reports' as const, label: ar ? 'تقارير المستويات' : 'Levels Reports', Icon: TrendingUp, badge: 0 },
            { id: 'approvals' as const, label: ar ? 'طلبات الموافقة والتوثيق' : 'Approvals & KYC', Icon: ShieldCheck, badge: pendingApprovalCount },
            { id: 'partners' as const, label: ar ? 'المسوّقون والإحصائيات' : 'Partners & Stats', Icon: Users, badge: allPartners.length },
            { id: 'levels' as const, label: ar ? 'إدارة المستويات والإصدارات' : 'Levels & Versioning', Icon: Settings2, badge: 0 },
            { id: 'academy' as const, label: ar ? 'إدارة الأكاديمية' : 'Academy CMS', Icon: GraduationCap, badge: 0 },
            { id: 'store_referrals' as const, label: ar ? 'إحالات 5 أصدقاء (متجري)' : '5-Friends Referrals', Icon: Gift, badge: 0 },
          ].map(({ id, label, Icon, badge }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-black cursor-pointer transition-colors ${
                subTab === id ? 'bg-[#081525] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Icon size={15} />
              <span>{label}</span>
              {badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono font-black ${
                    id === 'approvals'
                      ? 'bg-amber-500 text-white'
                      : subTab === id
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200 text-slate-800'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>{ar ? 'تحديث' : 'Refresh'}</span>
        </button>
      </div>

      {/* TAB 0: APPROVALS & KYC VERIFICATION QUEUE */}
      {subTab === 'approvals' && report && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-[#081525]">
                {ar ? 'طلبات توثيق وموافقة الشركاء الجدد' : 'Partner Verification & Approval Queue'}
              </h3>
              <p className="text-xs text-slate-500">
                {ar
                  ? 'راجع بيانات وهوية كل شريك وافتح ملفه الكامل قبل الضغط على موافقة وتفعيل.'
                  : 'Inspect each applicant’s identity documents and open their full profile before approving.'}
              </p>
            </div>
            <div className="relative min-w-[220px]">
              <Search size={14} className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" />
              <input
                value={partnerSearch}
                onChange={(e) => setPartnerSearch(e.target.value)}
                placeholder={ar ? 'بحث بالاسم أو الهاتف أو الإيميل…' : 'Search by name, phone, email…'}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 ps-9 pe-3 py-2 text-xs font-semibold"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {[
              { id: 'pending_approval' as const, label: ar ? `بانتظار موافقتك (${report.summary?.pending_approval_count || 0})` : `Pending Approval (${report.summary?.pending_approval_count || 0})` },
              { id: 'pending_verification' as const, label: ar ? `لم يوثق بعد (${report.summary?.pending_verification_count || 0})` : `Awaiting KYC (${report.summary?.pending_verification_count || 0})` },
              { id: 'approved' as const, label: ar ? `معتمدون (${report.summary?.approved_partners_count || 0})` : `Approved (${report.summary?.approved_partners_count || 0})` },
              { id: 'rejected' as const, label: ar ? `مرفوضون (${report.summary?.rejected_partners_count || 0})` : `Rejected (${report.summary?.rejected_partners_count || 0})` },
              { id: 'all' as const, label: ar ? `الكل (${allPartners.length})` : `All (${allPartners.length})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setApprovalFilter(f.id)}
                className={`rounded-full px-3 py-1.5 font-black cursor-pointer transition-colors ${
                  approvalFilter === f.id ? 'bg-[#0084d6] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredApprovalList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center space-y-2">
              <Clock3 size={24} className="mx-auto text-slate-400" />
              <p className="text-xs font-bold text-slate-500">
                {ar ? 'لا توجد حسابات في هذه الحالة حاليًا.' : 'No partner accounts in this filter right now.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredApprovalList.map((p: any) => {
                const st = APPROVAL_BADGE[p.approval_status || 'pending_verification'] || APPROVAL_BADGE.pending_verification
                return (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-slate-200 hover:border-sky-300 bg-slate-50/40 p-4 flex flex-wrap items-center justify-between gap-3 text-xs transition-colors"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm font-black text-[#081525]">{p.full_name}</strong>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${st.cls}`}>
                          {ar ? st.ar : st.en}
                        </span>
                        {p.id_front_file_id && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 text-[#0084d6] px-2 py-0.5 text-[10.5px] font-black">
                            <IdCard size={12} />
                            <span>{ar ? 'مرفق صورة الهوية' : 'ID Uploaded'}</span>
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 font-semibold">
                        <span dir="ltr">{p.email}</span>
                        {p.phone ? ` · ${p.phone}` : ''}
                        {p.city ? ` · ${p.city}` : ''}
                        {p.payout_method ? ` · ${p.payout_method}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedPartnerId(p.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#081525] hover:bg-[#142c4c] text-white px-3.5 font-black cursor-pointer"
                      >
                        <BarChart3 size={14} />
                        <span>{ar ? 'فحص الهوية والإحصائيات' : 'Inspect KYC & Stats'}</span>
                      </button>
                      {p.approval_status === 'pending_approval' && (
                        <button
                          type="button"
                          disabled={quickApprovingId === p.id}
                          onClick={() => void quickApprovePartner(p.id)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 font-black cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 size={14} />
                          <span>{quickApprovingId === p.id ? (ar ? 'جارٍ التفعيل…' : 'Approving…') : (ar ? 'موافقة فورية' : 'Quick Approve')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: LEVELS REPORTS (LEVEL-017) */}
      {subTab === 'reports' && report && (
        <div className="space-y-5">
          {pendingApprovalCount > 0 && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-amber-950 font-black">
                <Clock3 size={17} className="text-amber-600 shrink-0" />
                <span>
                  {ar
                    ? `يوجد ${pendingApprovalCount} طلب توثيق شريك جديد بانتظار موافقتك لتفعيل الحساب`
                    : `${pendingApprovalCount} partner verification request(s) awaiting your approval`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setApprovalFilter('pending_approval')
                  setSubTab('approvals')
                }}
                className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 font-black cursor-pointer"
              >
                {ar ? 'مراجعة طلبات الموافقة الآن' : 'Review Approvals Now'}
              </button>
            </div>
          )}

          <section className="space-y-2 rounded-2xl border bg-white p-4">
            <h3 className="font-black">{ar ? 'مكافآت إحالات الموظفين (5%)' : 'Employee referral bonuses (5%)'}</h3>
            {(report.employee_referrals || []).map((row: { id: string; name: string; referred: number; approved: number; bonus_piasters: number }) => <div key={row.id} className="flex flex-wrap justify-between gap-2 border-t py-2 text-sm">
              <strong>{row.name}</strong>
              <span>{ar ? 'المسجلون' : 'Invited'} {row.referred} · {ar ? 'المعتمدون' : 'Approved'} {row.approved} · {ar ? 'المكافأة المحتسبة' : 'Earned bonus'} {(row.bonus_piasters / 100).toLocaleString()} EGP</span>
            </div>)}
          </section>
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            {[
              { label: ar ? 'إجمالي الشركاء' : 'Total Partners', value: report.summary.total_partners },
              { label: ar ? 'ترقيات هذا الشهر' : 'Promotions (Month)', value: report.summary.promotions_this_month },
              { label: ar ? 'إجمالي المبيعات (ج.م)' : 'Total Sales (EGP)', value: report.summary.total_sales_egp.toLocaleString() },
              { label: ar ? 'إجمالي العمولات (ج.م)' : 'Total Commissions', value: report.summary.total_commissions_egp.toLocaleString() },
              { label: ar ? 'نسبة العمولة/الإيراد' : 'Commission/Rev %', value: `${report.summary.commission_to_revenue_pct}%` },
              { label: ar ? 'متوسط العملاء/مسوق' : 'Avg Qualified/Partner', value: report.summary.avg_qualified_per_partner },
            ].map((k, idx) => (
              <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <span className="text-[11px] font-bold text-slate-500">{k.label}</span>
                <p className="text-xl font-black font-mono text-[#081525] mt-1">{k.value}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm overflow-x-auto">
            <h3 className="text-sm font-black text-[#081525] mb-3">
              {ar ? 'توزيع الشركاء والمبيعات والعمولات حسب المستوى' : 'Breakdown by Partner Level'}
            </h3>
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 px-2 text-start">{ar ? 'المستوى' : 'Level'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'العمولة' : 'Rate'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'عدد الشركاء' : 'Partners'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'المبيعات' : 'Sales'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'العمولات' : 'Commissions'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'متوسط العملاء' : 'Avg Qualified'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(report.level_breakdown || []).map((row: any) => (
                  <tr key={row.level.id}>
                    <td className="py-2.5 px-2 font-black text-[#081525]">
                      L{row.level.level_number} · {ar ? row.level.name_ar : row.level.name_en}
                    </td>
                    <td className="py-2.5 px-2 font-mono font-bold text-emerald-700">{row.level.commission_rate}%</td>
                    <td className="py-2.5 px-2 font-mono font-black">{row.partners_count}</td>
                    <td className="py-2.5 px-2 font-mono">{row.total_sales.toLocaleString()} EGP</td>
                    <td className="py-2.5 px-2 font-mono">{row.total_commissions.toLocaleString()} EGP</td>
                    <td className="py-2.5 px-2 font-mono">{row.avg_qualified_customers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2">
              <h4 className="text-xs font-black text-[#081525]">
                {ar ? 'المسوّقون القريبون من الترقية (≤ 3 عملاء)' : 'Partners Close to Promotion (≤ 3 customers)'}
              </h4>
              {(report.near_promotion || []).length === 0 ? (
                <p className="text-xs text-slate-500">{ar ? 'لا يوجد مسوّقون قريبون حاليًا.' : 'No near-promotion partners yet.'}</p>
              ) : (
                (report.near_promotion || []).map((np: any) => (
                  <button
                    key={np.partner_id}
                    type="button"
                    onClick={() => setSelectedPartnerId(np.partner_id)}
                    className="w-full flex items-center justify-between text-xs border-b border-slate-100 pb-2 hover:bg-slate-50 px-1.5 rounded-lg cursor-pointer"
                  >
                    <span className="font-bold text-[#081525] underline-offset-2 hover:underline">{np.full_name}</span>
                    <span className="font-black text-[#0084d6]">
                      {ar ? `متبقي ${np.remaining} → ${np.next_level_name_ar}` : `${np.remaining} left → ${np.next_level_name_en}`}
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2">
              <h4 className="text-xs font-black text-[#081525]">
                {ar ? 'توزيع المسوّقين حسب الدول' : 'Partners by Country'}
              </h4>
              <div className="flex flex-wrap gap-2">
                {(report.country_distribution || []).map((c: any) => (
                  <span key={c.country} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-800">
                    {c.country}: {c.count}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LEVELS MANAGEMENT + RULE VERSIONING + IMPACT PREVIEW (LEVEL-015 & LEVEL-016) */}
      {subTab === 'levels' && draftSettings && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-[#081525]">
                  {ar ? `تعديل المستويات الخمسة (النطاق المسموح: ${PARTNER_COMMISSION_MIN}% – ${PARTNER_COMMISSION_MAX}%)` : `Edit 5 Partner Levels (${PARTNER_COMMISSION_MIN}%–${PARTNER_COMMISSION_MAX}%)`}
                </h3>
                <p className="text-xs text-slate-500">
                  {ar ? 'كل حفظ ينشئ إصدارًا مؤرخًا جديدًا ولا يعدّل أي عمولات سابقة أو اتفاقات خاصة.' : 'Each save creates a versioned rule snapshot without retroactive edits or overriding special agreements.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-xs font-bold">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftSettings.auto_promotion_enabled}
                    onChange={(e) => setDraftSettings({ ...draftSettings, auto_promotion_enabled: e.target.checked })}
                  />
                  <span>{ar ? 'تفعيل الترقية التلقائية' : 'Auto-promotion enabled'}</span>
                </label>
                <select
                  value={draftSettings.retention_policy}
                  onChange={(e) => setDraftSettings({ ...draftSettings, retention_policy: e.target.value as 'cumulative' | 'active_paid' })}
                  className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                >
                  <option value="cumulative">{ar ? 'الاحتفاظ: تراكمي (افتراضي)' : 'Retention: Cumulative (default)'}</option>
                  <option value="active_paid">{ar ? 'الاحتفاظ: العملاء المدفوعون النشطون' : 'Retention: Active paid customers'}</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5">
              {draftLevels.map((lvl, idx) => (
                <div key={lvl.id} className="grid grid-cols-1 md:grid-cols-5 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                  <input
                    value={lvl.name_ar}
                    onChange={(e) => {
                      const next = [...draftLevels]
                      next[idx] = { ...lvl, name_ar: e.target.value }
                      setDraftLevels(next)
                    }}
                    placeholder="الاسم بالعربية"
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold"
                  />
                  <input
                    value={lvl.name_en}
                    onChange={(e) => {
                      const next = [...draftLevels]
                      next[idx] = { ...lvl, name_en: e.target.value }
                      setDraftLevels(next)
                    }}
                    placeholder="English name"
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold"
                  />
                  <label className="flex items-center gap-1.5">
                    <span className="text-slate-500 shrink-0">{ar ? 'العمولة %' : 'Rate %'}</span>
                    <input
                      type="number"
                      step={0.5}
                      min={PARTNER_COMMISSION_MIN}
                      max={PARTNER_COMMISSION_MAX}
                      value={lvl.commission_rate}
                      onChange={(e) => {
                        const next = [...draftLevels]
                        next[idx] = { ...lvl, commission_rate: Number(e.target.value) }
                        setDraftLevels(next)
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono font-black"
                    />
                  </label>
                  <label className="flex items-center gap-1.5">
                    <span className="text-slate-500 shrink-0">{ar ? 'الحد الأدنى' : 'Min clients'}</span>
                    <input
                      type="number"
                      min={0}
                      value={lvl.min_qualified_customers}
                      onChange={(e) => {
                        const next = [...draftLevels]
                        next[idx] = { ...lvl, min_qualified_customers: Math.max(0, Number(e.target.value) || 0) }
                        setDraftLevels(next)
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono font-black"
                    />
                  </label>
                  <input
                    type="color"
                    value={lvl.accent_color}
                    onChange={(e) => {
                      const next = [...draftLevels]
                      next[idx] = { ...lvl, accent_color: e.target.value }
                      setDraftLevels(next)
                    }}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white p-1 cursor-pointer"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <input
                value={versionNote}
                onChange={(e) => setVersionNote(e.target.value)}
                placeholder={ar ? 'ملاحظة التحديث (تُسجل في سجل الإصدارات)…' : 'Version change note…'}
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold"
              />
              <button
                type="button"
                onClick={() => void runImpactPreview()}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 text-sky-900 px-4 text-xs font-black cursor-pointer"
              >
                <Eye size={15} />
                <span>{ar ? 'معاينة الأثر قبل الاعتماد' : 'Preview Impact'}</span>
              </button>
              <button
                type="button"
                disabled={savingRules}
                onClick={() => void commitVersionedRules()}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#0084d6] hover:bg-[#0071b8] text-white px-5 text-xs font-black cursor-pointer disabled:opacity-50"
              >
                <Save size={15} />
                <span>{savingRules ? (ar ? 'جارٍ الحفظ…' : 'Saving…') : (ar ? 'اعتماد إصدار جديد' : 'Save New Version')}</span>
              </button>
            </div>

            {impactPreview && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs space-y-1.5">
                <strong className="font-black text-indigo-950 block">
                  {ar ? 'نتيجة معاينة الأثر قبل الاعتماد:' : 'Pre-Commit Impact Preview:'}
                </strong>
                <p className="text-indigo-900 font-semibold">
                  {ar
                    ? `المسوّقون النشطون: ${impactPreview.total_active_partners} • سيُرقَّون: ${impactPreview.would_promote} • تغيرت النسبة: ${impactPreview.rate_changed_same_level} • محميون باتفاق خاص: ${impactPreview.special_agreement_protected} • تعديلات رجعية: 0`
                    : `Active: ${impactPreview.total_active_partners} • Promoted: ${impactPreview.would_promote} • Rate changed: ${impactPreview.rate_changed_same_level} • Special agreements protected: ${impactPreview.special_agreement_protected} • Retroactive edits: 0`}
                </p>
              </div>
            )}
          </div>

          {/* Rule Versions Log */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2">
            <h4 className="text-xs font-black text-[#081525]">{ar ? 'سجل إصدارات القواعد (Versioning)' : 'Rule Version History'}</h4>
            {(report?.rule_versions || []).map((rv: any) => (
              <div key={rv.id} className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-slate-100 pb-2">
                <span className="font-black">v{rv.version_number} — {rv.summary_note}</span>
                <span className="font-mono text-slate-500">{rv.created_by} · {rv.created_at}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PARTNERS DIRECTORY, CLICK TO VIEW STATS & OVERRIDES */}
      {subTab === 'partners' && report && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-[#081525]">
                {ar ? 'جميع المسوّقين — اضغط على أي حساب لعرض إحصائياته ووثائقه' : 'All Partners — Click Any Account to View Stats & KYC'}
              </h3>
              <p className="text-xs text-slate-500">
                {ar ? 'يمكنك الدخول داخل كل حساب لعرض العملاء، العمولات، الأكاديمية، والموافقة أو التعديل.' : 'Open any partner account to view referred customers, commissions, academy stats, and approvals.'}
              </p>
            </div>
            <div className="relative min-w-[220px]">
              <Search size={14} className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" />
              <input
                value={partnerSearch}
                onChange={(e) => setPartnerSearch(e.target.value)}
                placeholder={ar ? 'بحث عن شريك…' : 'Search partners…'}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 ps-9 pe-3 py-2 text-xs font-semibold"
              />
            </div>
          </div>
          {filterPartnersByQuery(allPartners).length === 0 ? (
            <p className="text-xs text-slate-500">{ar ? 'لا يوجد مسوّقون مسجلون بعد.' : 'No registered partners yet.'}</p>
          ) : (
            <div className="space-y-3">
              {filterPartnersByQuery(allPartners).map((p: any) => {
                const st = APPROVAL_BADGE[p.approval_status || 'pending_verification'] || APPROVAL_BADGE.pending_verification
                return (
                <div key={p.id} className="rounded-xl border border-slate-200 hover:border-sky-300 p-4 space-y-3 text-xs transition-colors">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedPartnerId(p.id)}
                          className="font-black text-sm text-[#081525] hover:text-[#0084d6] cursor-pointer text-start"
                        >
                          {p.full_name}
                        </button>
                        <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-black ${st.cls}`}>
                          {ar ? st.ar : st.en}
                        </span>
                        {p.fraud_review_flag === 1 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-800 px-2.5 py-0.5 font-black">
                            <ShieldAlert size={13} />
                            {ar ? 'موقوف للمراجعة' : 'Fraud Review'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1">
                        <span dir="ltr">{p.email}</span>
                        {p.phone ? ` · ${p.phone}` : ''}
                        {' · '}L{p.current_level_number} ({p.current_commission_rate}%) ·{' '}
                        {ar ? `عملاء مؤهلون: ${p.qualified_customers_count}` : `Qualified: ${p.qualified_customers_count}`}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedPartnerId(p.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#0084d6] hover:bg-[#0071b8] text-white px-3.5 font-black cursor-pointer"
                      >
                        <BarChart3 size={14} />
                        <span>{ar ? 'دخول للحساب والإحصائيات' : 'Open Account & Stats'}</span>
                      </button>
                      {p.approval_status === 'pending_approval' && (
                        <button
                          type="button"
                          disabled={quickApprovingId === p.id}
                          onClick={() => void quickApprovePartner(p.id)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 font-black cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 size={14} />
                          <span>{ar ? 'موافقة' : 'Approve'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                    <select
                      value={overrideTarget[p.id] || ''}
                      onChange={(e) => setOverrideTarget((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                    >
                      <option value="">{ar ? 'اختر مستوى للاستثناء/إعادة التقييم…' : 'Select level override…'}</option>
                      {(report.levels || []).map((l: PartnerLevel) => (
                        <option key={l.id} value={l.id}>
                          L{l.level_number} · {ar ? l.name_ar : l.name_en} ({l.commission_rate}%)
                        </option>
                      ))}
                    </select>
                    <input
                      value={overrideReason[p.id] || ''}
                      onChange={(e) => setOverrideReason((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      placeholder={ar ? 'سبب موثق إلزامي…' : 'Mandatory documented reason…'}
                      className="flex-1 min-w-[180px] rounded-lg border border-slate-300 px-2.5 py-1.5"
                    />
                    <button
                      type="button"
                      onClick={() => void applyPartnerOverride(p.id)}
                      className="rounded-lg bg-[#081525] text-white px-3 py-1.5 font-black cursor-pointer"
                    >
                      {ar ? 'تطبيق وتوثيق' : 'Apply & Log'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void applyPartnerOverride(p.id, p.fraud_review_flag !== 1)}
                      className="rounded-lg border border-amber-300 bg-amber-50 text-amber-900 px-3 py-1.5 font-black cursor-pointer"
                    >
                      {p.fraud_review_flag === 1 ? (ar ? 'فك تعليق المراجعة' : 'Clear Flag') : (ar ? 'تعليق للمراجعة' : 'Flag Review')}
                    </button>
                  </div>
                </div>
              )})}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ACADEMY CMS & LEARNING ANALYTICS (ACAD-021) */}
      {subTab === 'academy' && <AcademyProgressAdmin />}
      {subTab === 'academy' && <PublicAssessmentsAdmin />}
      {subTab === 'academy' && <AcademyLibraryAdmin ar={ar} legacy={academyAdmin?.legacy_exams ?? []} onLegacyChange={loadAll} />}
      {subTab === 'academy' && academyAdmin && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: ar ? 'المتعلمون النشطون' : 'Active Learners', value: academyAdmin.learning_stats.active_learners },
              { label: ar ? 'مقالات مكتملة' : 'Article Completions', value: academyAdmin.learning_stats.total_completions },
              { label: ar ? 'اختبارات ناجحة' : 'Passed Quizzes', value: academyAdmin.learning_stats.passed_quizzes },
              { label: ar ? 'شهادات داخلية صادرة' : 'Certificates Issued', value: academyAdmin.learning_stats.issued_certificates },
            ].map((s, i) => (
              <div key={i} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <span className="text-[11px] font-bold text-slate-500">{s.label}</span>
                <p className="text-xl font-black font-mono text-[#0084d6] mt-1">{s.value}</p>
              </div>
            ))}
          </div>

          <form onSubmit={saveNewAcademyArticle} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 text-xs">
            <h3 className="text-sm font-black text-[#081525] flex items-center gap-1.5">
              <Plus size={16} className="text-[#0084d6]" />
              <span>{ar ? 'إضافة مقال تدريبي جديد للأكاديمية (بدون تعديل كود)' : 'Publish New Academy Article'}</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={newArtTrack}
                onChange={(e) => setNewArtTrack(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 font-bold"
              >
                {(academyAdmin.tracks || []).map((t: any) => (
                  <option key={t.id} value={t.id}>
                    #{t.track_number} {ar ? t.title_ar : t.title_en}
                  </option>
                ))}
              </select>
              <input
                value={newArtSlug}
                onChange={(e) => setNewArtSlug(e.target.value)}
                placeholder="slug-example"
                required
                className="rounded-xl border border-slate-300 px-3 py-2 font-mono"
              />
              <input
                value={newArtTitleAr}
                onChange={(e) => setNewArtTitleAr(e.target.value)}
                placeholder={ar ? 'عنوان المقال بالعربية' : 'Arabic Title'}
                required
                className="rounded-xl border border-slate-300 px-3 py-2 font-bold"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                value={newArtTitleEn}
                onChange={(e) => setNewArtTitleEn(e.target.value)}
                placeholder="English Title (optional)"
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
              <input
                value={newArtSummaryAr}
                onChange={(e) => setNewArtSummaryAr(e.target.value)}
                placeholder={ar ? 'ملخص قصير للمقال' : 'Short summary'}
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>
            <textarea
              rows={4}
              value={newArtContentAr}
              onChange={(e) => setNewArtContentAr(e.target.value)}
              placeholder={ar ? 'محتوى المقال (يدعم عناوين ## و### ونقاط -)…' : 'Article content (supports ## headings & - bullets)…'}
              required
              className="w-full rounded-xl border border-slate-300 p-3"
            />
            <button
              type="submit"
              disabled={savingArticle}
              className="rounded-xl bg-[#0084d6] hover:bg-[#0071b8] text-white px-5 py-2.5 font-black cursor-pointer disabled:opacity-50"
            >
              {savingArticle ? (ar ? 'جارٍ النشر…' : 'Publishing…') : (ar ? 'نشر المقال' : 'Publish Article')}
            </button>
          </form>
        </div>
      )}

      {/* TAB 5: TASK 80 — STORE 5-FRIENDS REFERRAL REVIEW & REWARDS */}
      {subTab === 'store_referrals' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-black text-[#081525]">
              {ar ? `إحالات متجري «ادعُ 5 أصدقاء» (${storeReferrals.referrals.length}) • الشهور الممنوحة (${storeReferrals.rewards.length})` : `Matjari 5-Friends Referrals (${storeReferrals.referrals.length}) • Free Months Granted (${storeReferrals.rewards.length})`}
            </h3>
            {storeReferrals.referrals.length === 0 ? (
              <p className="text-xs text-slate-500">{ar ? 'لا توجد إحالات مسجلة بعد.' : 'No referrals recorded yet.'}</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {storeReferrals.referrals.map((r: any) => (
                  <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <strong className="font-black text-[#081525]">
                        {r.referrer_store_name || r.referrer_store_id} → {r.referred_store_name || r.referred_store_id}
                      </strong>
                      <p className="text-[11px] text-slate-500">
                        {r.referral_code} · {r.status} {r.review_note ? `· ${r.review_note}` : ''}
                      </p>
                    </div>
                    {!r.reward_cycle_id && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void reviewStoreReferral(r.id, 'qualified')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-2.5 py-1.5 font-black cursor-pointer"
                        >
                          <CheckCircle2 size={13} />
                          <span>{ar ? 'اعتماد' : 'Approve'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void reviewStoreReferral(r.id, 'rejected')}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 text-white px-2.5 py-1.5 font-black cursor-pointer"
                        >
                          <XCircle size={13} />
                          <span>{ar ? 'رفض' : 'Reject'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
