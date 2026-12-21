const assert = require('node:assert/strict')
const fs = require('node:fs')
const { DatabaseSync } = require('node:sqlite')
const { fixture, load } = require('./test-partner-visits.cjs')

function database(...files) {
  const sql = new DatabaseSync(':memory:')
  sql.exec('PRAGMA foreign_keys=ON')
  for (const file of files) sql.exec(fs.readFileSync(file, 'utf8'))
  return {
    sql,
    prepare(query) {
      // D1 prepares batch statements on execution, including schema changes.
      const stmt = () => sql.prepare(query)
      let args = []
      return {
        bind(...values) { args = values; return this },
        async first() { return stmt().get(...args) || null },
        async all() { return { results: stmt().all(...args) } },
        run() { return stmt().run(...args) },
      }
    },
    async batch(statements) {
      sql.exec('BEGIN')
      try {
        const results = statements.map(stmt => stmt.run())
        sql.exec('COMMIT')
        return results
      } catch (err) { sql.exec('ROLLBACK'); throw err }
    },
  }
}

async function storeFixture() {
  const hub = await fixture()
  hub.db.exec('ALTER TABLE hub_users ADD COLUMN password_hash TEXT')
  const store = database('matjari/migrations/0001_initial_schema.sql', 'matjari/migrations/0002_auth_sessions.sql')
  const identity = database('ecosystem/migrations/0001_identity.sql')
  const env = { DB: hub.DB, ECOSYSTEM_STORE_DB: store, ECOSYSTEM_DB: identity }
  const login = load('functions/api/hub/[[path]].ts').onRequest
  return { hub, store, identity, env, login }
}

async function test() {
  const { hub, store, identity, env, login } = await storeFixture()
  const auth = load('matjari/lib/auth.ts')
  const origin = 'https://test.example'
  const initial = crypto.randomUUID(), personal = crypto.randomUUID()
  const input = { store_name:'متجر تجريبي', activity_type:'ملابس', whatsapp_number:'+20 100 000 0000', username:'new_merchant', password:initial }
  const request = (path, body, key, from = origin) => new Request(origin + '/api/' + path, {
    method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
    headers: { Origin: from, Cookie: key ? 'daidar_hub_session=test-' + key : '', 'Content-Type':'application/json' },
  })
  const call = (key, body, from) => hub.handle(request('partners/customer-stores',body,key,from), env)
  const signIn = (password, fields = {}) => login({ request: request('hub/login',{ email:input.username, password, ...fields }), env })
  const counts = () => ['stores','users','subscriptions','partner_customer_stores'].map(table =>
    store.sql.prepare('SELECT COUNT(*) n FROM ' + table).get().n)
  assert.equal((await call(null,input)).status,401)
  assert.equal((await call('C',input)).status,403)
  assert.equal((await call('D')).status,403)
  assert.equal((await call('A',input,'https://other.example')).status,403)
  assert.equal((await call('A',{ ...input, partner_id:'B', role:'super_admin', activate_trial:true })).status,400)
  for (const update of [{username:'  '},{username:'a@example.test'}, {whatsapp_number:'wrong'}, {password:'short'}, {store_name:' '}]) {
    assert.equal((await call('A',{...input,...update})).status,422)
  }
  assert.deepEqual((await (await call('A')).json()).stores,[])
  store.sql.exec(fs.readFileSync('matjari/migrations/0020_partner_customer_stores.sql','utf8'))
  store.sql.exec("CREATE TRIGGER fail_link BEFORE INSERT ON partner_customer_stores BEGIN SELECT RAISE(ABORT, 'forced failure'); END")
  assert.equal((await call('A',input)).status,503)
  assert.deepEqual(counts(),[0,0,0,0])
  store.sql.exec('DROP TRIGGER fail_link')
  const attempts = await Promise.all([call('A',input),call('A',input)])
  assert.deepEqual(attempts.map(res => res.status).sort(),[201,409])
  const notices = hub.db.prepare("SELECT * FROM partner_notifications WHERE event_type='customer_store'").all()
  assert.equal(notices.length, 1)
  assert.equal(notices[0].partner_id, 'A')
  assert.ok(notices[0].body_ar.includes(input.store_name))
  assert.ok(!JSON.stringify(notices).includes(initial))
  const created = attempts.find(res => res.ok)
  assert.equal(created.headers.get('Set-Cookie'),null)
  const summary = {name:input.store_name, username:input.username}
  assert.deepEqual(await created.json(), {store:summary})
  assert.equal((await call('B',{ ...input, username:input.username.toUpperCase() })).status,409)
  assert.deepEqual(counts(),[1,1,1,1])
  assert.deepEqual((await (await call('A')).json()).stores,[summary])
  assert.deepEqual((await (await call('B')).json()).stores,[])
  const merchant = store.sql.prepare('SELECT * FROM users').get()
  assert.equal(merchant.role,'merchant')
  assert.ok(!merchant.password.includes(initial))
  assert.equal(await auth.passwordMatches(initial,merchant.password),false)
  const mapping = store.sql.prepare('SELECT * FROM partner_customer_stores').get()
  assert.equal(mapping.partner_id,'A')
  assert.equal(mapping.referral_code,'DP-AAAAAA')
  assert.equal(mapping.user_id,merchant.id)
  assert.equal(mapping.store_id,merchant.store_id)
  const sub = store.sql.prepare('SELECT * FROM subscriptions').get()
  assert.equal(sub.status,'awaiting_activation')
  assert.equal(sub.price,0)
  assert.equal(hub.db.prepare('SELECT COUNT(*) n FROM partner_commissions').get().n,0)
  assert.equal((await signIn('wrong')).status,401)
  const challenge = await signIn(initial)
  assert.deepEqual(await challenge.json(),{requiresStorePassword:true})
  assert.equal(challenge.headers.get('Set-Cookie'),null)
  assert.equal((await signIn(initial,{new_password:initial})).status,422)
  assert.equal((await signIn(initial,{new_password:personal,link_identity:true})).status,409)
  assert.equal(identity.sql.prepare('SELECT COUNT(*) n FROM ec_sessions').get().n,0)
  const results = await Promise.all([signIn(initial,{new_password:personal}),signIn(initial,{new_password:personal})])
  assert.equal(results.filter(r => r.ok).length,1)
  const session = results.find(r => r.ok)
  assert.equal((await session.json()).loginSystem,'store')
  const cookie = session.headers.get('Set-Cookie').split(';')[0]
  const actor = await auth.currentActor(store, new Request(origin, {headers:{Cookie:cookie}}), env)
  assert.equal(actor.id, merchant.id)
  assert.equal(actor.store_id, merchant.store_id)
  assert.equal((await signIn(initial)).status,401)
  assert.equal((await signIn(personal)).status,200)
  assert.equal(identity.sql.prepare('SELECT COUNT(*) n FROM ec_links').get().n,1)
  assert.equal(identity.sql.prepare('SELECT COUNT(*) n FROM ec_roles').get().n,0)
  hub.db.close(); store.sql.close(); identity.sql.close()
  console.log('PASS partner store creation, scoped attribution, atomic rollback, duplicate, first login, password rotation, isolated merchant SSO')
}
module.exports = { storeFixture }
if (require.main === module) test().catch(error => { console.error(error); process.exitCode=1 })
