'use client'

import { useState } from 'react'
import type { Locale } from '@/types'

export function ProfitMarginTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [cost, setCost] = useState('250')
  const [sellingPrice, setSellingPrice] = useState('400')
  const [extraCost, setExtraCost] = useState('20')

  const c = Math.max(0, Number(cost) || 0)
  const extra = Math.max(0, Number(extraCost) || 0)
  const totalCost = c + extra
  const price = Math.max(0, Number(sellingPrice) || 0)
  const profit = price - totalCost
  const margin = price > 0 ? (profit / price) * 100 : 0
  const markup = totalCost > 0 ? (profit / totalCost) * 100 : 0

  const fmt = (n: number) =>
    new Intl.NumberFormat(isAr ? 'ar-EG' : 'en-EG', { maximumFractionDigits: 2 }).format(n)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="block">
          <span className="block text-sm font-bold text-[#071B33] dark:text-slate-100 mb-1.5">
            {isAr ? 'سعر التكلفة (ج.م)' : 'Product Cost (EGP)'}
          </span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-4 py-3 text-base font-bold text-[#071B33] dark:text-white focus:border-[#0099DC] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="block text-sm font-bold text-[#071B33] dark:text-slate-100 mb-1.5">
            {isAr ? 'مصروفات إضافية / تغليف (ج.م)' : 'Extra / Packaging Cost (EGP)'}
          </span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={extraCost}
            onChange={(e) => setExtraCost(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-4 py-3 text-base font-bold text-[#071B33] dark:text-white focus:border-[#0099DC] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="block text-sm font-bold text-[#071B33] dark:text-slate-100 mb-1.5">
            {isAr ? 'سعر البيع للعميل (ج.م)' : 'Selling Price (EGP)'}
          </span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={sellingPrice}
            onChange={(e) => setSellingPrice(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-4 py-3 text-base font-bold text-[#071B33] dark:text-white focus:border-[#0099DC] focus:outline-none"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#09182e] p-4">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
            {isAr ? 'صافي الربح للقطعة' : 'Net Profit per Unit'}
          </div>
          <div className={`text-2xl font-black ${profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {fmt(profit)} {isAr ? 'ج.م' : 'EGP'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#09182e] p-4">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
            {isAr ? 'هامش الربح (Profit Margin)' : 'Profit Margin'}
          </div>
          <div className="text-2xl font-black text-[#0099DC] dark:text-[#38D5FF]">
            {fmt(margin)}%
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#09182e] p-4">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
            {isAr ? 'نسبة الإضافة (Markup)' : 'Markup Percentage'}
          </div>
          <div className="text-2xl font-black text-[#071B33] dark:text-white">
            {fmt(markup)}%
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        {isAr
          ? `إجمالي التكلفة المحتسبة: ${fmt(totalCost)} ج.م — هامش الربح = (صافي الربح ÷ سعر البيع) × 100.`
          : `Total unit cost: ${fmt(totalCost)} EGP — Profit Margin = (Net Profit / Selling Price) × 100.`}
      </p>
    </div>
  )
}
