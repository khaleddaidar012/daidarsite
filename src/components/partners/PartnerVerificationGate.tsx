'use client'

import React, { useState } from 'react'
import {
  ShieldCheck,
  Upload,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  RefreshCw,
  MessageCircle,
  CreditCard,
  IdCard,
  Loader2,
  Lock,
} from 'lucide-react'
import type { PartnerProfile } from '../../../shared/partners-types'
import { buildDaidarSupportWhatsAppUrl } from '../../../shared/whatsapp'

const CHANNEL_OPTIONS = [
  { id: 'facebook', ar: 'فيسبوك وصفحات التجار', en: 'Facebook & Merchant Pages' },
  { id: 'whatsapp', ar: 'واتساب والتواصل المباشر', en: 'WhatsApp Direct Outreach' },
  { id: 'tiktok_reels', ar: 'تيك توك وريلز', en: 'TikTok & Reels' },
  { id: 'field_sales', ar: 'زيارات ميدانية للمحلات', en: 'Field Visits to Shops' },
  { id: 'b2b_sales', ar: 'مبيعات شركات ومصانع', en: 'B2B & Factory Sales' },
  { id: 'content_blog', ar: 'محتوى ويوتيوب / مدونة', en: 'Content / YouTube / Blog' },
]

const COUNTRIES = [
  { code: 'EG', ar: 'مصر', en: 'Egypt' },
  { code: 'SA', ar: 'السعودية', en: 'Saudi Arabia' },
  { code: 'AE', ar: 'الإمارات', en: 'UAE' },
  { code: 'JO', ar: 'الأردن', en: 'Jordan' },
  { code: 'KW', ar: 'الكويت', en: 'Kuwait' },
  { code: 'QA', ar: 'قطر', en: 'Qatar' },
  { code: 'OM', ar: 'عُمان', en: 'Oman' },
  { code: 'BH', ar: 'البحرين', en: 'Bahrain' },
  { code: 'OTHER', ar: 'دولة أخرى', en: 'Other' },
]

async function compressImageToBase64(file: File): Promise<{ mimeType: string; base64: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'))
    reader.readAsDataURL(file)
  })

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error('ملف الصورة تالف أو غير مدعوم'))
    el.src = dataUrl
  })

  const maxSide = 1080
  let { width, height } = img
  if (width > maxSide || height > maxSide) {
    const ratio = Math.min(maxSide / width, maxSide / height)
    width = Math.max(1, Math.round(width * ratio))
    height = Math.max(1, Math.round(height * ratio))
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('تعذر معالجة الصورة في المتصفح')
  ctx.drawImage(img, 0, 0, width, height)

  const compressedUrl = canvas.toDataURL('image/jpeg', 0.8)
  return {
    mimeType: 'image/jpeg',
    base64: compressedUrl,
  }
}

export function PartnerVerificationGate({
  partner,
  locale,
  onSubmitted,
  isAdminPreview = false,
}: {
  partner: PartnerProfile
  locale: 'ar' | 'en'
  onSubmitted: () => Promise<void> | void
  isAdminPreview?: boolean
}) {
  const ar = locale === 'ar'
  const status = isAdminPreview ? 'pending_verification' : partner.approval_status

  const [fullName, setFullName] = useState(partner.full_name || '')
  const [phone, setPhone] = useState(partner.phone || '')
  const [whatsapp, setWhatsapp] = useState(partner.whatsapp || partner.phone || '')
  const [country, setCountry] = useState(partner.country || 'EG')
  const [city, setCity] = useState(partner.city || '')
  const [nationalId, setNationalId] = useState(partner.national_id_number || '')
  const [idFrontFileId, setIdFrontFileId] = useState(partner.id_front_file_id || '')
  const [idBackFileId, setIdBackFileId] = useState(partner.id_back_file_id || '')
  const [frontPreview, setFrontPreview] = useState(
    partner.id_front_file_id ? `/api/partners/verification-file/${encodeURIComponent(partner.id_front_file_id)}` : ''
  )
  const [backPreview, setBackPreview] = useState(
    partner.id_back_file_id ? `/api/partners/verification-file/${encodeURIComponent(partner.id_back_file_id)}` : ''
  )
  const [payoutMethod, setPayoutMethod] = useState(partner.payout_method || 'instapay')
  const [payoutAccount, setPayoutAccount] = useState(partner.payout_account || '')
  const [selectedChannels, setSelectedChannels] = useState<string[]>(() =>
    partner.marketing_channels ? partner.marketing_channels.split(',').map((s) => s.trim()).filter(Boolean) : ['facebook', 'whatsapp']
  )
  const [marketingBio, setMarketingBio] = useState(partner.marketing_bio || '')
  const [agreedTerms, setAgreedTerms] = useState(false)

  const [uploadingSide, setUploadingSide] = useState<'id_front' | 'id_back' | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const supportUrl = buildDaidarSupportWhatsAppUrl(
    ar
      ? `مرحبًا فريق دعيدر، أتابع حالة توثيق حسابي في شركاء دعيدر (${partner.email}).`
      : `Hello Daidar team, following up on my Daidar Partners account verification (${partner.email}).`
  )

  const handleFileChange = async (side: 'id_front' | 'id_back', file?: File | null) => {
    if (!file) return
    if (isAdminPreview) {
      setError(ar ? 'أنت في وضع المعاينة الإدارية فقط — لا يتم رفع ملفات أثناء المعاينة.' : 'Admin preview mode only — uploads are disabled.')
      return
    }
    setError('')
    setUploadingSide(side)
    try {
      const { mimeType, base64 } = await compressImageToBase64(file)
      const res = await fetch('/api/partners/verification/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doc_side: side, mime_type: mimeType, data_base64: base64 }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || (ar ? 'فشل رفع صورة الهوية' : 'Failed to upload ID photo'))
      if (side === 'id_front') {
        setIdFrontFileId(data.file_id)
        setFrontPreview(base64)
      } else {
        setIdBackFileId(data.file_id)
        setBackPreview(base64)
      }
    } catch (err: any) {
      setError(err?.message || (ar ? 'تعذر رفع الصورة' : 'Could not upload image'))
    } finally {
      setUploadingSide(null)
    }
  }

  const toggleChannel = (label: string) => {
    setSelectedChannels((prev) => (prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isAdminPreview) {
      setError(ar ? 'أنت في وضع المعاينة الإدارية — هذا هو النموذج الذي يملؤه الشريك الجديد.' : 'Admin preview mode — this is the form new partners fill.')
      return
    }
    if (!agreedTerms) {
      setError(ar ? 'يرجى الموافقة على شروط وسياسات برنامج شركاء دعيدر قبل الإرسال.' : 'Please agree to the Daidar Partners terms before submitting.')
      return
    }
    setError('')
    setSuccessMsg('')
    setSubmitting(true)
    try {
      const res = await fetch('/api/partners/verification/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          whatsapp: whatsapp || phone,
          country,
          city,
          national_id_number: nationalId,
          id_front_file_id: idFrontFileId,
          id_back_file_id: idBackFileId || null,
          payout_method: payoutMethod,
          payout_account: payoutAccount,
          marketing_channels: selectedChannels.join(', '),
          marketing_bio: marketingBio,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || (ar ? 'تعذر إرسال طلب التوثيق' : 'Could not submit verification'))
      setSuccessMsg(ar ? 'تم إرسال طلب توثيق حسابك بنجاح!' : 'Verification submitted successfully!')
      await onSubmitted()
    } catch (err: any) {
      setError(err?.message || (ar ? 'حدث خطأ أثناء الإرسال' : 'Submission error'))
    } finally {
      setSubmitting(false)
    }
  }

  // STATE A: PENDING ADMIN APPROVAL
  if (status === 'pending_approval') {
    return (
      <div dir={ar ? 'rtl' : 'ltr'} className="mx-auto max-w-3xl space-y-5">
        <section className="overflow-hidden rounded-3xl border border-amber-200 bg-white dark:bg-slate-900 shadow-sm">
          <div className="bg-gradient-to-br from-[#071B33] via-[#0c2d56] to-[#0284c7] p-6 sm:p-8 text-white space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 border border-amber-300/40 px-3.5 py-1 text-xs font-black text-amber-200">
              <Clock3 size={14} />
              <span>{ar ? 'قيد المراجعة والاعتماد من الإدارة' : 'Pending Administration Approval'}</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-black leading-snug">
              {ar ? 'تم استلام بيانات توثيق حسابك بنجاح!' : 'Your verification has been submitted!'}
            </h1>
            <p className="text-sm text-sky-100/90 leading-relaxed max-w-2xl">
              {ar
                ? 'فريق إدارة دعيدر يراجع حاليًا بياناتك وصورة الهوية. بمجرد الموافقة سيتفعّل حساب الشريك ورابط الإحالة الخاص بك وتُفتح لك بوابة شركاء دعيدر والأكاديمية بالكامل.'
                : 'Daidar administration is reviewing your identity documents and payout details. Once approved, your personal referral link and full Partner Portal will unlock automatically.'}
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            {/* Step Progress */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {[
                { done: true, title: ar ? '1. إنشاء الحساب' : '1. Account Created', desc: partner.email },
                { done: true, title: ar ? '2. رفع التوثيق والهوية' : '2. KYC Uploaded', desc: ar ? 'تم الاستلام بنجاح' : 'Received' },
                { done: false, active: true, title: ar ? '3. موافقة الإدارة' : '3. Admin Approval', desc: ar ? 'قيد المراجعة الآن' : 'Under review' },
              ].map((s, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl border p-3.5 ${
                    s.done
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                      : 'border-amber-200 bg-amber-50/70 text-amber-950'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-black">
                    {s.done ? <CheckCircle2 size={15} className="text-emerald-600" /> : <Clock3 size={15} className="text-amber-600" />}
                    <span>{s.title}</span>
                  </div>
                  <p className="mt-1 text-[11px] opacity-80 truncate">{s.desc}</p>
                </div>
              ))}
            </div>

            {/* Submitted Data Summary */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 font-bold">{ar ? 'الاسم الكامل:' : 'Full Name:'}</span>
                <p className="font-black text-[#081525] mt-0.5">{partner.full_name}</p>
              </div>
              <div>
                <span className="text-slate-500 font-bold">{ar ? 'رقم الهاتف / الواتساب:' : 'Phone / WhatsApp:'}</span>
                <p className="font-mono font-bold text-[#081525] mt-0.5" dir="ltr">{partner.phone || '—'}</p>
              </div>
              <div>
                <span className="text-slate-500 font-bold">{ar ? 'المدينة / الدولة:' : 'City / Country:'}</span>
                <p className="font-bold text-[#081525] mt-0.5">{partner.city || '—'} ({partner.country})</p>
              </div>
              <div>
                <span className="text-slate-500 font-bold">{ar ? 'وسيلة استلام العمولات:' : 'Payout Method:'}</span>
                <p className="font-bold text-[#081525] mt-0.5">
                  {partner.payout_method || '—'} · <span dir="ltr" className="font-mono">{partner.payout_account || '—'}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => void onSubmitted()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#081525] hover:bg-[#132d4e] text-white px-5 text-xs font-black cursor-pointer"
              >
                <RefreshCw size={15} />
                <span>{ar ? 'تحديث حالة الموافقة' : 'Check Approval Status'}</span>
              </button>
              <a
                href={supportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5b] text-white px-5 text-xs font-black"
              >
                <MessageCircle size={15} />
                <span>{ar ? 'تواصل مع الإدارة عبر واتساب' : 'Message Support on WhatsApp'}</span>
              </a>
            </div>
          </div>
        </section>
      </div>
    )
  }

  // STATE B: SUSPENDED
  if (status === 'suspended') {
    return (
      <div dir={ar ? 'rtl' : 'ltr'} className="mx-auto max-w-2xl">
        <section className="rounded-3xl border border-rose-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-100 text-rose-700">
            <Lock size={26} />
          </span>
          <h1 className="text-xl font-black text-rose-950">
            {ar ? 'حساب الشريك موقوف حاليًا' : 'Partner Account Suspended'}
          </h1>
          {partner.rejection_reason && (
            <p className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs font-bold text-rose-900">
              {ar ? 'السبب الموضح من الإدارة: ' : 'Admin Note: '}
              {partner.rejection_reason}
            </p>
          )}
          <a
            href={supportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#25D366] text-white px-5 text-xs font-black"
          >
            <MessageCircle size={15} />
            <span>{ar ? 'التواصل مع الإدارة' : 'Contact Administration'}</span>
          </a>
        </section>
      </div>
    )
  }

  // STATE C: PENDING VERIFICATION OR REJECTED (NEEDS KYC SUBMISSION)
  return (
    <div dir={ar ? 'rtl' : 'ltr'} className="mx-auto max-w-4xl space-y-6">
      {/* Header Banner */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#04142c] via-[#07264e] to-[#0284c7] p-6 sm:p-8 text-white shadow-lg">
        <div className="space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-black text-sky-100">
            <ShieldCheck size={14} className="text-[#38bdf8]" />
            <span>{ar ? 'توثيق حساب شركاء دعيدر (إلزامي قبل التفعيل)' : 'Daidar Partners Account Verification (Required)'}</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-black leading-snug">
            {ar ? 'وثّق حسابك لبدء العمل كشريك معتمد في دعيدر' : 'Verify Your Account to Activate Your Partner Portal'}
          </h1>
          <p className="text-xs sm:text-sm text-sky-100/90 leading-relaxed max-w-2xl">
            {ar
              ? 'لحماية الشركاء والعملاء وضمان تحويل العمولات (من 20% حتى 30%) بدقة، يرجى استكمال بيانات التوثيق ورفع صورة الهوية لمراجعتها واعتمادها من إدارة دعيدر.'
              : 'To protect merchants and ensure accurate commission payouts (20%–30%), please submit your verification details and ID document for admin review.'}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          {[
            { num: '1', label: ar ? 'إنشاء حساب دعيدر هب' : 'Daidar Hub Account', done: true },
            { num: '2', label: ar ? 'توثيق الهوية ووسيلة القبض' : 'Identity & Payout KYC', active: true },
            { num: '3', label: ar ? 'موافقة الإدارة وتفعيل الرابط' : 'Admin Approval & Activation', done: false },
          ].map((step) => (
            <div
              key={step.num}
              className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 backdrop-blur-md ${
                step.done
                  ? 'border-emerald-300/40 bg-emerald-500/20 text-emerald-100'
                  : step.active
                    ? 'border-sky-300/60 bg-white/15 text-white'
                    : 'border-white/15 bg-white/5 text-sky-100/75'
              }`}
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/20 text-[11px] font-black">
                {step.done ? '✓' : step.num}
              </span>
              <span className="font-extrabold">{step.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Rejection Notice if Rejected Previously */}
      {status === 'rejected' && partner.rejection_reason && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3 text-xs text-rose-950">
          <AlertTriangle size={18} className="shrink-0 text-rose-600 mt-0.5" />
          <div className="space-y-1">
            <strong className="font-black block">
              {ar ? 'تم إعادة طلب التوثيق للتعديل:' : 'Verification Returned for Updates:'}
            </strong>
            <p className="font-semibold leading-relaxed">{partner.rejection_reason}</p>
          </div>
        </div>
      )}

      {/* KYC Verification Form */}
      <form onSubmit={handleSubmit} className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        {error && (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-bold text-rose-800">
            {error}
          </div>
        )}
        {successMsg && (
          <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-800">
            {successMsg}
          </div>
        )}

        {/* Section 1: Personal Identity */}
        <div className="space-y-4">
          <h2 className="text-sm font-black text-[#081525] flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <IdCard size={17} className="text-[#0084d6]" />
            <span>{ar ? '1. البيانات الشخصية وتوثيق الهوية' : '1. Personal & Identity Details'}</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1.5">
              <span className="font-black text-slate-700">{ar ? 'الاسم الكامل (كما في البطاقة) *' : 'Full Legal Name *'}</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={ar ? 'الاسم الثلاثي أو الرباعي' : 'Your full name'}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 font-bold text-[#081525] focus:outline-none focus:ring-2 focus:ring-[#0084d6]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-black text-slate-700">{ar ? 'الرقم القومي / رقم الهوية *' : 'National ID / Passport Number *'}</span>
              <input
                type="text"
                required
                dir="ltr"
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                placeholder="29901011234567"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 font-mono font-bold text-[#081525] focus:outline-none focus:ring-2 focus:ring-[#0084d6]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-black text-slate-700">{ar ? 'رقم الهاتف *' : 'Phone Number *'}</span>
              <input
                type="tel"
                required
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01012345678"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 font-mono font-bold text-[#081525] focus:outline-none focus:ring-2 focus:ring-[#0084d6]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-black text-slate-700">{ar ? 'رقم الواتساب (للتواصل الفوري)' : 'WhatsApp Number'}</span>
              <input
                type="tel"
                dir="ltr"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder={ar ? 'نفس رقم الهاتف إن لم يتغير' : 'Same as phone if unchanged'}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 font-mono font-bold text-[#081525] focus:outline-none focus:ring-2 focus:ring-[#0084d6]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-black text-slate-700">{ar ? 'الدولة *' : 'Country *'}</span>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 font-bold text-[#081525]"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {ar ? c.ar : c.en}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-black text-slate-700">{ar ? 'المحافظة / المدينة *' : 'Governorate / City *'}</span>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={ar ? 'مثال: القاهرة، دمياط، الإسكندرية…' : 'e.g., Cairo, Damietta, Alexandria…'}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 font-bold text-[#081525] focus:outline-none focus:ring-2 focus:ring-[#0084d6]"
              />
            </label>
          </div>

          {/* ID Image Uploads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {[
              {
                side: 'id_front' as const,
                title: ar ? 'صورة البطاقة / الهوية (الوجه الأمامي) *' : 'ID Card Front Photo *',
                required: true,
                preview: frontPreview,
                uploaded: Boolean(idFrontFileId),
              },
              {
                side: 'id_back' as const,
                title: ar ? 'صورة ظهر البطاقة (اختياري / موصى به)' : 'ID Card Back Photo (Optional)',
                required: false,
                preview: backPreview,
                uploaded: Boolean(idBackFileId),
              },
            ].map((slot) => (
              <div
                key={slot.side}
                className={`rounded-2xl border-2 border-dashed p-4 space-y-3 text-center transition-colors ${
                  slot.uploaded ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-300 bg-slate-50/60'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black text-[#081525]">{slot.title}</span>
                  {slot.uploaded && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-black">
                      <CheckCircle2 size={14} />
                      <span>{ar ? 'تم الرفع' : 'Uploaded'}</span>
                    </span>
                  )}
                </div>

                {slot.preview ? (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white max-h-40">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={slot.preview} alt={slot.title} className="w-full h-36 object-contain" />
                  </div>
                ) : (
                  <div className="py-5 text-slate-400">
                    <Upload size={26} className="mx-auto mb-1.5" />
                    <p className="text-[11px] font-bold">{ar ? 'صورة واضحة بصيغة JPG أو PNG' : 'Clear JPG or PNG photo'}</p>
                  </div>
                )}

                <label className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 px-4 text-xs font-black text-[#081525] cursor-pointer">
                  {uploadingSide === slot.side ? (
                    <>
                      <Loader2 size={14} className="animate-spin text-[#0084d6]" />
                      <span>{ar ? 'جارٍ الرفع الآمن…' : 'Uploading securely…'}</span>
                    </>
                  ) : (
                    <>
                      <Upload size={14} className="text-[#0084d6]" />
                      <span>{slot.uploaded ? (ar ? 'تغيير الصورة' : 'Replace Photo') : (ar ? 'اختر صورة الهوية' : 'Choose Photo')}</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploadingSide !== null}
                    onChange={(e) => void handleFileChange(slot.side, e.target.files?.[0])}
                  />
                </label>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <Lock size={12} className="text-emerald-600 shrink-0" />
            <span>
              {ar
                ? 'تُحفظ صورة الهوية بصورة خاصة ومشفّرة ولا يطلع عليها سوى إدارة دعيدر لأغراض التوثيق وصرف العمولات فقط.'
                : 'Your ID document is stored privately and visible only to Daidar administration for verification.'}
            </span>
          </p>
        </div>

        {/* Section 2: Payout & Marketing Channels */}
        <div className="space-y-4">
          <h2 className="text-sm font-black text-[#081525] flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <CreditCard size={17} className="text-[#0084d6]" />
            <span>{ar ? '2. استلام العمولات وطريقة التسويق' : '2. Payout Details & Marketing Channels'}</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1.5">
              <span className="font-black text-slate-700">{ar ? 'وسيلة استلام العمولات المفضلة *' : 'Preferred Payout Method *'}</span>
              <select
                value={payoutMethod}
                onChange={(e) => setPayoutMethod(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 font-bold text-[#081525]"
              >
                <option value="instapay">{ar ? 'إنستا باي (InstaPay)' : 'InstaPay'}</option>
                <option value="vodafone_cash">{ar ? 'فودافون كاش (Vodafone Cash)' : 'Vodafone Cash'}</option>
                <option value="bank_transfer">{ar ? 'تحويل بنكي (IBAN / رقم الحساب)' : 'Bank Transfer'}</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-black text-slate-700">{ar ? 'رقم المحفظة / عنوان إنستا باي / الحساب البنكي *' : 'Payout Wallet / InstaPay / Bank Account *'}</span>
              <input
                type="text"
                required
                dir="ltr"
                value={payoutAccount}
                onChange={(e) => setPayoutAccount(e.target.value)}
                placeholder={payoutMethod === 'instapay' ? 'name@instapay / 010...' : '010... / EG...'}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3.5 font-mono font-bold text-[#081525] focus:outline-none focus:ring-2 focus:ring-[#0084d6]"
              />
            </label>
          </div>

          <div className="space-y-2 text-xs">
            <span className="font-black text-slate-700 block">{ar ? 'كيف ستسوق لخدمات دعيدر ومتجري؟ *' : 'How will you promote Daidar & Matjari? *'}</span>
            <div className="flex flex-wrap gap-2">
              {CHANNEL_OPTIONS.map((ch) => {
                const active = selectedChannels.includes(ch.id)
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChannel(ch.id)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-black border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#0084d6] bg-sky-50 text-[#0084d6]'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {ar ? ch.ar : ch.en}
                  </button>
                )
              })}
            </div>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="font-black text-slate-700">{ar ? 'نبذة مختصرة عن خبرتك أو صفحتك (اختياري)' : 'Short Bio or Page Link (Optional)'}</span>
            <textarea
              rows={3}
              value={marketingBio}
              onChange={(e) => setMarketingBio(e.target.value)}
              placeholder={ar ? 'مثال: أعمل مع أصحاب محلات الملابس والأثاث في دمياط والقاهرة…' : 'Tell us about your audience or sales experience…'}
              className="w-full rounded-xl border border-slate-300 p-3 font-medium text-[#081525] focus:outline-none focus:ring-2 focus:ring-[#0084d6]"
            />
          </label>
        </div>

        {/* Terms & Submit */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <label className="flex items-start gap-2.5 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => setAgreedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#0084d6]"
            />
            <span>
              {ar
                ? 'أقر بصحة البيانات ووثيقة الهوية المرفوعة، وأوافق على سياسة برنامج شركاء دعيدر (الالتزام بالأسعار الرسمية، ومنع الإحالة الذاتية أو الحسابات الوهمية).'
                : 'I confirm all submitted identity details are accurate and agree to the Daidar Partners policy (official pricing, no self-referrals or fake accounts).'}
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting || uploadingSide !== null}
            className="w-full sm:w-auto inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-[#0084d6] to-[#0ea5e9] hover:opacity-95 text-white px-7 text-sm font-black shadow-md cursor-pointer disabled:opacity-50"
          >
            {submitting ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={17} />}
            <span>{submitting ? (ar ? 'جارٍ إرسال طلب التوثيق…' : 'Submitting…') : (ar ? 'إرسال طلب التوثيق للموافقة' : 'Submit Verification for Approval')}</span>
          </button>
        </div>
      </form>
    </div>
  )
}
