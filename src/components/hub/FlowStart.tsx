import { Monitor, ArrowDownToLine } from 'lucide-react'

type Plan = { status: string; expires_at: number | null; starts_at: number | null }
type Pending = { status: string; orderNumber: string }

export function flowAction(plans: Plan[], pending: Pending | undefined, available: boolean, now: number) {
  const valid = plans.find(p => ['active', 'awaiting_activation'].includes(p.status)
    && (p.starts_at == null || p.starts_at <= now) && (p.expires_at == null || p.expires_at > now))
  if (valid) return available ? 'download' : 'waiting'
  if (pending) return 'track'
  if (plans.some(p => p.status === 'suspended' || (p.starts_at != null && p.starts_at > now))) return 'support'
  return plans.length ? 'renew' : 'start'
}

export default function FlowStart({ ar, plans, pending, release, now, open }: {
  ar: boolean; plans: Plan[]; pending?: Pending; release?: { id: string; version: string }
  now: number; open: () => void
}) {
  const t = (a: string, b: string) => ar ? a : b
  const action = flowAction(plans, pending, !!release, now)
  const review = pending?.status === 'under_review'
  const [title, detail, label] = {
    start: [t('ابدأ مع دعيدر فلو','Get started with Flow'), t('فلو مشمول في اشتراك D_hub مع متجري وباقي خدمات هب.','Flow is included with your D_hub membership.'), t('اشتراك D_hub','D_hub membership')],
    track: [review ? t('طلبك قيد المراجعة','Order under review') : pending?.status === 'needs_info' ? t('مطلوب استكمال بيانات','More information needed') : t('في انتظار التحويل','Awaiting transfer'), t('رقم الطلب ','Order ') + pending?.orderNumber, t('متابعة الطلب','View order')],
    download: [t('برنامج فلو جاهز للتنزيل','Flow is ready to download'), t('نزّل البرنامج على جهاز ويندوز، ثم افتحه من جهازك. تفاصيل التفعيل في حسابك.','Install on Windows, then open the app on your device. See your account for activation.'), t('تنزيل الإصدار ','Download version ') + release?.version],
    waiting: [t('لم يُنشر إصدار للتنزيل بعد','No release published yet'), t('اشتراكك مسجّل. لا تحتاج لطلب جديد.','Your subscription is recorded. No new order is needed.'), t('تواصل مع الدعم','Contact support')],
    renew: [t('انتهى الاشتراك','Subscription expired'), t('جدّد اشتراك D_hub من صفحة الاشتراكات.','Renew D_hub from Subscriptions.'), t('طلب تجديد عبر واتساب','Request renewal via WhatsApp')],
    support: [t('الاشتراك غير متاح حاليًا','Subscription unavailable'), t('راجع موعد بدء الاشتراك أو حالته مع الدعم.','Check the start date or status with support.'), t('تواصل مع الدعم','Contact support')],
  }[action]
  const style = 'inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-200'
  const message = action === 'renew' ? t('أريد تجديد اشتراك دعيدر فلو','Please renew my Daidar Flow subscription') : t('أحتاج مساعدة في تشغيل دعيدر فلو','I need help with Daidar Flow')
  return <section className="rounded-2xl bg-gradient-to-bl from-sky-900 to-slate-950 p-6 text-white sm:p-8">
    <div className="flex items-center gap-2 text-sm font-bold text-cyan-200"><Monitor size={19}/>Daidar Flow · Windows</div>
    <h2 className="mt-5 text-2xl font-black">{title}</h2>
    <p className="mb-6 mt-2 text-sm leading-7 text-slate-200">{detail}</p>
    {action === 'download' && release
      ? <a className={style} href={'/api/hub/download/' + encodeURIComponent(release.id)}><ArrowDownToLine size={18}/>{label}</a>
      : action === 'start' || action === 'renew' ? <a className={style} href={'/'+(ar?'ar':'en')+'/hub/subscriptions'}>{ar?'اشتراك D_hub':'D_hub membership'}</a> : action === 'track'
        ? <button type="button" className={style} onClick={open}>{label}</button>
        : <a className={style} href={'https://wa.me/201092912431?text=' + encodeURIComponent(message)} target="_blank" rel="noopener noreferrer">{label}</a>}
  </section>
}
