'use client'

import { useState } from 'react'
import { Check, Copy, Share2, UserPlus } from 'lucide-react'
import type { PartnerJourneyPayload } from '../../../shared/partners-types'

type Invite = NonNullable<PartnerJourneyPayload['friend_invite']>

export function FriendInviteCard({ invite, ar }: { invite: Invite; ar: boolean }) {
  const [status, setStatus] = useState<'copied' | 'error' | ''>('')
  const t = (arabic: string, english: string) => ar ? arabic : english
  const message = t('انضم لشركاء دعيدر من رابط دعوتي وابدأ تسويق خدمات دعيدر. عمولتك بتوصلك كاملة.',
    'Join Daidar Partners through my invitation and keep your full sales commission.')
  const number = (value: number) => value.toLocaleString(ar ? 'ar-EG' : 'en-EG', { maximumFractionDigits: 2 })
  const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold'
  async function copy() {
    try {
      await navigator.clipboard.writeText(invite.url)
      setStatus('copied')
    } catch { setStatus('error') }
  }

  return <section className="space-y-4 rounded-3xl border border-sky-200 bg-white p-5 shadow-sm dark:border-sky-900 dark:bg-slate-900 sm:p-6">
    <div className="flex items-center gap-3">
      <span className="rounded-xl bg-sky-100 p-3 text-sky-800"><UserPlus size={21} aria-hidden /></span>
      <h3 className="text-lg font-black">{t('دعوة صديق', 'Invite a friend')}</h3>
      <span className="ms-auto rounded-full bg-emerald-50 px-3 py-1 text-sm font-black text-emerald-800">{t('مكافأة ٥٪', '5% bonus')}</span>
    </div>
    <p className="text-sm leading-7 text-slate-700 dark:text-slate-200">
      {t('ادعُ صديقك ينضم لشركاء دعيدر. دعيدر بتدفع لك ٥٪ من عمولات مبيعاته المعتمدة، وصديقك بياخد عمولته كاملة.',
        'Invite a new Daidar partner. Daidar pays you 5% of their approved sales commissions. Your friend keeps their full commission.')}
    </p>
    <div className="grid grid-cols-3 gap-2">
      {[
        [t('المسجلون', 'Joined'), number(invite.referred)],
        [t('المعتمدون', 'Approved'), number(invite.approved)],
        [t('صافي المكافآت', 'Net bonus'), number(invite.bonus_piasters / 100) + t(' ج.م', ' EGP')],
      ].map(([label, value]) => <div key={label} className="rounded-xl bg-sky-50 p-3 dark:bg-sky-950">
        <span className="text-xs">{label}</span><strong className="mt-1 block text-lg">{value}</strong>
      </div>)}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <input readOnly dir="ltr" aria-label={t('رابط دعوة صديق', 'Friend invitation URL')} value={invite.url}
        onFocus={event => event.currentTarget.select()}
        className="min-h-11 w-full min-w-0 rounded-xl border bg-transparent px-3 text-sm sm:flex-1" />
      <button type="button" onClick={copy} className={button + ' bg-sky-700 text-white hover:bg-sky-800'}>
        {status === 'copied' ? <Check size={16} /> : <Copy size={16} />}
        {status === 'copied' ? t('تم النسخ', 'Copied') : t('نسخ الدعوة', 'Copy invite')}
      </button>
      <a href={'https://wa.me/?text=' + encodeURIComponent(message + '\n' + invite.url)} target="_blank" rel="noopener noreferrer"
        className={button + ' border border-emerald-300 text-emerald-800 dark:text-emerald-300'}>
        <Share2 size={16} />{t('واتساب', 'WhatsApp')}
      </a>
    </div>
    {status === 'error' && <p role="alert">{t('حدّد الرابط وانسخه من الحقل.', 'Select the link and copy it from the field.')}</p>}
    <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
      {t('مثال لو صديقك كسب ٢٠٠ جنيه، بياخد الـ٢٠٠ كاملة وإنت بتكسب ١٠ جنيه. المكافأة للدعوات المباشرة فقط، وتُلغى عند استرداد الدفعة. التسجيل وحده من غير بيع ملوش مكافأة.',
        'If your friend earns 200 EGP, they keep 200 EGP and you earn 10 EGP. Direct invites only. Refunds reverse the bonus. Signup alone earns nothing.')}
    </p>
  </section>
}
