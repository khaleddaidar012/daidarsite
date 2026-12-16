#!/usr/bin/env node
/**
 * DAIDAR SEO-072 (Task 160) — Unified Automated Pre-Release SEO Quality Gate
 *
 * Severity Policy:
 * - BLOCKING gates MUST pass before release (private route protection, canonical/URL map,
 *   D1 schema/RBAC/secrets, authoritative EGP pricing, anti-duplication, conversion privacy,
 *   SEO Center APIs, AEO/GEO guardrails, and zero orphan sitemap pages when `out/` exists).
 * - ADVISORY checks report warnings without randomly blocking unrelated deployments.
 */

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'

const BLOCKING_GATES = [
  { id: 'SEO-KPI', label: 'Baseline & KPI Measurement Rules', cmd: ['node', 'scripts/test-seo-kpi.cjs'] },
  { id: 'SEO-KW', label: 'Egypt 1,000+ Keyword Bank Integrity', cmd: ['node', 'scripts/test-seo-keyword-map.cjs'] },
  { id: 'SEO-URL', label: 'Canonical URL Map & Zero Collisions', cmd: ['node', 'scripts/audit-seo-url-map.mjs'] },
  { id: 'SEO-DB', label: 'SEO Foundation D1, RBAC, Revisions & Secret Guard', cmd: ['node', 'scripts/test-seo-foundation.cjs'] },
  { id: 'SEO-PRICE', label: 'Authoritative EGP Pricing Facts', cmd: ['node', 'scripts/test-seo-pricing.cjs'] },
  { id: 'SEO-IND', label: '7 Egypt Industries Originality (Jaccard < 0.30)', cmd: ['node', 'scripts/test-seo-industries.cjs'] },
  { id: 'SEO-LOCAL', label: 'Brand Entity NAP & /local/damietta', cmd: ['node', 'scripts/test-seo-brand-local.cjs'] },
  { id: 'SEO-W5', label: 'Intent CTAs, First-Party Events, Privacy & Connectors', cmd: ['node', 'scripts/test-seo-wave5.cjs'] },
  { id: 'SEO-W6', label: 'DAIDAR SEO Center APIs & /admin Integration', cmd: ['node', 'scripts/test-seo-wave6.cjs'] },
  { id: 'SEO-W7', label: 'AEO Direct Answers, GEO /llms.txt & robots.txt Guards', cmd: ['node', 'scripts/test-seo-wave7.cjs'] },
]

if (fs.existsSync('out/sitemap.xml')) {
  BLOCKING_GATES.push({
    id: 'SEO-LINKS',
    label: 'Built HTML Internal Links, Zero Orphans & Zero Private Leaks',
    cmd: ['node', 'scripts/audit-internal-links.mjs'],
  })
}

console.log('=== DAIDAR AUTOMATED SEO QUALITY GATE (SEO-072) ===')
const results = []
let failed = 0

for (const gate of BLOCKING_GATES) {
  const start = Date.now()
  const run = spawnSync(gate.cmd[0], gate.cmd.slice(1), { encoding: 'utf8' })
  const ms = Date.now() - start
  const ok = run.status === 0
  results.push({ id: gate.id, label: gate.label, ok, ms })
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${gate.id.padEnd(10)} (${ms}ms) — ${gate.label}`)
  if (!ok) {
    failed++
    if (run.stdout) console.error(run.stdout.trim())
    if (run.stderr) console.error(run.stderr.trim())
  }
}

console.log(`\nSummary: ${results.length - failed}/${results.length} blocking gates passed.`)
if (!fs.existsSync('out/sitemap.xml')) {
  console.log('Advisory: out/sitemap.xml not present — run `npx next build` before release to also run SEO-LINKS on exported HTML.')
}

if (failed > 0) {
  process.exit(1)
}
console.log('PASSED: All blocking pre-release SEO quality gates succeeded.')
