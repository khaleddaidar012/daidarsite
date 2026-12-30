'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays } from 'lucide-react'
import type { HubAccountData } from '../../providers/HubAuthProvider'
import type { HubOffer } from '../../../../shared/dhub-plan'
import s from './welcome.module.css'

function validDate(value?: number | null): value is number {
  return typeof value === 'number' && value > 0 && Number.isFinite(new Date(value).getTime())
}

// Only the verified D_hub entitlement represents a bundled subscription.
// A store trial or a standalone Flow licence must not be promoted to one.
export function membershipSummary(account: HubAccountData, now: number) {
  const records = account.entitlements?.filter(e => e.system === 'd_hub' && e.plan === 'D_hub')
  const unknown = { status: 'unknown', end: null } as const
  if (!records || account.unavailable.includes('hub')) return unknown
  const sorted = records.sort((a,b) => (b.expires_at ?? 0) - (a.expires_at ?? 0))
  const live = sorted.find(e => e.status === 'active' && validDate(e.expires_at) && e.expires_at > now &&
    e.starts_at != null && Number.isFinite(e.starts_at) && e.starts_at <= now)
  if (live) return { status: 'active', end: live.expires_at } as const
  const latest = sorted[0]
  if (latest) {
    const end = latest.expires_at
    if (latest.status === 'suspended' || latest.status === 'cancelled') return { status:'inactive', end:null } as const
    if (!validDate(end)) return unknown
    if (end <= now) return { status:'expired', end } as const
    if (latest.status === 'trial' && (latest.starts_at ?? 0) <= now) return { status:'trial', end } as const
    // A revoked subscription can have an end date in the future.
    if (latest.status === 'expired') return { status:'inactive', end:null } as const
    return unknown
  }
  const trial = account.services.find(service => service.system === 'store' && service.status === 'trial' && service.can_access)
  if (trial && validDate(trial.end) && trial.end > now) return { status:'storeTrial', end:trial.end } as const
  return { status:'none', end:null } as const
}

export function MonthlyPrice({ offer, ar }: { offer?: HubOffer; ar: boolean }) {
  if (!offer || !Number.isFinite(offer.monthlyPrice) || offer.monthlyPrice < 0 || !/^[A-Z]{3}$/.test(offer.currency)) {
    return <span>{ar ? 'السعر غير متاح' : 'Price unavailable'}</span>
  }
  return <>
    <bdi>{offer.monthlyPrice.toLocaleString('en-GB',{maximumFractionDigits:2})}</bdi>{' '}
    <span>{ar && offer.currency === 'EGP' ? 'جنيه' : <bdi>{offer.currency}</bdi>} {ar ? 'شهريًا' : '/ month'}</span>
  </>
}

export function Welcome({ account, ar, billingHref }: { account: HubAccountData; ar: boolean; billingHref: string }) {
  const t = (a: string, b: string) => ar ? a : b
  const [now,setNow] = useState(Date.now)
  const {status,end} = membershipSummary(account,now)
  const today = new Date(now)
  useEffect(() => {
    const midnight = new Date(now)
    midnight.setHours(24,0,0,0)
    const update = () => setNow(Date.now())
    const next = Math.min(midnight.getTime(), end && end > now ? end : Infinity)
    const timer = window.setTimeout(update,Math.max(0,next-Date.now())+50)
    window.addEventListener('focus',update)
    return () => { window.clearTimeout(timer); window.removeEventListener('focus',update) }
  },[now,end])
  const locale = ar ? 'ar-EG-u-nu-latn' : 'en-GB'
  const name = account.user.name?.trim().split(/\s+/)[0]
  const store = account.services.find(item=>item.system==='store' && item.can_access)
  const business = store?.title?.trim()
  const fresh = status !== 'active' && !account.services.length && !account.unavailable.length
  const Arrow = ar ? ArrowLeft : ArrowRight
  const badge = {
    active: t('اشتراك نشط','Active membership'), expired: t('اشتراك منتهي','Expired'),
    inactive: t('اشتراك غير نشط','Inactive'), trial: t('فترة تجريبية','Trial'),
    storeTrial: t('تجربة المتجر فقط','Store trial only'), none: t('غير مشترك','No membership'),
    unknown: t('الحالة غير متاحة','Status unavailable'),
  }[status]
  const dateLabel = status === 'expired' ? t('انتهى في','Ended') :
    status === 'active' ? t('تجديد يدوي','Manual renewal') : t('تنتهي التجربة','Trial ends')
  return <section className={s.welcome} data-hub-welcome={status} aria-labelledby="hub-welcome">
    <svg className={s.orbit} viewBox="0 0 320 165" fill="none" aria-hidden="true">
      {[66,95,124,154].map(radius=><circle key={radius} cx="160" cy="160" r={radius} stroke="currentColor" strokeOpacity=".23"/>)}
      <g fill="currentColor"><circle cx="160" cy="94" r="2.7"/><circle cx="225" cy="91" r="2"/><circle cx="81" cy="65" r="2.3"/></g>
    </svg>
    <div className={s.intro}>
      <div className={s.meta}>
        <CalendarDays size={15} aria-hidden="true"/>
        <time dateTime={[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-')}>
          {today.toLocaleDateString(locale,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
        </time>
        <span aria-hidden="true">/</span>
        <bdi title={business}>{business || (fresh ? t('مساحة عمل جديدة','New workspace') : t('مساحة عملي','My workspace'))}</bdi>
      </div>
      <h1 id="hub-welcome">{name ? <>
        {fresh ? t('أهلًا بيك يا','Welcome,') : t('أهلًا برجوعك يا','Welcome back,')}{' '}<bdi>{name}</bdi>
      </> : t('أهلًا بيك في دعيدر هب','Welcome to Daidar Hub')}</h1>
      <p>{fresh ? t('جهّز مساحة شغلك في خطوات بسيطة.','Set up your workspace in a few steps.') :
        t('كل أدوات شغلك في مكان واحد.','All your business tools in one place.')}</p>
    </div>
    <div className={s.plan}>
      <div className={s.row}><strong dir="ltr">D_hub</strong><span className={s.badge}>{badge}</span></div>
      <div className={s.price}><MonthlyPrice ar={ar} offer={account.hubOffer}/></div>
      <div className={s.footer}>
        <span>{end ? <>{dateLabel}{' '}<time dateTime={new Date(end).toISOString()}>{new Date(end).toLocaleDateString(locale,{day:'numeric',month:ar ? 'long' : 'short',year:'numeric'})}</time></> :
          status === 'unknown' ? t('راجع الفواتير','Check billing') : t('التجديد يدوي','Manual renewal')}</span>
        <a href={billingHref}>{t('إدارة الاشتراك','Manage subscription')}<Arrow size={15} aria-hidden="true"/></a>
      </div>
    </div>
  </section>
}
