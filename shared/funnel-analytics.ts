export const FUNNEL_RANGES = ['1d', '2d', '3d', '7d', '30d', '90d', 'all'] as const
export type FunnelRange = typeof FUNNEL_RANGES[number]
export const FUNNEL_RANGE_DAYS: Record<FunnelRange, number | null> = { '1d': 1, '2d': 2, '3d': 3, '7d': 7, '30d': 30, '90d': 90, all: null }
export function parseFunnelRange(value: string | null): FunnelRange {
  return FUNNEL_RANGES.includes(value as FunnelRange) ? value as FunnelRange : '30d'
}
export function analyticsTimestampMs(value: string | number): number {
  if (typeof value === 'number' || /^\d+(\.\d+)?$/.test(value)) {
    const numeric = Number(value)
    return numeric < 1e12 ? numeric * 1000 : numeric
  }
  const iso = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(value) ? value.replace(' ', 'T') + 'Z' : value
  return Date.parse(iso)
}
export function funnelRangeLabel(range: FunnelRange, ar: boolean): string {
  const labels: Record<FunnelRange, [string, string]> = {
    '1d': ['آخر يوم', 'Last day'], '2d': ['آخر يومين', 'Last 2 days'], '3d': ['آخر 3 أيام', 'Last 3 days'],
    '7d': ['آخر 7 أيام', 'Last 7 days'], '30d': ['آخر 30 يومًا', 'Last 30 days'], '90d': ['آخر 90 يومًا', 'Last 90 days'], all: ['كل الفترات', 'All time'],
  }
  return labels[range][ar ? 0 : 1]
}
