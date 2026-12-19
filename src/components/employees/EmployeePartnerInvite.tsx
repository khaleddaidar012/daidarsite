
'use client'

import { useEffect, useState } from 'react'
import { Link2 } from 'lucide-react'
import { libraryRequest } from '@/components/partners/AcademyLibrary'

type Invite = { url: string; referred: number; approved: number; bonus_piasters: number }

export function EmployeePartnerInvite() {
  const [invite, setInvite] = useState<Invite>()
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let mounted = true
    setError('')
    libraryRequest<Invite>('/api/employee/partner-invite')
      .then(data => { if (mounted) setInvite(data) })
      .catch(err => { if (mounted) setError(err.message) })
    return () => { mounted = false }
  }, [refresh])

  return <section className="space-y-3 rounded-2xl border bg-white p-5 text-slate-900">
    <h2 className="flex items-center gap-2 text-lg font-black"><Link2 size={20} />دعوة أصدقائك لشركاء دعيدر</h2>
    <p className="text-sm text-slate-700">دعيدر بتحسب لك مكافأة إضافية قدرها 5٪ من عمولات البيع المؤكدة للأصدقاء اللي سجلوا من رابطك. عمولة صديقك بتفضل كاملة.</p>
    {error && <p role="alert" className="text-sm text-red-700">{error} <button type="button" className="underline" onClick={() => setRefresh(refresh + 1)}>حاول مرة أخرى</button></p>}
    {!invite && !error && <p role="status" className="text-sm">جارٍ تحميل رابطك…</p>}
    {invite && <>
      <div className="flex flex-wrap items-center gap-2">
        <input dir="ltr" readOnly value={invite.url} aria-label="رابط الدعوة الخاص بك" className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm" onFocus={event => event.currentTarget.select()} />
        <button type="button" className="min-h-11 rounded-xl bg-sky-700 px-4 text-sm font-bold text-white" onClick={async () => {
          try { await navigator.clipboard.writeText(invite.url); setCopied(true) } catch { setError('حدد الرابط وانسخه من الحقل.') }
        }}>{copied ? 'تم النسخ' : 'نسخ رابط الدعوة'}</button>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl bg-slate-50 p-3">المسجلون من رابطك <strong className="block">{invite.referred}</strong></div>
        <div className="rounded-xl bg-slate-50 p-3">الشركاء المعتمدون <strong className="block">{invite.approved}</strong></div>
        <div className="rounded-xl bg-slate-50 p-3">المكافآت المحتسبة <strong className="block">{(invite.bonus_piasters / 100).toLocaleString('ar-EG', { maximumFractionDigits: 2 })} ج.م</strong></div>
      </div>
    </>}
  </section>
}
