'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  PieChart,
  Plus,
  Printer,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import type { Locale } from '@/types'
import { escapeHtml, printCleanHtml } from './UtilityGenerators'

type Frequency = 'daily' | 'weekly' | 'monthly' | 'yearly'
type CategoryKey =
  | 'rent_utilities'
  | 'inventory'
  | 'salaries'
  | 'marketing'
  | 'shipping'
  | 'personal'
  | 'other'

interface ExpenseEntry {
  id: string
  name: string
  amount: number
  category: CategoryKey
  frequency: Frequency
}

interface FinancialGoal {
  id: string
  title: string
  target: number
  saved: number
}

interface SavedState {
  monthlyIncome: number
  monthlyBudgetCap: number
  expenses: ExpenseEntry[]
  goals: FinancialGoal[]
}

const STORAGE_KEY = 'daidar:expense-budget-tracker:v1'

const CATEGORIES: Record<
  CategoryKey,
  { ar: string; en: string; color: string }
> = {
  rent_utilities: { ar: 'إيجار ومرافق', en: 'Rent & Utilities', color: '#081525' },
  inventory: { ar: 'بضاعة ومخزون', en: 'Inventory & Stock', color: '#08bde1' },
  salaries: { ar: 'رواتب وفريق', en: 'Salaries & Team', color: '#0088c2' },
  marketing: { ar: 'تسويق وإعلانات', en: 'Marketing & Ads', color: '#8576ec' },
  shipping: { ar: 'شحن ومواصلات', en: 'Shipping & Transport', color: '#10b981' },
  personal: { ar: 'مصاريف شخصية / معيشة', en: 'Personal & Living', color: '#f59e0b' },
  other: { ar: 'مصروفات أخرى', en: 'Other Expenses', color: '#64768a' },
}

const FREQ_LABELS: Record<Frequency, { ar: string; en: string }> = {
  daily: { ar: 'يومي', en: 'Daily' },
  weekly: { ar: 'أسبوعي', en: 'Weekly' },
  monthly: { ar: 'شهري', en: 'Monthly' },
  yearly: { ar: 'سنوي', en: 'Yearly' },
}

const SAMPLE_STATE_AR: SavedState = {
  monthlyIncome: 32000,
  monthlyBudgetCap: 22000,
  expenses: [
    { id: 'e1', name: 'إيجار المحل والكهرباء', amount: 5500, category: 'rent_utilities', frequency: 'monthly' },
    { id: 'e2', name: 'توريد بضاعة أسبوعي', amount: 2200, category: 'inventory', frequency: 'weekly' },
    { id: 'e3', name: 'إعلانات ممولة', amount: 150, category: 'marketing', frequency: 'daily' },
    { id: 'e4', name: 'شحن وتغليف', amount: 1800, category: 'shipping', frequency: 'monthly' },
    { id: 'e5', name: 'تجديد الدومين والاشتراك السنوي', amount: 2400, category: 'other', frequency: 'yearly' },
  ],
  goals: [
    { id: 'g1', title: 'احتياطي طوارئ 3 شهور', target: 60000, saved: 22000 },
    { id: 'g2', title: 'تطوير المتجر الإلكتروني وحملة إطلاق', target: 15000, saved: 9500 },
  ],
}

const SAMPLE_STATE_EN: SavedState = {
  monthlyIncome: 32000,
  monthlyBudgetCap: 22000,
  expenses: [
    { id: 'e1', name: 'Shop Rent & Electricity', amount: 5500, category: 'rent_utilities', frequency: 'monthly' },
    { id: 'e2', name: 'Weekly Stock Restock', amount: 2200, category: 'inventory', frequency: 'weekly' },
    { id: 'e3', name: 'Daily Paid Ads', amount: 150, category: 'marketing', frequency: 'daily' },
    { id: 'e4', name: 'Shipping & Packaging', amount: 1800, category: 'shipping', frequency: 'monthly' },
    { id: 'e5', name: 'Annual Domain & Hosting', amount: 2400, category: 'other', frequency: 'yearly' },
  ],
  goals: [
    { id: 'g1', title: '3-Month Emergency Reserve', target: 60000, saved: 22000 },
    { id: 'g2', title: 'Store Upgrade & Launch Campaign', target: 15000, saved: 9500 },
  ],
}

function toDaily(amount: number, freq: Frequency): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0
  switch (freq) {
    case 'daily':
      return amount
    case 'weekly':
      return amount / 7
    case 'monthly':
      return amount / 30
    case 'yearly':
      return amount / 365
  }
}

function fromDaily(daily: number, target: Frequency): number {
  switch (target) {
    case 'daily':
      return daily
    case 'weekly':
      return daily * 7
    case 'monthly':
      return daily * 30
    case 'yearly':
      return daily * 365
  }
}

export function ExpenseBudgetTrackerTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const currency = isAr ? 'ج.م' : 'EGP'

  const [hydrated, setHydrated] = useState(false)
  const [viewPeriod, setViewPeriod] = useState<Frequency>('monthly')
  const [monthlyIncome, setMonthlyIncome] = useState<number>(SAMPLE_STATE_AR.monthlyIncome)
  const [monthlyBudgetCap, setMonthlyBudgetCap] = useState<number>(SAMPLE_STATE_AR.monthlyBudgetCap)
  const [expenses, setExpenses] = useState<ExpenseEntry[]>(
    isAr ? SAMPLE_STATE_AR.expenses : SAMPLE_STATE_EN.expenses
  )
  const [goals, setGoals] = useState<FinancialGoal[]>(
    isAr ? SAMPLE_STATE_AR.goals : SAMPLE_STATE_EN.goals
  )

  // New Expense Form
  const [newName, setNewName] = useState('')
  const [newAmount, setNewAmount] = useState('')
  const [newCategory, setNewCategory] = useState<CategoryKey>('other')
  const [newFrequency, setNewFrequency] = useState<Frequency>('monthly')

  // New Goal Form
  const [goalTitle, setGoalTitle] = useState('')
  const [goalTarget, setGoalTarget] = useState('')
  const [goalSaved, setGoalSaved] = useState('')

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SavedState>
        if (typeof parsed.monthlyIncome === 'number') setMonthlyIncome(parsed.monthlyIncome)
        if (typeof parsed.monthlyBudgetCap === 'number') setMonthlyBudgetCap(parsed.monthlyBudgetCap)
        if (Array.isArray(parsed.expenses)) setExpenses(parsed.expenses)
        if (Array.isArray(parsed.goals)) setGoals(parsed.goals)
      }
    } catch {}
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      const payload: SavedState = { monthlyIncome, monthlyBudgetCap, expenses, goals }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {}
  }, [monthlyIncome, monthlyBudgetCap, expenses, goals, hydrated])

  const fmt = (n: number) =>
    Math.round(n).toLocaleString(isAr ? 'ar-EG' : 'en-US')

  const totals = useMemo(() => {
    const daily = expenses.reduce((sum, e) => sum + toDaily(e.amount, e.frequency), 0)
    const weekly = fromDaily(daily, 'weekly')
    const monthly = fromDaily(daily, 'monthly')
    const yearly = fromDaily(daily, 'yearly')
    const monthlySurplus = monthlyIncome - monthly
    const savingsRate = monthlyIncome > 0 ? (monthlySurplus / monthlyIncome) * 100 : 0
    const budgetUsedPct = monthlyBudgetCap > 0 ? (monthly / monthlyBudgetCap) * 100 : 0
    return { daily, weekly, monthly, yearly, monthlySurplus, savingsRate, budgetUsedPct }
  }, [expenses, monthlyIncome, monthlyBudgetCap])

  const categoryBreakdown = useMemo(() => {
    const map = new Map<CategoryKey, number>()
    for (const e of expenses) {
      const val = fromDaily(toDaily(e.amount, e.frequency), viewPeriod)
      map.set(e.category, (map.get(e.category) || 0) + val)
    }
    const totalForView = Array.from(map.values()).reduce((a, b) => a + b, 0)
    return Array.from(map.entries())
      .map(([key, amount]) => ({
        key,
        label: isAr ? CATEGORIES[key].ar : CATEGORIES[key].en,
        color: CATEGORIES[key].color,
        amount,
        pct: totalForView > 0 ? (amount / totalForView) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
  }, [expenses, viewPeriod, isAr])

  const viewTotal = useMemo(
    () => fromDaily(totals.daily, viewPeriod),
    [totals.daily, viewPeriod]
  )

  // SVG Donut segments
  const donutSegments = useMemo(() => {
    const radius = 64
    const circumference = 2 * Math.PI * radius
    let offset = 0
    return categoryBreakdown.map((item) => {
      const length = (item.pct / 100) * circumference
      const seg = {
        ...item,
        dashArray: `${length} ${Math.max(0, circumference - length)}`,
        dashOffset: -offset,
      }
      offset += length
      return seg
    })
  }, [categoryBreakdown])

  const addExpense = (e: React.FormEvent) => {
    e.preventDefault()
    const amount = Number(newAmount)
    if (!newName.trim() || !Number.isFinite(amount) || amount <= 0) return
    setExpenses((prev) => [
      {
        id: `exp-${Date.now()}`,
        name: newName.trim(),
        amount,
        category: newCategory,
        frequency: newFrequency,
      },
      ...prev,
    ])
    setNewName('')
    setNewAmount('')
  }

  const removeExpense = (id: string) => {
    setExpenses((prev) => prev.filter((item) => item.id !== id))
  }

  const addGoal = (e: React.FormEvent) => {
    e.preventDefault()
    const target = Number(goalTarget)
    const saved = Math.max(0, Number(goalSaved) || 0)
    if (!goalTitle.trim() || !Number.isFinite(target) || target <= 0) return
    setGoals((prev) => [
      ...prev,
      { id: `goal-${Date.now()}`, title: goalTitle.trim(), target, saved },
    ])
    setGoalTitle('')
    setGoalTarget('')
    setGoalSaved('')
  }

  const updateGoalSaved = (id: string, delta: number) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === id ? { ...g, saved: Math.max(0, g.saved + delta) } : g))
    )
  }

  const removeGoal = (id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id))
  }

  const loadSample = () => {
    const sample = isAr ? SAMPLE_STATE_AR : SAMPLE_STATE_EN
    setMonthlyIncome(sample.monthlyIncome)
    setMonthlyBudgetCap(sample.monthlyBudgetCap)
    setExpenses(sample.expenses)
    setGoals(sample.goals)
  }

  const clearAll = () => {
    setMonthlyIncome(0)
    setMonthlyBudgetCap(0)
    setExpenses([])
    setGoals([])
  }

  const exportCsv = () => {
    const headers = isAr
      ? ['البند', 'التصنيف', 'المبلغ المدخل', 'التكرار', 'يومي', 'أسبوعي', 'شهري', 'سنوي']
      : ['Item', 'Category', 'Entered Amount', 'Frequency', 'Daily', 'Weekly', 'Monthly', 'Yearly']
    const rows = expenses.map((e) => {
      const d = toDaily(e.amount, e.frequency)
      return [
        `"${e.name.replace(/"/g, '""')}"`,
        `"${isAr ? CATEGORIES[e.category].ar : CATEGORIES[e.category].en}"`,
        e.amount,
        isAr ? FREQ_LABELS[e.frequency].ar : FREQ_LABELS[e.frequency].en,
        Math.round(d),
        Math.round(d * 7),
        Math.round(d * 30),
        Math.round(d * 365),
      ].join(',')
    })
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'daidar-expenses-budget.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const printReport = () => {
    const dir = isAr ? 'rtl' : 'ltr'
    const curLabel = isAr ? 'ج.م' : 'EGP'
    const nFmt = (n: number) =>
      new Intl.NumberFormat(isAr ? 'ar-EG' : 'en-EG', { maximumFractionDigits: 0 }).format(Math.round(n))
    const rowsHtml = expenses
      .map((e, idx) => {
        const d = toDaily(e.amount, e.frequency)
        return `
          <tr>
            <td class="num">${idx + 1}</td>
            <td class="desc">${escapeHtml(e.name)}</td>
            <td>${escapeHtml(isAr ? CATEGORIES[e.category].ar : CATEGORIES[e.category].en)}</td>
            <td class="end">${escapeHtml(nFmt(d * 30))} ${escapeHtml(curLabel)}</td>
            <td class="end strong">${escapeHtml(nFmt(d * 365))} ${escapeHtml(curLabel)}</td>
          </tr>
        `
      })
      .join('')

    const goalsHtml = goals.length
      ? `<h2 class="sec">${isAr ? 'الأهداف المالية' : 'Financial Goals'}</h2>
         <div class="goals">${goals
           .map((g) => {
             const pct = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0
             return `<div class="goal"><div><strong>${escapeHtml(g.title)}</strong><span>${escapeHtml(nFmt(g.saved))} / ${escapeHtml(nFmt(g.target))} ${escapeHtml(curLabel)} (${pct}%)</span></div><div class="bar"><div class="fill" style="width:${pct}%"></div></div></div>`
           })
           .join('')}</div>`
      : ''

    const html = `<!DOCTYPE html>
<html lang="${isAr ? 'ar' : 'en'}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>${isAr ? 'تقرير المصروفات والميزانية' : 'Expense & Budget Report'}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { margin: 0; padding: 0; background: #ffffff; color: #081525; font-family: "Cairo", "Segoe UI", Tahoma, Arial, sans-serif; }
    .sheet { min-height: 265mm; display: flex; flex-direction: column; justify-content: space-between; }
    .accent { height: 6px; border-radius: 999px; background: linear-gradient(90deg, #081525 0%, #0088c2 65%, #08bde1 100%); margin-bottom: 18px; }
    h1 { font-size: 22px; font-weight: 800; margin: 0 0 14px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
    .kpi { border: 1.5px solid #dfe7ed; border-radius: 10px; padding: 10px 12px; background: #f8fafc; }
    .kpi span { display: block; font-size: 11px; color: #64748b; font-weight: 700; }
    .kpi strong { display: block; font-size: 16px; color: #081525; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    thead th { background: #081525; color: #ffffff; padding: 9px 10px; text-align: start; }
    thead th.end, tbody td.end { text-align: ${isAr ? 'left' : 'right'}; white-space: nowrap; }
    tbody td { padding: 9px 10px; border-bottom: 1px solid #e2e8f0; }
    tbody tr:nth-child(even) td { background: #f8fafc; }
    tbody td.num { text-align: center; color: #64748b; width: 36px; }
    tbody td.desc, tbody td.strong { font-weight: 700; }
    .sec { font-size: 15px; font-weight: 800; margin: 20px 0 10px; }
    .goals { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
    .goal { border: 1px solid #dfe7ed; border-radius: 10px; padding: 10px 12px; font-size: 12px; }
    .goal > div:first-child { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
    .bar { height: 7px; border-radius: 999px; background: #e2e8f0; overflow: hidden; }
    .fill { height: 100%; background: #0088c2; }
    .powered { margin-top: 24px; padding-top: 10px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 11px; font-weight: 600; color: #94a3b8; direction: ltr; }
  </style>
</head>
<body>
  <div class="sheet">
    <div>
      <div class="accent"></div>
      <h1>${isAr ? 'تقرير المصروفات والميزانية والأهداف' : 'Expense, Budget & Goals Report'}</h1>
      <div class="kpis">
        <div class="kpi"><span>${isAr ? 'يومي' : 'Daily'}</span><strong>${escapeHtml(nFmt(totals.daily))} ${escapeHtml(curLabel)}</strong></div>
        <div class="kpi"><span>${isAr ? 'أسبوعي' : 'Weekly'}</span><strong>${escapeHtml(nFmt(totals.weekly))} ${escapeHtml(curLabel)}</strong></div>
        <div class="kpi"><span>${isAr ? 'شهري' : 'Monthly'}</span><strong>${escapeHtml(nFmt(totals.monthly))} ${escapeHtml(curLabel)}</strong></div>
        <div class="kpi"><span>${isAr ? 'سنوي' : 'Yearly'}</span><strong>${escapeHtml(nFmt(totals.yearly))} ${escapeHtml(curLabel)}</strong></div>
      </div>
      <table>
        <thead><tr><th>#</th><th>${isAr ? 'البند' : 'Item'}</th><th>${isAr ? 'التصنيف' : 'Category'}</th><th class="end">${isAr ? 'شهري' : 'Monthly'}</th><th class="end">${isAr ? 'سنوي' : 'Yearly'}</th></tr></thead>
        <tbody>${rowsHtml || `<tr><td colspan="5" style="text-align:center;color:#64748b">${isAr ? 'لا توجد بنود مسجلة' : 'No items recorded'}</td></tr>`}</tbody>
      </table>
      ${goalsHtml}
    </div>
    <div class="powered">Powered by daidarsoluations</div>
  </div>
</body>
</html>`
    printCleanHtml(html)
  }

  const maxComparison = Math.max(monthlyIncome, totals.monthly, monthlyBudgetCap, 1)

  return (
    <div className="space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-[10px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#081525] p-1">
          {(['daily', 'weekly', 'monthly', 'yearly'] as Frequency[]).map((freq) => (
            <button
              key={freq}
              type="button"
              onClick={() => setViewPeriod(freq)}
              className={`px-3.5 py-2 rounded-[8px] text-xs font-extrabold transition-colors cursor-pointer ${
                viewPeriod === freq
                  ? 'bg-[#081525] text-white dark:bg-[#08bde1] dark:text-[#081525]'
                  : 'text-[#64768a] dark:text-[#96b0c7] hover:text-[#11263c] dark:hover:text-white'
              }`}
            >
              {isAr ? FREQ_LABELS[freq].ar : FREQ_LABELS[freq].en}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadSample}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] text-xs font-bold text-[#11263c] dark:text-white hover:border-[#08bde1] cursor-pointer"
          >
            <Sparkles size={14} className="text-[#0088c2] dark:text-[#08bde1]" />
            <span>{isAr ? 'مثال جاهز' : 'Load Sample'}</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={expenses.length === 0}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-[9px] bg-[#081525] hover:bg-[#11263c] dark:bg-[#08bde1] dark:hover:bg-[#5adaee] text-white dark:text-[#081525] text-xs font-extrabold disabled:opacity-40 cursor-pointer"
          >
            <Download size={14} />
            <span>{isAr ? 'تصدير Excel (CSV)' : 'Export CSV'}</span>
          </button>
          <button
            type="button"
            onClick={printReport}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] text-xs font-bold text-[#11263c] dark:text-white hover:border-[#08bde1] cursor-pointer"
          >
            <Printer size={14} />
            <span>{isAr ? 'طباعة' : 'Print'}</span>
          </button>
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] text-xs font-bold text-[#64768a] hover:text-rose-600 hover:border-rose-300 cursor-pointer"
            title={isAr ? 'مسح الكل' : 'Clear all'}
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* 4 Horizon KPI Cards: Daily · Weekly · Monthly · Yearly */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {(
          [
            { key: 'daily', val: totals.daily, subAr: 'متوسط الإنفاق اليومي', subEn: 'Avg daily burn' },
            { key: 'weekly', val: totals.weekly, subAr: 'إجمالي الإنفاق الأسبوعي', subEn: 'Weekly total' },
            { key: 'monthly', val: totals.monthly, subAr: 'إجمالي الإنفاق الشهري', subEn: 'Monthly total' },
            { key: 'yearly', val: totals.yearly, subAr: 'التوقّع السنوي الكامل', subEn: 'Annual projection' },
          ] as Array<{ key: Frequency; val: number; subAr: string; subEn: string }>
        ).map((card) => {
          const isSelected = viewPeriod === card.key
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setViewPeriod(card.key)}
              className={`text-start rounded-[16px] border p-4 sm:p-5 transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#081525] text-white border-[#08bde1] shadow-[0_12px_28px_rgba(8,21,37,0.18)]'
                  : 'bg-[#f6f8fa] dark:bg-[#081525] border-[#dfe7ed] dark:border-[#1c334d] hover:border-[#08bde1]'
              }`}
            >
              <span
                className={`block text-[11px] font-extrabold ${
                  isSelected ? 'text-[#5bdcf1]' : 'text-[#0088c2] dark:text-[#5bdcf1]'
                }`}
              >
                {isAr ? FREQ_LABELS[card.key].ar : FREQ_LABELS[card.key].en}
              </span>
              <strong
                className={`block text-[20px] sm:text-[24px] font-black mt-1.5 ${
                  isSelected ? 'text-white' : 'text-[#11263c] dark:text-white'
                }`}
              >
                {fmt(card.val)} <span className="text-xs font-bold opacity-75">{currency}</span>
              </strong>
              <span className={`block text-[11px] mt-1 ${isSelected ? 'text-[#a9bdcd]' : 'text-[#64768a] dark:text-[#89a5bc]'}`}>
                {isAr ? card.subAr : card.subEn}
              </span>
            </button>
          )
        })}
      </div>

      {/* Income, Budget Cap & Health Banner */}
      <div className="rounded-[18px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#081525] p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-extrabold text-[#11263c] dark:text-white mb-1.5">
              {isAr ? `الدخل / الإيراد الشهري (${currency})` : `Monthly Income / Revenue (${currency})`}
            </label>
            <input
              type="number"
              min={0}
              value={monthlyIncome || ''}
              onChange={(e) => setMonthlyIncome(Math.max(0, Number(e.target.value) || 0))}
              placeholder="30000"
              className="w-full rounded-[10px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] px-3.5 py-2.5 text-sm font-bold text-[#11263c] dark:text-white focus:border-[#08bde1] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#11263c] dark:text-white mb-1.5">
              {isAr ? `سقف المصروفات الشهري (${currency})` : `Monthly Budget Limit (${currency})`}
            </label>
            <input
              type="number"
              min={0}
              value={monthlyBudgetCap || ''}
              onChange={(e) => setMonthlyBudgetCap(Math.max(0, Number(e.target.value) || 0))}
              placeholder="20000"
              className="w-full rounded-[10px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] px-3.5 py-2.5 text-sm font-bold text-[#11263c] dark:text-white focus:border-[#08bde1] focus:outline-none"
            />
          </div>

          <div className="rounded-[12px] bg-white dark:bg-[#0c1d31] border border-[#dfe7ed] dark:border-[#1c334d] p-3.5">
            <span className="block text-[11px] font-bold text-[#64768a] dark:text-[#89a5bc]">
              {isAr ? 'الفائض / الادخار الشهري' : 'Monthly Surplus / Savings'}
            </span>
            <strong
              className={`block text-lg font-black mt-0.5 ${
                totals.monthlySurplus >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {totals.monthlySurplus >= 0 ? '+' : ''}
              {fmt(totals.monthlySurplus)} {currency}
            </strong>
          </div>

          <div className="rounded-[12px] bg-white dark:bg-[#0c1d31] border border-[#dfe7ed] dark:border-[#1c334d] p-3.5">
            <span className="block text-[11px] font-bold text-[#64768a] dark:text-[#89a5bc]">
              {isAr ? 'نسبة الادخار من الدخل' : 'Savings Rate'}
            </span>
            <strong className="block text-lg font-black text-[#0088c2] dark:text-[#5bdcf1] mt-0.5">
              {totals.savingsRate.toFixed(1)}%
            </strong>
          </div>
        </div>

        {/* Budget Cap Progress Bar */}
        {monthlyBudgetCap > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-[#11263c] dark:text-white">
                {totals.budgetUsedPct > 100 ? (
                  <AlertTriangle size={14} className="text-rose-500" />
                ) : (
                  <CheckCircle2 size={14} className="text-emerald-500" />
                )}
                {isAr
                  ? `استهلاك سقف الميزانية الشهرية: ${totals.budgetUsedPct.toFixed(0)}%`
                  : `Monthly Budget Used: ${totals.budgetUsedPct.toFixed(0)}%`}
              </span>
              <span className="text-[#64768a] dark:text-[#96b0c7]">
                {fmt(totals.monthly)} / {fmt(monthlyBudgetCap)} {currency}
              </span>
            </div>
            <div
              className="h-3 w-full rounded-full bg-[#dfe7ed] dark:bg-[#162b44] overflow-hidden"
              role="progressbar"
              aria-valuenow={Math.min(100, Math.round(totals.budgetUsedPct))}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  totals.budgetUsedPct > 100
                    ? 'bg-rose-500'
                    : totals.budgetUsedPct > 80
                      ? 'bg-amber-500'
                      : 'bg-[#08bde1]'
                }`}
                style={{ width: `${Math.min(100, totals.budgetUsedPct)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Charts Section: Category Donut Chart + Income vs Expense Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Donut Chart */}
        <section className="lg:col-span-7 rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div className="flex items-center gap-2">
              <PieChart size={18} className="text-[#0088c2] dark:text-[#08bde1]" />
              <h2 className="text-base font-extrabold text-[#11263c] dark:text-white">
                {isAr
                  ? `توزيع المصروفات حسب التصنيف (${FREQ_LABELS[viewPeriod].ar})`
                  : `Expense Breakdown by Category (${FREQ_LABELS[viewPeriod].en})`}
              </h2>
            </div>
            <span className="text-xs font-extrabold text-[#0088c2] dark:text-[#5bdcf1]">
              {fmt(viewTotal)} {currency}
            </span>
          </div>

          {categoryBreakdown.length === 0 ? (
            <p className="text-sm text-[#64768a] py-10 text-center">
              {isAr ? 'أضف أول مصروف لعرض المخطط الدائري.' : 'Add your first expense to view the chart.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              <div className="sm:col-span-5 flex justify-center">
                <svg viewBox="0 0 180 180" className="w-[170px] h-[170px]" role="img" aria-label={isAr ? 'مخطط دائري للمصروفات' : 'Expense donut chart'}>
                  <circle cx="90" cy="90" r="64" fill="none" stroke="#edf2f7" strokeWidth="22" className="dark:stroke-[#162b44]" />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.key}
                      cx="90"
                      cy="90"
                      r="64"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="22"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      transform="rotate(-90 90 90)"
                    />
                  ))}
                  <text x="90" y="86" textAnchor="middle" className="fill-[#11263c] dark:fill-white text-[14px] font-black">
                    {fmt(viewTotal)}
                  </text>
                  <text x="90" y="104" textAnchor="middle" className="fill-[#64768a] dark:fill-[#96b0c7] text-[10px] font-bold">
                    {currency} / {isAr ? FREQ_LABELS[viewPeriod].ar : FREQ_LABELS[viewPeriod].en}
                  </text>
                </svg>
              </div>

              <div className="sm:col-span-7 space-y-2.5">
                {categoryBreakdown.map((item) => (
                  <div key={item.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-bold text-[#11263c] dark:text-white">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                        <span>{item.label}</span>
                      </span>
                      <span className="font-extrabold text-[#425b78] dark:text-[#b4c8d9]">
                        {fmt(item.amount)} {currency} ({item.pct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#edf2f7] dark:bg-[#162b44] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Income vs Expenses vs Budget Comparison Chart */}
        <section className="lg:col-span-5 rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-5">
              <TrendingUp size={18} className="text-[#0088c2] dark:text-[#08bde1]" />
              <h2 className="text-base font-extrabold text-[#11263c] dark:text-white">
                {isAr ? 'مقارنة التدفق الشهري' : 'Monthly Cashflow Comparison'}
              </h2>
            </div>

            <div className="h-[175px] flex items-end justify-around gap-5 pt-4 pb-2 border-b border-[#dfe7ed] dark:border-[#1c334d]">
              {[
                { label: isAr ? 'الدخل' : 'Income', val: monthlyIncome, color: 'bg-emerald-500' },
                { label: isAr ? 'السقف' : 'Budget', val: monthlyBudgetCap, color: 'bg-[#0088c2]' },
                { label: isAr ? 'المصروفات' : 'Expenses', val: totals.monthly, color: 'bg-[#081525] dark:bg-[#08bde1]' },
                {
                  label: isAr ? 'الفائض' : 'Surplus',
                  val: Math.max(0, totals.monthlySurplus),
                  color: 'bg-[#8576ec]',
                },
              ].map((bar) => (
                <div key={bar.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] font-extrabold text-[#425b78] dark:text-[#b4c8d9]">
                    {fmt(bar.val)}
                  </span>
                  <div
                    className={`w-full max-w-[44px] rounded-t-[8px] transition-all duration-300 ${bar.color}`}
                    style={{ height: `${Math.max(6, (bar.val / maxComparison) * 125)}px` }}
                  />
                  <span className="text-[11px] font-bold text-[#64768a] dark:text-[#96b0c7]">{bar.label}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11.5px] text-[#64768a] dark:text-[#89a5bc] mt-4 leading-relaxed">
            {isAr
              ? 'تُحفظ بياناتك تلقائيًا داخل متصفحك فقط (خصوصية تامة — لا تُرسل لأي خادم).'
              : 'Your numbers are saved privately in your browser only (never uploaded to any server).'}
          </p>
        </section>
      </div>

      {/* Add Expense Form + Expense List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Wallet size={18} className="text-[#0088c2] dark:text-[#08bde1]" />
            <h2 className="text-base font-extrabold text-[#11263c] dark:text-white">
              {isAr ? `بنود المصروفات (${expenses.length})` : `Expense Items (${expenses.length})`}
            </h2>
          </div>

          <form onSubmit={addExpense} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 rounded-[14px] bg-[#f6f8fa] dark:bg-[#081525] p-3.5 border border-[#dfe7ed] dark:border-[#1c334d]">
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={isAr ? 'اسم المصروف (مثلاً: إيجار، إعلانات...)' : 'Expense name (e.g. Rent, Ads...)'}
              className="sm:col-span-4 rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] px-3 py-2 text-xs font-bold focus:border-[#08bde1] focus:outline-none"
            />
            <input
              required
              type="number"
              min={1}
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              placeholder={isAr ? `المبلغ (${currency})` : `Amount (${currency})`}
              className="sm:col-span-2 rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] px-3 py-2 text-xs font-bold focus:border-[#08bde1] focus:outline-none"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as CategoryKey)}
              className="sm:col-span-3 rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] px-2.5 py-2 text-xs font-bold"
            >
              {(Object.keys(CATEGORIES) as CategoryKey[]).map((key) => (
                <option key={key} value={key}>
                  {isAr ? CATEGORIES[key].ar : CATEGORIES[key].en}
                </option>
              ))}
            </select>
            <select
              value={newFrequency}
              onChange={(e) => setNewFrequency(e.target.value as Frequency)}
              className="sm:col-span-2 rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] px-2 py-2 text-xs font-bold"
            >
              {(['daily', 'weekly', 'monthly', 'yearly'] as Frequency[]).map((f) => (
                <option key={f} value={f}>
                  {isAr ? FREQ_LABELS[f].ar : FREQ_LABELS[f].en}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="sm:col-span-1 grid place-items-center min-h-[36px] rounded-[9px] bg-[#08bde1] hover:bg-[#5adaee] text-[#081525] font-extrabold cursor-pointer"
              aria-label={isAr ? 'إضافة مصروف' : 'Add expense'}
            >
              <Plus size={16} />
            </button>
          </form>

          <div className="space-y-2 max-h-[360px] overflow-y-auto">
            {expenses.map((item) => {
              const monthlyEq = fromDaily(toDaily(item.amount, item.frequency), 'monthly')
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-[12px] border border-[#dfe7ed] dark:border-[#1c334d] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CATEGORIES[item.category].color }}
                      />
                      <strong className="text-xs sm:text-sm font-extrabold text-[#11263c] dark:text-white truncate">
                        {item.name}
                      </strong>
                    </div>
                    <span className="text-[11px] text-[#64768a] dark:text-[#89a5bc]">
                      {isAr ? CATEGORIES[item.category].ar : CATEGORIES[item.category].en} ·{' '}
                      {fmt(item.amount)} {currency} / {isAr ? FREQ_LABELS[item.frequency].ar : FREQ_LABELS[item.frequency].en}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-end">
                      <strong className="block text-xs font-extrabold text-[#0088c2] dark:text-[#5bdcf1]">
                        {fmt(monthlyEq)} {currency}
                      </strong>
                      <span className="block text-[10px] text-[#64768a]">{isAr ? 'شهريًا' : '/month'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeExpense(item.id)}
                      className="p-2 rounded-lg text-[#64768a] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      aria-label={isAr ? 'حذف البند' : 'Remove item'}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Financial & Savings Goals Tracker */}
        <section className="lg:col-span-5 rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Target size={18} className="text-[#0088c2] dark:text-[#08bde1]" />
            <h2 className="text-base font-extrabold text-[#11263c] dark:text-white">
              {isAr ? `أهداف الادخار والميزانية (${goals.length})` : `Savings & Budget Goals (${goals.length})`}
            </h2>
          </div>

          <form onSubmit={addGoal} className="space-y-2.5 rounded-[14px] bg-[#f6f8fa] dark:bg-[#081525] p-3.5 border border-[#dfe7ed] dark:border-[#1c334d]">
            <input
              required
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder={isAr ? 'اسم الهدف (مثلاً: شراء معدات، احتياطي...)' : 'Goal title (e.g. Equipment, Reserve...)'}
              className="w-full rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] px-3 py-2 text-xs font-bold focus:border-[#08bde1] focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                type="number"
                min={1}
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder={isAr ? `المبلغ المطلوب (${currency})` : `Target (${currency})`}
                className="rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] px-3 py-2 text-xs font-bold focus:border-[#08bde1] focus:outline-none"
              />
              <input
                type="number"
                min={0}
                value={goalSaved}
                onChange={(e) => setGoalSaved(e.target.value)}
                placeholder={isAr ? `المدّخر حاليًا (${currency})` : `Saved so far (${currency})`}
                className="rounded-[9px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] px-3 py-2 text-xs font-bold focus:border-[#08bde1] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[38px] rounded-[9px] bg-[#081525] hover:bg-[#11263c] dark:bg-[#08bde1] dark:hover:bg-[#5adaee] text-white dark:text-[#081525] text-xs font-extrabold cursor-pointer"
            >
              {isAr ? '+ إضافة هدف مالي' : '+ Add Financial Goal'}
            </button>
          </form>

          <div className="space-y-3">
            {goals.map((g) => {
              const pct = g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 0
              const remaining = Math.max(0, g.target - g.saved)
              const monthsToGoal =
                remaining === 0
                  ? 0
                  : totals.monthlySurplus > 0
                    ? Math.ceil(remaining / totals.monthlySurplus)
                    : null

              return (
                <div
                  key={g.id}
                  className="rounded-[14px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#081525] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <strong className="text-xs sm:text-sm font-extrabold text-[#11263c] dark:text-white">
                        {g.title}
                      </strong>
                      <div className="text-[11px] text-[#64768a] dark:text-[#89a5bc] mt-0.5">
                        {fmt(g.saved)} / {fmt(g.target)} {currency} ({pct.toFixed(0)}%)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeGoal(g.id)}
                      className="p-1.5 rounded-lg text-[#64768a] hover:text-rose-600 cursor-pointer"
                      aria-label={isAr ? 'حذف الهدف' : 'Delete goal'}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="h-2.5 w-full rounded-full bg-[#dfe7ed] dark:bg-[#162b44] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#08bde1] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#0088c2] dark:text-[#5bdcf1]">
                      {remaining === 0
                        ? isAr
                          ? 'تم تحقيق الهدف!'
                          : 'Goal Achieved!'
                        : monthsToGoal !== null
                          ? isAr
                            ? `متبقي ${fmt(remaining)} ${currency} (~${monthsToGoal} شهر بالفائض الحالي)`
                            : `${fmt(remaining)} ${currency} left (~${monthsToGoal} mo at current surplus)`
                          : isAr
                            ? `متبقي ${fmt(remaining)} ${currency} (يلزم فائض شهري موجب)`
                            : `${fmt(remaining)} ${currency} left (needs positive surplus)`}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateGoalSaved(g.id, 500)}
                      className="rounded-md bg-white dark:bg-[#0c1d31] border border-[#dfe7ed] dark:border-[#1c334d] px-2 py-0.5 text-[10px] font-extrabold text-[#11263c] dark:text-white hover:border-[#08bde1] cursor-pointer"
                    >
                      +500
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
