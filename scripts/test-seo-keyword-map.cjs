const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')

function loadTs(filePath) {
  const src = fs.readFileSync(filePath, 'utf8')
  const transpiled = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const mod = { exports: {} }
  new Function('require', 'module', 'exports', transpiled)(require, mod, mod.exports)
  return mod.exports
}

function parseCsvLine(line) {
  const cells = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cur += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      cells.push(cur)
      cur = ''
    } else {
      cur += ch
    }
  }
  cells.push(cur)
  return cells
}

const kpi = loadTs('shared/seo-kpi-contract.ts')
const raw = fs.readFileSync('docs/SEO_KEYWORD_MAP.csv', 'utf8')
assert.ok(raw.startsWith('\uFEFF'), 'CSV should include UTF-8 BOM for Arabic Excel compatibility')

const lines = raw.slice(1).trim().split(/\r?\n/)
const headers = parseCsvLine(lines[0])
assert.equal(headers.length, 20)

const rows = lines.slice(1).map((line) => {
  const vals = parseCsvLine(line)
  assert.equal(vals.length, headers.length, `Malformed CSV column count: ${line}`)
  const obj = {}
  headers.forEach((h, i) => {
    obj[h] = vals[i]
  })
  return obj
})

// 1. Scale & uniqueness
assert.ok(rows.length >= 1000, `Expected >= 1000 keywords, got ${rows.length}`)
const keys = new Set()
const ids = new Set()
for (const r of rows) {
  assert.ok(!ids.has(r.keyword_id), `Duplicate keyword_id: ${r.keyword_id}`)
  ids.add(r.keyword_id)
  assert.ok(!keys.has(r.normalized_key), `Duplicate normalized_key: ${r.normalized_key}`)
  keys.add(r.normalized_key)
  // No formula injection
  for (const [col, val] of Object.entries(r)) {
    assert.ok(!/^[=+\-@]/.test(val), `Formula-like value in ${col}: ${val}`)
  }
  // Honest search volume & difficulty (no fabricated numbers or fake zeros)
  assert.equal(r.search_volume, 'NOT_CONNECTED_REQUIRES_ACCESS')
  assert.equal(r.keyword_difficulty, 'NOT_CONNECTED_REQUIRES_ACCESS')
  assert.equal(r.market, 'EG')
  // Brand classification matches shared/seo-kpi-contract.ts
  assert.equal(r.brand_type, kpi.classifySearchQuery(r.keyword), `Brand mismatch for: ${r.keyword}`)
  // Locale & register consistency
  if (r.locale === 'en') {
    assert.equal(r.register, 'english', `EN keyword should have english register: ${r.keyword}`)
  }
  // Valid URL shape
  assert.ok(
    r.target_url.startsWith('/ar') || r.target_url.startsWith('/en') || r.target_url.startsWith('PLANNED:/ar') || r.target_url.startsWith('PLANNED:/en'),
    `Invalid target_url: ${r.target_url}`
  )
}

// 2. Dimensional coverage
const locales = new Set(rows.map((r) => r.locale))
assert.deepEqual([...locales].sort(), ['ar', 'en'])

const intents = new Set(rows.map((r) => r.search_intent))
for (const reqIntent of ['informational', 'commercial', 'transactional', 'navigational', 'local']) {
  assert.ok(intents.has(reqIntent), `Missing intent: ${reqIntent}`)
}

const funnels = new Set(rows.map((r) => r.funnel_stage))
for (const stage of ['Awareness', 'Problem Discovery', 'Solution Discovery', 'Comparison', 'Purchase', 'Retention']) {
  assert.ok(funnels.has(stage), `Missing funnel stage: ${stage}`)
}

const roles = new Set(rows.map((r) => r.keyword_role))
for (const role of ['primary', 'secondary', 'long_tail', 'semantic']) {
  assert.ok(roles.has(role), `Missing keyword_role: ${role}`)
}

// 3. Key §5 seed phrases present
const allKeywords = new Set(rows.map((r) => r.keyword))
for (const seed of [
  'عاوز أعمل موقع',
  'عاوز برنامج للمحل',
  'اعمل متجر اون لاين ازاي',
  'إنشاء متجر إلكتروني',
  'شركة تصميم مواقع في مصر',
  'تطوير أنظمة ERP مخصصة',
  'Custom Enterprise ERP Software Development Company in Egypt',
  'حاسبة هامش الربح',
  'شركة برمجة في دمياط',
]) {
  assert.ok(allKeywords.has(seed), `Missing required §5 seed phrase: ${seed}`)
}

console.log(`Passed: SEO-005 validated ${rows.length} unique Egypt keywords across ${new Set(rows.map((r) => r.cluster_id)).size} clusters (0 duplicates, 0 fabricated volumes, 100% KPI contract parity).`)
