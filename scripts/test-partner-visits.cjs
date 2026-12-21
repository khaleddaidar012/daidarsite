const assert = require('node:assert/strict')
const fs = require('node:fs')
const { DatabaseSync } = require('node:sqlite')
const ts = require('typescript')
const path = require('node:path')

function load(file, cache = new Map()) {
  file = path.resolve(file)
  if (cache.has(file)) return cache.get(file)
  const module = { exports: {} }
  cache.set(file, module.exports)
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText
  const local = name => name.startsWith('.') ? load(path.resolve(path.dirname(file), name + '.ts'), cache) : require(name)
  new Function('require', 'exports', 'module', code)(local, module.exports, module)
  return module.exports
}

async function fixture() {
  const db = new DatabaseSync(':memory:')
  const cache = new Map()
  const { onRequest } = load('functions/api/partners/[[path]].ts', cache)
  const { ensurePartnersLevelsSchema } = load('functions/lib/partners-levels.ts', cache)
  const { hash } = load('functions/lib/store.ts', cache)
  const DB = {
    prepare(sql) {
      let args = []
      return {
        bind(...values) { args = values; return this },
        async first() { return db.prepare(sql).get(...args) || null },
        async all() { return { results: db.prepare(sql).all(...args) } },
        async run() { return db.prepare(sql).run(...args) },
      }
    },
    async batch(list) { return Promise.all(list.map(statement => statement.run())) }
  }
  await ensurePartnersLevelsSchema(DB)
  db.exec(fs.readFileSync('migrations/0001_admin.sql', 'utf8'))
  db.exec(fs.readFileSync('migrations/0037_partner_referral_visits.sql', 'utf8'))
  db.exec(`
    CREATE TABLE hub_users(id TEXT PRIMARY KEY, email TEXT, name TEXT, active INTEGER);
    CREATE TABLE hub_sessions(token TEXT PRIMARY KEY, user_id TEXT, expires_at INTEGER);
  `)
  for (const key of ['A', 'B', 'C', 'D']) {
    const email = key + '@example.test'
    db.prepare('INSERT INTO hub_users VALUES (?, ?, ?, 1)').run(key, email, 'Partner ' + key)
    db.prepare('INSERT INTO hub_sessions VALUES (?, ?, ?)').run(await hash('test-' + key), key, Date.now() + 86400000)
    db.prepare(`INSERT INTO partners(id,global_user_id,email,full_name,referral_code,status,approval_status)
      VALUES (?,?,?,?,?,?,?)`).run(key, 'hub:' + key, email, 'Partner ' + key, 'DP-' + key.repeat(6),
        key === 'D' ? 'suspended' : 'active', key === 'C' ? 'pending_approval' : 'approved')
  }
  return { db, DB, hash, handle: (request, config = {}) => onRequest({ request, env: { DB, ...config } }) }
}

async function test() {
  const { db, handle } = await fixture()
  const origin = 'https://preview.example'
  const ctx = (session = crypto.randomUUID()) => 'matjari_growth_consent=analytics; matjari_growth_context=' +
    encodeURIComponent(JSON.stringify({ visitor: crypto.randomUUID(), session }))
  const session = crypto.randomUUID()
  const visit = (code, cookie = ctx(session), extra = {}) => handle(new Request(origin + '/api/partners/referral-visit?ref=' + code, {
    method: 'POST', headers: { Origin: origin, Cookie: cookie, ...extra }
  }))
  async function journey(key, site = origin) {
    const response = await handle(new Request(site + '/api/partners/journey?partner_id=A', { headers: { Cookie: 'daidar_hub_session=test-' + key } }))
    assert.equal(response.status, 200)
    return response.json()
  }
  const first = await journey('A')
  assert.equal(first.partner.referral_url, origin + '/ar/hub/stores?view=landing&ref=DP-AAAAAA')
  assert.equal((await visit('DP-AAAAAA', ctx(), { Origin: 'https://foreign.example' })).status, 403)
  for (const code of ['DP-INVALID', 'DP-000000', 'DP-CCCCCC', 'DP-DDDDDD', 'MTR-AAAAAA']) {
    assert.equal((await visit(code)).headers.get('Set-Cookie'), null)
  }
  assert.equal((await visit('DP-AAAAAA', ctx() + '; daidar_hub_session=test-A')).headers.get('Set-Cookie'), null)
  assert.equal((await visit('DP-AAAAAA', ctx(), { 'User-Agent': 'facebookexternalhit/1.1' })).headers.get('Set-Cookie'), null)
  assert.match((await visit('DP-AAAAAA', 'matjari_growth_consent=essential')).headers.get('Set-Cookie'), /daidar_partner_ref=DP-AAAAAA;.*HttpOnly.*Secure/)
  assert.equal(db.prepare('SELECT COUNT(*) n FROM partner_referral_visits').get().n, 0)
  await Promise.all([visit('dp-aaaaaa'), visit('DP-AAAAAA'), visit('DP-AAAAAA')])
  assert.deepEqual((await journey('A')).referral_visits, { total: 1, today: 1 })
  assert.equal((await journey('B')).referral_visits.total, 0)
  assert.equal((await journey('A', 'https://other.example')).referral_visits.total, 0)
  db.exec("UPDATE partner_referral_visits SET day='2000-01-01'")
  await visit('DP-AAAAAA', ctx())
  await visit('DP-BBBBBB', ctx())
  assert.deepEqual((await journey('A')).referral_visits, { total: 2, today: 1 })
  assert.deepEqual((await journey('B')).referral_visits, { total: 1, today: 1 })
  assert.equal(db.prepare('SELECT COUNT(*) n FROM partners').get().n, 4)
  assert.equal(db.prepare('SELECT COUNT(*) n FROM partner_commissions').get().n, 0)
  assert.equal(db.prepare('SELECT SUM(qualified_customers_count) n FROM partners').get().n, 0)
  const edge = { 'CF-Connecting-IP': '192.0.2.5' }
  const limited = await visit('DP-AAAAAA', ctx(session), edge)
  assert.equal(limited.status, 204)
  db.exec("UPDATE login_attempts SET attempts=60 WHERE key LIKE 'partner-visit:%'")
  assert.equal((await visit('DP-AAAAAA', ctx(), edge)).status, 429)
  assert.equal((await journey('A')).referral_visits.total, 2)
  console.log('PASS partner referral visits: validation, consent, self, session deduplication, origin/owner isolation, Cairo day, no commission')
  db.close()
}
module.exports = { fixture, load }
if (require.main === module) test().catch(error => { console.error(error); process.exitCode = 1 })
