'use client'

import React, { useState } from 'react'
import {
  Shield,
  Compass,
  Hexagon,
  Layers,
  Gem,
  CheckCircle2,
  Lock,
  Sparkles,
  Calculator,
  Clock,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react'
import type { PartnerJourneyPayload, PartnerLevel, PartnerLevelIconKey } from '../../../shared/partners-types'

export function PartnerLevelIcon({
  iconKey,
  size = 20,
  className = '',
}: {
  iconKey?: PartnerLevelIconKey | string
  size?: number
  className?: string
}) {
  switch (iconKey) {
    case 'compass':
      return <Compass size={size} className={className} aria-hidden="true" />
    case 'hexagon':
      return <Hexagon size={size} className={className} aria-hidden="true" />
    case 'layers':
      return <Layers size={size} className={className} aria-hidden="true" />
    case 'gem':
      return <Gem size={size} className={className} aria-hidden="true" />
    default:
      return <Shield size={size} className={className} aria-hidden="true" />
  }
}

export function PartnerLevelCard({
  journey,
  ar,
  onOpenJourney,
}: {
  journey: PartnerJourneyPayload
  ar: boolean
  onOpenJourney?: () => void
}) {
  const { partner, current_level: cur, next_level: next, progress } = journey
  const reachedDate = partner.level_reached_at
    ? new Date(partner.level_reached_at.replace(' ', 'T') + (partner.level_reached_at.includes('T') ? '' : 'Z')).toLocaleDateString(
        ar ? 'ar-EG' : 'en-US'
      )
    : '—'

  return (
    <section
      aria-label={ar ? 'بطاقة المستوى الحالي' : 'Current partner level card'}
      className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-[#081525] via-[#0e2440] to-[#0b3556] text-white p-5 sm:p-6 shadow-lg"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <span
            className="grid h-13 w-13 shrink-0 place-items-center rounded-2xl border border-white/20 shadow-md"
            style={{ backgroundColor: `${cur.accent_color}33`, color: '#ffffff' }}
          >
            <PartnerLevelIcon iconKey={cur.icon_key} size={26} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-black tracking-wide">
                {ar ? `المستوى ${cur.level_number}` : `Level ${cur.level_number}`}
              </span>
              <span className="text-[11px] font-bold text-sky-200/90">
                DAIDAR PARTNERS — Grow Through Real Sales
              </span>
            </div>
            <h2 className="mt-1 text-xl sm:text-2xl font-black tracking-tight">
              {ar ? cur.name_ar : cur.name_en}
            </h2>
            <p className="mt-0.5 text-xs text-sky-100/80 font-medium">
              {ar ? `تاريخ الوصول للمستوى: ${reachedDate}` : `Level reached: ${reachedDate}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-white/10 border border-white/15 px-4 py-2.5 text-center backdrop-blur-sm">
            <span className="block text-[11px] font-bold text-sky-200">
              {ar ? 'عمولتك الحالية' : 'Current Commission'}
            </span>
            <strong className="text-2xl sm:text-3xl font-black font-mono text-emerald-300 tabular-nums">
              {cur.commission_rate}%
            </strong>
          </div>
        </div>
      </div>

      {/* Progress Bar (LEVEL-012) */}
      <div className="mt-5 rounded-2xl bg-white/10 border border-white/15 p-4 space-y-2.5">
        {progress.is_max_level ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-black text-amber-200 flex items-center gap-2">
              <Sparkles size={16} />
              <span>
                {ar
                  ? `أنت الآن في أعلى مستويات شركاء دعيدر — عمولة ${cur.commission_rate}%.`
                  : `You are at the highest Daidar Partners tier — ${cur.commission_rate}% commission.`}
              </span>
            </p>
            <span className="text-xs font-mono font-black text-emerald-300">
              {progress.qualified_count} {ar ? 'عميل مؤهل' : 'qualified'}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span>
              {ar
                ? `العملاء المؤهلون: ${progress.qualified_count} — متبقي ${progress.remaining_for_next} للوصول إلى «${next?.name_ar}» (${next?.commission_rate}%)`
                : `Qualified customers: ${progress.qualified_count} — ${progress.remaining_for_next} left for ${next?.name_en} (${next?.commission_rate}%)`}
            </span>
            <span className="font-mono font-black text-sky-200 tabular-nums">{progress.percent}%</span>
          </div>
        )}

        <div
          role="progressbar"
          aria-valuenow={progress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={ar ? 'نسبة التقدم للمستوى التالي' : 'Progress toward next partner level'}
          className="h-3 w-full rounded-full bg-slate-950/50 overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-gradient-to-l from-emerald-400 via-cyan-300 to-sky-400 transition-all duration-500"
            style={{ width: `${progress.percent}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-sky-100/80 font-semibold">
          <span>
            {ar
              ? `المدفوعات المؤكدة: ${journey.commissions_summary.total_confirmed_egp.toLocaleString('ar-EG')} ج.م • المبيعات: ${journey.commissions_summary.total_sales_egp.toLocaleString('ar-EG')} ج.م`
              : `Confirmed commissions: ${journey.commissions_summary.total_confirmed_egp.toLocaleString('en-US')} EGP • Sales: ${journey.commissions_summary.total_sales_egp.toLocaleString('en-US')} EGP`}
          </span>
          {onOpenJourney && (
            <button
              type="button"
              onClick={onOpenJourney}
              className="font-black text-cyan-200 hover:text-white underline underline-offset-4 cursor-pointer"
            >
              {ar ? 'استعرض مسار التطور الكامل' : 'View Full Partner Journey'}
            </button>
          )}
        </div>
      </div>

      {partner.fraud_review_flag === 1 && (
        <div role="status" className="mt-3 rounded-xl bg-amber-500/20 border border-amber-300/40 px-3.5 py-2.5 text-xs font-bold text-amber-100 flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0" />
          <span>
            {ar
              ? 'الترقية التلقائية موقوفة مؤقتًا لحين استكمال المراجعة الإدارية للحساب.'
              : 'Automatic promotion is temporarily paused pending administrative account review.'}
          </span>
        </div>
      )}
    </section>
  )
}

export function PartnerJourneySection({
  journey,
  ar,
}: {
  journey: PartnerJourneyPayload
  ar: boolean
}) {
  const { levels, current_level: cur, history, settings, special_agreements } = journey

  return (
    <div className="space-y-6">
      {/* 5-Level Visual Roadmap */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4">
        <div>
          <h3 className="text-lg font-black text-[#081525] dark:text-white">
            {ar ? 'مستواي وتطوري — خارطة المستويات الخمسة' : 'My Partner Journey — The 5 Tiers'}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            {ar
              ? 'الترقية مجانية وتتم تلقائيًا من الخادم عند بلوغ عدد العملاء المؤهلين. تُطبّق النسبة الجديدة على المدفوعات المؤهلة المستقبلية فقط.'
              : 'Promotions are 100% free and automatic on the server when reaching each qualified customer threshold. New rates apply to future eligible payments only.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {levels.map((lvl: PartnerLevel) => {
            const isCurrent = lvl.level_number === cur.level_number
            const isCompleted = lvl.level_number < cur.level_number
            const rangeText =
              lvl.max_qualified_customers !== null
                ? ar
                  ? `${lvl.min_qualified_customers} – ${lvl.max_qualified_customers} عميل مؤهل`
                  : `${lvl.min_qualified_customers} – ${lvl.max_qualified_customers} qualified`
                : ar
                  ? `${lvl.min_qualified_customers}+ عميل مؤهل`
                  : `${lvl.min_qualified_customers}+ qualified`

            return (
              <article
                key={lvl.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                  isCurrent
                    ? 'border-[#0084d6] bg-sky-50/70 dark:bg-sky-950/30 ring-2 ring-[#0084d6]/25 shadow-md'
                    : isCompleted
                      ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="grid h-10 w-10 place-items-center rounded-xl text-white shadow-sm"
                      style={{ backgroundColor: lvl.accent_color }}
                    >
                      <PartnerLevelIcon iconKey={lvl.icon_key} size={19} />
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-black ${
                        isCurrent
                          ? 'bg-[#0084d6] text-white'
                          : isCompleted
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isCompleted ? (
                        <>
                          <CheckCircle2 size={11} />
                          <span>{ar ? 'مكتمل' : 'Reached'}</span>
                        </>
                      ) : isCurrent ? (
                        <span>{ar ? 'مستواك الحالي' : 'Current'}</span>
                      ) : (
                        <>
                          <Lock size={11} />
                          <span>{ar ? 'قادم' : 'Upcoming'}</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      {ar ? `المستوى ${lvl.level_number}` : `Level ${lvl.level_number}`}
                    </span>
                    <h4 className="text-sm font-black text-[#081525] dark:text-white">
                      {ar ? lvl.name_ar : lvl.name_en}
                    </h4>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-baseline justify-between gap-2">
                  <strong className="text-xl font-black font-mono tabular-nums" style={{ color: lvl.accent_color }}>
                    {lvl.commission_rate}%
                  </strong>
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{rangeText}</span>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* Special Agreements Notice (if any) */}
      {special_agreements.length > 0 && (
        <section className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 space-y-1.5">
          <h4 className="text-xs font-black text-indigo-950 dark:text-indigo-200">
            {ar ? 'اتفاقات عمولة خاصة مفعّلة على حسابك' : 'Active Special Commission Agreements'}
          </h4>
          {special_agreements.map((ag) => (
            <p key={ag.id} className="text-xs text-indigo-800 dark:text-indigo-300 font-medium">
              • {ar ? `النطاق: ${ag.service_scope} — النسبة: ${ag.commission_rate}% (${ag.reason})` : `Scope: ${ag.service_scope} — Rate: ${ag.commission_rate}% (${ag.reason})`}
            </p>
          ))}
        </section>
      )}

      {/* Program Transparency & Sharia / Retention Policy */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-3">
        <h3 className="text-base font-black text-[#081525] dark:text-white flex items-center gap-2">
          <ShieldCheck size={18} className="text-emerald-600" />
          <span>{ar ? 'ضوابط البرنامج وسياسة الاحتفاظ بالمستوى' : 'Program Standards & Level Retention Policy'}</span>
        </h3>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
          <li className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            {ar
              ? '• الانضمام والترقية مجانيان 100% — لا توجد رسوم اشتراك ولا شراء مستويات ولا تسويق شبكي (MLM).'
              : '• 100% free to join and advance — zero fees, zero paid tiers, zero MLM.'}
          </li>
          <li className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            {ar
              ? '• العميل المؤهل = ارتباط مؤكد + دفع اشتراك فعلي مؤكد + انتهاء فترة المراجعة، وبمعرّف فريد (Global User ID).'
              : '• Qualified customer = verified attribution + confirmed paid subscription + review hold passed, deduplicated by Global User ID.'}
          </li>
          <li className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            {ar
              ? `• سياسة الاستمرار الحالية: ${settings.retention_policy === 'cumulative' ? 'تراكمية (لا تفقد مستواك بانتهاء اشتراك عميل عادي).' : 'العملاء المدفوعون النشطون (مع إشعار مسبق).'}`
              : `• Current retention policy: ${settings.retention_policy === 'cumulative' ? 'Cumulative (normal customer churn never downgrades your tier).' : 'Active paid customers (with advance notice).'}`}
          </li>
          <li className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            {ar
              ? '• تُطبّق النسبة الجديدة على المدفوعات المستقبلية فقط ولا تُعاد حسابات العمولات السابقة.'
              : '• Higher rates apply strictly to future eligible payments; historical records remain untouched.'}
          </li>
        </ul>
      </section>

      {/* Promotion History Log (LEVEL-010) */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-3">
        <h3 className="text-base font-black text-[#081525] dark:text-white flex items-center gap-2">
          <Clock size={18} className="text-[#0084d6]" />
          <span>{ar ? 'سجل الترقيات وتاريخ المستويات' : 'Level & Promotion History'}</span>
        </h3>
        {history.length === 0 ? (
          <p className="text-xs text-slate-500">{ar ? 'لا توجد تغييرات مسجلة بعد.' : 'No history events yet.'}</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {history.map((h) => (
              <div key={h.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <strong className="text-[#081525] dark:text-white font-black">
                    {h.from_level_number
                      ? ar
                        ? `من المستوى ${h.from_level_number} إلى المستوى ${h.to_level_number} (${h.to_commission_rate}%)`
                        : `Level ${h.from_level_number} → Level ${h.to_level_number} (${h.to_commission_rate}%)`
                      : ar
                        ? `بداية الرحلة — المستوى ${h.to_level_number} (${h.to_commission_rate}%)`
                        : `Joined at Level ${h.to_level_number} (${h.to_commission_rate}%)`}
                  </strong>
                  {h.reason && <p className="text-slate-500 dark:text-slate-400 mt-0.5">{h.reason}</p>}
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  {new Date(h.created_at.replace(' ', 'T') + (h.created_at.includes('T') ? '' : 'Z')).toLocaleDateString(ar ? 'ar-EG' : 'en-US')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export function EarningsCalculatorWidget({
  ar,
  defaultRate = 20,
  defaultPlanPrice = 200,
}: {
  ar: boolean
  defaultRate?: number
  defaultPlanPrice?: number
}) {
  const [planPrice, setPlanPrice] = useState(defaultPlanPrice)
  const [customers, setCustomers] = useState(15)
  const [rate, setRate] = useState(defaultRate)
  const [months, setMonths] = useState(6)

  const monthlyCommission = Math.round(planPrice * customers * (rate / 100) * 100) / 100
  const periodTotal = Math.round(monthlyCommission * months * 100) / 100

  return (
    <div className="rounded-3xl border border-sky-200 dark:border-slate-800 bg-gradient-to-br from-sky-50/70 via-white to-emerald-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#0084d6] text-white">
          <Calculator size={19} />
        </span>
        <div>
          <h4 className="text-sm sm:text-base font-black text-[#081525] dark:text-white">
            {ar ? 'حاسبة الأرباح التقديرية التفاعلية' : 'Interactive Earnings Estimator'}
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {ar
              ? 'أداة تقديرية تعليمية فقط — النتائج الفعلية تعتمد كليًا على مبيعاتك الحقيقية واستمرار اشتراكات العملاء ولا تمثل دخلًا مضمونًا.'
              : 'Illustrative simulator only — actual earnings depend solely on real confirmed sales and customer renewals; no income is guaranteed.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <label className="space-y-1 font-bold text-slate-700 dark:text-slate-200">
          <span>{ar ? 'سعر الاشتراك الشهري (ج.م)' : 'Monthly Plan Price (EGP)'}</span>
          <input
            type="number"
            min={50}
            max={10000}
            step={50}
            value={planPrice}
            onChange={(e) => setPlanPrice(Math.max(50, Number(e.target.value) || 0))}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono font-black"
          />
        </label>
        <label className="space-y-1 font-bold text-slate-700 dark:text-slate-200">
          <span>{ar ? 'عدد العملاء المشتركين' : 'Paying Customers'}</span>
          <input
            type="number"
            min={1}
            max={500}
            value={customers}
            onChange={(e) => setCustomers(Math.max(1, Number(e.target.value) || 1))}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono font-black"
          />
        </label>
        <label className="space-y-1 font-bold text-slate-700 dark:text-slate-200">
          <span>{ar ? 'نسبة العمولة (%)' : 'Commission Rate (%)'}</span>
          <select
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono font-black"
          >
            {[20, 22.5, 25, 27.5, 30].map((r) => (
              <option key={r} value={r}>
                {r}%
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 font-bold text-slate-700 dark:text-slate-200">
          <span>{ar ? 'مدة الاستمرار (أشهر)' : 'Retention Months'}</span>
          <input
            type="number"
            min={1}
            max={24}
            value={months}
            onChange={(e) => setMonths(Math.max(1, Math.min(24, Number(e.target.value) || 1)))}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono font-black"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
          <span className="text-[11px] font-bold text-slate-500">
            {ar ? 'التقدير الشهري التقريبي' : 'Estimated Monthly Commission'}
          </span>
          <p className="text-2xl font-black font-mono text-[#0084d6] mt-1 tabular-nums">
            {monthlyCommission.toLocaleString(ar ? 'ar-EG' : 'en-US')} {ar ? 'ج.م' : 'EGP'}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
          <span className="text-[11px] font-bold text-slate-500">
            {ar ? `الإجمالي التقديري خلال ${months} أشهر` : `Estimated Total over ${months} Months`}
          </span>
          <p className="text-2xl font-black font-mono text-emerald-600 mt-1 tabular-nums">
            {periodTotal.toLocaleString(ar ? 'ar-EG' : 'en-US')} {ar ? 'ج.م' : 'EGP'}
          </p>
        </div>
      </div>
    </div>
  )
}
