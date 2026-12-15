'use client'

import { useEffect, useState } from 'react'
import { adminApi } from '../api'
import type { AdminLocale, StoreAnalyticsPayload } from '../types'
import { ErrorBanner } from '../ui/Primitives'
import { StoreFunnelAnalytics } from './StoreFunnelAnalytics'
import type { FunnelRange } from '../../../../shared/funnel-analytics'

export function StoreAnalyticsView(props: RevenueProps) {
  const [range, setRange] = useState<FunnelRange>('30d')
  return <StoreFunnelAnalytics
    locale={props.locale}
    range={range}
    onRangeChange={setRange}
    orders={<StoreOrders locale={props.locale} />}
    revenue={<PaidStoreRevenue {...props} />}
  />
}

function StoreOrders({ locale }: { locale: AdminLocale }) {
  const ar = locale === 'ar'
  const [data, setData] = useState<StoreAnalyticsPayload | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [period, setPeriod] = useState('6')

  useEffect(() => {
    let cancelled = false
    adminApi.getStoreAnalytics().then(
      (result) => { if (!cancelled) setData(result) },
      () => { if (!cancelled) setFailed(true) },
    )
    return () => { cancelled = true }
  }, [attempt])

  if (failed) {
    return <ErrorBanner
      message={ar ? 'تعذر تحميل إحصائيات متجري' : 'Could not load Matjari analytics'}
      onRetry={() => { setFailed(false); setAttempt((value) => value + 1) }}
    />
  }
  if (!data) {
    return <p role="status">{ar ? 'جارٍ تحميل الإحصائيات…' : 'Loading analytics…'}</p>
  }

  const months = Object.entries(data.monthMap)
    .filter(([month]) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month))
    .sort(([a], [b]) => b.localeCompare(a))
  const visibleMonths = period === 'all' ? months : months.slice(0, Number(period))
  const maxOrders = Math.max(1, ...visibleMonths.map(([, count]) => count))
  const numbers = new Intl.NumberFormat(locale)

  return (
    <section className="space-y-5">

      <dl className="grid gap-3 sm:grid-cols-2">
        {[
          [ar ? 'إجمالي الطلبات المسجلة' : 'Total recorded orders', data.totalOrders],
          [ar ? 'إجمالي المنتجات المسجلة' : 'Total recorded products', data.totalProducts],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <dt className="text-sm text-slate-600 dark:text-slate-300">{label}</dt>
            <dd className="mt-2 text-3xl font-bold">{numbers.format(Number(value))}</dd>
          </div>
        ))}
      </dl>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{ar ? 'الطلبات حسب الشهر' : 'Orders by month'}</h2>
          <label className="flex items-center gap-2 text-sm">
            {ar ? 'الفترة' : 'Period'}
            <select value={period} onChange={(event) => setPeriod(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-900">
              <option value="6">{ar ? 'أحدث ٦ أشهر مسجلة' : 'Latest 6 recorded months'}</option>
              <option value="12">{ar ? 'أحدث ١٢ شهرًا مسجلًا' : 'Latest 12 recorded months'}</option>
              <option value="all">{ar ? 'كل الأشهر المسجلة' : 'All recorded months'}</option>
            </select>
          </label>
        </div>
        {visibleMonths.length ? (
          <table className="w-full text-start text-sm">
            <thead><tr>
              <th scope="col" className="py-2 text-start">{ar ? 'الشهر (UTC)' : 'Month (UTC)'}</th>
              <th scope="col" className="py-2 text-end">{ar ? 'الطلبات' : 'Orders'}</th>
            </tr></thead>
            <tbody>{visibleMonths.map(([month, count]) => (
              <tr key={month} className="border-t border-slate-200 dark:border-slate-700">
                <th scope="row" className="py-2 text-start font-medium"><bdi>{month}</bdi></th>
                <td className="py-2 ps-4">
                  <div className="flex items-center justify-end gap-3">
                    <div aria-hidden="true" className="h-2 max-w-64 flex-1 rounded-full bg-slate-100 dark:bg-slate-800">
                      <div className="h-full rounded-full bg-sky-600 dark:bg-sky-400" style={{ width: `${count / maxOrders * 100}%` }} />
                    </div>
                    <span className="min-w-12 text-end tabular-nums">{numbers.format(count)}</span>
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        ) : <p className="text-sm text-slate-500">{ar ? 'لا توجد طلبات شهرية مسجلة.' : 'No monthly orders recorded.'}</p>}
      </div>
    </section>
  )
}

type RevenueProps = {
  locale: AdminLocale
  paidRevenue: { active_paid_stores: number; monthly_piastres: number } | null
  loading: boolean
}

export function PaidStoreRevenue({ locale, paidRevenue, loading }: RevenueProps) {
  const ar = locale === 'ar'
  return (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1D33]">
        <h2 className="font-black">{ar ? 'إيراد متجري الشهري المدعوم بإيصالات معتمدة' : 'Matjari Monthly Revenue Backed by Approved Receipts'}</h2>
        {paidRevenue ? (
          <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            <div><dt className="text-sm">{ar ? 'الإيراد الشهري المتكرر' : 'Monthly recurring revenue'}</dt>
              <dd className="text-xl font-bold">{new Intl.NumberFormat(locale, { style: 'currency', currency: 'EGP' }).format(paidRevenue.monthly_piastres / 100)}</dd>
            </div>
            <div><dt className="text-sm">{ar ? 'المتاجر النشطة المغطاة بإيصال' : 'Active stores covered by a receipt'}</dt>
              <dd className="text-xl font-bold">{new Intl.NumberFormat(locale).format(paidRevenue.active_paid_stores)}</dd>
            </div>
          </dl>
        ) : <p className="mt-2 text-sm">{loading ? (ar ? 'جارٍ التحميل…' : 'Loading…') : (ar ? 'بيانات الإيراد غير متاحة.' : 'Revenue data is unavailable.')}</p>}
      </section>
  )
}
