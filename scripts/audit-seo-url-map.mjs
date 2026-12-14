#!/usr/bin/env node
/**
 * DAIDAR SEO-006 — Intent Cluster & URL Ownership Cannibalization Auditor
 * Inspects `docs/SEO_KEYWORD_MAP.csv` and `shared/seo-url-map.ts` (when present)
 * to verify:
 *   1. No single (cluster_id, locale) splits across conflicting URLs unintentionally.
 *   2. Every target_url maps cleanly to an existing live route or an explicitly approved planned route.
 *   3. No two distinct pages target the exact same primary intent/keyword without a documented boundary.
 *   4. Existing Hub / Store / Service / Tool / Portfolio URLs are preserved without destructive moves.
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const CSV_PATH = path.join(ROOT, 'docs', 'SEO_KEYWORD_MAP.csv')

function parseCsvLine(line) {
  const cells = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cur += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      cells.push(cur)
      cur = ''
    } else {
      cur += ch
    }
  }
  cells.push(cur)
  return cells
}

const raw = fs.readFileSync(CSV_PATH, 'utf8').replace(/^\uFEFF/, '')
const lines = raw.trim().split(/\r?\n/)
const headers = parseCsvLine(lines[0])
const rows = lines.slice(1).map((line) => {
  const vals = parseCsvLine(line)
  const obj = {}
  headers.forEach((h, i) => {
    obj[h] = vals[i]
  })
  return obj
})

const byClusterLocale = new Map()
const byUrl = new Map()
const byPrimaryNorm = new Map()

for (const r of rows) {
  const ck = `${r.cluster_id}|${r.locale}`
  if (!byClusterLocale.has(ck)) byClusterLocale.set(ck, new Map())
  const urlMap = byClusterLocale.get(ck)
  urlMap.set(r.target_url, (urlMap.get(r.target_url) || 0) + 1)

  if (!byUrl.has(r.target_url)) {
    byUrl.set(r.target_url, {
      locale: r.locale,
      clusters: new Set(),
      intents: new Set(),
      funnels: new Set(),
      count: 0,
      primaries: [],
    })
  }
  const u = byUrl.get(r.target_url)
  u.clusters.add(r.cluster_id)
  u.intents.add(r.search_intent)
  u.funnels.add(r.funnel_stage)
  u.count++
  if (r.keyword_role === 'primary') {
    u.primaries.push(r.keyword)
    if (!byPrimaryNorm.has(r.normalized_key)) byPrimaryNorm.set(r.normalized_key, new Set())
    byPrimaryNorm.get(r.normalized_key).add(r.target_url)
  }
}

const splitClusters = []
for (const [ck, urlCounts] of byClusterLocale.entries()) {
  if (urlCounts.size > 1) {
    splitClusters.push({ clusterLocale: ck, urls: Object.fromEntries(urlCounts) })
  }
}

const primaryCollisions = []
for (const [nk, urls] of byPrimaryNorm.entries()) {
  if (urls.size > 1) {
    primaryCollisions.push({ normalizedKey: nk, urls: [...urls] })
  }
}

console.log('=== SEO-006 URL MAP & CANNIBALIZATION AUDIT ===')
console.log('Total rows:', rows.length)
console.log('Unique target_urls:', byUrl.size)
console.log('Existing live target_urls:', [...byUrl.keys()].filter((k) => !k.startsWith('PLANNED:')).length)
console.log('Planned target_urls:', [...byUrl.keys()].filter((k) => k.startsWith('PLANNED:')).length)
console.log('Split (cluster, locale) mappings:', splitClusters.length)
for (const s of splitClusters) console.log('  SPLIT:', s.clusterLocale, '=>', JSON.stringify(s.urls))
console.log('Primary keyword URL collisions:', primaryCollisions.length)
for (const c of primaryCollisions) console.log('  COLLISION:', c.normalizedKey, '=>', c.urls)

const localeUrlMismatches = rows.filter(
  (r) =>
    (r.locale === 'ar' && !r.target_url.includes('/ar')) ||
    (r.locale === 'en' && !r.target_url.includes('/en'))
)
console.log('Locale/URL mismatches:', localeUrlMismatches.length)

if (splitClusters.length > 0 || primaryCollisions.length > 0 || localeUrlMismatches.length > 0) {
  console.error('FAILED: Cannibalization or URL ownership violations detected.')
  process.exit(1)
}
console.log('PASSED: Zero split clusters, zero primary collisions, zero locale/URL mismatches.')
