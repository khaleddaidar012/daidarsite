'use client'
import { useEffect, useState } from 'react'
import {
  Facebook,
  Instagram,
  Linkedin,
  MessageCircle,
  Music2,
  Link2,
  ChevronDown,
  ArrowLeft,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react'
import {
  channels,
  servicePermission,
  supports,
  type Connection,
  type Source,
  type Permission,
} from '../../../shared/connected-accounts'

const endpoint = '/api/ecosystem/connections'
const brands = {
  facebook_page: Facebook,
  instagram_business: Instagram,
  linkedin: Linkedin,
  whatsapp_business: MessageCircle,
  tiktok_business: Music2,
  x: () => <span className="font-bold">𝕏</span>,
}
const names = { social: 'D Social', ads: 'D Ads', inbox: 'D Inbox' }
const button =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-60'
export function ConnectedAccounts({
  ar,
  source,
}: {
  ar: boolean
  source?: Source
}) {
  const t = (a: string, b: string) => (ar ? a : b)
  const [rows, setRows] = useState<Connection[]>()
  const [failed, setFailed] = useState(false)
  const [refresh, reload] = useState(0)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState('')
  const [origin, setOrigin] = useState<Source>()
  useEffect(() => {
    const from = new URLSearchParams(location.search).get('from')
    if (from === 'social' || from === 'inbox' || from === 'ads') setOrigin(from)
    const controller = new AbortController()
    setFailed(false)
    setRows(undefined)
    fetch(endpoint, { cache: 'no-store', signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error()
        const data = await r.json()
        if (!Array.isArray(data.accounts)) throw Error()
        if (!controller.signal.aborted) setRows(data.accounts)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    const update = () => reload((n) => n + 1)
    window.addEventListener('focus', update)
    return () => {
      controller.abort()
      window.removeEventListener('focus', update)
    }
  }, [refresh])
  async function remove(id: string) {
    if (busy) return
    setBusy(true)
    try {
      const r = await fetch(endpoint, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (!r.ok) throw Error()
      setConfirm('')
      reload((n) => n + 1)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  const labels: Record<Permission, string> = {
    publish: t('النشر', 'Publishing'),
    messages: t('الرسائل', 'Messages'),
    comments: t('التعليقات', 'Comments'),
    ads: t('الإعلانات', 'Ads'),
  }
  const prefix = ar ? '/ar/hub/' : '/en/hub/'
  const scope = source || origin
  const permission = scope && servicePermission[scope]
  const relevant = channels.filter(
    (c) => !permission || supports(c.id, permission),
  )
  const eligible =
    rows?.filter((r) => permission && supports(r.provider, permission)) || []
  const ready = eligible.some(
    (r) => permission && r.permissions.includes(permission),
  )
  const missing = eligible.some((r) => r.status !== 'expired')
  const action = ready
    ? t('إدارة الحسابات', 'Manage accounts')
    : missing
      ? t('استكمال صلاحيات الربط', 'Review missing permissions')
      : eligible.length
        ? t('إعادة الربط', 'Reconnect')
        : t('اربط حساباتك الآن', 'Connect your accounts')
  const error = failed && (
    <button
      type="button"
      className="flex items-center gap-2 text-sm underline"
      onClick={() => reload((n) => n + 1)}
    >
      <RefreshCw size={14} />
      {t(
        'تعذر تحديث الحسابات، أعد المحاولة',
        'Could not update accounts. Retry',
      )}
    </button>
  )
  if (source)
    return (
      <section
        data-connections={source}
        className="mb-5 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-gradient-to-bl from-[#123e55] to-[#081525] p-5 text-white sm:p-7"
      >
        <div className="min-w-0 flex-1 basis-72 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
            <Link2 size={17} />
            {names[source]}
            <span className="opacity-50">·</span>
            {relevant.map((c) => {
              const Icon = brands[c.id]
              return (
                <span key={c.id} title={c.name}>
                  <Icon size={16} />
                </span>
              )
            })}
          </div>
          <h2 className="text-xl font-bold">
            {source === 'social'
              ? t(
                  'اربط حساباتك وابدأ النشر',
                  'Connect your accounts and start publishing',
                )
              : source === 'inbox'
                ? t('كل رسائلك في مكان واحد', 'All your messages in one place')
                : t('حساباتك الإعلانية', 'Your advertising accounts')}
          </h2>
          <p className="text-sm leading-6 text-slate-200">
            {source === 'inbox'
              ? t(
                  'تابع محادثات متجرك هنا. استقبال رسائل المنصات ينتظر تفعيل الربط الرسمي.',
                  'Store conversations remain available. External messages require an official connection.',
                )
              : t(
                  'جهّز مسوداتك هنا. الإرسال للمنصات ينتظر تفعيل الربط الرسمي.',
                  'Prepare drafts here. External delivery awaits official integration.',
                )}
          </p>
          {error}
        </div>
        <div className="space-y-2">
          <a
            className={button}
            href={prefix + 'account?from=' + source + '#connections'}
            target="_blank"
            rel="noopener noreferrer"
          >
            {rows ? action : t('إعدادات الحسابات', 'Account settings')}
            <ArrowLeft size={16} className="ltr:rotate-180" />
          </a>
          <p className="text-xs text-slate-300">
            {t(
              'تفتح الإعدادات في تبويب جديد لحفظ مكانك',
              'Settings open in a new tab to keep your work open',
            )}
          </p>
        </div>
      </section>
    )

  return (
    <section
      id="connections"
      className="scroll-mt-6 space-y-4 text-slate-900 dark:text-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Link2 className="text-cyan-600" />
          {t('حسابات التواصل الاجتماعي', 'Connected Accounts')}
        </h2>
        {origin && (
          <a className={button} href={prefix + origin}>
            {t('العودة إلى ', 'Back to ')}
            {names[origin]}
          </a>
        )}
      </div>
      <p className="flex items-start gap-2 rounded-xl bg-cyan-50 p-3 text-sm leading-6 text-cyan-950 dark:bg-cyan-950 dark:text-cyan-100">
        <ShieldCheck size={19} className="shrink-0" />
        {t(
          'الربط الرسمي غير متاح حاليًا. مش هنطلب كلمة مرور أي منصة. لكل خدمة صلاحيات منفصلة.',
          'Official connections are pending. We never ask for platform passwords. Each service uses separate permissions.',
        )}
      </p>
      {error}
      {!failed && !rows && (
        <p role="status">{t('جارٍ مراجعة الحسابات…', 'Checking accounts…')}</p>
      )}
      {rows && (
        <div className="grid gap-3 sm:grid-cols-2">
          {[...relevant, ...channels.filter((c) => !relevant.includes(c))].map(
            (c) => {
              const Icon = brands[c.id]
              const assets = rows.filter((r) => r.provider === c.id)
              return (
                <article
                  key={c.id}
                  data-provider={c.id}
                  className="min-w-0 space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-slate-900 text-cyan-300">
                      <Icon size={20} />
                    </span>
                    <h3 dir="ltr" className="font-bold">
                      {c.name}
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {c.permissions.map((p) => (
                      <span
                        key={p}
                        className="rounded-md bg-slate-100 px-2 py-1 text-xs dark:bg-slate-800"
                      >
                        {labels[p]}
                      </span>
                    ))}
                  </div>
                  {!assets.length && (
                    <p className="text-sm text-slate-500 dark:text-slate-300">
                      {t('غير مرتبط', 'Not connected')}
                    </p>
                  )}
                  {assets.map((a) => (
                    <details key={a.id} className="text-sm">
                      <summary className="cursor-pointer break-words font-semibold">
                        {a.label} ·{' '}
                        {a.status === 'expired'
                          ? t('انتهت الصلاحية', 'Expired')
                          : permission && a.permissions.includes(permission)
                            ? t('إذن محفوظ', 'Permission recorded')
                            : t('مراجعة الأذونات', 'Review permissions')}{' '}
                        <ChevronDown className="inline" size={14} />
                      </summary>
                      {c.permissions.map((p) => (
                        <p key={p} className="mt-2">
                          {labels[p]} ·{' '}
                          {a.permissions.includes(p)
                            ? t('ممنوح', 'Granted')
                            : t('غير ممنوح', 'Not granted')}
                        </p>
                      ))}
                      {confirm === a.id ? (
                        <div className="mt-3 space-y-2">
                          <p>
                            {t(
                              'فصل هذا الحساب عن كل خدمات هب؟',
                              'Disconnect from all Hub services?',
                            )}
                          </p>
                          <button
                            disabled={busy}
                            className={button}
                            onClick={() => remove(a.id)}
                          >
                            {t('تأكيد الفصل', 'Disconnect')}
                          </button>{' '}
                          <button
                            disabled={busy}
                            onClick={() => setConfirm('')}
                          >
                            {t('إلغاء', 'Cancel')}
                          </button>
                        </div>
                      ) : (
                        <button
                          className="mt-3 text-red-600 dark:text-red-300"
                          onClick={() => setConfirm(a.id)}
                        >
                          {t('فصل الحساب', 'Disconnect')}
                        </button>
                      )}
                    </details>
                  ))}
                  <button
                    disabled
                    className="w-full rounded-lg bg-slate-100 py-2 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {assets.length
                      ? t('تجديد الأذونات غير متاح حاليًا', 'Renewal pending')
                      : t('بانتظار الربط الرسمي', 'Integration pending')}
                  </button>
                </article>
              )
            },
          )}
        </div>
      )}
    </section>
  )
}
