'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, Facebook, MessageCircle, Share2 } from 'lucide-react'
import type { Locale } from '@/types'
import {
  buildCanonicalToolShareUrl,
  buildToolFacebookShareUrl,
  buildToolShareMessage,
  buildToolWhatsAppShareUrl,
} from '../../../shared/tool-share'

type Props = {
  locale: Locale
  slug: string
  title: string
}

export function ToolShareBar({ locale, slug, title }: Props) {
  const isAr = locale === 'ar'
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState(false)
  const [canNativeShare, setCanNativeShare] = useState(false)

  const shareUrl = buildCanonicalToolShareUrl(locale, slug)
  const whatsappUrl = buildToolWhatsAppShareUrl(locale, title, shareUrl)
  const facebookUrl = buildToolFacebookShareUrl(shareUrl)

  useEffect(() => {
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function')
  }, [])

  async function handleCopy() {
    setCopyError(false)
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareUrl)
      } else {
        const el = document.createElement('textarea')
        el.value = shareUrl
        el.setAttribute('readonly', '')
        el.style.position = 'fixed'
        el.style.opacity = '0'
        document.body.appendChild(el)
        el.select()
        const ok = document.execCommand('copy')
        document.body.removeChild(el)
        if (!ok) throw new Error('copy_failed')
      }
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2600)
    } catch {
      setCopyError(true)
      window.setTimeout(() => setCopyError(false), 3000)
    }
  }

  async function handleNativeShare() {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return
    try {
      await navigator.share({
        title,
        text: buildToolShareMessage(locale, title, shareUrl),
        url: shareUrl,
      })
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
    }
  }

  return (
    <section
      aria-label={isAr ? 'مشاركة الأداة' : 'Share this tool'}
      className="rounded-2xl border border-[#dce7f4] dark:border-[#1c3352] bg-white dark:bg-[#0c1d36] px-4 py-4 sm:px-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-[#071B33] dark:text-white">
        <Share2 size={16} className="text-[#0088c2] dark:text-[#38bdf8] shrink-0" />
        <span>{isAr ? 'شارك الأداة مع فريقك أو أصدقائك' : 'Share this free tool'}</span>
      </div>

      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f213d] px-3.5 py-2 text-xs font-extrabold text-[#071B33] dark:text-white hover:border-[#0099DC] transition-colors"
        >
          {copied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} className="text-[#0099DC]" />}
          <span>
            {copied
              ? isAr ? 'تم نسخ الرابط' : 'Link copied'
              : copyError
                ? isAr ? 'تعذر النسخ' : 'Copy failed'
                : isAr ? 'نسخ الرابط' : 'Copy link'}
          </span>
        </button>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          referrerPolicy="no-referrer"
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2 text-xs font-extrabold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
        >
          <MessageCircle size={15} />
          <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
        </a>

        <a
          href={facebookUrl}
          target="_blank"
          rel="noopener noreferrer"
          referrerPolicy="no-referrer"
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50 dark:bg-sky-950/40 px-3.5 py-2 text-xs font-extrabold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 transition-colors"
        >
          <Facebook size={15} />
          <span>{isAr ? 'فيسبوك' : 'Facebook'}</span>
        </a>

        {canNativeShare && (
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl bg-[#071B33] dark:bg-[#0099DC] px-3.5 py-2 text-xs font-extrabold text-white dark:text-[#071B33] hover:opacity-90 transition-opacity"
          >
            <Share2 size={15} />
            <span>{isAr ? 'مشاركة الجهاز' : 'Share'}</span>
          </button>
        )}
      </div>

      <span className="sr-only" role="status" aria-live="polite">
        {copied ? (isAr ? 'تم نسخ رابط الأداة بنجاح' : 'Tool link copied to clipboard') : ''}
      </span>
    </section>
  )
}
