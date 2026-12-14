#!/usr/bin/env node
/**
 * Technical SEO Crawl & Indexing Audit (SEO-002)
 * Audits exported static HTML in `out/`, `public/robots.txt`, `public/_redirects`,
 * `public/_headers`, and `out/sitemap.xml`. Optionally runs a light live check
 * against https://daidarsoluations.com when `--live` is passed.
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const OUT_DIR = path.join(ROOT, 'out')
const SITE_URL = 'https://daidarsoluations.com'
const WRONG_DOMAIN = 'daidarsolutions.com'
const RUN_LIVE = process.argv.includes('--live')
const JSON_OUT = process.argv.includes('--json')

function walkHtmlFiles(dir, base = dir, acc = []) {
  if (!fs.existsSync(dir)) return acc
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === '_next' || entry.name === 'matjari') continue
      walkHtmlFiles(full, base, acc)
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      acc.push(full)
    }
  }
  return acc
}

function fileToRoute(filePath) {
  const rel = path.relative(OUT_DIR, filePath).replace(/\\/g, '/')
  if (rel === 'index.html') return '/'
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'/index.html'.length)
  return '/' + rel.slice(0, -'.html'.length)
}

const PRIVATE_PATTERNS = [
  /^\/$/,
  /^\/404$/,
  /^\/_not-found$/,
  /^\/admin$/,
  /^\/employee$/,
  /^\/store-login$/,
  /^\/track$/,
  /^\/share-review-dr9x4k$/,
  /^\/offline-matjari$/,
  /^\/preview-v2$/,
  /^\/(ar|en)\/coming-soon$/,
  /^\/(ar|en)\/articles\/read$/,
  /^\/(ar|en)\/hub\/admin(\/.*)?$/,
  /^\/(ar|en)\/hub\/(dashboard|my-services|subscriptions|account|login)$/,
]

const HUB_SECONDARY_PATTERNS = [
  /^\/(ar|en)\/hub\/(services|systems|other-services)$/,
]

function classifyRoute(route) {
  if (PRIVATE_PATTERNS.some((re) => re.test(route))) return 'private_or_utility'
  if (HUB_SECONDARY_PATTERNS.some((re) => re.test(route))) return 'hub_secondary'
  return 'public_indexable'
}

function decodeHtml(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim()
}

function extractAttr(tag, attr) {
  const re = new RegExp(`${attr}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')
  const m = tag.match(re)
  return m ? decodeHtml(m[1] ?? m[2] ?? m[3] ?? '') : ''
}

function stripVisibleText(html) {
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)
  const body = bodyMatch ? bodyMatch[1] : html
  return body
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function parsePage(filePath) {
  const route = fileToRoute(filePath)
  const html = fs.readFileSync(filePath, 'utf8')
  const htmlTag = html.match(/<html[^>]*>/i)?.[0] || ''
  const lang = extractAttr(htmlTag, 'lang')
  const dir = extractAttr(htmlTag, 'dir')

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  const title = titleMatch ? decodeHtml(titleMatch[1]) : ''

  const metaTags = html.match(/<meta\b[^>]*>/gi) || []
  let description = ''
  const robotsValues = []
  let viewport = ''
  for (const tag of metaTags) {
    const name = extractAttr(tag, 'name').toLowerCase()
    const content = extractAttr(tag, 'content')
    if (name === 'description') description = content
    if (name === 'robots' || name === 'googlebot') robotsValues.push(content.toLowerCase())
    if (name === 'viewport') viewport = content
  }

  const linkTags = html.match(/<link\b[^>]*>/gi) || []
  const canonicals = []
  const alternates = {}
  for (const tag of linkTags) {
    const rel = extractAttr(tag, 'rel').toLowerCase()
    const href = extractAttr(tag, 'href')
    if (rel === 'canonical' && href) canonicals.push(href)
    if (rel === 'alternate') {
      const hreflang = extractAttr(tag, 'hreflang').toLowerCase()
      if (hreflang && href) alternates[hreflang] = href
    }
  }

  const jsonLdScripts = []
  const ldRe = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let m
  while ((m = ldRe.exec(html)) !== null) {
    const raw = m[1].trim()
    try {
      const parsed = JSON.parse(raw)
      jsonLdScripts.push({ ok: true, data: parsed, raw })
    } catch (err) {
      jsonLdScripts.push({ ok: false, error: err.message, raw: raw.slice(0, 120) })
    }
  }

  const h1Matches = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((x) =>
    x[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  )

  const imgTags = html.match(/<img\b[^>]*>/gi) || []
  const imgsMissingAlt = imgTags.filter((tag) => !/\balt\s*=/i.test(tag)).length

  const anchorMatches = [...html.matchAll(/<a\b[^>]*href\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)]
  const internalLinks = []
  const httpLinks = []
  for (const a of anchorMatches) {
    const href = decodeHtml(a[1] ?? a[2] ?? '')
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) continue
    if (href.startsWith('http://')) {
      httpLinks.push(href)
    } else if (href.startsWith('/')) {
      const clean = href.split('#')[0].split('?')[0].replace(/\/+$/, '') || '/'
      internalLinks.push({ raw: href, normalized: clean })
    } else if (href.startsWith(SITE_URL)) {
      const pathname = new URL(href).pathname.replace(/\/+$/, '') || '/'
      internalLinks.push({ raw: href, normalized: pathname })
    }
  }

  const wrongDomainMatches = (html.match(/daidarsolutions\.com/gi) || []).length
  const visibleText = stripVisibleText(html)
  const wordCount = visibleText ? visibleText.split(/\s+/).length : 0

  return {
    route,
    kind: classifyRoute(route),
    lang,
    dir,
    title,
    description,
    robots: robotsValues.join(', '),
    hasNoindex: robotsValues.some((v) => v.includes('noindex')),
    viewport,
    canonicals,
    alternates,
    jsonLd: jsonLdScripts,
    h1Count: h1Matches.length,
    h1s: h1Matches,
    imgCount: imgTags.length,
    imgsMissingAlt,
    internalLinks,
    httpLinks,
    wrongDomainMatches,
    wordCount,
    htmlBytes: Buffer.byteLength(html, 'utf8'),
  }
}

function parseSitemap(xmlPath) {
  if (!fs.existsSync(xmlPath)) return { exists: false, urls: [] }
  const xml = fs.readFileSync(xmlPath, 'utf8')
  const urls = []
  const urlRe = /<url>([\s\S]*?)<\/url>/g
  let m
  while ((m = urlRe.exec(xml)) !== null) {
    const block = m[1]
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim() || ''
    const lastmod = block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.trim() || ''
    const alternates = {}
    for (const a of block.matchAll(/<xhtml:link\b[^>]*>/g)) {
      const hl = extractAttr(a[0], 'hreflang')
      const href = extractAttr(a[0], 'href')
      if (hl && href) alternates[hl] = href
    }
    urls.push({ loc, lastmod, alternates })
  }
  return { exists: true, xml, urls }
}

function parseRobots(robotsPath) {
  if (!fs.existsSync(robotsPath)) return { exists: false, disallows: [], sitemaps: [] }
  const text = fs.readFileSync(robotsPath, 'utf8')
  const disallows = []
  const sitemaps = []
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    if (/^disallow:/i.test(line)) disallows.push(line.replace(/^disallow:/i, '').trim())
    if (/^sitemap:/i.test(line)) sitemaps.push(line.replace(/^sitemap:/i, '').trim())
  }
  return { exists: true, disallows, sitemaps, text }
}

function isDisallowed(route, disallows) {
  return disallows.some((rule) => rule && route.startsWith(rule.replace(/\/$/, '')) && (route === rule.replace(/\/$/, '') || route.startsWith(rule) || !rule.endsWith('/')))
}

async function runLiveCheck() {
  const samplePaths = [
    '/',
    '/robots.txt',
    '/sitemap.xml',
    '/ar',
    '/en',
    '/ar/services',
    '/ar/tools',
    '/ar/hub/stores',
    '/admin',
    '/nonexistent-seo-audit-check-404',
  ]
  const results = []
  for (const p of samplePaths) {
    const url = SITE_URL + p
    try {
      const res = await fetch(url, {
        redirect: 'manual',
        headers: { 'User-Agent': 'DaidarSEOAudit/1.0 (+https://daidarsoluations.com)' },
      })
      const location = res.headers.get('location')
      let bodySnippet = ''
      let title = ''
      let canonical = ''
      let htmlLang = ''
      if (res.status === 200 && (res.headers.get('content-type') || '').includes('text/html')) {
        const html = await res.text()
        title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() || ''
        const canTag = (html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i) || [''])[0]
        canonical = extractAttr(canTag, 'href')
        const htmlTag = html.match(/<html[^>]*>/i)?.[0] || ''
        htmlLang = `${extractAttr(htmlTag, 'lang')}/${extractAttr(htmlTag, 'dir')}`
      } else if (res.status === 200 && (p === '/robots.txt' || p === '/sitemap.xml')) {
        const txt = await res.text()
        bodySnippet = `${txt.split(/\r?\n/).length} lines, ${txt.length} bytes`
      }
      results.push({
        path: p,
        status: res.status,
        location: location || null,
        contentType: res.headers.get('content-type') || null,
        xRobotsTag: res.headers.get('x-robots-tag') || null,
        hsts: res.headers.get('strict-transport-security') || null,
        xContentTypeOptions: res.headers.get('x-content-type-options') || null,
        referrerPolicy: res.headers.get('referrer-policy') || null,
        htmlLang: htmlLang || null,
        title: title || null,
        canonical: canonical || null,
        bodySnippet: bodySnippet || null,
      })
    } catch (err) {
      results.push({ path: p, error: err.message })
    }
  }
  return results
}

async function main() {
  if (!fs.existsSync(OUT_DIR)) {
    console.error('ERROR: out/ directory not found. Run build first.')
    process.exit(1)
  }

  const files = walkHtmlFiles(OUT_DIR)
  const pages = files.map(parsePage).sort((a, b) => a.route.localeCompare(b.route))
  const byRoute = new Map(pages.map((p) => [p.route, p]))

  const sitemap = parseSitemap(path.join(OUT_DIR, 'sitemap.xml'))
  const robots = parseRobots(path.join(ROOT, 'public', 'robots.txt'))
  const redirectsPath = path.join(ROOT, 'public', '_redirects')
  const redirects = fs.existsSync(redirectsPath)
    ? fs.readFileSync(redirectsPath, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
    : []
  const headersPath = path.join(ROOT, 'public', '_headers')
  const hasHeadersFile = fs.existsSync(headersPath)
  const headersContent = hasHeadersFile ? fs.readFileSync(headersPath, 'utf8') : ''

  const issues = []
  const addIssue = (severity, category, route, summary, evidence) => {
    issues.push({ severity, category, route, summary, evidence })
  }

  // 1. Per-page checks
  const publicTitles = new Map()
  const publicDescriptions = new Map()

  for (const page of pages) {
    // Check wrong domain typo everywhere
    if (page.wrongDomainMatches > 0) {
      addIssue('Critical', 'Canonical/Domain', page.route, `Wrong domain spelling "${WRONG_DOMAIN}" found in HTML`, `${page.wrongDomainMatches} occurrence(s)`)
    }
    if (page.httpLinks.length > 0) {
      addIssue('Medium', 'HTTPS/MixedContent', page.route, 'Insecure http:// hyperlink(s) found', page.httpLinks.join(', '))
    }

    // Check locale lang/dir
    if (page.route === '/en' || page.route.startsWith('/en/')) {
      if (page.lang !== 'en' || page.dir !== 'ltr') {
        addIssue('High', 'International/Hreflang', page.route, 'English page missing lang="en" dir="ltr"', `lang="${page.lang}" dir="${page.dir}"`)
      }
    } else if (page.route === '/ar' || page.route.startsWith('/ar/')) {
      if (page.lang !== 'ar' || page.dir !== 'rtl') {
        addIssue('High', 'International/Hreflang', page.route, 'Arabic page missing lang="ar" dir="rtl"', `lang="${page.lang}" dir="${page.dir}"`)
      }
    }

    // Check private/utility pages indexability
    if (page.kind === 'private_or_utility') {
      const hasHeaderNoindex = headersContent.includes(`${page.route}\n  X-Robots-Tag: noindex`) || headersContent.includes(`${page.route}\r\n  X-Robots-Tag: noindex`)
      const isArticleShell = /^\/(ar|en)\/articles\/read$/.test(page.route)
      if (!['/', '/404', '/_not-found'].includes(page.route)) {
        if (isArticleShell) {
          if (!hasHeaderNoindex) {
            addIssue('High', 'Indexability/Privacy', page.route, 'Article query shell missing X-Robots-Tag noindex in public/_headers', 'Use _headers (not HTML meta) so rewritten /articles/<slug> stays indexable')
          }
        } else if (!page.hasNoindex && !hasHeaderNoindex) {
          addIssue('High', 'Indexability/Privacy', page.route, 'Private or utility route missing <meta name="robots" content="noindex">', `robots="${page.robots || '(none)'}"`)
        }
      }
      const routeForRobots = page.route === '/offline-matjari' ? '/offline-matjari.html' : page.route
      if (!['/', '/404', '/_not-found'].includes(page.route) && !page.route.endsWith('/coming-soon') && !isDisallowed(routeForRobots, robots.disallows)) {
        addIssue('Medium', 'Robots', page.route, 'Private route not covered by public/robots.txt Disallow', `robots.txt disallows: ${robots.disallows.join(', ')}`)
      }
      continue
    }

    if (page.kind === 'hub_secondary') {
      if (!page.hasNoindex && page.canonicals.length === 0) {
        addIssue('High', 'Indexability/Duplicates', page.route, 'Hub secondary route inherits default metadata without canonical or noindex', `title="${page.title}", robots="${page.robots || '(none)'}"`)
      }
      continue
    }

    // Public indexable page checks
    if (page.hasNoindex) {
      addIssue('Critical', 'Indexability', page.route, 'Public indexable page has noindex', `robots="${page.robots}"`)
    }
    if (!page.title) {
      addIssue('Critical', 'Metadata', page.route, 'Missing <title>', 'Empty title')
    } else {
      if ((page.title.match(/\|/g) || []).length >= 2 && /دعيدر.*دعيدر|Daidar.*Daidar/i.test(page.title)) {
        addIssue('Medium', 'Metadata', page.route, 'Duplicated brand suffix in <title>', page.title)
      }
      if (page.title.length > 70) {
        addIssue('Low', 'Metadata', page.route, `Long <title> (${page.title.length} chars > 70)`, page.title)
      }
      if (!publicTitles.has(page.title)) publicTitles.set(page.title, [])
      publicTitles.get(page.title).push(page.route)
    }

    if (!page.description) {
      addIssue('High', 'Metadata', page.route, 'Missing <meta name="description">', 'Empty description')
    } else {
      if (page.description.length < 70 || page.description.length > 175) {
        addIssue('Low', 'Metadata', page.route, `Description length outside 70-175 chars (${page.description.length})`, page.description.slice(0, 120))
      }
      if (!publicDescriptions.has(page.description)) publicDescriptions.set(page.description, [])
      publicDescriptions.get(page.description).push(page.route)
    }

    if (page.canonicals.length === 0) {
      addIssue('High', 'Canonical', page.route, 'Missing <link rel="canonical">', 'No canonical tag')
    } else if (page.canonicals.length > 1) {
      addIssue('High', 'Canonical', page.route, 'Multiple canonical tags', page.canonicals.join(', '))
    } else {
      const expected = `${SITE_URL}${page.route}`
      if (page.canonicals[0] !== expected) {
        addIssue('High', 'Canonical', page.route, 'Canonical URL mismatch', `actual="${page.canonicals[0]}" expected="${expected}"`)
      }
    }

    // Hreflang reciprocity
    if (!page.alternates.ar || !page.alternates.en || !page.alternates['x-default']) {
      addIssue('Medium', 'International/Hreflang', page.route, 'Incomplete hreflang set (expected ar, en, x-default)', JSON.stringify(page.alternates))
    } else {
      const peerLocale = page.route.startsWith('/ar') ? 'en' : 'ar'
      const peerUrl = page.alternates[peerLocale]
      const peerPath = peerUrl.startsWith(SITE_URL) ? peerUrl.slice(SITE_URL.length) : peerUrl
      const peerPage = byRoute.get(peerPath)
      if (!peerPage) {
        addIssue('High', 'International/Hreflang', page.route, 'Hreflang target route does not exist in static export', peerUrl)
      } else {
        const myLocale = page.route.startsWith('/ar') ? 'ar' : 'en'
        if (peerPage.alternates[myLocale] !== `${SITE_URL}${page.route}`) {
          addIssue('High', 'International/Hreflang', page.route, 'Non-reciprocal hreflang link', `peer ${peerPath} points ${myLocale} -> ${peerPage.alternates[myLocale]}`)
        }
      }
    }

    // H1 & content checks
    if (page.h1Count === 0) {
      addIssue('High', 'Content/Rendering', page.route, 'Missing <h1> in initial HTML (possible JS-only shell)', `wordCount=${page.wordCount}`)
    } else if (page.h1Count > 1) {
      addIssue('Low', 'Content/Structure', page.route, `Multiple <h1> tags (${page.h1Count})`, page.h1s.join(' | '))
    }
    if (page.wordCount < 60) {
      addIssue('Medium', 'JS Rendering/Thin Content', page.route, `Low initial HTML word count (${page.wordCount} words — check SSR/static rendering)`, `htmlBytes=${page.htmlBytes}`)
    }

    // Images alt
    if (page.imgsMissingAlt > 0) {
      addIssue('Medium', 'Accessibility/Images', page.route, `${page.imgsMissingAlt} <img> element(s) missing alt attribute`, `total imgs=${page.imgCount}`)
    }

    // JSON-LD validity
    for (const ld of page.jsonLd) {
      if (!ld.ok) {
        addIssue('Critical', 'StructuredData', page.route, 'Invalid JSON-LD syntax', ld.error)
      } else if (JSON.stringify(ld.data).includes(WRONG_DOMAIN)) {
        addIssue('Critical', 'StructuredData', page.route, 'Wrong domain spelling in JSON-LD', WRONG_DOMAIN)
      }
    }
  }

  // Duplicate title/description across distinct public pages
  for (const [title, routes] of publicTitles.entries()) {
    if (routes.length > 1) {
      addIssue('High', 'Duplicates', routes.join(', '), `Duplicate <title> across ${routes.length} public pages`, title)
    }
  }
  for (const [desc, routes] of publicDescriptions.entries()) {
    if (routes.length > 1) {
      addIssue('Medium', 'Duplicates', routes.join(', '), `Duplicate meta description across ${routes.length} public pages`, desc.slice(0, 120))
    }
  }

  // 2. Sitemap checks
  const sitemapRoutes = new Set()
  if (!sitemap.exists) {
    addIssue('Critical', 'Sitemap', '/sitemap.xml', 'sitemap.xml missing from build output', 'out/sitemap.xml not found')
  } else {
    if (sitemap.xml.includes(WRONG_DOMAIN)) {
      addIssue('Critical', 'Sitemap', '/sitemap.xml', `Wrong domain spelling "${WRONG_DOMAIN}" in sitemap.xml`, WRONG_DOMAIN)
    }
    for (const u of sitemap.urls) {
      if (!u.loc.startsWith(SITE_URL)) {
        addIssue('Critical', 'Sitemap', u.loc, 'Sitemap <loc> does not start with official SITE_URL', u.loc)
        continue
      }
      const r = u.loc.slice(SITE_URL.length) || '/'
      sitemapRoutes.add(r)
      const p = byRoute.get(r)
      if (!p) {
        addIssue('Critical', 'Sitemap', r, 'Sitemap URL missing from exported static files (would 404)', u.loc)
      } else if (p.hasNoindex) {
        addIssue('Critical', 'Sitemap', r, 'Sitemap includes a noindex page', u.loc)
      } else if (isDisallowed(r, robots.disallows)) {
        addIssue('High', 'Sitemap', r, 'Sitemap includes a robots.txt disallowed page', u.loc)
      }
    }
    for (const p of pages) {
      if (p.kind === 'public_indexable' && !sitemapRoutes.has(p.route)) {
        addIssue('High', 'Sitemap', p.route, 'Public indexable page missing from sitemap.xml', p.route)
      }
    }
  }

  // 3. Internal link graph, broken links, crawl depth, orphan pages
  const knownStaticFiles = new Set([
    '/sitemap.xml',
    '/robots.txt',
    '/favicon.ico',
    '/matjari.webmanifest',
  ])
  const incomingLinks = new Map(pages.map((p) => [p.route, new Set()]))
  const brokenLinks = []

  for (const page of pages) {
    if (page.kind !== 'public_indexable') continue
    for (const link of page.internalLinks) {
      const target = link.normalized
      if (target.startsWith('/api/') || target.startsWith('/s/') || knownStaticFiles.has(target)) continue
      if (/^\/(ar|en)\/articles\/[a-z0-9-]+$/.test(target)) continue
      if (byRoute.has(target)) {
        incomingLinks.get(target).add(page.route)
      } else {
        brokenLinks.push({ from: page.route, to: link.raw })
      }
    }
  }
  for (const bl of brokenLinks) {
    addIssue('High', 'BrokenLink', bl.from, `Broken internal link -> ${bl.to}`, `Target does not exist in out/`)
  }

  // BFS crawl depth from /ar and /en
  const depth = new Map([['/ar', 0], ['/en', 0]])
  const queue = ['/ar', '/en']
  while (queue.length > 0) {
    const cur = queue.shift()
    const d = depth.get(cur)
    const p = byRoute.get(cur)
    if (!p) continue
    for (const link of p.internalLinks) {
      const t = link.normalized
      if (byRoute.has(t) && !depth.has(t)) {
        depth.set(t, d + 1)
        queue.push(t)
      }
    }
  }

  const orphanPublicPages = []
  for (const p of pages) {
    if (p.kind !== 'public_indexable') continue
    if (!depth.has(p.route)) {
      orphanPublicPages.push(p.route)
      addIssue('High', 'Orphan/CrawlDepth', p.route, 'Public indexable page is unreachable from /ar or /en (orphan page)', `incomingLinks=${incomingLinks.get(p.route)?.size || 0}`)
    } else if (depth.get(p.route) > 3) {
      addIssue('Low', 'CrawlDepth', p.route, `Deep crawl depth (${depth.get(p.route)} clicks from home)`, `depth=${depth.get(p.route)}`)
    }
  }

  // 4. Headers & redirects check
  if (!hasHeadersFile) {
    addIssue('Medium', 'Security/Headers', 'public/_headers', 'No public/_headers file for Cloudflare Pages security headers and X-Robots-Tag', 'Missing public/_headers')
  }

  // Check redirects for root and potential chains
  const rootRedirect = redirects.find((r) => r.startsWith('/ '))
  if (!rootRedirect || !rootRedirect.includes('301')) {
    addIssue('Medium', 'Redirects', '/', 'Root / redirect is not 301', redirects.join('; '))
  }

  // Check 404 page
  if (!byRoute.has('/404')) {
    addIssue('Medium', 'StatusCodes', '/404', 'Missing static 404.html page', 'out/404.html not found')
  }

  const live = RUN_LIVE ? await runLiveCheck() : null

  const summary = {
    auditedAt: new Date().toISOString(),
    totalHtmlPages: pages.length,
    publicIndexableCount: pages.filter((p) => p.kind === 'public_indexable').length,
    hubSecondaryCount: pages.filter((p) => p.kind === 'hub_secondary').length,
    privateUtilityCount: pages.filter((p) => p.kind === 'private_or_utility').length,
    sitemapUrlCount: sitemap.urls.length,
    maxCrawlDepth: Math.max(0, ...[...depth.values()]),
    orphanPublicCount: orphanPublicPages.length,
    brokenInternalLinkCount: brokenLinks.length,
    issuesBySeverity: {
      Critical: issues.filter((i) => i.severity === 'Critical').length,
      High: issues.filter((i) => i.severity === 'High').length,
      Medium: issues.filter((i) => i.severity === 'Medium').length,
      Low: issues.filter((i) => i.severity === 'Low').length,
    },
  }

  if (JSON_OUT) {
    console.log(JSON.stringify({ summary, issues, pages: pages.map((p) => ({ route: p.route, kind: p.kind, lang: p.lang, dir: p.dir, title: p.title, robots: p.robots, canonical: p.canonicals[0] || null, h1Count: p.h1Count, wordCount: p.wordCount, jsonLdTypes: p.jsonLd.map((x) => x.ok ? x.data['@type'] : 'INVALID'), depth: depth.get(p.route) ?? null })), live }, null, 2))
    return
  }

  console.log('=== DAIDAR SEO TECHNICAL CRAWL AUDIT ===')
  console.log(JSON.stringify(summary, null, 2))
  console.log('\n--- ISSUES ---')
  for (const sev of ['Critical', 'High', 'Medium', 'Low']) {
    const group = issues.filter((i) => i.severity === sev)
    if (!group.length) continue
    console.log(`\n[${sev}] (${group.length})`)
    for (const i of group) {
      console.log(`  - (${i.category}) ${i.route}: ${i.summary} | ${i.evidence}`)
    }
  }
  if (live) {
    console.log('\n--- LIVE CHECK (https://daidarsoluations.com) ---')
    for (const row of live) {
      console.log(' ', JSON.stringify(row))
    }
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
