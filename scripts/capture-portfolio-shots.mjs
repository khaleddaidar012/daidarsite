#!/usr/bin/env node
/**
 * Captures verified real screenshots of known live project websites and extracts
 * the real images already uploaded in production D1 (`https://daidarsoluations.com/api/projects`).
 * Uses D:\ temp user-data-dir so C:\ disk space is never touched.
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const ROOT = process.cwd()
const OUT_PUBLIC = path.join(ROOT, 'public', 'portfolio')
const OUT_PREVIEW = path.join(ROOT, 'design-preview', 'assets', 'portfolio')
const CHROME_PROFILE = path.join(ROOT, '.wrangler', 'chrome-shots-profile')
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

fs.mkdirSync(OUT_PUBLIC, { recursive: true })
fs.mkdirSync(OUT_PREVIEW, { recursive: true })
fs.mkdirSync(CHROME_PROFILE, { recursive: true })

const report = []

function mirrorToPreview(filename) {
  fs.copyFileSync(path.join(OUT_PUBLIC, filename), path.join(OUT_PREVIEW, filename))
}

function captureChrome(url, filename, width, height, mobile = false) {
  const outPath = path.join(OUT_PUBLIC, filename)
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    `--user-data-dir=${CHROME_PROFILE}`,
    `--window-size=${width},${height}`,
    '--virtual-time-budget=8000',
    `--screenshot=${outPath}`,
  ]
  if (mobile) {
    args.push('--user-agent=Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36')
  }
  args.push(url)
  const res = spawnSync(CHROME, args, { timeout: 30000, stdio: 'pipe' })
  const exists = fs.existsSync(outPath)
  const size = exists ? fs.statSync(outPath).size : 0
  if (exists && size > 15000) {
    mirrorToPreview(filename)
    report.push({ filename, url, ok: true, size, width, height })
  } else {
    if (exists && size <= 15000) fs.unlinkSync(outPath)
    report.push({ filename, url, ok: false, size, status: res.status })
  }
}

async function main() {
  // 1. Extract real uploaded images from live production /api/projects
  try {
    const res = await fetch('https://daidarsoluations.com/api/projects')
    const data = await res.json()
    for (const p of data.projects || []) {
      if (!p.image || typeof p.image !== 'string' || !p.image.startsWith('data:image/')) continue
      const match = p.image.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/)
      if (!match) continue
      const ext = match[1] === 'jpeg' ? 'jpg' : match[1]
      const buf = Buffer.from(match[2], 'base64')
      let fname = null
      if ((p.link || '').includes('alsahatravel')) fname = `alsaha-uploaded.${ext}`
      else if ((p.link || '').includes('itqanquranacademy')) fname = `etqan-uploaded.${ext}`
      if (fname && buf.length > 5000) {
        fs.writeFileSync(path.join(OUT_PUBLIC, fname), buf)
        mirrorToPreview(fname)
        report.push({ filename: fname, source: 'live_api_projects', ok: true, size: buf.length })
      }
    }
  } catch (err) {
    report.push({ source: 'live_api_projects', ok: false, error: err.message })
  }

  // 2. Capture real screenshots of known live public sites (Desktop + Mobile)
  const targets = [
    ['https://www.alsahatravel.com/ar', 'alsaha-web-desktop.png', 1366, 850, false],
    ['https://www.alsahatravel.com/ar', 'alsaha-web-mobile.png', 412, 860, true],
    ['https://itqanquranacademy.com/', 'etqan-web-desktop.png', 1366, 850, false],
    ['https://itqanquranacademy.com/', 'etqan-web-mobile.png', 412, 860, true],
    ['https://nilelinklogistics.com/', 'nilelink-web-desktop.png', 1366, 850, false],
    ['https://nilelinklogistics.com/', 'nilelink-web-mobile.png', 412, 860, true],
    ['https://daidarsoluations.com/ar/hub/stores?view=landing', 'matjari-desktop.png', 1366, 850, false],
    ['https://daidarsoluations.com/ar/hub', 'daidar-hub-desktop.png', 1366, 850, false],
  ]

  for (const [url, filename, w, h, mobile] of targets) {
    captureChrome(url, filename, w, h, mobile)
  }

  fs.rmSync(CHROME_PROFILE, { recursive: true, force: true })
  console.log(JSON.stringify(report, null, 2))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
