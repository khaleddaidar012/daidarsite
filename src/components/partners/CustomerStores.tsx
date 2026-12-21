'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Check, ChevronDown, Copy, Eye, EyeOff, Store } from 'lucide-react'
import { storeOwnerLoginUrl } from '../../../shared/hub-navigation'

type CreatedStore = { name: string; username: string }

export function CustomerStores({ locale, reveal }: {
  locale: 'ar' | 'en'
  reveal?: boolean
}) {
  const ar = locale === 'ar'
  const t = (arabic: string, english: string) => ar ? arabic : english
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [visible, setVisible] = useState(false)
  const [recent, setRecent] = useState<CreatedStore[]>([])
  const [created, setCreated] = useState<CreatedStore>()
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [listFailed, setListFailed] = useState(false)
  const endpoint = '/api/partners/customer-stores?locale=' + locale
  const loginUrl = typeof window === 'undefined' ? '' : window.location.origin + storeOwnerLoginUrl(locale)
  const field = 'mt-2 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal focus:border-sky-600 focus:ring-2 focus:ring-sky-200 dark:border-slate-600 dark:bg-slate-950'
  const action = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-sky-700 px-5 py-2 text-sm font-bold text-white hover:bg-sky-800 disabled:opacity-60'

  useEffect(() => {
    if (reveal) setOpen(true)
  }, [reveal])

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    setListFailed(false)
    fetch(endpoint, { cache: 'no-store', signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error()
      const data = await response.json()
      if (!controller.signal.aborted) setRecent(data.stores)
    }).catch(() => { if (!controller.signal.aborted) setListFailed(true) })
    return () => controller.abort()
  }, [open, endpoint, created])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const payload = Object.fromEntries(new FormData(form))
    setError('')
    setBusy(true)
    setVisible(false)
    try {
      const res = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok || !data.store) {
        setError(data.error || t('تعذر إنشاء المتجر.', 'Unable to create the store.'))
        return
      }
      form.reset()
      setCreated(data.store)
      setCopied(false)
    } catch {
      setError(t('تعذر تأكيد الحفظ. راجع آخر المتاجر قبل إعادة المحاولة.', 'Unable to confirm. Check recent stores before retrying.'))
    } finally { setBusy(false) }
  }

  async function copyLogin() {
    if (!created) return
    const message = t(
      'متجرك «' + created.name + '» جاهز للإعداد على متجري.\nاسم المستخدم: ' + created.username + '\n' + loginUrl + '\nاستخدم كلمة المرور المؤقتة اللي هتوصلك بشكل منفصل، وغيّرها عند أول دخول.',
      'Your store ' + created.name + ' is ready to set up.\nUsername: ' + created.username + '\n' + loginUrl + '\nUse the temporary password sent separately and change it at first login.',
    )
    try { await navigator.clipboard.writeText(message); setCopied(true); setError('') }
    catch { setError(t('حدّد رابط الدخول وانسخه يدويًا.', 'Select and copy the login link manually.')) }
  }

  return <section id="client-stores" className="rounded-3xl border border-sky-200 bg-white p-5 shadow-sm dark:border-sky-900 dark:bg-slate-900 sm:p-6">
    <button type="button" aria-expanded={open} aria-controls="partner-customer-stores" disabled={busy}
      onClick={() => { setOpen(!open); setError(''); setVisible(false) }}
      className="flex w-full items-center gap-3 text-start">
      <span className="rounded-xl bg-sky-100 p-3 text-sky-800"><Store size={22} /></span>
      <span className="flex-1"><span className="block text-lg font-black">{t('إنشاء متجر لعميل', 'Create a client store')}</span>
        <span className="text-sm text-slate-600 dark:text-slate-300">{t('حدّد بيانات الدخول وسلّم المتجر لعميلك.', 'Set the login details and hand over the store.')}</span>
      </span>
      <ChevronDown className={open ? 'rotate-180' : ''} aria-hidden />
    </button>
    <div id="partner-customer-stores" hidden={!open}>
      {open && (created ? <div className="mt-5 space-y-3 rounded-2xl bg-emerald-50 p-4 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100">
        <p role="status" className="break-words font-bold">{t('تم إنشاء متجر ', 'Store created · ')}{created.name}</p>
        <p>{t('اسم المستخدم', 'Username')} <bdi className="break-all font-bold">{created.username}</bdi></p>
        <input className={field + ' text-slate-900 dark:text-white'} dir="ltr" readOnly value={loginUrl}
          aria-label={t('رابط دخول العميل', 'Client login URL')} onFocus={e => e.target.select()} />
        <p className="text-sm leading-6">{t('ابعت كلمة المرور المؤقتة للعميل بشكل منفصل. مش هتظهر هنا تاني. المتجر في انتظار التفعيل.', 'Send the temporary password separately. It cannot be shown again. The store is awaiting activation.')}</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={action} onClick={copyLogin}>{copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? t('تم النسخ', 'Copied') : t('نسخ رسالة الدخول بدون الباسورد', 'Copy login message without password')}</button>
          <button type="button" className="min-h-11 px-3 text-sm font-bold" onClick={() => { setCreated(undefined); setError('') }}>{t('إنشاء متجر آخر', 'Create another store')}</button>
        </div>
      </div> : <form autoComplete="off" onSubmit={submit} className="mt-5 space-y-4">
        <fieldset disabled={busy} className="grid min-w-0 gap-4 text-sm font-bold sm:grid-cols-2">
          <label>{t('اسم المتجر', 'Store name')}<input className={field} name="store_name" maxLength={160} required /></label>
          <label>{t('نوع النشاط', 'Business type')}<input className={field} name="activity_type" maxLength={100} placeholder={t('مثال ملابس', 'e.g. Clothing')} required /></label>
          <label>{t('واتساب العميل', 'Client WhatsApp')}<input className={field} dir="ltr" type="tel" name="whatsapp_number" maxLength={30} placeholder="+20…" required /></label>
          <label>{t('اسم مستخدم العميل', 'Client username')}<input className={field} dir="ltr" name="username" autoCapitalize="none" spellCheck={false} minLength={3} maxLength={64} required /></label>
          <div className="sm:col-span-2">
            <label htmlFor="partner-store-pass">{t('كلمة مرور مؤقتة للعميل', 'Temporary client password')}</label>
            <div className="relative">
              <input className={field + ' pr-14'} id="partner-store-pass" dir="ltr" type={visible ? 'text' : 'password'} name="password" autoComplete="new-password" minLength={12} maxLength={256} required />
              <button className="absolute inset-y-0 right-0 grid w-12 place-items-center" type="button" aria-pressed={visible}
                aria-label={t('إظهار كلمة المرور', 'Show password')} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
            <p className="mt-2 text-xs font-normal leading-6">{t('١٢ حرف على الأقل. سلّمها للعميل بأمان، وهيغيّرها عند أول دخول.', 'At least 12 characters. Share it securely. The client must change it at first login.')}</p>
          </div>
        </fieldset>
        <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{t('المتجر هيتسجّل على إحالتك. العميل بيبدأ التجربة بنفسه لما ينشر المتجر. الإنشاء وحده مبيحسبش عمولة.', 'The store is attributed to you. The client starts the trial when publishing. Creation alone earns no commission.')}</p>
        <button disabled={busy} className={action} type="submit">{busy ? t('جاري الإنشاء…', 'Creating…') : t('إنشاء متجر العميل', 'Create client store')}</button>
      </form>)}
      {error && <p role="alert" className="mt-3 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
      {listFailed && <p role="status" className="mt-3 text-sm">{t('تعذر تحميل آخر المتاجر.', 'Recent stores unavailable.')}</p>}
      {recent.length > 0 && <div className="mt-5 border-t pt-4">
        <h3 className="text-sm font-bold">{t('آخر متاجر أنشأتها', 'Recently created stores')}</h3>
        <ul className="mt-2 divide-y text-sm">{recent.map(store => <li key={store.username} className="flex flex-wrap justify-between gap-2 break-all py-2">
          <span>{store.name}</span><bdi className="font-mono">{store.username}</bdi>
        </li>)}</ul>
      </div>}
    </div>
  </section>
}
