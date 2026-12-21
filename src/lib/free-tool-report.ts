import { FREE_TOOLS_HUB_SLUG, getFreeToolBySlug } from '../data/tools'

export function readToolFilters(params: URLSearchParams) {
  const slug = params.get('tool') || ''
  const days = Number(params.get('days'))
  return {
    tool: slug === FREE_TOOLS_HUB_SLUG || getFreeToolBySlug(slug) ? slug : '',
    days: [1, 7, 30, 90].includes(days) ? days : 7,
  }
}

export function toolReportHref(tool = '', days = 7) {
  const params = new URLSearchParams({ section: 'free-tools' })
  if (tool) params.set('tool', tool)
  if (days !== 7) params.set('days', String(days))
  return '/admin?' + params
}

export function publicToolHref(slug: string) {
  return slug === FREE_TOOLS_HUB_SLUG ? '/ar/tools' : '/ar/tools/' + encodeURIComponent(slug)
}
