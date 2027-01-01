'use client'

import { useEffect, useRef, useState } from 'react'
import type { Receipt } from './WebPOS'
import { History, Printer, Eye } from 'lucide-react'

type Entry = Receipt & { shift_name: string | null }
type Page = { receipts: Entry[]; next: number | null }

export default function SaleHistory({
  ar,
  id,
  version,
  show,
  fetchPage,
}: {
  ar: boolean
  id: string
  version: number
  show: (sale: Receipt, print: boolean) => void
  fetchPage: (request: object) => Promise<Page>
}) {
  const t = (a: string, b: string) => (ar ? a : b)
  const [days, setDays] = useState(1)
  const [data, setData] = useState<Page>()
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [visible, setVisible] = useState(false)
  const request = useRef(0)
  const stamp = (time: string) =>
    new Date(time.replace(' ', 'T') + 'Z').toLocaleString(
      ar ? 'ar-EG' : 'en-GB',
      {
        timeZone: 'Africa/Cairo',
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      },
    )
  async function refresh(before?: number) {
    const key = ++request.current
    setLoading(true)
    setFailed(false)
    if (!before) setData(undefined)
    try {
      const page = await fetchPage({ action: 'history', id, days, before })
      if (key === request.current)
        setData((prev) =>
          before && prev
            ? { ...page, receipts: prev.receipts.concat(page.receipts) }
            : page,
        )
    } catch {
      if (key === request.current) setFailed(true)
    } finally {
      if (key === request.current) setLoading(false)
    }
  }
  useEffect(() => {
    if (visible) void refresh()
    return () => {
      request.current++
    }
  }, [visible, days, id, version, fetchPage])
  const btn =
    'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700'
  return (
    <details
      className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
      onToggle={(e) => setVisible(e.currentTarget.open)}
    >
      <summary className="cursor-pointer font-bold">
        <History className="mx-2 inline" size={18} />
        {t('سجل المبيعات', 'Sales history')}
      </summary>
      <div className="my-4 flex flex-wrap gap-2">
        {[1, 7, 30].map((n, i) => (
          <button
            key={n}
            aria-pressed={days === n}
            className={
              btn + ' aria-pressed:bg-cyan-100 aria-pressed:text-slate-950'
            }
            onClick={() => setDays(n)}
          >
            {t(
              ['اليوم', 'آخر ٧ أيام', 'آخر ٣٠ يوم'][i],
              ['Today', 'Last 7 days', 'Last 30 days'][i],
            )}
          </button>
        ))}
      </div>
      {data?.receipts.map((r) => (
        <div
          key={r.reference}
          className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 py-3 dark:border-slate-700"
        >
          <div className="min-w-0">
            <bdi dir="ltr" title={r.reference}>
              #{r.reference.slice(-8).toUpperCase()}
            </bdi>{' '}
            · {stamp(r.created_at)}
            <div className="text-sm text-slate-500">
              {r.shift_name
                ? t('وردية ', 'Shift ') +
                  (/^\d{4}-\d\d-\d\d /.test(r.shift_name)
                    ? stamp(r.shift_name)
                    : r.shift_name)
                : t('بدون وردية', 'No shift')}
            </div>
          </div>
          <b>
            {((r.subtotal - r.discount) / 100).toFixed(2)} {t('ج.م', 'EGP')}
          </b>
          <div className="flex flex-wrap gap-2">
            <button className={btn} onClick={() => show(r, false)}>
              <Eye size={16} />
              {t('معاينة', 'Preview')}
            </button>
            <button className={btn} onClick={() => show(r, true)}>
              <Printer size={16} />
              {t('طباعة', 'Print')}
            </button>
          </div>
        </div>
      ))}
      {loading ? (
        <p role="status">{t('جارٍ تحميل المبيعات…', 'Loading sales…')}</p>
      ) : failed ? (
        <button
          className={btn}
          onClick={() => void refresh(data?.next ?? undefined)}
        >
          {t('تعذر التحميل، حاول مجددًا', 'Load failed, retry')}
        </button>
      ) : data?.next ? (
        <button className={btn} onClick={() => void refresh(data.next!)}>
          {t('عرض المزيد', 'Show more')}
        </button>
      ) : (
        !data?.receipts.length && (
          <p>
            {t('لا توجد مبيعات خلال هذه الفترة.', 'No sales in this period.')}
          </p>
        )
      )}
    </details>
  )
}
