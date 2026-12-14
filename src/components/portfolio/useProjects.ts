'use client'

import { useEffect, useMemo, useState } from 'react'
import { resolveProjectSlug } from '@/data/projects'
import type { Project } from '@/types'

function sortProjectsList(list: Project[]): Project[] {
  return [...list].sort((a, b) => {
    const ao = typeof a.order === 'number' ? a.order : 999
    const bo = typeof b.order === 'number' ? b.order : 999
    if (ao !== bo) return ao - bo
    return 0
  })
}

export function useProjects(initial: Project[], options?: { includeOwnProducts?: boolean }) {
  const [managed, setManaged] = useState<Project[]>([])

  useEffect(() => {
    let active = true
    fetch('/api/projects', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { projects: [] }))
      .then((data) => {
        if (active && Array.isArray(data.projects)) {
          setManaged(data.projects)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  return useMemo(() => {
    const mergedMap = new Map<string, Project>()
    for (const p of initial) {
      mergedMap.set(p.id, p)
    }
    for (const m of managed) {
      if (m.status !== 'published') {
        mergedMap.delete(m.id)
      } else {
        const prev = mergedMap.get(m.id)
        mergedMap.set(m.id, prev ? { ...prev, ...m } : m)
      }
    }
    const published = Array.from(mergedMap.values()).filter((p) => {
      if (p.status !== 'published') return false
      if (!options?.includeOwnProducts && p.isOwnProduct) return false
      return true
    })
    return sortProjectsList(published)
  }, [initial, managed, options?.includeOwnProducts])
}

export function useDynamicProject(slug: string, fallbackList: Project[]) {
  const canonicalSlug = resolveProjectSlug(slug)
  const [loaded, setLoaded] = useState(false)
  const [managed, setManaged] = useState<Project[]>([])

  useEffect(() => {
    let active = true
    fetch('/api/projects', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { projects: [] }))
      .then((data) => {
        if (active && Array.isArray(data.projects)) {
          setManaged(data.projects)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [canonicalSlug])

  const allProjects = useMemo(() => {
    const map = new Map<string, Project>()
    for (const p of fallbackList) map.set(p.id, p)
    for (const m of managed) {
      if (m.status !== 'published') map.delete(m.id)
      else {
        const prev = map.get(m.id)
        map.set(m.id, prev ? { ...prev, ...m } : m)
      }
    }
    return sortProjectsList(Array.from(map.values()).filter((p) => p.status === 'published'))
  }, [fallbackList, managed])

  const project = useMemo(
    () =>
      allProjects.find(
        (p) => p.slug === canonicalSlug || p.slug === slug || p.id === slug
      ) || null,
    [allProjects, canonicalSlug, slug]
  )

  return { project, allProjects, loaded }
}
