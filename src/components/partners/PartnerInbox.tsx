'use client'

import { useEffect, useRef, useState } from 'react'
import { BarChart3, Bell, CheckCheck, GraduationCap, Store, Wallet, X } from 'lucide-react'
import type { PartnerJourneyPayload } from '../../../shared/partners-types'

type Inbox = Pick<PartnerJourneyPayload, 'notifications' | 'unread_count' | 'has_more'>
type Notice = Inbox['notifications'][number]
type Section = 'academy' | 'analytics' | 'overview' | 'journey'

function destination(type: string) {
  if (type.startsWith('academy_')) return { icon: GraduationCap, section: 'academy', ar: 'الأكاديمية', en: 'Academy' } as const
  if (type === 'customer_store') return { icon: Store, section: 'overview', ar: 'متاجر العملاء', en: 'Customer stores' } as const
  if (type === 'friend_reward') return { icon: Wallet, section: 'overview', ar: 'دعوة صديق', en: 'Friend invites' } as const
  if (type === 'referral_visits') return { icon: BarChart3, section: 'analytics', ar: 'إحصائيات الزيارات', en: 'Visit statistics' } as const
  if (type.startsWith('commission_') || type === 'withdrawal') return { icon: Wallet, section: 'analytics', ar: 'تفاصيل الأرباح', en: 'Earnings' } as const
  return { icon: Bell, section: 'journey', ar: 'رحلتي', en: 'My journey' } as const
}

export function PartnerInbox({ ar, count, onCount, onClose, onNavigate }: {
  ar: boolean
  count: number
  onCount: (count: number) => void
  onClose: () => void
  onNavigate: (section: Section, type: string) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [read, setRead] = useState(false)
  const [offset, setOffset] = useState(0)
  const [refresh, setRefresh] = useState(0)
  const [page, setPage] = useState<Inbox | null>(null)
  const [selected, setSelected] = useState<Notice | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  const t = (arabic: string, english: string) => ar ? arabic : english
  const target = selected && destination(selected.event_type)
  const retry = () => setRefresh(n => n + 1)

  useEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    return () => modal.close()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setPage(null)
    setError(false)
    async function load() {
      try {
        const res = await fetch('/api/partners/notifications?read=' + Number(read) + '&offset=' + offset, { cache: 'no-store', signal })
        if (!res.ok) throw new Error()
        const data: Inbox = await res.json()
        if (signal.aborted) return
        onCount(data.unread_count)
        if (!data.notifications.length && offset) setOffset(Math.max(0, offset - 25))
        else setPage(data)
      } catch {
        if (!signal.aborted) setError(true)
      }
    }
    void load()
    return () => controller.abort()
  }, [read, offset, refresh, onCount])

  async function open(item: Notice) {
    if (saving) return
    setError(false)
    if (!item.is_read) {
      setSaving(true)
      try {
        const res = await fetch('/api/partners/notifications/read', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: item.id }),
        })
        if (!res.ok) throw new Error()
        onCount(Math.max(0, count - 1))
        retry()
      } catch {
        setError(true)
        return
      } finally {
        setSaving(false)
      }
    }
    setSelected(item)
    dialog.current?.scrollTo(0, 0)
  }

  const button = 'min-h-11 rounded-xl px-3 text-sm font-bold disabled:opacity-50 hover:bg-sky-100 dark:hover:bg-slate-700'
  return (
    <dialog ref={dialog} onCancel={onClose} dir={ar ? 'rtl' : 'ltr'} aria-labelledby="partner-inbox-title"
      className="fixed inset-y-0 start-0 end-auto !m-0 h-dvh max-h-none w-full max-w-md overflow-y-auto overscroll-contain bg-slate-50 p-4 text-start text-slate-900 shadow-2xl backdrop:bg-slate-950/50 dark:bg-slate-950 dark:text-white">
      <header className="flex items-center justify-between">
        <h2 id="partner-inbox-title" className="flex items-center gap-2 text-lg font-black"><Bell className="size-5 text-sky-600" />{t('الإشعارات', 'Notifications')}</h2>
        <button type="button" aria-label={t('إغلاق', 'Close')} onClick={onClose} className={button}><X className="size-5" /></button>
      </header>
      <div className="my-4 grid grid-cols-2 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">
        {[false, true].map(value => (
          <button type="button" key={String(value)} disabled={saving} aria-pressed={read === value}
            onClick={() => { setRead(value); setOffset(0); setSelected(null); retry() }}
            className={button + (read === value ? ' bg-white text-sky-700 shadow-sm dark:bg-slate-700 dark:text-sky-300' : '')}>
            {value ? t('المقروءة', 'Read') : t('غير المقروءة', 'Unread') + ' (' + count + ')'}
          </button>
        ))}
      </div>
      {selected && target && (
        <article aria-live="polite" className="mb-4 space-y-2 rounded-2xl bg-[#092743] p-4 text-white">
          <div className="flex items-center gap-2 text-xs text-cyan-200"><CheckCheck className="size-4" />{t('مقروء', 'Read')}</div>
          <h3 className="break-words font-bold">{t(selected.title_ar, selected.title_en)}</h3>
          <p className="break-words text-sm leading-7">{t(selected.body_ar, selected.body_en)}</p>
          <button type="button" className="min-h-11 rounded-xl bg-white px-4 text-sm font-bold text-sky-800"
            onClick={() => onNavigate(target.section, selected.event_type)}>{t(target.ar, target.en)}</button>
        </article>
      )}
      {error && <div role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">
        {t('تعذّر تحديث الإشعارات.', 'Could not update notifications.')}
        <button type="button" onClick={retry} className={button}>{t('تحديث', 'Refresh')}</button>
      </div>}
      <div className="space-y-2" aria-busy={saving || !page && !error}>
        {!error && !page && <p role="status">{t('جارٍ التحميل…', 'Loading…')}</p>}
        {page?.notifications.length === 0 && <p className="py-8 text-center text-sm">
          {read ? t('لا توجد إشعارات مقروءة.', 'No read notifications.') : t('قرأت كل الإشعارات.', 'You’re all caught up.')}
        </p>}
        {page?.notifications.map(item => {
          const Icon = destination(item.event_type).icon
          const date = new Date(item.created_at.includes('T') ? item.created_at : item.created_at.replace(' ', 'T') + 'Z')
          return (
            <button key={item.id} type="button" disabled={saving} onClick={() => void open(item)}
              className="flex w-full items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-start hover:border-sky-500 dark:border-slate-700 dark:bg-slate-900">
              <span className="rounded-xl bg-sky-50 p-2 text-sky-700"><Icon className="size-5" /></span>
              <span className="min-w-0 flex-1">
                <strong className="block break-words text-sm">{t(item.title_ar, item.title_en)}</strong>
                <span className="my-1 line-clamp-2 break-words text-xs leading-5">{t(item.body_ar, item.body_en)}</span>
                <time className="text-xs text-slate-500 dark:text-slate-400">{date.toLocaleString(t('ar-EG', 'en-GB'), { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Cairo' })}</time>
              </span>
              {!read && <span className="mt-2 size-2 rounded-full bg-sky-500" />}
            </button>
          )
        })}
      </div>
      {page && (offset > 0 || page.has_more) && <div className="mt-3 flex justify-between">
        <button type="button" className={button} disabled={!offset || saving} onClick={() => setOffset(offset - 25)}>{t('السابق', 'Previous')}</button>
        <button type="button" className={button} disabled={!page.has_more || saving} onClick={() => setOffset(offset + 25)}>{t('التالي', 'Next')}</button>
      </div>}
    </dialog>
  )
}
