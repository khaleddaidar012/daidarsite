'use client'
import { useEffect, useState } from 'react'
import { hubSections, type HubSection } from '../../../shared/hub-navigation'
const tabs = new Set([
  'overview',
  'products',
  'orders',
  'promotions',
  'abandoned',
  'reviews',
  'crm',
  'booking',
  'reports',
  'staff',
  'settings',
  'subscription',
  'domains',
])
export function useHubNavigation(
  locale: string,
  initial: HubSection,
  enabled: boolean,
  hasStore: boolean,
) {
  const [route, setRoute] = useState<{ section: HubSection; tab: string }>({
    section: initial,
    tab: 'overview',
  })
  const base = '/' + locale + '/hub'
  function resolve(url: URL) {
    if (!enabled || url.origin !== location.origin || url.hash) return
    const path = url.pathname.replace(/\/$/, '')
    if (path !== base && !path.startsWith(base + '/')) return
    const key = path.slice(base.length + 1) || 'home'
    if (
      (key !== 'home' && !hubSections.some((s) => s === key)) ||
      ['admin', 'login'].includes(key)
    )
      return
    const params = url.searchParams
    if (
      (key === 'dashboard' && params.get('workspace') === 'store') ||
      (key === 'stores' && params.get('view') === 'store_owner')
    ) {
      if (
        !hasStore ||
        Array.from(params.keys()).some(
          (k) => !['tab', 'view', 'workspace'].includes(k),
        )
      )
        return
      const tab = params.get('tab') || 'overview'
      if (!tabs.has(tab)) return
      return {
        section: 'stores' as const,
        tab,
        href:
          base +
          '/dashboard?workspace=store' +
          (tab === 'overview' ? '' : '&tab=' + tab),
      }
    }
    if (key === 'systems' && url.search === '?tab=products&from=store')
      return { section: 'systems' as const, tab: 'store-products', href: path + url.search }
    if (key === 'systems' && url.search === '?tab=inventory&from=store')
      return { section: 'systems' as const, tab: 'store-stock', href: path + url.search }
    if (key === 'systems' && /^\?tab=(inventory|pos|settings|products|labels)$/.test(url.search))
      return { section: 'systems' as const, tab: params.get('tab')!, href: path + url.search }
    if (key === 'account' && url.search === '?tab=connections')
      return { section: 'account' as const, tab: 'connections', href: path + url.search }
    if (url.search || key === 'stores') return
    return { section: key as HubSection, tab: 'overview', href: path }
  }
  function go(href: string) {
    const next = resolve(new URL(href, location.href))
    if (!next) return false
    if (location.pathname + location.search !== next.href)
      window.history.pushState(null, '', next.href)
    setRoute(next)
    document
      .querySelector('[data-daidar-main]')
      ?.scrollTo({ top: 0, behavior: 'instant' })
    return true
  }
  useEffect(() => {
    const restore = () => {
      const next = resolve(new URL(location.href))
      setRoute(next || { section: initial, tab: 'overview' })
    }
    restore()
    if (!enabled) return
    window.addEventListener('popstate', restore)
    window.addEventListener('hub:tab', restore)
    return () => {
      window.removeEventListener('popstate', restore)
      window.removeEventListener('hub:tab', restore)
    }
  }, [locale, initial, enabled, hasStore])
  function capture(e: React.MouseEvent) {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.shiftKey ||
      e.ctrlKey ||
      e.altKey
    )
      return
    const a = (e.target as Element).closest('a')
    if (
      !a ||
      !a.hasAttribute('href') ||
      a.hasAttribute('download') ||
      (a.target && a.target !== '_self')
    )
      return
    if (go(a.href)) e.preventDefault()
  }
  return { ...route, go, capture }
}
