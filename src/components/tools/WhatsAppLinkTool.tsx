'use client'

import { useState } from 'react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import type { Locale } from '@/types'

export function WhatsAppLinkTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [countryCode, setCountryCode] = useState('20')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState(
    isAr ? 'مرحبًا، أرغب في الاستفسار عن منتجاتكم.' : 'Hello, I would like to inquire about your products.'
  )
  const [copied, setCopied] = useState(false)

  const cleanCode = countryCode.replace(/\D/g, '')
  const cleanPhone = phone.replace(/\D/g, '').replace(/^0+/, '')
  const fullNumber = `${cleanCode}${cleanPhone}`
  const encodedMsg = message.trim() ? `?text=${encodeURIComponent(message.trim())}` : ''
  const waUrl = cleanPhone.length >= 7 ? `https://wa.me/${fullNumber}${encodedMsg}` : ''

  async function handleCopy() {
    if (!waUrl) return
    try {
      await navigator.clipboard.writeText(waUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <label className="block sm:col-span-1">
          <span className="block text-sm font-bold text-[#071B33] dark:text-slate-100 mb-1.5">
            {isAr ? 'كود الدولة' : 'Country Code'}
          </span>
          <input
            type="text"
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            placeholder="20"
            dir="ltr"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-4 py-3 text-base font-bold text-[#071B33] dark:text-white focus:border-[#0099DC] focus:outline-none"
          />
        </label>

        <label className="block sm:col-span-3">
          <span className="block text-sm font-bold text-[#071B33] dark:text-slate-100 mb-1.5">
            {isAr ? 'رقم الواتساب (بدون الصفر في البداية أو به)' : 'WhatsApp Phone Number'}
          </span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="1012345678"
            dir="ltr"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-4 py-3 text-base font-bold text-[#071B33] dark:text-white focus:border-[#0099DC] focus:outline-none"
          />
        </label>
      </div>

      <label className="block">
        <span className="block text-sm font-bold text-[#071B33] dark:text-slate-100 mb-1.5">
          {isAr ? 'الرسالة الجاهزة للعميل (اختياري)' : 'Prefilled Customer Message (Optional)'}
        </span>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-4 py-3 text-sm text-[#071B33] dark:text-white focus:border-[#0099DC] focus:outline-none"
        />
      </label>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#09182e] p-4 space-y-3">
        <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
          {isAr ? 'رابط الواتساب المباشر الخاص بك:' : 'Your direct WhatsApp link:'}
        </div>
        <div
          dir="ltr"
          className="rounded-xl bg-white dark:bg-[#071426] border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-mono text-[#0099DC] dark:text-[#38D5FF] break-all min-h-[42px]"
        >
          {waUrl || (isAr ? 'أدخل رقم الهاتف لتوليد الرابط فورًا...' : 'Enter a phone number to generate your link...')}
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={!waUrl}
            data-tool-event="use" onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0099DC] hover:bg-[#0086c4] disabled:opacity-45 px-5 py-2.5 text-sm font-extrabold text-white transition-colors"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span>{copied ? (isAr ? 'تم النسخ!' : 'Copied!') : (isAr ? 'نسخ الرابط' : 'Copy Link')}</span>
          </button>
          {waUrl && (
            <a
              data-tool-event="use" href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 px-5 py-2.5 text-sm font-bold text-emerald-700 dark:text-emerald-300 transition-colors"
            >
              <ExternalLink size={16} />
              <span>{isAr ? 'تجربة الرابط الآن' : 'Test Link Now'}</span>
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
