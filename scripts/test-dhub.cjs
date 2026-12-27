const { DatabaseSync } = require('node:sqlite')
const fs = require('node:fs'),
  ts = require('typescript'),
  assert = require('node:assert/strict')
require.extensions['.ts'] = (m, f) =>
  m._compile(
    ts.transpileModule(fs.readFileSync(f, 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    f,
  )
const { membership } = require('../functions/lib/dhub')
const { hasActivePaidSubscription } = require('../matjari/lib/store-status')
function db(folder) {
  const d = new DatabaseSync(':memory:')
  for (const f of fs
    .readdirSync(folder)
    .filter((f) => f.endsWith('.sql'))
    .sort())
    d.exec(fs.readFileSync(folder + '/' + f, 'utf8'))
  d.batch = async (a) => a.map((s) => s.run())
  const orig = d.prepare.bind(d)
  d.prepare = (sql) => ({
    bind(...v) {
      const stmt = orig(sql)
      return { run: () => stmt.run(...v), first: () => stmt.get(...v) }
    },
  })
  d.one = (s) => orig(s).get()
  return d
}
async function main() {
  const hub = db('migrations'),
    eco = db('ecosystem/migrations'),
    store = db('matjari/migrations')
  const token = crypto.randomUUID(),
    hash = require('crypto').createHash('sha256').update(token).digest('hex')
  const end = Date.now() + 60000
  eco.exec(
    "INSERT INTO ec_users VALUES('test','qa@example.test','QA',1,1);INSERT INTO ec_links VALUES('store','merchant','test');INSERT INTO ec_families VALUES('family','test',0," +
      end +
      ");INSERT INTO ec_sessions VALUES('" +
      hash +
      "','family'," +
      end +
      ')',
  )
  store.exec(
    "INSERT INTO stores(id,name,activity_type,currency) VALUES('s','QA','general','EGP'); INSERT INTO users(id,username,password,store_id,role) VALUES('merchant','qa','disabled','s','merchant')",
  )
  let calls = 0,
    result = { status: 'PENDING' }
  const env = {
    DB: hub,
    ECOSYSTEM_DB: eco,
    ECOSYSTEM_STORE_DB: store,
    KASHIER_MODE: 'test',
    KASHIER_API_KEY: 'fake',
    KASHIER_SECRET_KEY: 'fake',
    KASHIER_MERCHANT_ID: 'fake',
    KASHIER_FETCH: async (url, options) => {
      if (url.endsWith('paymentMethods'))
        return Response.json({ acceptedPaymentMethods: ['card'] })
      if (options.method === 'POST') {
        calls++
        const data = JSON.parse(options.body)
        assert.equal(data.amount, '450.00')
        assert.equal(data.currency, 'EGP')
        return Response.json({
          id: 'test-session#checkout-fragment',
          sessionUrl: 'https://test.kashier.io/pay',
        })
      }
      assert.ok(url.endsWith('/test-session/payment'))
      return Response.json(result)
    },
  }
  const run = (method = 'GET', session = token) =>
    membership(
      new Request('https://localhost/api/hub/membership', {
        method,
        headers: { Cookie: '__Host-daidar_ecosystem=' + session },
      }),
      env,
    )
  assert.equal((await run('POST', '')).status, 401)
  const invalidHook = new Request(
    'https://localhost/api/hub/membership/webhook',
    { method: 'POST', body: '{}' },
  )
  assert.equal((await membership(invalidHook, env, true)).status, 403)
  env.KASHIER_MODE = 'live'
  assert.equal((await run('POST')).status, 503)
  env.KASHIER_MODE = 'test'
  assert.equal(
    (await (await run('POST')).json()).checkout,
    'https://test.kashier.io/pay',
  )
  assert.equal((await (await run('POST')).json()).pending, true)
  assert.equal(calls, 1)
  result = { status: 'PAID', amount: 1, currency: 'EGP', transactionId: 'tx' }
  assert.equal((await run()).status, 409)
  result.amount = 450
  result.currency = 'USD'
  assert.equal((await run()).status, 409)
  assert.equal(hub.one('select count(*) n from hub_subscriptions').n, 0)
  result.currency = 'EGP'
  delete result.transactionId
  result.orderId = 'order-123'
  for (const r of await Promise.all([run(), run(), run('POST')]))
    assert.equal((await r.json()).active, true)
  assert.equal(calls, 1)
  assert.equal(hub.one('select count(*) n from hub_subscriptions').n, 1)
  assert.equal(hub.one('select count(*) n from hub_orders').n, 1)
  assert.equal(eco.one('select count(*) n from ec_entitlements').n, 3)
  assert.equal(store.one('select count(*) n from subscriptions').n, 1)
  assert.ok(
    hasActivePaidSubscription(1, 1, store.one('select * from subscriptions')),
  )
  const { canAccessHubService } = require('../shared/hub-service-registry')
  const ent = eco.one("SELECT * FROM ec_entitlements WHERE system='d_hub'")
  const ctx = { authenticated: true, hasStore: true, entitlements: [ent] }
  assert.equal(canAccessHubService('d_flow', ctx).is_subscribed, true)
  const { HUB_SERVICE_REGISTRY } = require('../shared/hub-service-registry')
  for (const service of HUB_SERVICE_REGISTRY) {
    const access = canAccessHubService(service.key, { ...ctx, country: 'EG' })
    const ready = service.key !== 'd_partners'
    if(!ready){
      assert.equal(access.visible,false)
      for(const hasStore of [true,false]){
        assert.equal(canAccessHubService(service.key,{...ctx,hasStore,partner:true}).allowed,true)
        assert.equal(canAccessHubService(service.key,{...ctx,hasStore,platformAdmin:true}).visible,false)
      }
    }
    console.log(service.key, access.reason_code)
    assert.equal(access.allowed, ready, service.key)
    if (ready) assert.ok(access.is_subscribed, service.key)
    if (service.requiresStore || service.key === 'd_booking')
      assert.equal(
        canAccessHubService(service.key, { ...ctx, hasStore: false }).allowed,
        false,
      )
  }
  const { subscribedHubKeys,resolveSmartServiceAction }=require('../shared/hub-service-registry')
  const standalone=new Set(subscribedHubKeys({...ctx,hasStore:false}))
  assert.equal(standalone.size,15)
  assert.equal(standalone.has('d_partners'),false)
  for(const svc of HUB_SERVICE_REGISTRY.filter(s=>s.requiresStore || ['d_booking','d_store'].includes(s.key))){
    const action=resolveSmartServiceAction(svc,{authenticated:true,storeCount:0,subscribedKeys:standalone},'ar')
    assert.equal(action.kind,'create_store',svc.key)
  }
  const account = await (await run()).json()
  assert.equal(account.services.length, 15)
  assert.equal(
    account.services.find((x) => x.key === 'd_booking').route,
    '/ar/hub/stores?view=store_owner&tab=booking',
  )
  hub.exec(
    "DELETE FROM dhub_payments; UPDATE hub_subscriptions SET id='grant-test',snapshot=json_set(snapshot,'$.paymentMode','complimentary')",
  )
  eco.exec(
    "UPDATE ec_entitlements SET resource_id='grant-test' WHERE system='d_hub'",
  )
  const grant = await (await run('POST')).json()
  assert.equal(grant.active, true)
  assert.equal(grant.services.length, 15)
  assert.equal(calls, 1)
  hub.exec("UPDATE hub_subscriptions SET status='suspended'")
  assert.equal((await (await run()).json()).active, false)
  ent.expires_at = Date.now() - 100
  assert.equal(canAccessHubService('d_flow', ctx).is_subscribed, false)
  console.log(
    'PASS account, checkout, replay, amount, currency, Flow, store and Hub',
  )
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
