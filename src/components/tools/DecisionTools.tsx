'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, Copy } from 'lucide-react'
import type { Locale } from '@/types'

const fmt = (n: number, isAr: boolean) =>
  new Intl.NumberFormat(isAr ? 'ar-EG' : 'en-EG', { maximumFractionDigits: 0 }).format(n)

export function SoftwareNeedsTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [goal, setGoal] = useState<'sell' | 'brand' | 'ops'>('sell')
  const [teamSize, setTeamSize] = useState<'solo' | 'small' | 'large'>('solo')
  const [speed, setSpeed] = useState<'now' | 'month'>('now')
  const [customWorkflow, setCustomWorkflow] = useState<'standard' | 'custom'>('standard')
  const [copied, setCopied] = useState(false)

  const recommendation = (() => {
    if (goal === 'sell' && customWorkflow === 'standard' && speed === 'now') {
      return {
        titleAr: 'منصة متجري السحابية (أسرع وأوفر بداية)',
        titleEn: 'Matjari Cloud Store (Fastest & Most Cost-Effective)',
        reasonAr: 'تحتاج للبدء فورًا في البيع أونلاين بتكلفة منخفضة (من 200 ج.م/شهر وتجربة 14 يومًا مجانًا) دون انتظار شهور للتطوير.',
        reasonEn: 'Launch immediately with 14-day free trial and plans from 200 EGP/month without custom dev wait time.',
        ctaAr: 'ابدأ متجرك على متجري مجانًا',
        ctaEn: 'Start Free on Matjari',
        href: `/${locale}/hub/stores`,
      }
    }
    if (goal === 'brand' && customWorkflow === 'standard') {
      return {
        titleAr: 'موقع شركة احترافي + تأسيس SEO',
        titleEn: 'Professional Company Website + Technical SEO',
        reasonAr: 'هدفك الرئيسي هو الظهور الاحترافي في جوجل وجذب طلبات العملاء عبر موقع سريع ثنائي اللغة.',
        reasonEn: 'Your main priority is search visibility and lead generation through a fast bilingual website.',
        ctaAr: 'اطلب موقع شركتك الآن',
        ctaEn: 'Request Your Website',
        href: `/${locale}/request?service=website`,
      }
    }
    return {
      titleAr: 'نظام إدارة مخصص (ERP / CRM) على مراحل',
      titleEn: 'Custom ERP / CRM System (Phased MVP)',
      reasonAr:
        teamSize === 'large' || customWorkflow === 'custom'
          ? 'نشاطك يتطلب صلاحيات فريق أو دورة عمل خاصة لا تغطيها القوالب الجاهزة؛ الأفضل بناء نواة تشغيل مخصصة ثم التوسع.'
          : 'تنظيم العمليات والمخزون والفواتير في نظام مخصص يوفر ساعات عمل يومية ويمنع أخطاء الجداول اليدوية.',
      reasonEn: 'Your workflow or team permissions call for a tailored system built in phases starting with core operations.',
      ctaAr: 'اطلب تحليل وعرض سعر للنظام',
      ctaEn: 'Request System Consultation',
      href: `/${locale}/request?service=system`,
    }
  })()

  const brief = isAr
    ? `ملخص احتياج برمجي — دعيدر\nالهدف: ${goal === 'sell' ? 'البيع أونلاين' : goal === 'brand' ? 'موقع تعريفي وجلب عملاء' : 'تنظيم التشغيل والعملاء'}\nحجم الفريق: ${teamSize === 'solo' ? 'فردي' : teamSize === 'small' ? '2–10 موظفين' : '+10 موظفين'}\nالتوقيت: ${speed === 'now' ? 'فوري' : 'خلال 1–2 شهر'}\nطبيعة العمل: ${customWorkflow === 'standard' ? 'قياسية' : 'دورة عمل مخصصة'}\nالتوصية: ${recommendation.titleAr}`
    : `Software Needs Brief — Daidar\nGoal: ${goal}\nTeam: ${teamSize}\nTimeline: ${speed}\nWorkflow: ${customWorkflow}\nRecommendation: ${recommendation.titleEn}`

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(brief)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <div className="text-sm font-bold mb-2">{isAr ? '1. ما هدفك الأساسي حاليًا؟' : '1. Primary business goal?'}</div>
          <div className="space-y-2">
            {(
              [
                { id: 'sell', ar: 'بيع منتجات واستقبال طلبات أونلاين', en: 'Sell products online' },
                { id: 'brand', ar: 'موقع احترافي يعرّف بشركتي ويجيب عملاء', en: 'Company website & lead generation' },
                { id: 'ops', ar: 'تنظيم المبيعات والعملاء والمخزون والحسابات', en: 'Organize sales, CRM, stock & finance' },
              ] as const
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                data-tool-event="use" onClick={() => setGoal(o.id)}
                className={`w-full rounded-xl border px-4 py-2.5 text-start text-sm font-bold transition-colors ${
                  goal === o.id ? 'border-[#0099DC] bg-[#0099DC]/10 text-[#071B33] dark:text-white' : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                {isAr ? o.ar : o.en}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="text-sm font-bold mb-2">{isAr ? '2. حجم الفريق المستخدم للنظام:' : '2. Team size:'}</div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'solo', ar: 'صاحب النشاط فقط', en: 'Solo Owner' },
                  { id: 'small', ar: '2–10 موظفين', en: '2–10 Staff' },
                  { id: 'large', ar: '+10 موظفين / فروع', en: '10+ / Branches' },
                ] as const
              ).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setTeamSize(o.id)}
                  className={`rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-bold ${
                    teamSize === o.id ? 'bg-[#0099DC] text-white border-[#0099DC]' : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {isAr ? o.ar : o.en}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-sm font-bold mb-2">{isAr ? '3. متى تريد الإطلاق؟' : '3. Target launch speed:'}</div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'now', ar: 'فورًا خلال أيام', en: 'Immediately (days)' },
                  { id: 'month', ar: 'عندي مرونة 3–8 أسابيع', en: 'Flexible (3–8 weeks)' },
                ] as const
              ).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSpeed(o.id)}
                  className={`rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-bold ${
                    speed === o.id ? 'bg-[#0099DC] text-white border-[#0099DC]' : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {isAr ? o.ar : o.en}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-sm font-bold mb-2">{isAr ? '4. طبيعة دورة العمل:' : '4. Workflow complexity:'}</div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'standard', ar: 'قياسية ومباشرة', en: 'Standard workflow' },
                  { id: 'custom', ar: 'مخصصة وبشروط خاصة', en: 'Custom business rules' },
                ] as const
              ).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setCustomWorkflow(o.id)}
                  className={`rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-bold ${
                    customWorkflow === o.id ? 'bg-[#0099DC] text-white border-[#0099DC]' : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {isAr ? o.ar : o.en}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#0099DC]/35 bg-slate-50 dark:bg-[#09182e] p-5 space-y-3">
        <div className="text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF]">
          {isAr ? 'التوصية الأنسب لنشاطك:' : 'Recommended Solution:'}
        </div>
        <h3 className="text-xl font-black text-[#071B33] dark:text-white">
          {isAr ? recommendation.titleAr : recommendation.titleEn}
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {isAr ? recommendation.reasonAr : recommendation.reasonEn}
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href={recommendation.href}
            data-tool-event={recommendation.href === `/${locale}/hub/stores` ? 'matjari' : 'request'}
            className="inline-flex items-center rounded-xl bg-[#0099DC] hover:bg-[#0086c4] px-5 py-2.5 text-sm font-extrabold text-white"
          >
            {isAr ? recommendation.ctaAr : recommendation.ctaEn}
          </Link>
          <button
            type="button"
            data-tool-event="use" onClick={copyBrief}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-bold"
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            <span>{copied ? (isAr ? 'تم نسخ الملخص' : 'Brief Copied') : (isAr ? 'نسخ ملخص احتياجي' : 'Copy Summary Brief')}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export function ReadyVsCustomTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [matjariPlan, setMatjariPlan] = useState<200 | 350 | 550>(200)
  const [customBuild, setCustomBuild] = useState('10000')
  const [annualMaintenance, setAnnualMaintenance] = useState('4000')

  const CUSTOM_PRESETS = [
    { value: '10000', ar: 'متجر مخصص عادي', en: 'Standard Custom Store' },
    { value: '15000', ar: '+ بوابة دفع إلكتروني', en: '+ Payment Gateway' },
    { value: '20000', ar: '+ ربط شحن ومخزون', en: '+ Shipping & Inventory' },
  ] as const

  const buildCost = Math.max(0, Number(customBuild) || 0)
  const yearlyMaint = Math.max(0, Number(annualMaintenance) || 0)
  const ready1Y = matjariPlan * 12
  const ready3Y = matjariPlan * 36
  const custom1Y = buildCost + yearlyMaint
  const custom3Y = buildCost + yearlyMaint * 3
  const savings1Y = custom1Y - ready1Y
  const savings3Y = custom3Y - ready3Y
  const cur = isAr ? 'ج.م' : 'EGP'

  return (
    <div className="space-y-6">
      <div>
        <span className="block text-sm font-bold mb-2">
          {isAr ? 'مستوى المتجر المخصص (اختر سريعًا أو عدّل السعر):' : 'Custom Store Tier (Quick Presets or Custom Value):'}
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {CUSTOM_PRESETS.map((preset) => {
            const active = customBuild === preset.value
            return (
              <button
                key={preset.value}
                type="button"
                data-tool-event="use"
                onClick={() => setCustomBuild(preset.value)}
                className={`rounded-xl border px-3.5 py-2.5 text-start transition-colors ${
                  active
                    ? 'border-[#0099DC] bg-[#0099DC]/10 text-[#071B33] dark:text-white'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#0099DC]/50'
                }`}
              >
                <div className="text-xs sm:text-sm font-bold">{isAr ? preset.ar : preset.en}</div>
                <div className="text-sm font-black text-[#0099DC] dark:text-[#38D5FF] mt-0.5">
                  {fmt(Number(preset.value), isAr)} {cur}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <span className="block text-sm font-bold mb-1.5">{isAr ? 'باقة متجري (جاهز)' : 'Matjari Plan (Ready)'}</span>
          <div className="flex gap-2">
            {([200, 350, 550] as const).map((p) => (
              <button
                key={p}
                type="button"
                data-tool-event="use" onClick={() => setMatjariPlan(p)}
                className={`flex-1 rounded-xl border py-2.5 text-sm font-extrabold ${
                  matjariPlan === p ? 'bg-[#0099DC] text-white border-[#0099DC]' : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <label className="block">
          <span className="block text-sm font-bold mb-1.5">{isAr ? 'تكلفة برمجة متجر مخصص (ج.م)' : 'Custom Build Upfront (EGP)'}</span>
          <input
            type="number"
            min="0"
            value={customBuild}
            onChange={(e) => setCustomBuild(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-4 py-2.5 text-sm font-bold"
          />
        </label>

        <label className="block">
          <span className="block text-sm font-bold mb-1.5">{isAr ? 'استضافة وصيانة سنوية للمخصص' : 'Annual Hosting & Maint.'}</span>
          <input
            type="number"
            min="0"
            value={annualMaintenance}
            onChange={(e) => setAnnualMaintenance(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-4 py-2.5 text-sm font-bold"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#0099DC]/40 bg-[#0099DC]/5 p-5 space-y-2">
          <div className="text-xs font-extrabold text-[#0099DC]">{isAr ? 'المتجر الجاهز (منصة متجري)' : 'Ready-Made (Matjari)'}</div>
          <div className="flex justify-between text-sm">
            <span>{isAr ? 'إجمالي السنة الأولى:' : 'Year 1 Total:'}</span>
            <strong className="text-lg">{fmt(ready1Y, isAr)} {cur}</strong>
          </div>
          <div className="flex justify-between text-sm">
            <span>{isAr ? 'إجمالي 3 سنوات:' : '3-Year Total:'}</span>
            <strong className="text-lg text-[#0099DC]">{fmt(ready3Y, isAr)} {cur}</strong>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
            {isAr ? 'يشمل الاستضافة والتحديثات والدعم الفني وتجربة 14 يومًا مجانًا.' : 'Includes hosting, updates, technical support, and 14-day free trial.'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#09182e] p-5 space-y-2">
          <div className="text-xs font-extrabold text-slate-500">{isAr ? 'المتجر المخصص بالكامل' : 'Fully Custom Store'}</div>
          <div className="flex justify-between text-sm">
            <span>{isAr ? 'إجمالي السنة الأولى:' : 'Year 1 Total:'}</span>
            <strong className="text-lg">{fmt(custom1Y, isAr)} {cur}</strong>
          </div>
          <div className="flex justify-between text-sm">
            <span>{isAr ? 'إجمالي 3 سنوات:' : '3-Year Total:'}</span>
            <strong className="text-lg">{fmt(custom3Y, isAr)} {cur}</strong>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
            {isAr ? 'مناسب عند وجود تكاملات ERP خاصة أو منطق تسعير/شحن فريد.' : 'Best when custom ERP integrations or bespoke business rules are essential.'}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-bold text-emerald-800 dark:text-emerald-300">
        {isAr
          ? `الفرق المالي: البداية بمتجري توفر نحو ${fmt(Math.max(0, savings1Y), isAr)} ${cur} في السنة الأولى و${fmt(Math.max(0, savings3Y), isAr)} ${cur} خلال 3 سنوات.`
          : `Financial difference: starting on Matjari saves ~${fmt(Math.max(0, savings1Y), isAr)} ${cur} in Year 1 and ${fmt(Math.max(0, savings3Y), isAr)} ${cur} over 3 years.`}
      </div>
    </div>
  )
}
