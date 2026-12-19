import { NextResponse } from 'next/server'
import { getPublishedProjects } from '@/data/projects'
import { CONTENT_HUB_CLUSTERS } from '@/data/content-hub'
import { COMPETITOR_COMPARISONS } from '@/data/comparisons'
import { STATIC_SEO_ARTICLES } from '@/data/static-articles'
import { INDUSTRY_SOLUTIONS } from '@/data/industries'
import { PRODUCT_PAGES } from '@/data/products'
import { SERVICE_PAGES } from '@/data/services'
import { LISTED_FREE_TOOLS } from '@/data/tools'
import { SITE_URL } from '@/lib/seo'

export const dynamic = 'force-static'

type SitemapEntry = {
  subPath: string
  changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly'
  priority: string
}

const STATIC_ENTRIES: SitemapEntry[] = [
  { subPath: '', changefreq: 'weekly', priority: '1.0' },
  { subPath: '/hub/stores', changefreq: 'weekly', priority: '0.9' },
  { subPath: '/hub', changefreq: 'weekly', priority: '0.8' },
  { subPath: '/products', changefreq: 'weekly', priority: '0.9' },
  { subPath: '/pricing', changefreq: 'weekly', priority: '0.9' },
  { subPath: '/compare/ecommerce-platforms-egypt', changefreq: 'monthly', priority: '0.85' },
  { subPath: '/industries', changefreq: 'monthly', priority: '0.85' },
  { subPath: '/local/damietta', changefreq: 'monthly', priority: '0.85' },
  { subPath: '/services', changefreq: 'weekly', priority: '0.9' },
  { subPath: '/portfolio', changefreq: 'monthly', priority: '0.8' },
  { subPath: '/articles', changefreq: 'weekly', priority: '0.8' },
  { subPath: '/tools', changefreq: 'weekly', priority: '0.9' },
  { subPath: '/request', changefreq: 'monthly', priority: '0.7' },
]

function renderEntry(entry: SitemapEntry, lastmod: string): string {
  const arUrl = `${SITE_URL}/ar${entry.subPath}`
  const enUrl = `${SITE_URL}/en${entry.subPath}`
  const links = `
    <xhtml:link rel="alternate" hreflang="ar" href="${arUrl}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${enUrl}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${arUrl}"/>`

  return `  <url>
    <loc>${arUrl}</loc>${links}
    <lastmod>${lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>
  <url>
    <loc>${enUrl}</loc>${links}
    <lastmod>${lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
}

export async function GET() {
  const lastmod = new Date().toISOString().split('T')[0]
  const projectEntries: SitemapEntry[] = getPublishedProjects().map((project) => ({
    subPath: `/portfolio/${project.slug}`,
    changefreq: 'monthly',
    priority: '0.7',
  }))

  const serviceEntries: SitemapEntry[] = SERVICE_PAGES.map((service) => ({
    subPath: `/services/${service.slug}`,
    changefreq: 'monthly',
    priority: '0.9',
  }))

  const toolEntries: SitemapEntry[] = LISTED_FREE_TOOLS.map((tool) => ({
    subPath: `/tools/${tool.slug}`,
    changefreq: 'monthly',
    priority: '0.8',
  }))

  const productEntries: SitemapEntry[] = PRODUCT_PAGES.map((product) => ({
    subPath: `/products/${product.slug}`,
    changefreq: 'monthly',
    priority: '0.85',
  }))

  const industryEntries: SitemapEntry[] = INDUSTRY_SOLUTIONS.map((ind) => ({
    subPath: `/industries/${ind.slug}`,
    changefreq: 'monthly',
    priority: '0.85',
  }))

  const clusterEntries: SitemapEntry[] = CONTENT_HUB_CLUSTERS.map((cluster) => ({
    subPath: `/articles/${cluster.slug}`,
    changefreq: 'monthly',
    priority: '0.8',
  }))

  const staticArticleEntries: SitemapEntry[] = STATIC_SEO_ARTICLES.map((article) => ({
    subPath: `/articles/guide/${article.slug}`,
    changefreq: 'monthly',
    priority: '0.85',
  }))

  const comparisonEntries: SitemapEntry[] = COMPETITOR_COMPARISONS.map((comp) => ({
    subPath: `/compare/${comp.slug}`,
    changefreq: 'monthly',
    priority: '0.85',
  }))

  const urls = [...STATIC_ENTRIES, ...comparisonEntries, ...productEntries, ...industryEntries, ...clusterEntries, ...staticArticleEntries, ...serviceEntries, ...toolEntries, ...projectEntries]
    .map((entry) => renderEntry(entry, lastmod))
    .join('\n')

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>`

  return new NextResponse(sitemap, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  })
}
