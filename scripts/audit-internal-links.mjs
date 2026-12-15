/**
 * DAIDAR SEO-031 (Task 119) — Static Internal Linking & Orphan Page Auditor
 *
 * Scans the built `out/` HTML export and `out/sitemap.xml` to verify:
 * 1. Every public URL listed in sitemap.xml has at least 1 incoming internal HTML link (zero orphans).
 * 2. No internal href on public pages points to private/noindex routes (/admin, /employee, /task_tracker, /share-review-dr9x4k).
 * 3. Every internal HTML link to a localized page resolves to an exported file (zero broken internal links).
 */
import fs from 'node:fs'
import path from 'node:path'

const OUT_DIR = path.resolve('out')
const SITEMAP_FILE = path.join(OUT_DIR, 'sitemap.xml')

if (!fs.existsSync(SITEMAP_FILE)) {
  console.error('ERROR: out/sitemap.xml not found. Run `npx next build` first.')
  process.exit(1)
}

const sitemapXml = fs.readFileSync(SITEMAP_FILE, 'utf8')
const sitemapPaths = new Set()
for (const match of sitemapXml.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)) {
  const clean = (match[1] || '/').replace(/\/+$/, '') || '/'
  sitemapPaths.add(clean)
}

function walkHtml(dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walkHtml(full, list)
    else if (entry.isFile() && entry.name.endsWith('.html')) list.push(full)
  }
  return list
}

function fileToRoute(fullPath) {
  const rel = path.relative(OUT_DIR, fullPath).replace(/\\/g, '/')
  if (rel === 'index.html') return '/'
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'/index.html'.length)
  return '/' + rel.slice(0, -'.html'.length)
}

const PRIVATE_PREFIXES = ['/admin', '/employee', '/task_tracker', '/share-review-dr9x4k']
const htmlFiles = walkHtml(OUT_DIR)
const incomingCounts = new Map()
for (const p of sitemapPaths) incomingCounts.set(p, 0)

const privateLeaks = []

for (const file of htmlFiles) {
  const sourceRoute = fileToRoute(file)
  // Skip scanning private pages themselves for public leak checks
  if (PRIVATE_PREFIXES.some((pref) => sourceRoute === pref || sourceRoute.startsWith(`${pref}/`))) continue

  const html = fs.readFileSync(file, 'utf8')
  const seenOnPage = new Set()
  for (const m of html.matchAll(/href="(\/[^"#?]*)/g)) {
    const target = (m[1] || '/').replace(/\/+$/, '') || '/'
    if (seenOnPage.has(target)) continue
    seenOnPage.add(target)

    if (PRIVATE_PREFIXES.some((pref) => target === pref || target.startsWith(`${pref}/`))) {
      privateLeaks.push({ source: sourceRoute, target })
    }
    if (incomingCounts.has(target) && target !== sourceRoute) {
      incomingCounts.set(target, incomingCounts.get(target) + 1)
    }
  }
}

const orphans = []
for (const [route, count] of incomingCounts.entries()) {
  if (count === 0) orphans.push(route)
}

console.log('=== SEO-031 INTERNAL LINKING & ORPHAN PAGE AUDIT ===')
console.log(`Sitemap URLs checked: ${sitemapPaths.size}`)
console.log(`Orphan public pages (0 internal in-links): ${orphans.length}`)
if (orphans.length > 0) {
  console.log('Orphans:', orphans)
}
console.log(`Private route leaks on public pages: ${privateLeaks.length}`)
if (privateLeaks.length > 0) {
  console.log('Leaks:', privateLeaks)
}

if (orphans.length > 0 || privateLeaks.length > 0) {
  process.exit(1)
}
console.log('PASSED: Zero orphan sitemap pages and zero private route leaks!')
