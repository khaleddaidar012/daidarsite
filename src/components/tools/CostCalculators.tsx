'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { Locale } from '@/types'
import { StoreCostTool } from './StoreCostTool'

const fmt = (n: number, isAr: boolean) =>
  new Intl.NumberFormat(isAr ? 'ar-EG' : 'en-EG', { maximumFractionDigits: 0 }).format(n)

export function WebsiteCostTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [siteType, setSiteType] = useState<'landing' | 'company' | 'portal'>('company')
  const [bilingual, setBilingual] = useState(true)
  const [cms, setCms] = useState(true)
  const [seoPack, setSeoPack] = useState(true)

  const base =
    siteType === 'landing'
      ? [3000, 4500]
      : siteType === 'company'
        ? [5500, 9000]
        : [10000, 17000]
  const addMin = (bilingual ? 500 : 0) + (cms ? 1000 : 0) + (seoPack ? 500 : 0)
  const addMax = (bilingual ? 1000 : 0) + (cms ? 1200 : 0) + (seoPack ? 800 : 0)
  const minTotal = base[0] + addMin
  const maxTotal = base[1] + addMax
  const weeks = siteType === 'landing' ? '1–2' : siteType === 'company' ? '2–3' : '4–6'

  return (
    <div className="space-y-6">
      <div>
        <div className="text-sm font-black text-[#071B33] dark:text-slate-100 mb-3">
          {isAr ? '1. نوع الموقع المطلوب:' : '1. Website type:'}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              { id: 'landing', ar: 'صفحة هبوط / تعريفي سريع', en: 'Landing Page', hintAr: 'حتى 7,500 ج.م', hintEn: 'Up to 7,500 EGP' },
              { id: 'company', ar: 'موقع شركة متكامل', en: 'Company Website', hintAr: '7,500 – 12,000 ج.م', hintEn: '7,500 – 12,000 EGP' },
              { id: 'portal', ar: 'بوابة خدمات وحجوزات', en: 'Service Portal', hintAr: '12,000 – 20,000 ج.م', hintEn: '12,000 – 20,000 EGP' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              data-tool-event="use" onClick={() => setSiteType(item.id)}
              className={`min-h-[68px] rounded-2xl border-2 p-4 text-start transition-all cursor-pointer ${
                siteType === item.id
                  ? 'border-[#0088c2] bg-sky-50/80 dark:bg-[#0099DC]/15 text-[#071B33] dark:text-white shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#09182e]/60 text-slate-700 dark:text-slate-300 hover:border-sky-300'
              }`}
            >
              <span className="block font-black text-sm leading-snug">{isAr ? item.ar : item.en}</span>
              <span className="mt-1 block text-[11px] font-bold text-[#0088c2] dark:text-[#38bdf8]">
                {isAr ? item.hintAr : item.hintEn}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="text-sm font-black text-[#071B33] dark:text-slate-100">
          {isAr ? '2. المزايا الإضافية:' : '2. Additional capabilities:'}
        </div>
        <div className="grid grid-cols-1 gap-2.5">
          {[
            { checked: bilingual, set: setBilingual, ar: 'لغتان (عربي + إنجليزي)', en: 'Bilingual (Arabic + English)' },
            { checked: cms, set: setCms, ar: 'لوحة تحكم لإدارة المحتوى والمقالات', en: 'Admin CMS & Articles Panel' },
            { checked: seoPack, set: setSeoPack, ar: 'تأسيس SEO تقني كامل وسرعة موبايل', en: 'Technical SEO & Mobile Speed Setup' },
          ].map((opt) => (
            <label
              key={opt.en}
              className={`flex items-center gap-3 min-h-[48px] rounded-2xl border px-4 py-3 cursor-pointer text-xs sm:text-sm font-bold transition-colors ${
                opt.checked
                  ? 'border-[#0088c2]/50 bg-sky-50/60 dark:bg-sky-950/30 text-[#071B33] dark:text-white'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#09182e]/50 text-slate-600 dark:text-slate-300'
              }`}
            >
              <input type="checkbox" checked={opt.checked} onChange={(e) => opt.set(e.target.checked)} className="h-4 w-4 rounded accent-[#0088c2] shrink-0" />
              <span>{isAr ? opt.ar : opt.en}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#0088c2]/30 bg-gradient-to-br from-sky-50/90 via-white to-slate-50 dark:from-[#09182e] dark:via-[#0b1f3b] dark:to-[#071426] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <span className="text-xs sm:text-sm font-black text-slate-600 dark:text-slate-300">
            {isAr ? 'النطاق التقديري لتنفيذ الموقع:' : 'Estimated Budget Range:'}
          </span>
          <span className="text-2xl sm:text-3xl font-black text-[#0088c2] dark:text-[#38bdf8] tabular-nums">
            {fmt(minTotal, isAr)} – {fmt(maxTotal, isAr)} {isAr ? 'ج.م' : 'EGP'}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
          {isAr ? `المدة التقديرية للتنفيذ: ${weeks} أسبوع (حسب جاهزية المحتوى).` : `Estimated timeline: ${weeks} weeks.`}
        </p>
        <Link
          href={`/${locale}/request?service=website`}
          data-tool-event="request"
          className="w-full sm:w-auto inline-flex min-h-[46px] items-center justify-center rounded-2xl bg-[#0088c2] hover:bg-[#0074a8] px-6 py-2.5 text-sm font-black text-white shadow-sm transition-colors"
        >
          {isAr ? 'اطلب عرض سعر دقيق لموقعك' : 'Request Exact Website Quote'}
        </Link>
      </div>
    </div>
  )
}

export function CustomSystemCostTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [modules, setModules] = useState<string[]>(['crm', 'invoices'])
  const [usersTier, setUsersTier] = useState<'small' | 'medium' | 'enterprise'>('medium')

  const MODS = [
    { id: 'crm', ar: 'إدارة العملاء (CRM)', en: 'CRM & Customers', min: 2000, max: 2500 },
    { id: 'inventory', ar: 'إدارة المخزون والفروع', en: 'Inventory & Branches', min: 3000, max: 4000 },
    { id: 'invoices', ar: 'الفواتير والحسابات والتقارير', en: 'Invoicing & Accounting', min: 3000, max: 4000 },
    { id: 'hr', ar: 'الموظفين والحضور والرواتب', en: 'Staff, Attendance & Payroll', min: 2500, max: 3500 },
    { id: 'portal', ar: 'بوابة عملاء لمتابعة الطلبات', en: 'Customer Self-Service Portal', min: 2500, max: 3500 },
  ]

  const toggle = (id: string) =>
    setModules((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  const modMin = MODS.filter((m) => modules.includes(m.id)).reduce((s, m) => s + m.min, 0)
  const modMax = MODS.filter((m) => modules.includes(m.id)).reduce((s, m) => s + m.max, 0)
  const tierBase =
    usersTier === 'small'
      ? [1500, 2500]
      : usersTier === 'medium'
        ? [5500, 7500]
        : [9500, 12500]
  const minTotal = tierBase[0] + modMin
  const maxTotal = tierBase[1] + modMax

  return (
    <div className="space-y-6">
      <div>
        <div className="text-sm font-bold text-[#071B33] dark:text-slate-100 mb-2.5">
          {isAr ? '1. اختر الوحدات المطلوبة في النظام:' : '1. Select required modules:'}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {MODS.map((m) => {
            const active = modules.includes(m.id)
            return (
              <button
                key={m.id}
                type="button"
                data-tool-event="use" onClick={() => toggle(m.id)}
                className={`rounded-xl border px-4 py-3 text-start text-sm font-bold transition-colors ${
                  active
                    ? 'border-[#0099DC] bg-[#0099DC]/10 text-[#071B33] dark:text-white'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {active ? '✓ ' : '+ '}
                {isAr ? m.ar : m.en}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <div className="text-sm font-bold text-[#071B33] dark:text-slate-100 mb-2.5">
          {isAr ? '2. حجم الفريق والصلاحيات:' : '2. Team size & roles:'}
        </div>
        <div className="flex flex-wrap gap-2.5">
          {(
            [
              { id: 'small', ar: '1–5 مستخدمين', en: '1–5 Users' },
              { id: 'medium', ar: '6–20 مستخدمًا', en: '6–20 Users' },
              { id: 'enterprise', ar: 'أكثر من 20 مستخدمًا / فروع متعددة', en: '20+ Users / Multi-Branch' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              data-tool-event="use" onClick={() => setUsersTier(t.id)}
              className={`rounded-xl border px-4 py-2 text-sm font-bold transition-colors ${
                usersTier === t.id
                  ? 'border-[#0099DC] bg-[#0099DC] text-white'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {isAr ? t.ar : t.en}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#0099DC]/30 bg-slate-50 dark:bg-[#09182e] p-5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-sm font-bold text-slate-600 dark:text-slate-300">
            {isAr ? 'الميزانية التقديرية للتطوير المخصص:' : 'Estimated Custom Build Range:'}
          </span>
          <span className="text-2xl sm:text-3xl font-black text-[#0099DC] dark:text-[#38D5FF]">
            {fmt(minTotal, isAr)} – {fmt(maxTotal, isAr)} {isAr ? 'ج.م' : 'EGP'}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          {isAr
            ? `الوحدات المختارة: ${modules.length} — يمكن تقسيم التنفيذ على مراحل (MVP أولًا).`
            : `Selected modules: ${modules.length} — delivery can be phased starting with core MVP.`}
        </p>
        <Link
          href={`/${locale}/request?service=system`}
          data-tool-event="request"
          className="inline-flex items-center rounded-xl bg-[#0099DC] hover:bg-[#0086c4] px-5 py-2.5 text-sm font-extrabold text-white transition-colors"
        >
          {isAr ? 'اطلب تحليل وعرض سعر لنظامك' : 'Request Custom System Proposal'}
        </Link>
      </div>
    </div>
  )
}

export { StoreCostTool }
