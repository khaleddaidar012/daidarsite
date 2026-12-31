'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { FavoriteSettings } from '../../../../shared/hub-favorites'
import type { HubServiceKey } from '../../../../shared/hub-service-registry'

type Failure = 'load' | 'save' | 'conflict' | 'access'

export function useFavorites(viewer: string | undefined, storeId: string | undefined, expires: number | undefined) {
  // Workspace remounts on identity, merchant or role changes.
  const workspace = storeId ? 'store:' + storeId : 'personal'
  const url = viewer && '/api/hub/preferences?' + new URLSearchParams({ viewer, workspace })
  const [saved, setSaved] = useState<FavoriteSettings>()
  const [pending, setPending] = useState<HubServiceKey[]>()
  const [failure, setFailure] = useState<Failure>()
  const writing = useRef(false)
  const generation = useRef(0)

  const load = useCallback(async (accessChanged = false) => {
    if (!url || writing.current) return
    const ticket = ++generation.current
    try {
      const response = await fetch(url, { cache: 'no-store' })
      if (response.status === 401 || response.status === 403) {
        if (ticket === generation.current) {
          setSaved(undefined)
          setFailure('access')
        }
        return
      }
      if (!response.ok) throw Error()
      const next: FavoriteSettings = await response.json()
      if (ticket === generation.current) {
        setSaved(next)
        setFailure(accessChanged ? 'access' : undefined)
      }
    } catch {
      if (ticket === generation.current) setFailure('load')
    }
  }, [url])

  useEffect(() => {
    if (!url) return
    void load()
    let refresh: number
    const visible = () => {
      clearTimeout(refresh)
      if (!document.hidden) refresh = window.setTimeout(() => void load(), 80)
    }
    document.addEventListener('visibilitychange', visible)
    window.addEventListener('focus', visible)
    window.addEventListener('online', visible)
    return () => {
      generation.current++
      clearTimeout(refresh)
      document.removeEventListener('visibilitychange', visible)
      window.removeEventListener('focus', visible)
      window.removeEventListener('online', visible)
    }
  }, [load,url])

  useEffect(() => {
    if (!expires) return
    let timer: number
    const check = () => {
      const remaining = expires - Date.now() + 100
      if (remaining <= 0) void load()
      else timer = window.setTimeout(check, Math.min(2147483647,remaining))
    }
    check()
    return () => clearTimeout(timer)
  }, [expires,load])

  async function save(favorites: HubServiceKey[]) {
    if (!url || !saved || writing.current) return
    writing.current = true
    generation.current++
    setFailure(undefined)
    setPending(favorites)
    let reload = false
    try {
      const response = await fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ favorites, revision:saved.revision }),
      })
      if (response.status === 409) {
        setSaved(await response.json())
        setFailure('conflict')
      } else if (response.status === 401 || response.status === 403) {
        setSaved(undefined)
        setFailure('access')
        reload = true
      } else if (response.ok) {
        setSaved(await response.json())
      } else throw Error()
    } catch {
      setFailure('save')
    } finally {
      writing.current = false
      setPending(undefined)
      if (reload) void load(true)
    }
  }

  return {
    ids: pending ?? saved?.favorites ?? [],
    eligible: saved?.eligible ?? [],
    busy: !!pending,
    ready: !!saved,
    failure, save, retry:() => void load(),
  }
}

export type FavoritesController = ReturnType<typeof useFavorites>
