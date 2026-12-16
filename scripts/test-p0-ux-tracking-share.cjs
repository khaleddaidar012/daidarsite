const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

function loadTs(filePath) {
  const abs = path.resolve(filePath)
  const src = fs.readFileSync(abs, 'utf8')
  const transpiled = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const mod = { exports: {} }
  new Function('require', 'module', 'exports', transpiled)(require, mod, mod.exports)
  return mod.exports
}

function main() {
  const trackUrl = loadTs('shared/project-tracking-url.ts')
  const toolShare = loadTs('shared/tool-share.ts')

  const tokenA = '11111111-1111-4111-8111-11111111111122222222-2222-4222-8222-222222222222'
  const tokenB = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaabbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'

  // 1. REF-83: Canonical client preview routing & anti-hijack
  assert.equal(trackUrl.isValidProjectShareToken(tokenA), true)
  assert.equal(trackUrl.isValidProjectShareToken(''), false)
  assert.equal(trackUrl.isValidProjectShareToken('javascript:alert(1)'), false)
  assert.equal(trackUrl.isValidProjectShareToken('short-token'), false)

  const urlA = trackUrl.buildProjectClientTrackUrl(tokenA, 'https://daidarsoluations.com')
  const urlB = trackUrl.buildProjectClientTrackUrl(tokenB, 'https://daidarsoluations.com')
  assert.equal(urlA, `https://daidarsoluations.com/track?token=${tokenA}`)
  assert.equal(urlB, `https://daidarsoluations.com/track?token=${tokenB}`)
  assert.notEqual(urlA, urlB)

  // Open redirect / invalid origin falls back safely to official origin
  const safeFallback = trackUrl.buildProjectClientTrackUrl(tokenA, 'javascript:evil()')
  assert.equal(safeFallback, `https://daidarsoluations.com/track?token=${tokenA}`)
  assert.equal(trackUrl.buildProjectClientTrackUrl('invalid', 'https://daidarsoluations.com'), null)

  // Employee manifest must be scoped to /employee so installed Employee PWA does NOT hijack /track
  const empManifest = JSON.parse(fs.readFileSync('public/employee.webmanifest', 'utf8'))
  assert.equal(empManifest.scope, '/employee')
  assert.equal(empManifest.start_url, '/employee')

  // ProjectTracker uses shared canonical builder for both Copy and Preview + safe link attributes
  const trackerSrc = fs.readFileSync('src/components/shared/ProjectTracker.tsx', 'utf8')
  assert.match(trackerSrc, /buildProjectClientTrackUrl/)
  assert.match(trackerSrc, /rel="noopener noreferrer"/)
  assert.match(trackerSrc, /referrerPolicy="no-referrer"/)

  // 2. UX-74: Public /track entry without token shows guidance, not invalid-link error
  assert.equal(trackUrl.extractTrackTokenFromInput(`https://daidarsoluations.com/track?token=${tokenA}`), tokenA)
  assert.equal(trackUrl.extractTrackTokenFromInput(tokenB), tokenB)
  assert.equal(trackUrl.extractTrackTokenFromInput('https://evil.example/?token=bad'), null)

  const trackPageSrc = fs.readFileSync('src/app/track/page.tsx', 'utf8')
  assert.ok(
    trackPageSrc.includes('افتح رابط المتابعة الخاص اللي وصلك من دعيدر'),
    'Track page must include the exact UX-74 Arabic guidance message'
  )
  assert.match(trackPageSrc, /if\s*\(!token\)/, 'Track page must short-circuit before calling /api/tracking when token is absent')

  // 3. TOOL-SHARE-01: Canonical bilingual tool sharing URLs without tracking params
  const arUrl = toolShare.buildCanonicalToolShareUrl('ar', 'online-store-cost-calculator')
  const enUrl = toolShare.buildCanonicalToolShareUrl('en', 'online-store-cost-calculator')
  assert.equal(arUrl, 'https://daidarsoluations.com/ar/tools/online-store-cost-calculator')
  assert.equal(enUrl, 'https://daidarsoluations.com/en/tools/online-store-cost-calculator')
  assert.equal(arUrl.includes('?'), false, 'Share URL must have zero tracking query params')

  const waAr = toolShare.buildToolWhatsAppShareUrl('ar', 'حاسبة تكلفة المتجر الإلكتروني', arUrl)
  assert.ok(waAr.startsWith('https://wa.me/?text='))
  assert.ok(decodeURIComponent(waAr).includes('حاسبة تكلفة المتجر الإلكتروني'))
  assert.ok(decodeURIComponent(waAr).includes(arUrl))

  const fbAr = toolShare.buildToolFacebookShareUrl(arUrl)
  assert.equal(fbAr, `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(arUrl)}`)

  const shellSrc = fs.readFileSync('src/components/tools/ToolShell.tsx', 'utf8')
  assert.match(shellSrc, /ToolShareBar/)
  const toolPageSrc = fs.readFileSync('src/app/[locale]/tools/[slug]/page.tsx', 'utf8')
  assert.match(toolPageSrc, /slug=\{tool\.slug\}/)

  console.log('P0 Fixes (UX-74, REF-83, TOOL-SHARE-01) tests PASSED')
}

main()
