const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const { DatabaseSync } = require('node:sqlite')
function load(file) {
  const resolved = path.resolve(file), module = { exports: {} }
  const code = ts.transpileModule(fs.readFileSync(resolved, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText
  new Function('require', 'module', 'exports', code)(name => name.startsWith('.') ? load(path.resolve(path.dirname(resolved), name) + '.ts') : require(name), module, module.exports)
  return module.exports
}
const shared = load('shared/funnel-analytics.ts')
const { storeFunnelAnalytics } = load('matjari/lib/funnel-analytics.ts')
const now = Date.parse('2026-12-13T12:00:00Z')
const db = new DatabaseSync(':memory:')
db.exec(fs.readFileSync('matjari/migrations/0014_orders_idempotency_and_analytics.sql', 'utf8'))
const DB = { prepare(sql) { let values = []; return { bind(...args) { values = args; return this }, async all() { return { results: db.prepare(sql).all(...values) } }, async first() { return db.prepare(sql).get(...values) || null } } } }
let seq = 0, passed = 0
function add(event, ageHours, extra = {}) {
  const record = { id: `synthetic-${++seq}`, event_name: event, source: 'client', created_at: new Date(now - ageHours * 3_600_000).toISOString(), ...extra }
  db.prepare(`INSERT INTO conversion_events (${Object.keys(record).join(',')}) VALUES (${Object.keys(record).map(() => '?').join(',')})`).run(...Object.values(record))
}
function reset() { db.exec('DELETE FROM conversion_events') }
const query = (range = '1d', include = false, clock = now) => storeFunnelAnalytics(DB, new URL(`https://synthetic.test/funnel?range=${encodeURIComponent(range)}&include_test=${include ? 1 : 0}`), clock)
async function check(name, fn) { reset(); await fn(); console.log(`PASS ${name}`); passed++ }
async function run() {
  await check('24/48/72 hour ranges and unsupported range fallback', async () => {
    for (const [range, hours] of [['1d', 24], ['2d', 48], ['3d', 72]]) { const data = await query(range); assert.equal(data.window.rolling_hours, hours); assert.equal(Date.parse(data.window.to) - Date.parse(data.window.from), hours * 3_600_000) }
    assert.equal((await query("1d' OR 1=1 --")).range, '30d')
  })
  await check('inclusive cutoff, ISO/SQLite dates, excluded future events', async () => {
    add('campaign_visit', 24); add('campaign_visit', 24 + 1 / 3600); add('campaign_visit', 1, { created_at: '2026-12-13 11:00:00' }); add('campaign_visit', -1)
    assert.equal((await query('1d')).totals.events, 2); assert.equal((await query('2d')).totals.events, 3)
  })
  await check('1/2/3 day totals actually differ, all-history retains older events', async () => {
    for (const age of [2, 26, 50, 100, 2500]) add('campaign_visit', age)
    assert.equal((await query('1d')).totals.events, 1); assert.equal((await query('2d')).totals.events, 2); assert.equal((await query('3d')).totals.events, 3)
    const data = await query('all'); assert.equal(data.totals.events, 5); assert.equal(data.timeline.reduce((n, x) => n + x.events, 0), 4)
  })
  await check('test toggle never includes staff/demo; exclusion counts remain visible', async () => {
    add('campaign_visit', 1); add('campaign_visit', 1, { is_test: 1 }); add('campaign_visit', 1, { is_internal: 1 }); add('campaign_visit', 1, { is_demo: 1 })
    assert.equal((await query()).totals.events, 1)
    const data = await query('1d', true); assert.equal(data.totals.events, 2); assert.deepEqual(data.excluded, { internal: 1, demo: 1, test: 1 })
  })
  await check('zero previous step is not silently skipped', async () => {
    add('campaign_visit', 1); add('store_created', 1, { source: 'server' })
    const stage = (await query()).stages.find(s => s.event === 'store_created'); assert.equal(stage.denominator, 0); assert.equal(stage.conversion_pct, null); assert.equal(stage.comparison_warning, undefined)
  })
  await check('ratios above 100% are identified, not silently capped', async () => {
    add('campaign_visit', 1); add('start_clicked', 1); add('start_clicked', 1)
    const stage = (await query()).stages.find(s => s.event === 'start_clicked'); assert.equal(stage.conversion_pct, null); assert.equal(stage.dropoff_pct, null); assert.equal(stage.comparison_warning, undefined)
  })
  await check('hourly zero buckets and independent daily Cairo/DST aggregation', async () => {
    const empty = await query(); assert.equal(empty.timeline.length, 25); assert.ok(empty.timeline.every(p => p.events === 0))
    add('campaign_visit', 1, { created_at: '2026-07-01T21:15:00Z' })
    const july = await query('7d', false, Date.parse('2026-07-02T12:00:00Z'))
    assert.equal(july.timeline.find(p => p.at === '2026-07-02').events, 1); assert.equal(july.timeline.find(p => p.at === '2026-07-01').events, 0)
  })
  await check('previous rolling window has no duplicated boundary event', async () => {
    add('campaign_visit', 24); add('campaign_visit', 25); add('campaign_visit', 48); add('campaign_visit', 49)
    const data = await query(); assert.equal(data.totals.events, 1); assert.equal(data.totals.previous_events, 2)
  })
  await check('direct/campaign counts and recent event privacy', async () => {
    add('store_created', 1, { source: 'server', actor_id: 'secret-person-id', meta_json: '{"email":"private@example.test"}', utm_source: 'synthetic_social', utm_campaign: 'synthetic_launch', utm_medium: 'social' })
    add('paid_activated', 2, { source: 'server' }); add('campaign_visit', 3)
    const data = await query(); assert.equal(data.utm_campaigns.length, 2); assert.equal(data.utm_campaigns.find(r => r.utm_source === 'direct').events, 2)
    assert.equal(data.totals.paid_activated, 1); assert.equal(data.totals.server_events, 2)
    assert.deepEqual(Object.keys(data.recent_events[0]).sort(), ['created_at', 'event_name', 'source']); assert.doesNotMatch(JSON.stringify(data), /private@example|secret-person/)
  })
  await check('UTC timestamps, milliseconds and seconds use the same instant', async () => {
    for (const input of ['2026-12-13 12:00:00', '2026-12-13T12:00:00Z', now, String(now), now / 1000]) assert.equal(shared.analyticsTimestampMs(input), now)
  })
  if (process.argv.includes('--fixtures')) {
    reset()
    // Entirely synthetic presentation data. No production database is read.
    const eventNames = load('shared/conversion-events.ts').FUNNEL_STAGE_ORDER
    for (let day = 0; day < 20; day++) for (let step = 0; step < eventNames.length; step++) for (let repeat = 0; repeat < Math.max(0, 12 - step + (day % 4)); repeat++) {
      add(eventNames[step].event, day * 24 + (step % 12) + repeat / 6, { source: eventNames[step].authoritative, ...(day % 3 === 0 ? { utm_source: 'synthetic_social', utm_medium: 'social', utm_campaign: 'synthetic_review' } : {}) })
    }
    add('campaign_visit', 2, { is_internal: 1 }); add('campaign_visit', 3, { is_demo: 1 }); add('campaign_visit', 4, { is_test: 1 })
    const fixtures = {}; for (const range of shared.FUNNEL_RANGES) fixtures[range] = { normal: await query(range), tests: await query(range, true) }
    fs.mkdirSync('.wrangler/funnel-review', { recursive: true }); fs.writeFileSync('.wrangler/funnel-review/fixtures.json', JSON.stringify(fixtures))
  }
  console.log(`${passed} analytics checks passed (synthetic in-memory SQLite only).`)
}
run().catch(error => { console.error(error); process.exitCode = 1 }).finally(() => db.close())
