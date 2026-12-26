'use client'

import dynamic from 'next/dynamic'
import Script from 'next/script'
import { useEffect, useState, type ReactNode } from 'react'
import { useHubAuth } from '../providers/HubAuthProvider'

const Workspace = dynamic(() => import('./HubWorkspace'), { ssr: false })

// Keep public storefronts, onboarding, staff sessions and payment callbacks on Matjari.
export default function StoreEntry({
  children,
  entry,
  locale,
}: {
  children: ReactNode
  entry?: string
  locale: 'ar' | 'en'
}) {
  const { status, account, state } = useHubAuth()
  const [mode, setMode] = useState<'hub' | 'store'>()
  useEffect(() => {
    if (mode) return
    const params = new URLSearchParams(location.search)
    const owner =
      params.get('view') === 'store_owner' &&
      Array.from(params.keys()).every((k) => ['tab', 'view'].includes(k))
    if (!owner) {
      setMode('store')
      return
    }
    if (status === 'loading') return
    const linked = account?.services.some(
      (s) => s.system === 'store' && s.can_access,
    )
    setMode(linked && !state.startsWith('ONBOARDING') ? 'hub' : 'store')
  }, [mode, status, account, state])
  if (mode === 'hub') return <Workspace locale={locale} section="stores" />
  return (
    <>
      {children}
      {mode === 'store' && entry && (
        <Script
          src={`/matjari/${entry}`}
          strategy="afterInteractive"
          type="module"
        />
      )}
    </>
  )
}
