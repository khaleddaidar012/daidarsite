'use client'

import { BarChart3, ExternalLink } from 'lucide-react'
import { publicToolHref, toolReportHref } from '@/lib/free-tool-report'
import { useEffect, useRef, useState } from 'react'
import { getFreeToolBySlug, FREE_TOOLS, FREE_TOOLS_HUB_SLUG } from '@/data/tools'

const hubRow = { slug: FREE_TOOLS_HUB_SLUG, titleAr: 'صفحة كل الأدوات المجانية' }
const reportPages = [hubRow, ...FREE_TOOLS]
const endpoint = '/api/admin/free-tool-analytics'
type Entry = { slug: string; count: number; through: number; last_seen: number; source: string }
type Count = { slug: string; day: string; kind: 'visit' | 'use' | 'matjari' | 'request'; count: number }

export function FreeToolNotifications({ onOpen }: { onOpen: (slug: string) => void }) {
  const [items, setItems] = useState<Entry[]>([])
  const [open, setOpen] = useState(false)
  const [inboxVersion, setInboxVersion] = useState(0)
  const [error, setError] = useState(false)
  const [pending, setPending] = useState(false)
  const acknowledged = useRef(new Map<string, number>())

  useEffect(() => {
    let active = true
    async function refresh() {
      if (document.visibilityState === 'hidden') return
      try {
        const response = await fetch(endpoint + '?inbox=1', { cache: 'no-store' })
        if (!response.ok) throw new Error()
        const { inbox }: { inbox: Entry[] } = await response.json()
        if (active) { setItems(inbox.filter(({ slug, through }) => through > (acknowledged.current.get(slug) ?? 0))); setError(false) }
      } catch { if (active) setError(true) }
    }
    void refresh()
    const timer = window.setInterval(refresh, 60000)
    return () => { active = false; window.clearInterval(timer) }
  }, [inboxVersion])

  async function read(entries: Entry[]) {
    setPending(true)
    const results = await Promise.allSettled(entries.map(async (entry) => {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: entry.slug, through: entry.through }),
      })
      if (!response.ok) throw new Error()
      return entry
    }))
    const read = new Map(results.flatMap((result) =>
      result.status === 'fulfilled' ? [[result.value.slug, result.value.through] as const] : []))
    for (const [slug, through] of read) {
      acknowledged.current.set(slug, Math.max(through, acknowledged.current.get(slug) ?? 0))
    }
    setItems((current) => current.filter(({ slug, through }) => through > (acknowledged.current.get(slug) ?? 0)))
    setError(read.size !== entries.length)
    setPending(false)
    return read.size === entries.length
  }

  const total = items.reduce((sum, item) => sum + item.count, 0)
  return <div className="admin-notifications">
    <button
      type="button"
      className="admin-notification-bell"
      title="زيارات الأدوات المجانية"
      aria-label={`إشعارات الأدوات المجانية، ${total} زيارة جديدة`}
      aria-expanded={open}
      onClick={() => {
        if (!open) setInboxVersion(version => version + 1)
        setOpen(!open)
      }}
    >
      <BarChart3 size={18} aria-hidden />
      {total > 0 && <span className="admin-notification-badge">{total > 99 ? '99+' : total}</span>}
    </button>
    {open && <button type="button" className="admin-notification-backdrop" aria-label="إغلاق إشعارات الأدوات" onClick={() => setOpen(false)} />}
    {open && <div className="absolute end-0 z-50 mt-2 w-72 max-w-[85vw] space-y-2 rounded-xl border bg-white p-3 text-slate-800 shadow-lg max-sm:fixed max-sm:inset-x-3 max-sm:mx-auto">
      <div className="flex items-center justify-between gap-2">
        <strong>زيارات الأدوات</strong>
        <button type="button" className="text-sm font-bold text-sky-700 hover:underline"
          onClick={() => { setOpen(false); onOpen('') }}>عرض كل الإحصائيات</button>
      </div>
      {error && <p role="alert">تعذر تحديث إشعارات الأدوات.</p>}
      {!items.length && !error && <p>لا توجد زيارات جديدة.</p>}
      {!!items.length && <button type="button" disabled={pending} onClick={async () => { if (await read(items)) setOpen(false) }}>قراءة الكل</button>}
      <ul className="max-h-80 overflow-auto">
        {items.map((item) => <li key={item.slug}>
          <button type="button" disabled={pending} className="w-full rounded-lg p-2 text-start hover:bg-sky-50" onClick={async () => {
            setOpen(false)
            onOpen(item.slug)
            if (!await read([item])) setOpen(true)
          }}>
            <strong>{item.slug === hubRow.slug ? hubRow.titleAr : getFreeToolBySlug(item.slug)?.titleAr || item.slug}</strong>
            <small className="block">{item.count} زيارات · <bdi>{item.source}</bdi> · {new Date(item.last_seen).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' })}</small>
          </button>
        </li>)}
      </ul>
    </div>}
  </div>
}

const captions = { visit:'الزيارات', use:'الاستخدام', matjari:'ضغطات متجري', request:'ضغطات طلب خدمة' }
const kinds = Object.keys(captions) as Array<keyof typeof captions>

export function FreeToolReport({ selected, days, onSelect }: {
  selected: string; days: number; onSelect: (slug: string, days: number) => void
}) {
  const [refresh, setRefresh] = useState(0)
  const [state, setState] = useState<{ day: string; counts: Count[] }>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setState(undefined)
    setFailed(false)
    fetch(endpoint + '?days=' + days, { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error()
        const report = await response.json()
        if (!controller.signal.aborted) setState(report)
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [days, refresh])

  const tools = selected ? reportPages.filter(({ slug }) => slug === selected) : reportPages
  const rows = tools.map((tool) => ({
    tool,
    counts: kinds.map((kind) => state?.counts.reduce((sum, row) =>
      row.slug === tool.slug && row.kind === kind ? sum + row.count : sum, 0) ?? 0),
  }))

  function exportCsv(daily: boolean) {
    if (!state) return
    const cells = daily ? state.counts.filter((row) => !selected || row.slug === selected).map((row) =>
      [row.day, row.slug, captions[row.kind], row.count]) : rows.map(({ tool, counts }) => [tool.slug, ...counts])
    const columns = daily ? ['اليوم','الأداة','الحدث','العدد'] : ['الأداة', ...kinds.map((kind) => captions[kind])]
    const blob = new Blob(['\uFEFF', [columns, ...cells].map((row) => row.map((value) =>
      '"' + String(value).replace(/"/g, '""') + '"').join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `free-tools-${days}d-${state.day}${daily ? '-daily' : ''}.csv`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <section className="space-y-4 rounded-2xl border bg-white p-5 text-slate-800">
    <div className="flex flex-wrap items-center gap-3">
      <label>الفترة <select value={days} onChange={(event) => onSelect(selected, Number(event.target.value))}>
        <option value={1}>اليوم</option><option value={7}>آخر ٧ أيام</option>
        <option value={30}>آخر ٣٠ يومًا</option><option value={90}>آخر ٩٠ يومًا</option>
      </select></label>
      <label className="max-w-full">الأداة <select className="max-w-full" value={selected} onChange={(event) => onSelect(event.target.value, days)}>
        <option value="">كل الأدوات</option>
        {reportPages.map(({ slug, titleAr }) => <option key={slug} value={slug}>{titleAr}</option>)}
      </select></label>
      {selected && <button type="button" className="font-bold text-sky-700 hover:underline" onClick={() => onSelect('', days)}>عرض كل الأدوات</button>}
      <button type="button" onClick={() => setRefresh((value) => value + 1)}>تحديث الإحصائيات</button>
      <button type="button" disabled={!state} onClick={() => exportCsv(false)}>تصدير الملخص CSV</button>
      <button type="button" disabled={!state} onClick={() => exportCsv(true)}>تصدير يومي CSV</button>
    </div>
    <p className="text-sm">بتوقيت القاهرة. تظهر زيارات صفحة الأدوات أو صفحات الأدوات بعد موافقة الزائر على الإحصائيات. يُحسب كل نوع تفاعل مرة واحدة لكل صفحة في جلسة التبويب في اليوم. أرقام الأزرار تقيس الضغطات.</p>
    {failed ? <p role="alert">تعذر تحميل الإحصائيات.</p> : !state ? <p role="status">جارٍ التحميل…</p> : <div className="overflow-x-auto">
      <table className="w-full min-w-[540px] text-start text-sm">
        <thead><tr><th scope="col" className="p-2 text-start">الأداة</th>{kinds.map((kind) => <th key={kind} scope="col" className="p-2 text-end">{captions[kind]}</th>)}</tr></thead>
        <tbody>{rows.map(({ tool, counts }) => <tr key={tool.slug} className="border-t">
          <th scope="row" className="p-2 text-start">
            <a className="text-sky-800 underline-offset-4 hover:underline" href={toolReportHref(tool.slug, days)}
              onClick={(event) => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return
                event.preventDefault()
                onSelect(tool.slug, days)
              }}>{tool.titleAr}</a>
            <a className="mt-1 flex w-fit items-center gap-1 text-xs font-normal text-sky-700 hover:underline"
              href={publicToolHref(tool.slug)} target="_blank" rel="noopener noreferrer" aria-label={`فتح ${tool.titleAr} في تبويب جديد`}>
              <ExternalLink size={13} aria-hidden />{tool.slug === hubRow.slug ? 'فتح صفحة الأدوات' : 'فتح الأداة'}
            </a>
          </th>
          {counts.map((value, index) => <td key={kinds[index]} className="p-2 text-end tabular-nums">{value.toLocaleString('ar-EG')}</td>)}
        </tr>)}</tbody>
      </table>
      {!rows.some(row => row.counts.some(Boolean)) && <p className="mt-3 text-sm">لا توجد أحداث مسجلة في هذه الفترة.</p>}
    </div>}
  </section>
}
