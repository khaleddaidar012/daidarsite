const assert = require('node:assert/strict')
const { fixture, load } = require('./test-partner-visits.cjs')

async function test() {
  const { db, DB, handle } = await fixture()
  const { withdrawalNotice, partnerNotice } = load('functions/lib/partner-notifications.ts')
  const { academyLibrary } = load('functions/lib/academy-library.ts')
  const origin = 'https://test.example'
  const call = (key, path = 'notifications', body, site = origin) => handle(new Request(site + '/api/partners/' + path, {
    method: body ? 'POST' : 'GET', headers: { Origin: site, Cookie: 'daidar_hub_session=test-' + key, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body)
  }))
  async function list(key = 'A', path, site) {
    const response = await call(key, path, null, site)
    assert.equal(response.status, 200)
    return response.json()
  }
  const read = async (key, id, site) => (await call(key, 'notifications/read', { id }, site)).status
  assert.equal((await call('missing')).status, 401)
  assert.equal(await read('A', undefined), 400)
  assert.equal(await read('A', 42), 400)
  assert.equal((await call('A', 'notifications?offset=-1')).status, 400)

  const visit = (session = crypto.randomUUID()) => handle(new Request(origin + '/api/partners/referral-visit?ref=DP-AAAAAA', {
    method: 'POST', headers: { Origin: origin, Cookie: 'matjari_growth_consent=analytics; matjari_growth_context=' +
      encodeURIComponent(JSON.stringify({ visitor: crypto.randomUUID(), session })) }
  }))
  const session = crypto.randomUUID()
  const now = Date.now
  const fixed = now()
  Date.now = () => fixed
  try {
    await visit(session)
    const first = (await list()).notifications[0]
    await visit(session)
    assert.equal((await list()).notifications[0].id, first.id)
    await visit()
    const page = await list()
    assert.equal(page.unread_count, 1)
    assert.equal(page.notifications.length, 1)
    assert.match(page.notifications[0].body_en, /^2 new visits/)
    assert.equal(await read('A', first.id), 404)
    const id = page.notifications[0].id
    assert.equal((await list('B')).unread_count, 0)
    assert.equal(await read('B', id), 404)
    assert.equal(await read('A', id, 'https://other.example'), 404)
    assert.equal((await list('A','journey','https://other.example')).unread_count, 0)
    assert.equal(await read('A', id), 200)
    await visit()
    assert.equal((await list()).unread_count, 1)
    assert.equal(await read('A', id), 200)
    assert.equal((await list('A','notifications?read=1')).notifications[0].id, id)
    Date.now = () => fixed + 900000
    await visit()
    assert.equal((await list()).unread_count, 2)
  } finally { Date.now = now }

  const academy = (path, body, learner) => academyLibrary(new Request(origin, {
    method: 'POST', body: JSON.stringify(body)
  }), DB, 'library/' + path, learner)
  for (const audience of ['employee','partner']) {
    assert.equal((await academy('books', { title: audience, content: 'Test', audience, published: true })).status, 201)
  }
  const book = db.prepare("SELECT id FROM training_books WHERE audience='partner'").get()
  await academy('book/' + book.id, { published: true })
  assert.deepEqual((await list('B')).notifications.map(item => item.body_en), ['partner'])
  assert.equal(db.prepare("SELECT COUNT(*) n FROM partner_notifications WHERE partner_id IN ('C','D')").get().n, 0)
  assert.equal((await academy('exams', { title: 'Test', book_id: book.id, passing_score: 80, published: true,
    questions: [{ prompt: 'Question', options: ['Yes','No'], correct: 0 }] })).status, 201)
  const exam = db.prepare('SELECT id FROM training_exams').get()
  assert.equal((await academy('exam/' + exam.id, { answers: [0] }, { kind:'partner', id:'B' })).status, 200)
  assert.equal((await list('B')).notifications[0].event_type, 'academy_result')
  assert.equal((await list()).unread_count, 3)

  for (const state of ['submitted','submitted','approved','paid']) {
    await withdrawalNotice(DB, 'B', 'example', state).run()
  }
  assert.equal((await list('B')).unread_count, 5)
  assert.equal((await list()).unread_count, 3)
  for (let n = 0; n < 25; n++) await partnerNotice(DB, 'A', 'policy_notice', String(n), 'تنبيه', 'Notice', 'اختبار', 'Test').run()
  const page = await list()
  assert.equal(page.unread_count, 28)
  assert.equal(page.notifications.length, 25)
  assert.equal(page.has_more, true)
  assert.equal((await list('A','notifications?offset=25')).notifications.length, 3)
  assert.equal((await list('A','journey')).unread_count, 28)
  const id = page.notifications[1].id
  assert.equal(await read('A', id), 200)
  assert.equal(await read('A', id), 200)
  const reload = await list('A', 'journey')
  assert.equal(reload.unread_count, 27)
  assert.deepEqual(await list('A', 'notifications/count'), { unread_count: 27 })
  assert.deepEqual(await list('B', 'notifications/count'), { unread_count: 5 })
  assert.equal(reload.notifications.some(item => item.id === id), false)
  assert.equal(reload.notifications[0].id, page.notifications[0].id)
  assert.equal((await list('A','notifications?read=1')).notifications.find(item => item.id === id).is_read, 1)
  db.close()
  console.log('PASS individual reads and archive, ownership, reload, grouped visits, academy, simulated withdrawal states, pagination')
}
test().catch(error => { console.error(error); process.exitCode = 1 })
