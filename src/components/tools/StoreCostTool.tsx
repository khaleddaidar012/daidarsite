'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { Locale } from '@/types'
import { STORE_PLANS, type StorePlanId } from '../../../matjari/lib/subscription-plans'
import { MATJARI_ALLOWED_DURATIONS_MONTHS, MATJARI_TRIAL_DAYS } from '@/data/pricing'

type PlanKey = StorePlanId

const PLAN_COPY: Record<PlanKey, { nameAr: string; nameEn: string; limitAr: string; limitEn: string }> = {
  basic: {
    nameAr: `الباقة الأساسية (${STORE_PLANS.basic.nameAr})`,
    nameEn: `${STORE_PLANS.basic.nameEn} Plan`,
    limitAr: `حتى ${STORE_PLANS.basic.activeProductLimit} منتج نشط · ${STORE_PLANS.basic.themeLimit} ثيمات جاهزة · مالك المتجر`,
    limitEn: `Up to ${STORE_PLANS.basic.activeProductLimit} active products · ${STORE_PLANS.basic.themeLimit} themes · Store owner`,
  },
  silver: {
    nameAr: `الباقة الفضية (${STORE_PLANS.silver.nameAr})`,
    nameEn: `${STORE_PLANS.silver.nameEn} Plan`,
    limitAr: `حتى ${STORE_PLANS.silver.activeProductLimit} منتج نشط · ${STORE_PLANS.silver.themeLimit} ثيمات · دعم الدومين الخاص`,
    limitEn: `Up to ${STORE_PLANS.silver.activeProductLimit} active products · ${STORE_PLANS.silver.themeLimit} themes · Custom domain ready`,
  },
  gold: {
    nameAr: `الباقة الذهبية (${STORE_PLANS.gold.nameAr})`,
    nameEn: `${STORE_PLANS.gold.nameEn} Plan`,
    limitAr: `حتى ${STORE_PLANS.gold.activeProductLimit} منتج نشط · ${STORE_PLANS.gold.themeLimit} ثيمات · أولوية دعم فني`,
    limitEn: `Up to ${STORE_PLANS.gold.activeProductLimit} active products · ${STORE_PLANS.gold.themeLimit} themes · Priority support`,
  },
}

export function StoreCostTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [plan, setPlan] = useState<PlanKey>('basic')
  const [months, setMonths] = useState<(typeof MATJARI_ALLOWED_DURATIONS_MONTHS)[number]>(1)
  const [needCustomDomain, setNeedCustomDomain] = useState(false)

  const selectedPlan = STORE_PLANS[plan]
  const selectedCopy = PLAN_COPY[plan]
  const totalSubscription = selectedPlan.monthlyPrice * months

  const fmt = (n: number) => new Intl.NumberFormat(isAr ? 'ar-EG' : 'en-EG').format(n)

  return (
    <div className="space-y-6">
      <div>
        <div className="text-sm font-bold text-[#071B33] dark:text-slate-100 mb-2.5">
          {isAr ? '1. اختر باقة متجري المناسبة لنشاطك:' : '1. Choose your Matjari store tier:'}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(Object.keys(STORE_PLANS) as PlanKey[]).map((key) => {
            const p = STORE_PLANS[key]
            const copy = PLAN_COPY[key]
            const active = plan === key
            return (
              <button
                key={key}
                type="button"
                data-tool-event="use"
                onClick={() => setPlan(key)}
                className={`rounded-2xl border p-4 text-start transition-colors ${
                  active
                    ? 'border-[#0099DC] bg-[#0099DC]/10 dark:bg-[#0099DC]/15'
                    : 'border-slate-200 dark:border-slate-800 hover:border-[#0099DC]/50'
                }`}
              >
                <div className="font-extrabold text-sm text-[#071B33] dark:text-white">
                  {isAr ? copy.nameAr : copy.nameEn}
                </div>
                <div className="text-xl font-black text-[#0099DC] dark:text-[#38D5FF] mt-1">
                  {fmt(p.monthlyPrice)} {isAr ? 'ج.م / شهر' : 'EGP / mo'}
                </div>
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
                  {isAr ? `حتى ${p.activeProductLimit} منتج نشط` : `Up to ${p.activeProductLimit} active products`}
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
          {MATJARI_ALLOWED_DURATIONS_MONTHS.map((m) => (
            <button
              key={m}
              type="button"
              data-tool-event="use"
              onClick={() => setMonths(m)}
              className={`rounded-xl border px-4 py-2 text-sm font-bold transition-colors ${
                months === m
                  ? 'border-[#0099DC] bg-[#0099DC] text-white'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#0099DC]'
              }`}
            >
              {m === 1
                ? isAr
                  ? 'شهر واحد'
                  : '1 Month'
                : isAr
                  ? `${m} شهور`
                  : `${m} Months`}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-3 cursor-pointer text-sm text-slate-700 dark:text-slate-200">
        <input
          type="checkbox"
          checked={needCustomDomain}
          onChange={(e) => setNeedCustomDomain(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-[#0099DC] focus:ring-[#0099DC]"
        />
        <span>
          {isAr
            ? 'أحتاج ربط دومين خاص (مثل mybrand.com) — يُحتسب سنويًا حسب سعر الدومين الفعلي + 150 ج.م خدمة ربط'
            : 'I want a custom domain (e.g. mybrand.com) — quoted annually at registrar cost + 150 EGP setup margin'}
        </span>
      </label>

      <div className="rounded-2xl border border-[#0099DC]/30 bg-slate-50 dark:bg-[#09182e] p-5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-sm font-bold text-slate-600 dark:text-slate-300">
            {isAr ? 'إجمالي الاشتراك (حسب التعريف المعتمد):' : 'Subscription Total (Authoritative Catalog):'}
          </span>
          <span className="text-2xl sm:text-3xl font-black text-[#0099DC] dark:text-[#38D5FF]">
            {fmt(totalSubscription)} {isAr ? 'ج.م' : 'EGP'}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          {isAr ? selectedCopy.limitAr : selectedCopy.limitEn}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {isAr
            ? `تبدأ المتاجر الجديدة بتجربة مجانية ${MATJARI_TRIAL_DAYS} يومًا. هذه الحاسبة استرشادية؛ وأي دومين خاص أو تخصيص خارج الباقة يُؤكد سعره النهائي قبل الدفع.`
            : `New stores start with a ${MATJARI_TRIAL_DAYS}-day free trial. This estimator is indicative; custom domain or bespoke add-ons are confirmed before payment.`}
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href={`/${locale}/hub/stores`}
            data-tool-event="matjari"
            className="inline-flex items-center rounded-xl bg-[#0099DC] hover:bg-[#0086c4] px-5 py-2.5 text-sm font-extrabold text-white transition-colors"
          >
            {isAr ? 'ابدأ متجرك على متجري' : 'Launch on Matjari'}
          </Link>
          <Link
            href={`/${locale}/pricing`}
            className="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700 hover:border-[#0099DC] px-4 py-2.5 text-sm font-bold text-[#071B33] dark:text-white transition-colors"
          >
            {isAr ? 'مقارنة كل الباقات والأسعار' : 'Compare All Plans & Pricing'}
          </Link>
        </div>
      </div>
    </div>
  )
}
