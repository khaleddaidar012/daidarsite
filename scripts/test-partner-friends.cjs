const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { fixture } = require('./test-partner-visits.cjs')

async function test() {
  const { db, hash, handle } = await fixture()
  db.exec(readFileSync('migrations/0038_partner_friend_rewards.sql', 'utf8'))
  const origin = 'https://local.example'
  const config = { ADMIN_PASSWORD_HASH: 'local-fixture-only' }
  const adminCookie = 'daidar_session=local-admin'
  db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(await hash('local-admin'), Date.now() + 60000, await hash(config.ADMIN_PASSWORD_HASH))
  async function call(path, cookie = '', body) {
    return handle(new Request(new URL(path, origin + '/api/partners/'), {
      method: body ? 'POST' : 'GET',
      headers: { Origin: origin, Cookie: cookie, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body)
    }), config)
  }
  const journey = async (key, cookie = '') => {
    const res = await call('journey', 'daidar_hub_session=test-' + key + '; ' + cookie)
    assert.equal(res.status, 200)
    return res.json()
  }
  async function join(key, invite, email = key + '@example.test') {
    db.prepare('INSERT INTO hub_users VALUES (?,?,?,1)').run(key, email, key)
    db.prepare('INSERT INTO hub_sessions VALUES (?,?,?)').run(await hash('test-' + key), key, Date.now() + 60000)
    const result = await journey(key, invite)
    assert.equal(result.friend_invite, null)
    db.prepare("UPDATE partners SET status='active', approval_status='approved' WHERE id=?").run(result.partner.id)
    return journey(key)
  }
  const bonus = async key => (await journey(key)).friend_invite.bonus_piasters
  const invite = async url => {
    const res = await call(url)
    assert.equal(res.status, 302)
    assert.match(res.headers.get('Location'), /mode=signup&return_to=%2Far%2Fhub%2Fpartners/)
    assert.match(res.headers.get('Set-Cookie'), /HttpOnly.*Secure/)
    return res.headers.get('Set-Cookie').split(';')[0]
  }
  const a = (await journey('A')).friend_invite
  const b = (await journey('B')).friend_invite
  assert.notEqual(a.url, b.url)
  assert.equal(a.url, (await journey('A')).friend_invite.url)
  assert.equal((await journey('C')).friend_invite, null)
  assert.equal((await call('friend/invalid')).status, 404)
  const fromA = await invite(a.url)
  const fromB = await invite(b.url)
  assert.equal((await call(b.url, fromA)).headers.get('Set-Cookie'), null)
  await journey('A', fromA)
  await journey('B', fromA)
  await join('alias', fromA, 'a@example.test')
  assert.equal((await journey('A')).friend_invite.referred, 0)
  const friend = await join('E', fromA)
  await journey('E', fromB)
  assert.equal((await journey('A')).friend_invite.approved, 1)
  assert.equal((await journey('B')).friend_invite.referred, 0)
  assert.equal(await bonus('A'), 0)
  const sale = { payment_id: 'receipt1', customer_global_user_id: 'customer-1', gross_amount: 1000,
    payment_confirmed: true, refund_window_elapsed: true, service_key: 'matjari' }
  const pay = (partner, overrides = {}, cookie = adminCookie) =>
    call('admin/partners/' + partner.partner.id + '/qualify-sale', cookie, { ...sale, ...overrides })
  assert.equal((await pay(friend, {}, 'daidar_hub_session=test-A')).status, 403)
  for (const change of [{payment_id:''}, {payment_confirmed:false}, {is_test_account:true},
      {refund_window_elapsed:false}, {customer_global_user_id:'hub:E'}, {gross_amount:0}]) {
    assert.equal((await pay(friend, change)).status, 400)
  }
  assert.equal(db.prepare('SELECT COUNT(*) n FROM partner_commissions').get().n, 0)
  const tx = await Promise.all([pay(friend), pay(friend)])
  for (const response of tx) assert.equal(response.status, 200)
  assert.equal((await journey('E')).commissions_summary.total_confirmed_egp, 200)
  assert.equal(await bonus('A'), 1000)
  assert.equal((await journey('A')).commissions_summary.total_confirmed_egp, 0)
  const alerts = async (key, type) => (await journey(key)).notifications.filter(item => item.event_type === type)
  assert.equal((await alerts('E','customer_qualified')).length, 1)
  assert.deepEqual((await alerts('E','commission_confirmed')).map(item => item.body_en), ['Commission confirmed for 200.00 EGP'])
  assert.deepEqual((await alerts('A','friend_reward')).map(item => item.body_en), ['10.00 EGP'])
  assert.equal((await alerts('B','friend_reward')).length, 0)
  assert.equal(await bonus('B'), 0)
  const next = await join('F', await invite(friend.friend_invite.url))
  assert.equal((await pay(next)).status, 409)
  assert.equal((await pay(friend, {gross_amount: 1100})).status, 409)
  assert.equal((await pay(friend, {payment_id:'renewal',payment_type:'renewal',gross_amount:12.5})).status, 200)
  assert.equal(await bonus('A'), 1013)
  assert.equal((await journey('E')).commissions_summary.total_confirmed_egp, 202.5)
  assert.equal((await call('admin/commissions/refund', adminCookie, {
    payment_id:'renewal',status:'cancelled',reason:'test renewal cancellation'
  })).status, 200)
  assert.equal(await bonus('A'), 1000)
  assert.equal((await journey('E')).commissions_summary.total_confirmed_egp, 200)
  assert.equal((await pay(next,{payment_id:'receipt2',customer_global_user_id:'customer-2'})).status, 200)
  assert.equal(await bonus('E'), 1000)
  assert.equal(await bonus('A'), 1000)
  const refund = (payment_id, status) => call('admin/commissions/refund', adminCookie, { payment_id, status, reason:'test refund' })
  for (const status of ['refunded', 'refunded']) assert.equal((await refund('receipt1',status)).status, 200)
  assert.equal(await bonus('A'), 0)
  assert.equal((await pay(friend)).status, 409)
  assert.deepEqual(db.prepare("SELECT amount_piasters FROM partner_friend_rewards WHERE payment_id='receipt1' ORDER BY kind").all().map(row => row.amount_piasters), [1000,-1000])
  assert.equal((await alerts('E','commission_reversed')).length, 2)
  assert.equal((await alerts('A','friend_reward')).length, 4)
  await refund('receipt2','cancelled')
  assert.equal(await bonus('E'), 0)
  db.prepare("UPDATE partners SET status='suspended' WHERE id='A'").run()
  assert.equal((await call(a.url)).status,404)
  await join('G',fromA)
  assert.equal(db.prepare("SELECT COUNT(*) n FROM partner_friend_attributions WHERE inviter_id='A'").get().n,1)
  db.close()
  console.log('PASS invitation attribution, self/alias exclusion, approved sales, 200 + 10 EGP, no cascade, duplicate, cancellation and reversal')
}
test().catch(e => { console.error(e); process.exitCode=1 })
