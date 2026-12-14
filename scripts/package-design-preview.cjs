// Package the standalone visual concept, never the app's Functions or browser profile.
const fs = require('node:fs')
const path = require('node:path')
const source = path.resolve(__dirname, '../design-preview')
const target = path.resolve(__dirname, '../.wrangler/daidar-new-style-dist')
fs.mkdirSync(target, { recursive: true })
for (const name of ['index.html', 'app.js', 'styles.css']) fs.copyFileSync(path.join(source, name), path.join(target, name))

function copyDirRecursive(srcDir, dstDir, filterFn) {
  fs.mkdirSync(dstDir, { recursive: true })
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, entry.name)
    const d = path.join(dstDir, entry.name)
    if (entry.isDirectory()) {
      copyDirRecursive(s, d, filterFn)
    } else if (entry.isFile()) {
      if (filterFn && !filterFn(entry.name)) continue
      fs.copyFileSync(s, d)
    }
  }
}

copyDirRecursive(path.join(source, 'assets'), path.join(target, 'assets'))
copyDirRecursive(
  path.join(source, 'review'),
  path.join(target, 'review'),
  (name) => name === 'index.html' || name.endsWith('.png')
)

fs.writeFileSync(path.join(target, 'robots.txt'), 'User-agent: *\nDisallow: /\n')
fs.writeFileSync(path.join(target, '_headers'), `/*
  X-Robots-Tag: noindex, nofollow
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'
`)
for (const entry of fs.readdirSync(target)) if (!['assets', 'review', 'index.html', 'app.js', 'styles.css', 'robots.txt', '_headers'].includes(entry)) throw Error(`Unexpected artifact: ${entry}`)
console.log(`Static-only design artifact: ${target}`)
console.log('Run Pages deploy FROM this artifact directory so unrelated repository Functions are not auto-discovered.')
