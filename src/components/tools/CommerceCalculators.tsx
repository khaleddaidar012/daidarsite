'use client'

import { useState } from 'react'
import type { Locale } from '@/types'
import { ProfitMarginTool } from './ProfitMarginTool'

const fmt = (n: number, isAr: boolean) =>
  new Intl.NumberFormat(isAr ? 'ar-EG' : 'en-EG', { maximumFractionDigits: 2 }).format(n)

function Field({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <label className="block">
      <span className="block text-sm font-bold text-[#071B33] dark:text-slate-100 mb-1.5">{label}</span>
      <input
        type="number"
        min="0"
        step="0.01"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-4 py-3 text-base font-bold text-[#071B33] dark:text-white focus:border-[#0099DC] focus:outline-none"
      />
    </label>
  )
}

function StatCard({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'brand' | 'good' | 'bad' }) {
  const color =
    tone === 'good'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'bad'
        ? 'text-rose-600 dark:text-rose-400'
        : tone === 'brand'
          ? 'text-[#0099DC] dark:text-[#38D5FF]'
          : 'text-[#071B33] dark:text-white'
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#09182e] p-4">
      <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">{label}</div>
      <div className={`text-2xl font-black ${color}`}>{value}</div>
    </div>
  )
}

export function ShopNetProfitTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [sales, setSales] = useState('120000')
  const [cogs, setCogs] = useState('72000')
  const [rent, setRent] = useState('8000')
  const [salaries, setSalaries] = useState('12000')
  const [ads, setAds] = useState('5000')
  const [other, setOther] = useState('3000')

  const rev = Math.max(0, Number(sales) || 0)
  const costGoods = Math.max(0, Number(cogs) || 0)
  const opex = [rent, salaries, ads, other].reduce((s, v) => s + Math.max(0, Number(v) || 0), 0)
  const gross = rev - costGoods
  const net = gross - opex
  const netMargin = rev > 0 ? (net / rev) * 100 : 0
  const cur = isAr ? 'ج.م' : 'EGP'

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Field label={isAr ? 'إجمالي المبيعات الشهرية (ج.م)' : 'Monthly Sales (EGP)'} value={sales} onChange={setSales} />
        <Field label={isAr ? 'تكلفة البضاعة المباعة (ج.م)' : 'Cost of Goods Sold (EGP)'} value={cogs} onChange={setCogs} />
        <Field label={isAr ? 'الإيجار والمرافق (ج.م)' : 'Rent & Utilities (EGP)'} value={rent} onChange={setRent} />
        <Field label={isAr ? 'الرواتب والعمولات (ج.م)' : 'Salaries & Commissions (EGP)'} value={salaries} onChange={setSalaries} />
        <Field label={isAr ? 'الإعلانات والتسويق (ج.م)' : 'Ads & Marketing (EGP)'} value={ads} onChange={setAds} />
        <Field label={isAr ? 'مصروفات أخرى (شحن/تغليف)' : 'Other Expenses'} value={other} onChange={setOther} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label={isAr ? 'مجمل الربح' : 'Gross Profit'} value={`${fmt(gross, isAr)} ${cur}`} />
        <StatCard label={isAr ? 'صافي الربح الشهري' : 'Monthly Net Profit'} value={`${fmt(net, isAr)} ${cur}`} tone={net >= 0 ? 'good' : 'bad'} />
        <StatCard label={isAr ? 'نسبة صافي الربح' : 'Net Profit Margin'} value={`${fmt(netMargin, isAr)}%`} tone="brand" />
      </div>
    </div>
  )
}

export function SellingPriceTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [cost, setCost] = useState('200')
  const [extra, setExtra] = useState('25')
  const [mode, setMode] = useState<'margin' | 'markup'>('margin')
  const [pct, setPct] = useState('30')

  const totalCost = Math.max(0, Number(cost) || 0) + Math.max(0, Number(extra) || 0)
  const p = Math.max(0, Number(pct) || 0)
  const validMargin = mode === 'margin' && p < 99.9
  const price = mode === 'margin' ? (validMargin ? totalCost / (1 - p / 100) : 0) : totalCost * (1 + p / 100)
  const profit = price - totalCost
  const cur = isAr ? 'ج.م' : 'EGP'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMode('margin')}
          className={`rounded-xl px-4 py-2 text-sm font-bold border ${mode === 'margin' ? 'bg-[#0099DC] text-white border-[#0099DC]' : 'border-slate-300 dark:border-slate-700'}`}
        >
          {isAr ? 'حسب هامش الربح (Margin %)' : 'By Target Margin %'}
        </button>
        <button
          type="button"
          onClick={() => setMode('markup')}
          className={`rounded-xl px-4 py-2 text-sm font-bold border ${mode === 'markup' ? 'bg-[#0099DC] text-white border-[#0099DC]' : 'border-slate-300 dark:border-slate-700'}`}
        >
          {isAr ? 'حسب نسبة الإضافة (Markup %)' : 'By Markup %'}
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label={isAr ? 'تكلفة المنتج (ج.م)' : 'Unit Cost (EGP)'} value={cost} onChange={setCost} />
        <Field label={isAr ? 'تغليف / مصروفات إضافية' : 'Extra / Packaging'} value={extra} onChange={setExtra} />
        <Field label={mode === 'margin' ? (isAr ? 'هامش الربح المستهدف (%)' : 'Target Margin (%)') : (isAr ? 'نسبة الإضافة (%)' : 'Markup (%)')} value={pct} onChange={setPct} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label={isAr ? 'سعر البيع المقترح' : 'Recommended Selling Price'} value={`${fmt(price, isAr)} ${cur}`} tone="brand" />
        <StatCard label={isAr ? 'الربح الصافي للقطعة' : 'Net Profit per Unit'} value={`${fmt(profit, isAr)} ${cur}`} tone="good" />
        <StatCard label={isAr ? 'إجمالي التكلفة' : 'Total Cost'} value={`${fmt(totalCost, isAr)} ${cur}`} />
      </div>
    </div>
  )
}

export function DiscountCalculatorTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [original, setOriginal] = useState('500')
  const [discountPct, setDiscountPct] = useState('20')
  const [unitCost, setUnitCost] = useState('280')

  const orig = Math.max(0, Number(original) || 0)
  const disc = Math.min(100, Math.max(0, Number(discountPct) || 0))
  const cost = Math.max(0, Number(unitCost) || 0)
  const saved = (orig * disc) / 100
  const finalPrice = orig - saved
  const remainingProfit = finalPrice - cost
  const cur = isAr ? 'ج.م' : 'EGP'

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label={isAr ? 'السعر قبل الخصم (ج.م)' : 'Original Price (EGP)'} value={original} onChange={setOriginal} />
        <Field label={isAr ? 'نسبة الخصم (%)' : 'Discount (%)'} value={discountPct} onChange={setDiscountPct} />
        <Field label={isAr ? 'التكلفة للتحقق من الربح (اختياري)' : 'Unit Cost (Optional)'} value={unitCost} onChange={setUnitCost} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label={isAr ? 'السعر بعد الخصم' : 'Final Sale Price'} value={`${fmt(finalPrice, isAr)} ${cur}`} tone="brand" />
        <StatCard label={isAr ? 'قيمة التوفير للعميل' : 'Customer Savings'} value={`${fmt(saved, isAr)} ${cur}`} />
        <StatCard label={isAr ? 'الربح المتبقي بعد الخصم' : 'Profit After Discount'} value={`${fmt(remainingProfit, isAr)} ${cur}`} tone={remainingProfit >= 0 ? 'good' : 'bad'} />
      </div>
    </div>
  )
}

export function InstallmentsTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [total, setTotal] = useState('12000')
  const [down, setDown] = useState('3000')
  const [months, setMonths] = useState('6')

  const t = Math.max(0, Number(total) || 0)
  const d = Math.min(t, Math.max(0, Number(down) || 0))
  const m = Math.max(1, Math.min(60, Math.round(Number(months) || 1)))
  const remaining = t - d
  const monthly = remaining / m
  const cur = isAr ? 'ج.م' : 'EGP'

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label={isAr ? 'إجمالي المبلغ (ج.م)' : 'Total Amount (EGP)'} value={total} onChange={setTotal} />
        <Field label={isAr ? 'الدفعة المقدمة (ج.م)' : 'Down Payment (EGP)'} value={down} onChange={setDown} />
        <Field label={isAr ? 'عدد الأقساط الشهرية' : 'Number of Monthly Installments'} value={months} onChange={setMonths} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label={isAr ? 'قيمة القسط الشهري (0% فوائد)' : 'Monthly Installment (0% Interest)'} value={`${fmt(monthly, isAr)} ${cur}`} tone="brand" />
        <StatCard label={isAr ? 'المبلغ المقسّط المتبقي' : 'Remaining Balance'} value={`${fmt(remaining, isAr)} ${cur}`} />
        <StatCard label={isAr ? 'إجمالي الفوائد والغرامات' : 'Total Interest & Penalties'} value={`0 ${cur}`} tone="good" />
      </div>
    </div>
  )
}

export function BreakEvenTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [fixedCosts, setFixedCosts] = useState('25000')
  const [pricePerUnit, setPricePerUnit] = useState('350')
  const [varCostPerUnit, setVarCostPerUnit] = useState('200')

  const fixed = Math.max(0, Number(fixedCosts) || 0)
  const price = Math.max(0, Number(pricePerUnit) || 0)
  const varCost = Math.max(0, Number(varCostPerUnit) || 0)
  const contribution = price - varCost
  const units = contribution > 0 ? Math.ceil(fixed / contribution) : 0
  const revenue = units * price
  const cur = isAr ? 'ج.م' : 'EGP'

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label={isAr ? 'المصروفات الثابتة شهريًا (ج.م)' : 'Monthly Fixed Costs (EGP)'} value={fixedCosts} onChange={setFixedCosts} />
        <Field label={isAr ? 'سعر بيع الوحدة (ج.م)' : 'Selling Price per Unit (EGP)'} value={pricePerUnit} onChange={setPricePerUnit} />
        <Field label={isAr ? 'التكلفة المتغيرة للوحدة (ج.م)' : 'Variable Cost per Unit (EGP)'} value={varCostPerUnit} onChange={setVarCostPerUnit} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label={isAr ? 'هامش المساهمة للقطعة' : 'Contribution Margin / Unit'} value={`${fmt(contribution, isAr)} ${cur}`} tone={contribution > 0 ? 'good' : 'bad'} />
        <StatCard label={isAr ? 'عدد المبيعات لنقطة التعادل' : 'Break-Even Units'} value={contribution > 0 ? `${fmt(units, isAr)} ${isAr ? 'قطعة' : 'units'}` : '—'} tone="brand" />
        <StatCard label={isAr ? 'مبيعات التعادل بالجنيه' : 'Break-Even Revenue'} value={contribution > 0 ? `${fmt(revenue, isAr)} ${cur}` : '—'} />
      </div>
    </div>
  )
}

export { ProfitMarginTool }
