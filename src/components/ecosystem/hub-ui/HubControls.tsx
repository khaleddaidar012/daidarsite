'use client'

import { useEffect, useRef } from 'react'
import { ScanBarcode, Warehouse, Grid3X3, LayoutGrid, MessageCircle, MessagesSquare, Search } from 'lucide-react'
import type { FavoriteKey } from '../../../../shared/hub-favorites'
import { HUB_SERVICE_UI_META } from '../HubServiceIcons'
import ui from './hub.module.css'

export function customerAppIcon(app: FavoriteKey) {
  if (app === 'cashier') return ScanBarcode
  if (app === 'inventory') return Warehouse
  return app === 'd_inbox' ? MessagesSquare : app === 'd_community' ? MessageCircle : HUB_SERVICE_UI_META[app].icon
}

export function HubAppIcon({ app, favorite = false }: { app: FavoriteKey; favorite?: boolean }) {
  const Icon = customerAppIcon(app)
  return <span aria-hidden="true" className={ui.icon} data-app={app} data-favorite={favorite}>
    <Icon />
  </span>
}

export function HubCounter({ count }: { count: number }) {
  return <bdi dir="ltr" className={ui.count}>{count.toLocaleString('en-US')}</bdi>
}

export function HubSwitch({ label, checked, onChange }: {
  label: string; checked: boolean; onChange: (value: boolean) => void
}) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label}
    title={label} className={ui.toggle} onClick={() => onChange(!checked)} />
}

export function HubSearch({ value, onChange, label }: {
  value: string; onChange: (next: string) => void; label: string
}) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    function focus(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !event.defaultPrevented) {
        event.preventDefault()
        input.current?.select()
      }
    }
    window.addEventListener('keydown', focus)
    return () => window.removeEventListener('keydown', focus)
  }, [])
  return <label className={ui.search}>
    <Search size={18} aria-hidden />
    <input type="search" ref={input} aria-label={label} aria-keyshortcuts="Control+k Meta+k"
      placeholder={label} value={value} onChange={event => onChange(event.target.value)} />
    <kbd dir="ltr" aria-hidden>Ctrl + K</kbd>
  </label>
}

export function HubViewToggle({ ar, grouped, onChange }: {
  ar: boolean; grouped: boolean; onChange: (grouped: boolean) => void
}) {
  return <div role="group" aria-label={ar ? 'طريقة العرض' : 'View'} className={ui.segment}>
    <button type="button" aria-pressed={grouped} onClick={() => onChange(true)}>
      <LayoutGrid size={15} aria-hidden />{ar ? 'المجموعات' : 'Groups'}
    </button>
    <button type="button" aria-pressed={!grouped} onClick={() => onChange(false)}>
      <Grid3X3 size={15} aria-hidden />{ar ? 'التطبيقات' : 'Apps'}
    </button>
  </div>
}
