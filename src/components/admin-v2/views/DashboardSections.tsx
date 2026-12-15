'use client'

import { useEffect, useState, type ReactNode } from 'react'

type Section = { id: string; label: string; content: ReactNode }
type Preference = { id: string; hidden: boolean }

export function DashboardSections({ adminId, ar, sections }: {
  adminId: string
  ar: boolean
  sections: Section[]
}) {
  const key = `daidar-admin-dashboard-sections:${adminId}`
  const [saved, setSaved] = useState<{ key: string; items: Preference[] }>()
  const [customizing, setCustomizing] = useState(false)
  const items = saved?.key === key ? saved.items : []
  const byId = new Map(sections.map((section) => [section.id, section]))
  const order = new Map(items.filter(({ id }) => byId.has(id)).map((item) => [item.id, item]))
  for (const { id } of sections) {
    if (!order.has(id)) order.set(id, { id, hidden: false })
  }
  const arranged = [...order.values()]

  useEffect(() => {
    let items: Preference[] = []
    try {
      const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]')
      if (Array.isArray(value)) {
        items = value.filter((item): item is Preference =>
          item && typeof item.id === 'string' && typeof item.hidden === 'boolean')
      }
    } catch {}
    setSaved({ key, items })
  }, [key])

  const save = (items: Preference[]) => {
    setSaved({ key, items })
    try {
      window.localStorage.setItem(key, JSON.stringify(items))
    } catch {}
  }

  const move = (index: number, offset: number) => {
    const next = [...arranged]
    const target = index + offset
    if (target < 0 || target >= next.length) return
    const item = next[index]
    next[index] = next[target]
    next[target] = item
    save(next)
  }

  const button = 'rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold disabled:opacity-40 dark:border-slate-700'
  return (
    <div className="space-y-5">
      <button type="button" className={button} aria-expanded={customizing} onClick={() => setCustomizing(!customizing)}>
        {ar ? 'تخصيص لوحة القيادة' : 'Customize dashboard'}
      </button>
      {customizing && (
        <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <ul className="space-y-2">
            {arranged.map((item, index) => {
              const label = byId.get(item.id)!.label
              return (
                <li key={item.id} className="flex flex-wrap items-center gap-2">
                  <label className="flex flex-1 items-center gap-2 text-sm">
                    <input type="checkbox" checked={!item.hidden}
                      onChange={(event) => save(arranged.map((entry) => entry.id === item.id ? { ...entry, hidden: !event.target.checked } : entry))}
                    />
                    {label}
                  </label>
                  <button type="button" className={button} disabled={index === 0} onClick={() => move(index, -1)}
                    aria-label={ar ? `رفع ${label}` : `Move ${label} up`}>↑</button>
                  <button type="button" className={button} disabled={index === arranged.length - 1} onClick={() => move(index, 1)}
                    aria-label={ar ? `خفض ${label}` : `Move ${label} down`}>↓</button>
                </li>
              )
            })}
          </ul>
          <button type="button" className={button} onClick={() => save([])}>
            {ar ? 'استعادة الترتيب الافتراضي' : 'Reset to defaults'}
          </button>
        </div>
      )}
      {arranged.every(({ hidden }) => hidden) && (
        <p className="text-sm text-slate-500">{ar ? 'كل الأقسام مخفية. أظهرها من إعدادات التخصيص.' : 'All sections are hidden. Use customization to show them.'}</p>
      )}
      {arranged.filter(({ hidden }) => !hidden).map(({ id }) => (
        <div key={id}>{byId.get(id)?.content}</div>
      ))}
    </div>
  )
}
