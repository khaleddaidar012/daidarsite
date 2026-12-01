const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const { DatabaseSync } = require('node:sqlite')

function load(file, deps = {}) {
  const m = { exports: {} }
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  new Function('require', 'module', 'exports', code)(
    (name) => {
      if (deps[name]) return deps[name]
      if (name.startsWith('.')) {
        const resolved = path.resolve(path.dirname(file), name) + '.ts'
        if (fs.existsSync(resolved)) return load(resolved, deps)
      }
      return require(name)
    },
    m,
    m.exports
  )
  return m.exports
}

const sqlite = new DatabaseSync(':memory:')
sqlite.exec('CREATE TABLE login_attempts (key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires_at INTEGER NOT NULL)')
sqlite.exec('CREATE TABLE admin_notifications (id TEXT PRIMARY KEY, actor TEXT NOT NULL, event_type TEXT NOT NULL, title TEXT NOT NULL, detail TEXT NOT NULL, target TEXT NOT NULL, created_at INTEGER NOT NULL, read_at INTEGER)')

const DB = {
  prepare(sql) {
    let args = []
    return {
      bind(...values) {
        args = values
        return this
      },
      async first() {
        return sqlite.prepare(sql).get(...args) || null
      },
      async all() {
        return { results: sqlite.prepare(sql).all(...args) }
      },
      async run() {
        return sqlite.prepare(sql).run(...args)
      },
    }
  },
  async batch(statements) {
    sqlite.exec('BEGIN')
    try {
      const out = []
      for (const s of statements) out.push(await s.run())
      sqlite.exec('COMMIT')
      return out
    } catch (err) {
      sqlite.exec('ROLLBACK')
      throw err
    }
  },
}

const reviewsMod = load('functions/lib/reviews.ts')
const apiMod = load('functions/api/reviews.ts')

const req = (method, body, origin = 'https://daidarsoluations.com', ip = '203.0.113.10') =>
  new Request('https://daidarsoluations.com/api/reviews', {
    method,
    headers: {
      'Content-Type': 'application/json',
      Origin: origin,
      'CF-Connecting-IP': ip,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

async function run() {
  const env = { DB }

  // 1. Initial GET auto-creates table and returns empty list
  const initial = await (await apiMod.onRequestGet({ env })).json()
  assert.deepEqual(initial, { reviews: [], stats: { count: 0, average: 0 } })

  // 2. Reject cross-origin and invalid invite code
  const crossOrigin = await apiMod.onRequestPost({
    env,
    request: req('POST', { invite_code: reviewsMod.REVIEW_INVITE_CODE }, 'https://evil.example'),
  })
  assert.equal(crossOrigin.status, 403)

  const badInvite = await apiMod.onRequestPost({
    env,
    request: req('POST', {
      invite_code: 'wrong-code',
      client_name: 'أحمد محمود',
      client_role: 'مدير متجر',
      rating: 5,
      comment: 'تجربة ممتازة جدًا مع فريق دعيدر.',
    }),
  })
  assert.equal(badInvite.status, 403)

  // 3. Reject invalid inputs
  const badRating = await apiMod.onRequestPost({
    env,
    request: req('POST', {
      invite_code: reviewsMod.REVIEW_INVITE_CODE,
      client_name: 'أحمد محمود',
      client_role: 'مدير متجر',
      rating: 6,
      comment: 'تجربة ممتازة جدًا مع فريق دعيدر.',
    }),
  })
  assert.equal(badRating.status, 422)

  // 4. Honeypot silently succeeds without writing to DB
  const spamRes = await apiMod.onRequestPost({
    env,
    request: req('POST', {
      invite_code: reviewsMod.REVIEW_INVITE_CODE,
      client_name: 'Spam Bot',
      client_role: 'Bot',
      rating: 5,
      comment: 'This is a spam submission that should not be saved.',
      website_url: 'https://spam.example',
    }),
  })
  assert.equal(spamRes.status, 200)
  assert.equal((await (await apiMod.onRequestGet({ env })).json()).reviews.length, 0)

  // 5. Valid submission (no login required) + idempotency
  const reviewId = '11111111-1111-4111-8111-111111111111'
  const validPayload = {
    id: reviewId,
    invite_code: reviewsMod.REVIEW_INVITE_CODE,
    client_name: 'أ. خالد السعيد',
    client_role: 'مؤسس متجر النور',
    rating: 5,
    comment: 'شغل احترافي جدًا وسرعة في التنفيذ ومتابعة ممتازة بعد التسليم.',
  }
  const created = await apiMod.onRequestPost({ env, request: req('POST', validPayload) })
  assert.equal(created.status, 201)
  const createdBody = await created.json()
  assert.equal(createdBody.review.id, reviewId)
  assert.equal(createdBody.review.rating, 5)

  // Duplicate retry with same id succeeds idempotently
  const retry = await apiMod.onRequestPost({ env, request: req('POST', validPayload) })
  assert.equal(retry.status, 201)

  // Add second 4-star review
  const second = await apiMod.onRequestPost({
    env,
    request: req('POST', {
      invite_code: reviewsMod.REVIEW_INVITE_CODE,
      client_name: 'م. سارة علي',
      client_role: 'مديرة عمليات',
      rating: 4,
      comment: 'التصميم أنيق وسهل الاستخدام على الموبايل والكمبيوتر.',
    }),
  })
  assert.equal(second.status, 201)

  const listed = await (await apiMod.onRequestGet({ env })).json()
  assert.equal(listed.reviews.length, 2)
  assert.equal(listed.stats.count, 2)
  assert.equal(listed.stats.average, 4.5)

  // 6. Admin moderation (hide & delete)
  const hideRes = await reviewsMod.manageAdminReviews(
    req('POST', { action: 'toggle', id: reviewId, visible: 0 }),
    env
  )
  assert.equal(hideRes.status, 200)
  const afterHide = await (await apiMod.onRequestGet({ env })).json()
  assert.equal(afterHide.reviews.length, 1)
  assert.equal(afterHide.stats.average, 4)

  const deleteRes = await reviewsMod.manageAdminReviews(
    req('POST', { action: 'delete', id: reviewId }),
    env
  )
  assert.equal(deleteRes.status, 200)
  const adminAll = await (
    await reviewsMod.manageAdminReviews(req('GET'), env)
  ).json()
  assert.equal(adminAll.reviews.length, 1)

  // 7. Rate limit (>5 submissions in 15 min from same IP)
  let hit429 = false
  for (let i = 0; i < 6; i++) {
    const r = await apiMod.onRequestPost({
      env,
      request: req(
        'POST',
        {
          invite_code: reviewsMod.REVIEW_INVITE_CODE,
          client_name: `عميل ${i}`,
          client_role: 'صاحب نشاط',
          rating: 5,
          comment: `تقييم رقم ${i} ممتاز جدًا وتجربة رائعة.`,
        },
        'https://daidarsoluations.com',
        '198.51.100.55'
      ),
    })
    if (r.status === 429) hit429 = true
  }
  assert.equal(hit429, true)

  sqlite.close()
  console.log('Reviews passed: auto-schema, invite code, CSRF, honeypot, validation, idempotency, stats, admin moderation, and rate limiting.')
}

run().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
