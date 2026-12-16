const assert = require('node:assert/strict')
const fs = require('node:fs')

function main() {
  // 1. SEO-069 (Task 157): AEO direct answers & pricing integration
  const aeoSrc = fs.readFileSync('src/data/aeo-answers.ts', 'utf8')
  assert.match(aeoSrc, /200/)
  assert.match(aeoSrc, /350/)
  assert.match(aeoSrc, /550/)
  assert.match(aeoSrc, /14/)
  const pricingPage = fs.readFileSync('src/app/[locale]/pricing/page.tsx', 'utf8')
  assert.match(pricingPage, /AeoAnswerBlock/)

  // 2. SEO-070 (Task 158): robots.txt & public/llms.txt private-route isolation
  const robots = fs.readFileSync('public/robots.txt', 'utf8')
  for (const forbidden of [
    'Disallow: /admin',
    'Disallow: /employee',
    'Disallow: /api/admin/',
    'Disallow: /api/employee/',
    'Disallow: /api/seo-events',
    'Disallow: /share-review-dr9x4k',
    'Disallow: /task_tracker',
    'Disallow: /track',
    'Sitemap: https://daidarsoluations.com/sitemap.xml',
  ]) {
    assert.ok(robots.includes(forbidden), `robots.txt missing required directive: ${forbidden}`)
  }

  const llms = fs.readFileSync('public/llms.txt', 'utf8')
  assert.ok(llms.includes('https://daidarsoluations.com'), 'llms.txt must reference official canonical domain')
  assert.ok(llms.includes('https://daidarsoluations.com/sitemap.xml'), 'llms.txt must reference sitemap.xml')
  for (const privateRoute of ['/admin', '/employee', '/share-review-dr9x4k', '/task_tracker', '/api/admin', '/hub/admin', '/hub/dashboard']) {
    assert.equal(llms.includes(privateRoute), false, `llms.txt must NEVER expose private route ${privateRoute}`)
  }

  // 3. Verify Wave 7 documentation artifacts exist
  for (const docPath of [
    'docs/SEO_069_AEO_CONTENT_CHECKLIST.md',
    'docs/SEO_070_GEO_CRAWLER_GOVERNANCE.md',
    'docs/SEO_071_OFFPAGE_BACKLINKS_PLAN.md',
  ]) {
    assert.ok(fs.existsSync(docPath), `Missing required Wave 7 doc: ${docPath}`)
  }

  console.log('SEO Wave 7 (Tasks 157-159 AEO/GEO/Off-Page) tests PASSED')
}

main()
