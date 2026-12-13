import { FUNNEL_STAGE_ORDER } from '../../shared/conversion-events'
import { FUNNEL_RANGE_DAYS, parseFunnelRange } from '../../shared/funnel-analytics'

type AnalyticsDB = { prepare(sql: string): any }
type Counts = { event_name: string; count: number }
const hour = 3_600_000
const cairoDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' })
function dayKey(ms: number): string {
  const parts = cairoDate.formatToParts(ms)
  const get = (name: string) => parts.find(part => part.type === name)!.value
  return `${get('year')}-${get('month')}-${get('day')}`
}

/** Aggregates only. Customer identifiers, metadata, email and phone are never returned. */
export async function storeFunnelAnalytics(db: AnalyticsDB, url: URL, clock = Date.now()) {
  const range = parseFunnelRange(url.searchParams.get('range'))
  const days = FUNNEL_RANGE_DAYS[range]
  const includeTest = url.searchParams.get('include_test') === '1'
  const fromMs = days === null ? 0 : clock - days * 24 * hour
  const from = new Date(fromMs).toISOString(), to = new Date(clock).toISOString()
  const windowClause = 'datetime(created_at) >= datetime(?) AND datetime(created_at) <= datetime(?)'
  const eligible = `is_internal=0 AND is_demo=0${includeTest ? '' : ' AND is_test=0'}`
  const where = `${windowClause} AND ${eligible}`
  // For all-time summaries, chart only the latest 90 days; totals still cover all history.
  const chartFromMs = Math.max(fromMs, clock - 90 * 24 * hour)
  const chartFrom = new Date(chartFromMs).toISOString()
  const [stagesResult, excluded, campaigns, hours, latest, previous] = await Promise.all([
    db.prepare(`SELECT event_name, COUNT(*) AS count FROM conversion_events WHERE ${where} GROUP BY event_name`).bind(from, to).all(),
    db.prepare(`SELECT COALESCE(SUM(is_internal=1),0) AS internal_count, COALESCE(SUM(is_demo=1),0) AS demo_count, COALESCE(SUM(is_test=1),0) AS test_count FROM conversion_events WHERE ${windowClause}`).bind(from, to).first(),
    db.prepare(`SELECT COALESCE(NULLIF(utm_source,''),'direct') AS utm_source, COALESCE(NULLIF(utm_medium,''),'none') AS utm_medium, COALESCE(NULLIF(utm_campaign,''),'none') AS utm_campaign, COUNT(*) AS events, SUM(event_name='store_created') AS stores_created, SUM(event_name='paid_activated') AS paid_activated FROM conversion_events WHERE ${where} GROUP BY 1,2,3 ORDER BY events DESC,1,2,3 LIMIT 30`).bind(from, to).all(),
    db.prepare(`SELECT strftime('%Y-%m-%dT%H:00:00Z',created_at) AS bucket, event_name, COUNT(*) AS count FROM conversion_events WHERE datetime(created_at)>=datetime(?) AND datetime(created_at)<=datetime(?) AND ${eligible} GROUP BY 1,2 ORDER BY 1`).bind(chartFrom, to).all(),
    db.prepare(`SELECT event_name, source, created_at FROM conversion_events WHERE ${where} ORDER BY datetime(created_at) DESC,id DESC LIMIT 25`).bind(from, to).all(),
    days === null ? Promise.resolve(null) : db.prepare(`SELECT COUNT(*) AS count FROM conversion_events WHERE datetime(created_at)>=datetime(?) AND datetime(created_at)<datetime(?) AND ${eligible}`).bind(new Date(fromMs - days * 24 * hour).toISOString(), from).first(),
  ])
  const countMap = new Map<string, number>((stagesResult.results as Counts[]).map(row => [row.event_name, Number(row.count)]))
  const stages = FUNNEL_STAGE_ORDER.map((stage, index) => {
    const count = countMap.get(stage.event) || 0
    // Zero preceding steps remain zero; do not silently jump to an unrelated nonzero step.
    const denominator = index === 0 ? count : countMap.get(FUNNEL_STAGE_ORDER[index - 1].event) || 0
    const conversion_pct = denominator > 0 ? Math.round(count / denominator * 1000) / 10 : null
    return { event: stage.event, label_ar: stage.labelAr, label_en: stage.labelEn, authoritative: stage.authoritative, count, denominator,
      conversion_pct, dropoff_pct: conversion_pct === null ? null : Math.max(0, Math.round((100 - conversion_pct) * 10) / 10),
      comparison_warning: index > 0 && count > denominator }
  })
  const granular = days !== null && days <= 3 ? 'hour' : 'day'
  const buckets = new Map<string, { at: string; events: number; stores_created: number; paid_activated: number }>()
  const keyFor = (ms: number) => granular === 'hour' ? new Date(Math.floor(ms / hour) * hour).toISOString() : dayKey(ms)
  for (let ms = Math.floor(chartFromMs / hour) * hour; ms <= clock; ms += hour) {
    const key = keyFor(ms)
    if (!buckets.has(key)) buckets.set(key, { at: key, events: 0, stores_created: 0, paid_activated: 0 })
  }
  for (const row of hours.results as Array<{ bucket: string; event_name: string; count: number }>) {
    const key = keyFor(Date.parse(row.bucket))
    const bucket = buckets.get(key)
    if (bucket) { bucket.events += Number(row.count); if (row.event_name === 'store_created') bucket.stores_created += Number(row.count); if (row.event_name === 'paid_activated') bucket.paid_activated += Number(row.count) }
  }
  const events = [...countMap.values()].reduce((total, value) => total + value, 0)
  return {
    range, include_test: includeTest,
    denominator_definition: 'مقارنة أعداد أحداث كل خطوة بالخطوة السابقة مباشرة، وليست نسبة تحويل أشخاص فريدين أو نفس مجموعة الزوار.',
    stages, utm_campaigns: campaigns.results || [],
    excluded: { internal: Number(excluded?.internal_count || 0), demo: Number(excluded?.demo_count || 0), test: Number(excluded?.test_count || 0) },
    window: { from, to, timezone: 'Africa/Cairo', rolling_hours: days === null ? null : days * 24, chart_from: chartFrom, granularity: granular },
    totals: { events, ui_events: stages.filter(s => s.authoritative === 'client').reduce((n, s) => n + s.count, 0), server_events: stages.filter(s => s.authoritative === 'server').reduce((n, s) => n + s.count, 0),
      previous_events: previous === null ? null : Number(previous?.count || 0), stores_created: countMap.get('store_created') || 0, first_real_orders: countMap.get('first_real_order') || 0, paid_activated: countMap.get('paid_activated') || 0 },
    timeline: [...buckets.values()], recent_events: latest.results || [],
  }
}
