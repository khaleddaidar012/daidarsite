'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { growthConsent, setGrowthConsent } from '../../../shared/growth-context'

const sessions = new Map<string, string>()
const sent = new Set<string>()
const cairoDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', dateStyle: 'short' })
const knownSources: Record<string, string> = {
  fb:'facebook', facebook:'facebook', ig:'instagram', instagram:'instagram',
  google:'google', whatsapp:'whatsapp', youtube:'youtube', tiktok:'tiktok',
}

function source() {
  const utm = new URLSearchParams(location.search).get('utm_source')?.toLowerCase()
  if (utm && Object.hasOwn(knownSources, utm)) return knownSources[utm]
  if (!document.referrer) return 'direct'
  try {
    const ref = new URL(document.referrer)
    if (ref.origin === location.origin) return 'direct'
    const match = Object.values(knownSources).find((name) => ref.hostname.split('.').includes(name))
    return match || 'referral'
  } catch { return 'direct' }
}

export function ToolMeasurement({ slug, instant, ar, children }: {
  slug: string; instant?: boolean; ar: boolean; children: ReactNode
}) {
  const [consent, setConsent] = useState<ReturnType<typeof growthConsent>>()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setConsent(growthConsent(document.cookie))
    setReady(true)
  }, [])

  function send(kind: 'visit' | 'use' | 'matjari' | 'request') {
    const current = growthConsent(document.cookie)
    if (current !== 'analytics' && current !== 'marketing') return
    try {
      let session = sessions.get(slug)
      try { session ||= sessionStorage.getItem('daidar-tool:' + slug) || undefined } catch {}
      session ||= crypto.randomUUID()
      sessions.set(slug, session)
      try { sessionStorage.setItem('daidar-tool:' + slug, session) } catch {}
      const key = JSON.stringify([slug, session, cairoDay.format(new Date()), kind])
      if (sent.has(key)) return
      sent.add(key)
      void fetch('/api/free-tool-events', {
        method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, kind, session, source: source() }),
      }).then((response) => { if (!response.ok) sent.delete(key) }).catch(() => sent.delete(key))
    } catch {}
  }

  useEffect(() => {
    if (consent === 'analytics' || consent === 'marketing') send('visit')
  }, [slug, consent])

  return <div
    onChangeCapture={(event) => {
      const input = event.target
      if (instant && input instanceof HTMLInputElement && input.validity.valid &&
        (input.type === 'checkbox' || (input.type === 'number' && input.value.trim() !== '' && Number.isFinite(Number(input.value))))) send('use')
    }}
    onClickCapture={(event) => {
      if (!(event.target instanceof Element)) return
      const signal = event.target.closest('[data-tool-event]')?.getAttribute('data-tool-event')
      if (signal === 'use' || signal === 'matjari' || signal === 'request') send(signal)
    }}
  >
    {ready && !consent && <aside aria-label={ar ? 'خصوصية الإحصائيات' : 'Analytics privacy'} className="mb-4 rounded-xl border border-sky-200 bg-sky-50/80 p-3 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:p-4">
      <p>{ar ? 'تسمح بقياس استخدام الأدوات؟ نسجل نوع التفاعل بدون محتوى المدخلات.' : 'Allow tool usage analytics? We record the interaction type without your inputs.'}</p>
      <div className="mt-2 flex flex-wrap gap-3">
        <button type="button" className="min-h-[44px] rounded-lg px-3 font-bold underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-sky-500" onClick={() => { setGrowthConsent('analytics'); setConsent('analytics') }}>
          {ar ? 'السماح بالإحصائيات' : 'Allow analytics'}
        </button>
        <button type="button" className="min-h-[44px] rounded-lg px-3 font-bold underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-sky-500" onClick={() => { setGrowthConsent('essential'); setConsent('essential') }}>
          {ar ? 'الضروري فقط' : 'Essential only'}
        </button>
      </div>
    </aside>}
    {children}
  </div>
}
