'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, ListTree, MessageCircle } from 'lucide-react'

export function GuideReadingProgressBar() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const update = () => {
      const el = document.documentElement
      const total = el.scrollHeight - el.clientHeight
      if (total <= 0) {
        setProgress(0)
        return
      }
      setProgress(Math.min(100, Math.max(0, Math.round((window.scrollY / total) * 100))))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update, { passive: true })
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 z-[60] h-[3px] bg-transparent pointer-events-none"
    >
      <div
        className="h-full bg-gradient-to-l from-[#38bdf8] via-[#0ea5e9] to-[#0284c7] transition-[width] duration-150 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  )
}

export function GuideShareButtons({
  title,
  url,
  isAr,
}: {
  title: string
  url: string
  isAr: boolean
}) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    } catch {
      // ignore
    }
  }

  const waHref = `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void handleCopy()}
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 px-3.5 text-xs font-bold text-white backdrop-blur-md transition-colors cursor-pointer"
      >
        {copied ? <Check size={14} className="text-emerald-300" /> : <Copy size={14} />}
        <span>{copied ? (isAr ? 'تم نسخ الرابط' : 'Link copied') : (isAr ? 'نسخ الرابط' : 'Copy link')}</span>
      </button>
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#25D366]/90 hover:bg-[#25D366] px-3.5 text-xs font-black text-white shadow-sm transition-colors"
      >
        <MessageCircle size={14} />
        <span>{isAr ? 'مشاركة واتساب' : 'Share WhatsApp'}</span>
      </a>
    </div>
  )
}

export function GuideTocSidebar({
  items,
  isAr,
}: {
  items: Array<{ id: string; label: string }>
  isAr: boolean
}) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id || '')

  useEffect(() => {
    if (!items.length) return
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting)
        if (visible?.target?.id) setActiveId(visible.target.id)
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: 0.1 }
    )
    for (const item of items) {
      const el = document.getElementById(item.id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [items])

  if (!items.length) return null

  return (
    <nav
      aria-label={isAr ? 'فهرس محتويات المقال' : 'Table of contents'}
      className="rounded-2xl border border-[#dce8f5] dark:border-[#1b3457] bg-white dark:bg-[#0c1d35] p-5 shadow-[0_8px_24px_rgba(7,27,51,0.04)] space-y-3"
    >
      <div className="flex items-center gap-2 text-xs font-black text-[#071B33] dark:text-white border-b border-[#ebf2fa] dark:border-[#173052] pb-3">
        <ListTree size={15} className="text-[#0088c2] dark:text-[#38bdf8]" />
        <span>{isAr ? 'محتويات الدليل' : 'In This Guide'}</span>
      </div>
      <ul className="space-y-1.5">
        {items.map((item, idx) => {
          const active = activeId === item.id
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className={`flex items-start gap-2 rounded-xl px-3 py-2 text-xs leading-snug transition-colors ${
                  active
                    ? 'bg-sky-50 dark:bg-sky-950/60 text-[#0084d6] dark:text-[#38bdf8] font-black'
                    : 'text-[#4e6987] dark:text-[#96b2d0] hover:bg-[#f4f8fd] dark:hover:bg-[#122847] hover:text-[#071B33] dark:hover:text-white font-semibold'
                }`}
              >
                <span className="font-mono text-[10px] opacity-65 mt-0.5 shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{item.label}</span>
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
