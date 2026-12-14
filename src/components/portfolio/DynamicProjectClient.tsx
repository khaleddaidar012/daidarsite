'use client'

import { useEffect, useState } from 'react'
import type { Locale } from '@/types'
import { ProjectDetail } from './ProjectDetail'

export function DynamicProjectClient({ locale }: { locale: Locale }) {
  const [slug, setSlug] = useState('')

  useEffect(() => {
    const querySlug = new URLSearchParams(window.location.search).get('slug')
    if (querySlug) {
      setSlug(querySlug)
      return
    }
    const match = window.location.pathname.match(/^\/(?:ar|en)\/portfolio\/([^/]+)\/?$/)
    if (match && match[1] !== 'item') {
      setSlug(decodeURIComponent(match[1]))
    }
  }, [])

  if (!slug) {
    return (
      <div className="pt-32 pb-24 text-center text-sm text-[#64768a]">
        {locale === 'ar' ? 'جارٍ تحميل تفاصيل المشروع…' : 'Loading project details…'}
      </div>
    )
  }

  return <ProjectDetail locale={locale} slug={slug} />
}
