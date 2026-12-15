'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { Locale } from '@/types'

type PlanKey = 'basic' | 'silver' | 'gold'

const PLANS: Record<
  PlanKey,
  { nameAr: string; nameEn: string; monthlyEgp: number; limitAr: string; limitEn: string }
> = {
  basic: {
    nameAr: 'الباقة الأساسية (Basic)',
    nameEn: 'Basic Plan',
    monthlyEgp: 200,
    limitAr: 'مناسبة للبداية السريعة وعرض المنتجات واستقبال الطلبات مباشرة',
    limitEn: 'Ideal for fast launch, product catalog, and direct orders',
  },
  silver: {
    nameAr: 'الباقة الفضية (Silver)',
    nameEn: 'Silver Plan',
    monthlyEgp: 350,
    limitAr: 'مناسبة للمتاجر النامية مع مزايا تشغيل وتسويق موسّعة',
    limitEn: 'Ideal for growing stores with expanded operations features',
  },
  gold: {
    nameAr: 'الباقة الذهبية (Gold)',
    nameEn: 'Gold Plan',
    monthlyEgp: 550,
    limitAr: 'أعلى باقة في متجري للمتاجر النشطة وفرق العمل (مالك + حتى 3 موظفين)',
    limitEn: 'Top Matjari tier for active stores and teams (owner + up to 3 staff)',
  },
}

export function StoreCostTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [plan, setPlan] = useState<PlanKey>('basic')
  const [months, setMonths] = useState<1 | 3 | 6 | 12>(1)
  const [needCustomDomain, setNeedCustomDomain] = useState(false)

  const selected = PLANS[plan]
  const totalSubscription = selected.monthlyEgp * months

  const fmt = (n: number) => new Intl.NumberFormat(isAr ? 'ar-EG' : 'en-EG').format(n)

  return (
    <div className="space-y-6">
      <div>
        <div className="text-sm font-bold text-[#071B33] dark:text-slate-100 mb-2.5">
          {isAr ? '1. اختر مستوى المتجر المناسب لنشاطك:' : '1. Choose your store tier:'}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(Object.keys(PLANS) as PlanKey[]).map((key) => {
            const p = PLANS[key]
            const active = plan === key
            return (
              <button
                key={key}
                type="button"
                data-tool-event="use" onClick={() => setPlan(key)}
                className={`rounded-2xl border p-4 text-start transition-colors ${
                  active
                    ? 'border-[#0099DC] bg-[#0099DC]/10 dark:bg-[#0099DC]/15'
                    : 'border-slate-200 dark:border-slate-800 hover:border-[#0099DC]/50'
                }`}
              >
                <div className="font-extrabold text-sm text-[#071B33] dark:text-white">
                  {isAr ? p.nameAr : p.nameEn}
                </div>
                <div className="text-xl font-black text-[#0099DC] dark:text-[#38D5FF] mt-1">
                  {fmt(p.monthlyEgp)} {isAr ? 'ج.م / شهر' : 'EGP / mo'}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <div className="text-sm font-bold text-[#071B33] dark:text-slate-100 mb-2.5">
          {isAr ? '2. مدة الاشتراك:' : '2. Subscription duration:'}
        </div>
        <div className="flex flex-wrap gap-2.5">
          {([1, 3, 6, 12] as const).map((m) => (
            <button
              key={m}
              type="button"
              data-tool-event="use" onClick={() => setMonths(m)}
              className={`rounded-xl border px-4 py-2 text-sm font-bold transition-colors ${
                months === m
                  ? 'border-[#0099DC] bg-[#0099DC] text-white'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#0099DC]'
              }`}
            >
              {m === 1
                ? isAr ? 'شهر واحد' : '1 Month'
                : isAr ? `${m} شهور` : `${m} Months`}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={needCustomDomain}
          onChange={(e) => setNeedCustomDomain(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-[#0099DC]"
        />
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          {isAr
            ? 'أرغب في ربط دومين خاص (.com) — يُسعّر بشكل منفصل حسب سعر التسجيل الفعلي'
            : 'I want a custom .com domain — priced separately at actual registration cost'}
        </span>
      </label>

      <div className="rounded-2xl border border-[#0099DC]/30 bg-slate-50 dark:bg-[#09182e] p-5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-sm font-bold text-slate-600 dark:text-slate-300">
            {isAr ? 'التكلفة التقديرية لاشتراك متجري:' : 'Estimated Matjari Subscription Cost:'}
          </span>
          <span className="text-3xl font-black text-[#0099DC] dark:text-[#38D5FF]">
            {fmt(totalSubscription)} {isAr ? 'ج.م' : 'EGP'}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          {isAr ? selected.limitAr : selected.limitEn}
        </p>
        <ul className="text-xs text-slate-500 dark:text-slate-400 space-y-1 list-disc list-inside">
          <li>{isAr ? 'تبدأ بتجربة مجانية 14 يومًا بدون عمولة على الطلبات.' : 'Starts with a 14-day free trial and 0% commission on orders.'}</li>
          <li>{isAr ? 'الدعم الفني مشمول طوال مدة الاشتراك دون رسوم إضافية.' : 'Technical support is included throughout the subscription period.'}</li>
          {needCustomDomain && (
            <li>{isAr ? 'رسوم الدومين الخاص والشحن منفصلة عن اشتراك المنصة.' : 'Custom domain registration and shipping fees are separate from platform plans.'}</li>
          )}
        </ul>
        <div className="pt-2 flex flex-wrap gap-3">
          <Link
            href={`/${locale}/hub/stores`}
            className="inline-flex items-center rounded-xl bg-[#0099DC] hover:bg-[#0086c4] px-5 py-2.5 text-sm font-extrabold text-white transition-colors"
          >
            {isAr ? 'ابدأ تجربتك المجانية على متجري' : 'Start Free Trial on Matjari'}
          </Link>
          <Link
            href={`/${locale}/request?service=ecommerce`}
            className="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-bold text-[#071B33] dark:text-white hover:border-[#0099DC] transition-colors"
          >
            {isAr ? 'تحتاج متجر مخصص بالكامل؟ اطلب عرض سعر' : 'Need a fully custom store? Request quote'}
          </Link>
        </div>
      </div>
    </div>
  )
}
