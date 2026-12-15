'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { isPrivateConversionPath } from '../../../shared/seo-conversion-events'

type Props = {
  locale: 'ar' | 'en'
}

const SESSION_KEY_PREFIX = 'daidar_seo_evt_v1:'

function getSessionToken(): string {
  try {
    let token = sessionStorage.getItem('daidar_seo_sid')
    if (!token) {
      token = Math.random().toString(36).slice(2, 12)
      sessionStorage.setItem('daidar_seo_sid', token)
    }
    return token
  } catch {
    return 'anon'
  }
}

function sendSeoClientEvent(payload: {
  event_name: 'whatsapp_click' | 'phone_click' | 'email_click' | 'view_pricing' | 'view_case_study' | 'use_free_tool' | 'download_template'
  path: string
  locale: 'ar' | 'en'
  service_or_product?: string
  dedupe_suffix: string
}) {
  if (isPrivateConversionPath(payload.path)) return
  const sid = getSessionToken()
  const dedupeKey = `${sid}:${payload.event_name}:${payload.dedupe_suffix}`.replace(/[^a-zA-Z0-9:_-]/g, '_').slice(0, 115)

  try {
    const marker = `${SESSION_KEY_PREFIX}${dedupeKey}`
    if (sessionStorage.getItem(marker)) return
    sessionStorage.setItem(marker, '1')
  } catch {
    // Continue gracefully without storage
  }

  let referrerHost = ''
  try {
    if (document.referrer) {
      referrerHost = new URL(document.referrer).hostname.toLowerCase()
    }
  } catch {
    referrerHost = ''
  }

  let hasUtm = false
  try {
    const sp = new URLSearchParams(window.location.search)
    hasUtm = Boolean(sp.get('utm_source') || sp.get('utm_campaign') || sp.get('gclid'))
  } catch {
    hasUtm = false
  }

  const body = JSON.stringify({
    event_name: payload.event_name,
    dedupe_key: dedupeKey,
    path: payload.path,
    locale: payload.locale,
    referrer_host: referrerHost,
    has_utm_campaign: hasUtm,
    service_or_product: payload.service_or_product || '',
  })

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' })
      navigator.sendBeacon('/api/seo-events', blob)
      return
    }
    void fetch('/api/seo-events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    })
  } catch {
    // Non-blocking analytics
  }
}

export function SeoConversionTracker({ locale }: Props) {
  const pathname = usePathname()

  useEffect(() => {
    if (!pathname || isPrivateConversionPath(pathname)) return

    if (pathname === `/${locale}/pricing` || pathname === '/pricing') {
      sendSeoClientEvent({
        event_name: 'view_pricing',
        path: pathname,
        locale,
        service_or_product: 'pricing',
        dedupe_suffix: 'pricing',
      })
    } else if (/^\/(ar|en)\/portfolio\/[a-z0-9-]+$/i.test(pathname)) {
      const slug = pathname.split('/').pop() || 'project'
      sendSeoClientEvent({
        event_name: 'view_case_study',
        path: pathname,
        locale,
        service_or_product: slug.slice(0, 48),
        dedupe_suffix: slug.slice(0, 48),
      })
    }
  }, [pathname, locale])

  useEffect(() => {
    if (!pathname || isPrivateConversionPath(pathname)) return

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      const anchor = target?.closest('a') as HTMLAnchorElement | null
      if (!anchor) return
      const href = (anchor.getAttribute('href') || '').trim().toLowerCase()
      if (!href) return

      if (href.startsWith('https://wa.me/') || href.startsWith('https://api.whatsapp.com/')) {
        sendSeoClientEvent({
          event_name: 'whatsapp_click',
          path: pathname,
          locale,
          service_or_product: 'whatsapp',
          dedupe_suffix: pathname.replace(/\//g, '_').slice(0, 48),
        })
      } else if (href.startsWith('tel:')) {
        sendSeoClientEvent({
          event_name: 'phone_click',
          path: pathname,
          locale,
          service_or_product: 'phone',
          dedupe_suffix: pathname.replace(/\//g, '_').slice(0, 48),
        })
      } else if (href.startsWith('mailto:')) {
        sendSeoClientEvent({
          event_name: 'email_click',
          path: pathname,
          locale,
          service_or_product: 'email',
          dedupe_suffix: pathname.replace(/\//g, '_').slice(0, 48),
        })
      }
    }

    document.addEventListener('click', onClick, { passive: true })
    return () => document.removeEventListener('click', onClick)
  }, [pathname, locale])

  return null
}
