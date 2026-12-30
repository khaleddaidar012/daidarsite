// Render the real login form in isolation. Run with Playwright, Chrome and esbuild installed.
const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const { build } = require(process.env.ESBUILD_PATH || 'esbuild')
const origin = 'https://hub.test'

async function test() {
  const bundle = await build({
    stdin: { loader: 'tsx', resolveDir: process.cwd(), contents: `
      import { createRoot } from 'react-dom/client'
      import { HubSignIn } from './src/components/ecosystem/HubSignIn'
      createRoot(document.getElementById('root')).render(<HubSignIn lang={location.pathname.split('/')[1]}/>)
    ` },
    bundle: true, minify: true, write: false, jsx: 'automatic',
    plugins: [{ name: 'test-session', setup(builder) {
      builder.onResolve({ filter: /HubAuthProvider$/ }, () => ({ path: 'auth', namespace: 'stub' }))
      builder.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
        contents: 'export const useHubAuth = () => ({google:true,config:true}); export function clearHubAuthCache(){}'
      }))
    } }]
  })
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(20000)
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin !== origin) return route.abort()
      if (/^\/(ar|en)\/hub\/login$/.test(url.pathname)) return route.fulfill({
        contentType: 'text/html', body: '<div id="root"></div><script src="/form.js"></script>'
      })
      if (url.pathname === '/form.js') return route.fulfill({ contentType: 'text/javascript', body: Buffer.from(bundle.outputFiles[0].contents) })
      if (url.pathname === '/api/hub/login') return route.fulfill({ json: { success: true, loginSystem: 'store' } })
      return route.fulfill({ contentType: 'text/html', body: 'Destination' })
    })
    for (const [lang, target, expected] of [
      ['ar', '', '/ar/hub'],
      ['en', '', '/en/hub'],
      ['ar', '/ar/hub/stores?view=store_owner', '/ar/hub/stores?view=store_owner'],
      ['en', '/ar/hub/my-services', '/en/hub/my-services'],
      ['ar', 'https://outside.test', '/ar/hub'],
      ['en', '//outside.test', '/en/hub'],
      ['ar', '', '/api/ecosystem/continue'],
    ]) {
      const resume = expected === '/api/ecosystem/continue'
      const query = resume ? '?ecosystem_resume=1' : target ? '?return_to=' + encodeURIComponent(target) : ''
      await page.goto(origin + '/' + lang + '/hub/login' + query)
      const google = new URL(await page.locator('a[href*="/google?"]').getAttribute('href'), origin)
      assert.equal(google.searchParams.get(resume ? 'resume' : 'return_to'), resume ? '1' : expected)
      await page.fill('[name=email]', 'merchant')
      await page.fill('[name=password]', 'test-only')
      const next = page.waitForRequest(r => r.isNavigationRequest())
      await page.click('button[type=submit]')
      assert.equal((await next).url(), origin + expected)
      console.log('PASS', lang, query || 'ordinary sign-in', expected)
    }
  } finally {
    await browser.close()
  }
}
test().catch(error => { console.error(error); process.exitCode = 1 })
