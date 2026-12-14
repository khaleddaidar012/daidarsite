import { json, type Env } from '../lib/store'

export async function onRequestGet({ env }: { env: Env }) {
  if (!env.DB) return json({ projects: [] })
  try {
    const rows = await env.DB.prepare(
      'SELECT data FROM managed_projects ORDER BY created_at DESC'
    ).all<{ data: string }>()
    const parsed = rows.results.map((x) => {
      const p = JSON.parse(x.data)
      if (p.status !== 'published') {
        return { id: p.id, slug: p.slug, status: p.status }
      }
      return p
    })
    parsed.sort((a, b) => {
      const ao = typeof a.order === 'number' ? a.order : 999
      const bo = typeof b.order === 'number' ? b.order : 999
      return ao - bo
    })
    return json({ projects: parsed })
  } catch {
    return json({ error: 'تعذر تحميل المشاريع' }, 503)
  }
}
