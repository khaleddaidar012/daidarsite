const path = require('node:path')
const fs = require('node:fs')
const crypto = require('node:crypto')
const { spawnSync } = require('node:child_process')

const root = path.resolve(__dirname, '..')
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'

function run(command, args, env = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    env: { ...process.env, ...env },
    stdio: 'inherit',
    shell: process.platform === 'win32' && /\.cmd$/i.test(command),
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status || 1)
}

run(npm, ['--prefix', 'matjari', 'ci', '--no-audit', '--no-fund'])
run(npm, ['--prefix', 'matjari', 'run', 'build'], {
  MATJARI_MOUNTED_IN_HUB: '1',
  VITE_MATJARI_HUB_INTEGRATED: '1',
})
const matjariOutput = path.join(root, 'public', 'matjari')
const matjariHtml = fs.readFileSync(path.join(matjariOutput, 'index.html'), 'utf8')
const matjariEntry = matjariHtml.match(/src="\/matjari\/(assets\/matjari-[\w-]+\.js)"/)?.[1]
if (!matjariEntry) throw new Error('Matjari entry bundle was not found in its build output')
const assetHash = crypto.createHash('sha256')
  .update(fs.readFileSync(path.join(matjariOutput, matjariEntry)))
  .update(fs.readFileSync(path.join(root, 'public', 'matjari', 'assets', 'matjari.css')))
  .digest('hex')
  .slice(0, 16)
run(process.execPath, [path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'build'], {
  MATJARI_ASSET_VERSION: assetHash,
  MATJARI_ENTRY_ASSET: matjariEntry,
})

// Ensure exported English pages ship with <html lang="en" dir="ltr"> in initial HTML (SEO-012).
function patchEnglishHtmlAttributes(dir) {
  let count = 0
  const enRootFile = path.join(dir, 'en.html')
  const walk = (target) => {
    if (!fs.existsSync(target)) return
    const stat = fs.statSync(target)
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(target)) walk(path.join(target, entry))
      return
    }
    if (!target.endsWith('.html')) return
    const html = fs.readFileSync(target, 'utf8')
    const updated = html.replace(/<html\s+lang="ar"\s+dir="rtl"/i, '<html lang="en" dir="ltr"')
    if (updated !== html) {
      fs.writeFileSync(target, updated, 'utf8')
      count++
    }
  }
  walk(enRootFile)
  walk(path.join(dir, 'en'))
  return count
}

// The Pages project is configured to publish Vercel's static-output path.
// Next's `output: 'export'` writes the same static site to `out`, so mirror it
// to the configured Pages path after confirming the export completed.
const nextExport = path.join(root, 'out')
const pagesStaticOutput = path.join(root, '.vercel', 'output', 'static')
if (!fs.existsSync(path.join(nextExport, 'index.html'))) {
  throw new Error(`Next.js static export was not found at ${nextExport}`)
}
const patchedEn = patchEnglishHtmlAttributes(nextExport)
console.log(`Patched initial <html lang="en" dir="ltr"> on ${patchedEn} English HTML pages`)
fs.mkdirSync(pagesStaticOutput, { recursive: true })
fs.cpSync(nextExport, pagesStaticOutput, { recursive: true, force: true })
if (!fs.existsSync(path.join(pagesStaticOutput, 'index.html'))) {
  throw new Error(`Cloudflare Pages static output was not created at ${pagesStaticOutput}`)
}
console.log(`Prepared Cloudflare Pages static output: ${path.relative(root, pagesStaticOutput)}`)
