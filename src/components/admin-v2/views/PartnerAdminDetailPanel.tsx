'use client'

import React, { useCallback, useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  ShieldCheck,
  Clock3,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  IdCard,
  Copy,
  Check,
  GraduationCap,
  TrendingUp,
  Users,
  Wallet,
  ExternalLink,
  ZoomIn,
  X,
  RefreshCw,
  MessageCircle,
  Ban,
} from 'lucide-react'
import type { AdminLocale } from '../types'
import type { PartnerAdminDetailPayload, PartnerLevel } from '../../../../shared/partners-types'

const STATUS_BADGE: Record<string, { ar: string; en: string; cls: string }> = {
  pending_verification: { ar: 'بانتظار رفع التوثيق', en: 'Awaiting KYC', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  pending_approval: { ar: 'بانتظار موافقتك', en: 'Pending Approval', cls: 'bg-amber-100 text-amber-900 border-amber-300' },
  approved: { ar: 'معتمد ونشط', en: 'Approved & Active', cls: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  rejected: { ar: 'مرفوض (مطلوب تعديل)', en: 'Rejected', cls: 'bg-rose-100 text-rose-900 border-rose-300' },
  suspended: { ar: 'موقوف', en: 'Suspended', cls: 'bg-rose-100 text-rose-950 border-rose-300' },
}

const PAYOUT_LABELS: Record<string, { ar: string; en: string }> = {
  instapay: { ar: 'إنستا باي (InstaPay)', en: 'InstaPay' },
  vodafone_cash: { ar: 'فودافون كاش', en: 'Vodafone Cash' },
  bank_transfer: { ar: 'تحويل بنكي', en: 'Bank Transfer' },
}

export function PartnerAdminDetailPanel({
  partnerId,
  levels,
  locale,
  onBack,
  onChanged,
  onNotify,
}: {
  partnerId: string
  levels: PartnerLevel[]
  locale: AdminLocale
  onBack: () => void
  onChanged: () => Promise<void> | void
  onNotify: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void
}) {
  const ar = locale === 'ar'
  const BackIcon = ar ? ArrowRight : ArrowLeft

  const [detail, setDetail] = useState<PartnerAdminDetailPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [innerTab, setInnerTab] = useState<'kyc' | 'customers' | 'commissions' | 'history' | 'controls'>('kyc')
  const [copiedCode, setCopiedCode] = useState(false)
  const [zoomImage, setZoomImage] = useState<string | null>(null)

  const [actionBusy, setActionBusy] = useState(false)
  const [decisionReason, setDecisionReason] = useState('')
  const [overrideTarget, setOverrideTarget] = useState('')
  const [overrideReason, setOverrideReason] = useState('')

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/partners/admin/partners/${encodeURIComponent(partnerId)}?locale=${locale}`, {
        cache: 'no-store',
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || (ar ? 'تعذر تحميل ملف الشريك' : 'Failed to load partner profile'))
      setDetail(data.detail)
    } catch (err: any) {
      setError(err?.message || (ar ? 'حدث خطأ' : 'Error'))
    } finally {
      setLoading(false)
    }
  }, [partnerId, locale, ar])

  useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  const submitApprovalDecision = async (decision: 'approve' | 'reject' | 'suspend' | 'reactivate') => {
    if ((decision === 'reject' || decision === 'suspend') && decisionReason.trim().length < 4) {
      onNotify('error', ar ? 'اكتب سببًا واضحًا أولًا (4 أحرف على الأقل)' : 'Please enter a reason first (min 4 chars)')
      return
    }
    setActionBusy(true)
    try {
      const res = await fetch(`/api/partners/admin/partners/${encodeURIComponent(partnerId)}/approval`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, reason: decisionReason.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || (ar ? 'تعذر تنفيذ القرار' : 'Decision failed'))
      setDecisionReason('')
      const msgMap: Record<typeof decision, string> = {
        approve: ar ? 'تمت الموافقة على الشريك وتفعيل حسابه ورابط الإحالة!' : 'Partner approved & activated!',
        reactivate: ar ? 'تمت إعادة تفعيل حساب الشريك بنجاح' : 'Partner reactivated',
        reject: ar ? 'تم رفض التوثيق وإرسال السبب للشريك للتعديل' : 'Verification rejected & partner notified',
        suspend: ar ? 'تم إيقاف حساب الشريك' : 'Partner suspended',
      }
      onNotify('success', msgMap[decision])
      await Promise.all([loadDetail(), onChanged()])
    } catch (err: any) {
      onNotify('error', ar ? 'فشل الإجراء' : 'Action failed', err?.message)
    } finally {
      setActionBusy(false)
    }
  }

  const submitOverride = async (fraudFlag?: boolean) => {
    if (overrideReason.trim().length < 4) {
      onNotify('error', ar ? 'السبب الموثق مطلوب (4 أحرف على الأقل)' : 'Reason required (min 4 chars)')
      return
    }
    setActionBusy(true)
    try {
      const res = await fetch(`/api/partners/admin/partners/${encodeURIComponent(partnerId)}/override`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_level_id: overrideTarget || undefined,
          fraud_review_flag: fraudFlag,
          reason: overrideReason.trim(),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || (ar ? 'تعذر حفظ الاستثناء' : 'Override failed'))
      setOverrideReason('')
      onNotify('success', ar ? 'تم تطبيق التعديل وتوثيقه في السجل' : 'Override saved & logged')
      await Promise.all([loadDetail(), onChanged()])
    } catch (err: any) {
      onNotify('error', ar ? 'فشل التطبيق' : 'Failed', err?.message)
    } finally {
      setActionBusy(false)
    }
  }

  const copyRefUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopiedCode(true)
      window.setTimeout(() => setCopiedCode(false), 2000)
    } catch {
      // ignore
    }
  }

  if (loading && !detail) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
        <RefreshCw size={24} className="mx-auto animate-spin text-[#0084d6]" />
        <p className="text-xs font-bold text-slate-600">{ar ? 'جارٍ تحميل ملف وإحصائيات الشريك…' : 'Loading partner analytics…'}</p>
      </div>
    )
  }

  if (error || !detail) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 space-y-3 text-center">
        <p className="text-xs font-black text-rose-800">{error || (ar ? 'الشريك غير موجود' : 'Partner not found')}</p>
        <button type="button" onClick={onBack} className="rounded-xl bg-[#081525] text-white px-4 py-2 text-xs font-black cursor-pointer">
          {ar ? 'العودة' : 'Go Back'}
        </button>
      </div>
    )
  }

  const { partner, current_level, next_level, progress, commissions_summary, academy_summary } = detail
  const badge = STATUS_BADGE[partner.approval_status] || STATUS_BADGE.pending_verification
  const cleanWa = (partner.whatsapp || partner.phone || '').replace(/\D/g, '')
  const waHref = cleanWa
    ? `https://wa.me/${cleanWa.startsWith('0') ? `2${cleanWa}` : cleanWa}`
    : null

  return (
    <div className="space-y-5">
      {/* Top Back & Refresh Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 text-xs font-black text-[#081525] cursor-pointer"
        >
          <BackIcon size={15} />
          <span>{ar ? 'العودة لقائمة شركاء دعيدر' : 'Back to Partners List'}</span>
        </button>
        <button
          type="button"
          onClick={() => void loadDetail()}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 text-xs font-bold text-slate-700 cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>{ar ? 'تحديث بيانات الحساب' : 'Refresh Profile'}</span>
        </button>
      </div>

      {/* Partner Header & Approval Decision Card */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-black text-[#081525]">{partner.full_name}</h2>
              <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-black ${badge.cls}`}>
                {partner.approval_status === 'approved' ? <CheckCircle2 size={12} /> : <Clock3 size={12} />}
                <span>{ar ? badge.ar : badge.en}</span>
              </span>
              <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-black text-[#0084d6]">
                L{current_level.level_number} · {ar ? current_level.name_ar : current_level.name_en} ({partner.current_commission_rate}%)
              </span>
              {partner.fraud_review_flag === 1 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-800 px-2.5 py-0.5 text-[11px] font-black">
                  <ShieldAlert size={12} />
                  <span>{ar ? 'موقوف للمراجعة' : 'Fraud Review'}</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-semibold">
              <span className="inline-flex items-center gap-1" dir="ltr">
                <Mail size={13} className="text-slate-400" />
                {partner.email}
              </span>
              {partner.phone && (
                <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                  <Phone size={13} className="text-slate-400" />
                  {partner.phone}
                </span>
              )}
              {(partner.city || partner.country) && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} className="text-slate-400" />
                  {[partner.city, partner.country].filter(Boolean).join(' · ')}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5b] text-white px-3.5 text-xs font-black"
              >
                <MessageCircle size={14} />
                <span>{ar ? 'تواصل واتساب' : 'WhatsApp'}</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => void copyRefUrl(partner.referral_url)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 text-xs font-black text-slate-800 cursor-pointer"
            >
              {copiedCode ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              <span className="font-mono">{partner.referral_code}</span>
            </button>
          </div>
        </div>

        {/* Approval Action Strip */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <strong className="font-black text-[#081525] flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-[#0084d6]" />
              <span>{ar ? 'قرار الاعتماد والموافقة على الحساب' : 'Account Approval & Activation Controls'}</span>
            </strong>
            {partner.approved_at && partner.approval_status === 'approved' && (
              <span className="text-[11px] font-bold text-emerald-700">
                {ar ? `معتمد بواسطة ${partner.approved_by || 'الإدارة'} بتاريخ ${partner.approved_at}` : `Approved by ${partner.approved_by} on ${partner.approved_at}`}
              </span>
            )}
          </div>

          {partner.rejection_reason && (
            <p className="text-xs font-bold text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {ar ? 'ملاحظة الرفض/الإيقاف الحالية: ' : 'Current rejection/suspension reason: '}
              {partner.rejection_reason}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 text-xs">
            <input
              value={decisionReason}
              onChange={(e) => setDecisionReason(e.target.value)}
              placeholder={ar ? 'سبب الرفض أو الإيقاف (إلزامي عند الرفض/الإيقاف فقط)…' : 'Rejection or suspension reason (required for reject/suspend)…'}
              className="flex-1 min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 font-semibold"
            />
            <div className="flex flex-wrap gap-2 shrink-0">
              {partner.approval_status !== 'approved' && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void submitApprovalDecision(partner.approval_status === 'suspended' ? 'reactivate' : 'approve')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 font-black cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 size={15} />
                  <span>{partner.approval_status === 'suspended' ? (ar ? 'إعادة التفعيل' : 'Reactivate') : (ar ? 'موافقة وتفعيل الشريك' : 'Approve Partner')}</span>
                </button>
              )}
              {partner.approval_status !== 'rejected' && partner.approval_status !== 'approved' && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void submitApprovalDecision('reject')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 font-black cursor-pointer disabled:opacity-50"
                >
                  <XCircle size={15} />
                  <span>{ar ? 'رفض للتعديل' : 'Reject'}</span>
                </button>
              )}
              {partner.approval_status === 'approved' && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void submitApprovalDecision('suspend')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 px-4 font-black cursor-pointer disabled:opacity-50"
                >
                  <Ban size={14} />
                  <span>{ar ? 'إيقاف الحساب' : 'Suspend'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 6 Live KPI Stats for This Partner */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {[
          { label: ar ? 'العملاء المؤهلون' : 'Qualified Customers', value: partner.qualified_customers_count, sub: ar ? `نشط مدفوع: ${partner.active_paid_customers_count}` : `Active paid: ${partner.active_paid_customers_count}`, Icon: Users, cls: 'text-[#0084d6]' },
          { label: ar ? 'إجمالي المبيعات' : 'Total Sales', value: `${commissions_summary.total_sales_egp.toLocaleString()} ج.م`, sub: ar ? `${commissions_summary.transactions_count} عملية` : `${commissions_summary.transactions_count} tx`, Icon: TrendingUp, cls: 'text-indigo-700' },
          { label: ar ? 'العمولات المؤكدة' : 'Confirmed Comm.', value: `${commissions_summary.total_confirmed_egp.toLocaleString()} ج.م`, sub: `${partner.current_commission_rate}%`, Icon: Wallet, cls: 'text-emerald-700' },
          { label: ar ? 'مستحق للصرف' : 'Pending Payout', value: `${commissions_summary.pending_payout_egp.toLocaleString()} ج.م`, sub: ar ? `تم صرف: ${commissions_summary.total_paid_egp.toLocaleString()}` : `Paid: ${commissions_summary.total_paid_egp.toLocaleString()}`, Icon: CreditCard, cls: 'text-amber-700' },
          { label: ar ? 'تقدم الأكاديمية' : 'Academy Progress', value: `${academy_summary.completion_percent}%`, sub: `${academy_summary.completed_articles}/${academy_summary.total_articles} ${ar ? 'مقال' : 'articles'}`, Icon: GraduationCap, cls: 'text-sky-700' },
          { label: ar ? 'الاختبارات والشهادات' : 'Quizzes & Certs', value: `${academy_summary.certificates_count}`, sub: ar ? `${academy_summary.passed_quizzes} اختبار • ${academy_summary.total_learning_minutes} د` : `${academy_summary.passed_quizzes} quizzes • ${academy_summary.total_learning_minutes}m`, Icon: ShieldCheck, cls: 'text-teal-700' },
        ].map((kpi, idx) => (
          <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold text-slate-500">{kpi.label}</span>
              <kpi.Icon size={15} className={kpi.cls} />
            </div>
            <p className={`text-lg font-black font-mono ${kpi.cls}`}>{kpi.value}</p>
            <p className="text-[11px] text-slate-500 font-semibold">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Level Progress Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black">
          <span className="text-[#081525]">
            {ar
              ? `المستوى الحالي: L${current_level.level_number} ${current_level.name_ar} (${current_level.commission_rate}%)`
              : `Current Level: L${current_level.level_number} ${current_level.name_en} (${current_level.commission_rate}%)`}
          </span>
          <span className="text-[#0084d6]">
            {next_level
              ? ar
                ? `متبقي ${progress.remaining_for_next} عميل للوصول إلى ${next_level.name_ar} (${next_level.commission_rate}%)`
                : `${progress.remaining_for_next} left for ${next_level.name_en} (${next_level.commission_rate}%)`
              : ar
                ? 'أعلى مستوى في البرنامج (30%)'
                : 'Top Partner Level (30%)'}
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-l from-[#0084d6] to-[#0ea5e9] transition-all"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
      </div>

      {/* Inner Profile Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'kyc' as const, label: ar ? 'وثائق التوثيق والهوية' : 'KYC & Documents' },
          { id: 'customers' as const, label: ar ? `العملاء المحالون (${detail.customers.length})` : `Customers (${detail.customers.length})` },
          { id: 'commissions' as const, label: ar ? `سجل العمولات (${detail.commissions.length})` : `Commissions (${detail.commissions.length})` },
          { id: 'history' as const, label: ar ? `الترقيات والتدقيق (${detail.history.length})` : `History & Audit` },
          { id: 'controls' as const, label: ar ? 'الاستثناءات والاحتيال' : 'Overrides & Fraud' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setInnerTab(t.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-black cursor-pointer transition-colors ${
              innerTab === t.id ? 'bg-[#081525] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* INNER TAB 1: KYC & VERIFICATION DOCS */}
      {innerTab === 'kyc' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-1">
              <span className="text-slate-500 font-bold flex items-center gap-1">
                <IdCard size={13} />
                {ar ? 'الرقم القومي / رقم الهوية' : 'National ID Number'}
              </span>
              <p className="font-mono font-black text-sm text-[#081525]" dir="ltr">
                {partner.national_id_number || (ar ? 'لم يُسجل بعد' : 'Not submitted')}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-1">
              <span className="text-slate-500 font-bold flex items-center gap-1">
                <CreditCard size={13} />
                {ar ? 'وسيلة وحساب استلام العمولات' : 'Payout Method & Account'}
              </span>
              <p className="font-black text-[#081525]">
                {partner.payout_method ? (PAYOUT_LABELS[partner.payout_method]?.[ar ? 'ar' : 'en'] || partner.payout_method) : '—'}
              </p>
              <p className="font-mono font-bold text-[#0084d6]" dir="ltr">
                {partner.payout_account || '—'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-1">
              <span className="text-slate-500 font-bold">{ar ? 'قنوات التسويق وتاريخ التقديم' : 'Marketing Channels & Date'}</span>
              <p className="font-bold text-[#081525]">{partner.marketing_channels || '—'}</p>
              <p className="text-[11px] font-mono text-slate-500">{partner.verification_submitted_at || (ar ? 'لم يرسل التوثيق بعد' : 'Not submitted')}</p>
            </div>
          </div>

          {partner.marketing_bio && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <span className="text-slate-500 font-bold block mb-1">{ar ? 'نبذة الشريك:' : 'Partner Bio:'}</span>
              <p className="font-semibold text-slate-800 leading-relaxed">{partner.marketing_bio}</p>
            </div>
          )}

          {/* Uploaded ID Photos */}
          <div className="space-y-2.5">
            <h4 className="font-black text-[#081525]">{ar ? 'صور الهوية / البطاقة المرفوعة' : 'Uploaded Identity Documents'}</h4>
            {!partner.id_front_file_id && !partner.id_back_file_id ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-slate-500 font-bold">
                {ar ? 'لم يقم الشريك برفع صور الهوية بعد.' : 'No ID images uploaded yet.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: ar ? 'الوجه الأمامي للهوية' : 'ID Front', fileId: partner.id_front_file_id },
                  { label: ar ? 'ظهر الهوية' : 'ID Back', fileId: partner.id_back_file_id },
                ]
                  .filter((x) => Boolean(x.fileId))
                  .map((doc) => {
                    const src = `/api/partners/admin/verification-file/${encodeURIComponent(doc.fileId!)}`
                    return (
                      <div key={doc.fileId} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-black text-[#081525]">{doc.label}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setZoomImage(src)}
                              className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-black text-[#0084d6] cursor-pointer"
                            >
                              <ZoomIn size={13} />
                              <span>{ar ? 'تكبير' : 'Zoom'}</span>
                            </button>
                            <a
                              href={src}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                            >
                              <ExternalLink size={12} />
                            </a>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setZoomImage(src)}
                          className="block w-full overflow-hidden rounded-xl border border-slate-200 bg-white cursor-zoom-in"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={src} alt={doc.label} className="w-full h-48 object-contain" />
                        </button>
                      </div>
                    )
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* INNER TAB 2: REFERRED CUSTOMERS */}
      {innerTab === 'customers' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm overflow-x-auto text-xs">
          {detail.customers.length === 0 ? (
            <p className="text-slate-500 text-center py-6 font-bold">
              {ar ? 'لا يوجد عملاء مؤهلون مسجلون لهذا الشريك حتى الآن.' : 'No qualified customers for this partner yet.'}
            </p>
          ) : (
            <table className="w-full text-start">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 px-2 text-start">{ar ? 'العميل' : 'Customer'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'الخدمة' : 'Service'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'المبلغ المدفوع' : 'Paid'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'الحالة' : 'Status'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'تاريخ التأهيل' : 'Qualified At'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {detail.customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 px-2 font-mono font-bold text-[#081525]" dir="ltr">{c.customer_email || c.global_user_id}</td>
                    <td className="py-2.5 px-2 font-bold">{c.service_key}</td>
                    <td className="py-2.5 px-2 font-mono font-black">{c.paid_amount.toLocaleString()} {c.currency}</td>
                    <td className="py-2.5 px-2">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${c.status === 'qualified' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 font-mono text-slate-500">{c.qualified_at || c.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* INNER TAB 3: COMMISSIONS LEDGER */}
      {innerTab === 'commissions' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm overflow-x-auto text-xs">
          {detail.commissions.length === 0 ? (
            <p className="text-slate-500 text-center py-6 font-bold">
              {ar ? 'لا توجد عمولات مسجلة لهذا الشريك حتى الآن.' : 'No commissions recorded for this partner yet.'}
            </p>
          ) : (
            <table className="w-full text-start">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 px-2 text-start">{ar ? 'الدفعة' : 'Payment'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'النوع' : 'Type'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'المبيعات' : 'Gross'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'النسبة' : 'Rate'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'العمولة' : 'Commission'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'الحالة' : 'Status'}</th>
                  <th className="py-2 px-2 text-start">{ar ? 'التاريخ' : 'Date'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {detail.commissions.map((cm) => (
                  <tr key={cm.id}>
                    <td className="py-2.5 px-2 font-mono font-bold">{cm.payment_id}</td>
                    <td className="py-2.5 px-2 font-bold">{cm.payment_type} ({cm.service_key})</td>
                    <td className="py-2.5 px-2 font-mono">{cm.gross_amount.toLocaleString()} {cm.currency}</td>
                    <td className="py-2.5 px-2 font-mono font-bold text-[#0084d6]">{cm.commission_rate}%</td>
                    <td className="py-2.5 px-2 font-mono font-black text-emerald-700">{cm.commission_amount.toLocaleString()} {cm.currency}</td>
                    <td className="py-2.5 px-2 font-black">{cm.status}</td>
                    <td className="py-2.5 px-2 font-mono text-slate-500">{cm.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* INNER TAB 4: LEVEL HISTORY & AUDIT LOGS */}
      {innerTab === 'history' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2.5">
            <h4 className="font-black text-[#081525]">{ar ? 'سجل المستويات والترقيات' : 'Level & Promotion History'}</h4>
            {detail.history.length === 0 ? (
              <p className="text-slate-500">{ar ? 'لا يوجد سجل بعد.' : 'No history yet.'}</p>
            ) : (
              detail.history.map((h) => (
                <div key={h.id} className="border-b border-slate-100 pb-2 space-y-0.5">
                  <div className="flex justify-between font-black">
                    <span>{h.from_level_number ? `L${h.from_level_number} → ` : ''}L{h.to_level_number} ({h.to_commission_rate}%)</span>
                    <span className="font-mono text-slate-500">{h.created_at}</span>
                  </div>
                  {h.reason && <p className="text-slate-600">{h.reason}</p>}
                </div>
              ))
            )}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2.5">
            <h4 className="font-black text-[#081525]">{ar ? 'سجل التدقيق الإداري' : 'Audit Logs'}</h4>
            {detail.audit_logs.length === 0 ? (
              <p className="text-slate-500">{ar ? 'لا يوجد سجل تدقيق بعد.' : 'No audit logs yet.'}</p>
            ) : (
              detail.audit_logs.map((a) => (
                <div key={a.id} className="border-b border-slate-100 pb-2 space-y-0.5">
                  <div className="flex justify-between font-black">
                    <span className="font-mono text-[#0084d6]">{a.action}</span>
                    <span className="font-mono text-slate-500">{a.created_at}</span>
                  </div>
                  <p className="text-slate-600">{a.actor_id} {a.reason ? `· ${a.reason}` : ''}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* INNER TAB 5: MANUAL LEVEL OVERRIDE & FRAUD REVIEW */}
      {innerTab === 'controls' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 text-xs">
          <h4 className="font-black text-[#081525]">
            {ar ? 'تعديل المستوى يدويًا أو تعليق الترقية للمراجعة' : 'Manual Level Override & Fraud Review'}
          </h4>
          <div className="flex flex-wrap gap-2">
            <select
              value={overrideTarget}
              onChange={(e) => setOverrideTarget(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 font-bold"
            >
              <option value="">{ar ? 'اختر مستوى للاستثناء…' : 'Select level override…'}</option>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  L{l.level_number} · {ar ? l.name_ar : l.name_en} ({l.commission_rate}%)
                </option>
              ))}
            </select>
            <input
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder={ar ? 'سبب موثق إلزامي…' : 'Mandatory documented reason…'}
              className="flex-1 min-w-[200px] rounded-xl border border-slate-300 px-3 py-2"
            />
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => void submitOverride()}
              className="rounded-xl bg-[#081525] text-white px-4 py-2 font-black cursor-pointer"
            >
              {ar ? 'تطبيق وتوثيق' : 'Apply & Log'}
            </button>
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => void submitOverride(partner.fraud_review_flag !== 1)}
              className="rounded-xl border border-amber-300 bg-amber-50 text-amber-900 px-4 py-2 font-black cursor-pointer"
            >
              {partner.fraud_review_flag === 1 ? (ar ? 'فك تعليق المراجعة' : 'Clear Flag') : (ar ? 'تعليق للمراجعة' : 'Flag Review')}
            </button>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Zooming ID Image */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setZoomImage(null)}
        >
          <div className="relative max-w-4xl w-full rounded-2xl bg-white p-3" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setZoomImage(null)}
              aria-label={ar ? 'إغلاق' : 'Close'}
              className="absolute top-3 end-3 rounded-xl bg-slate-900 text-white p-2 cursor-pointer"
            >
              <X size={18} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={zoomImage} alt={ar ? 'صورة الهوية' : 'ID document'} className="w-full max-h-[82vh] object-contain rounded-xl" />
          </div>
        </div>
      )}
    </div>
  )
}
