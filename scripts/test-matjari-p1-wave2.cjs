const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { DatabaseSync } = require('node:sqlite');

function load(file, deps = {}) {
  const m = { exports: {} };
  const resolved = path.resolve(file);
  const code = ts.transpileModule(fs.readFileSync(resolved, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function('require', 'module', 'exports', code)(
    (n) => {
      if (deps[n]) return deps[n];
      if (n.startsWith('.')) {
        const candidate = path.resolve(path.dirname(resolved), n) + '.ts';
        if (fs.existsSync(candidate)) return load(candidate, deps);
      }
      return require(n);
    },
    m,
    m.exports
  );
  return m.exports;
}

const sqlite = new DatabaseSync(':memory:');
sqlite.exec('PRAGMA foreign_keys=ON');
for (const file of [
  '0001_initial_schema.sql',
  '0002_auth_sessions.sql',
  '0003_subscription_payment_requests.sql',
  '0004_employee_store_renewal_requests.sql',
  '0007_store_short_links.sql',
  '0008_opaque_store_short_links.sql',
  '0009_order_notes.sql',
  '0010_store_theme.sql',
]) {
  sqlite.exec(fs.readFileSync(path.join('matjari/migrations', file), 'utf8'));
}

const DB = {
  prepare(sql) {
    let args = [];
    return {
      bind(...values) {
        args = values;
        return this;
      },
      async first() {
        return sqlite.prepare(sql).get(...args) || null;
      },
      async all() {
        return { results: sqlite.prepare(sql).all(...args) };
      },
      async run() {
        return sqlite.prepare(sql).run(...args);
      },
    };
  },
  async batch(statements) {
    sqlite.exec('BEGIN');
    try {
      const out = [];
      for (const s of statements) out.push(await s.run());
      sqlite.exec('COMMIT');
      return out;
    } catch (e) {
      sqlite.exec('ROLLBACK');
      throw e;
    }
  },
};

const draft = load('shared/store-draft.ts');
const nav = load('shared/hub-navigation.ts');
const auth = load('matjari/lib/auth.ts');
const { onRequest } = load('matjari/functions/api/[[route]].ts', { '../../lib/auth': auth });

const call = (route, method = 'GET', body, cookie = '', origin = 'https://test.example') =>
  onRequest({
    env: { DB },
    request: new Request('https://test.example/api/' + route, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
        Origin: origin,
        'CF-Connecting-IP': '127.0.0.1',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  });

async function run() {
  // 1. M05: Store draft sanitization (ZERO PII/phone/email/secrets) & slug suggestion/validation
  const cleanDraft = draft.sanitizeStoreDraft({
    name: 'متجر النخبة للعطور',
    slug: 'Al-Nokhba--Perfumes!!',
    whatsapp_number: '01012345678',
    email: 'secret@example.com',
    password: 'super-secret-password',
  });
  assert.deepEqual(Object.keys(cleanDraft).sort(), ['name', 'slug', 'updatedAt']);
  assert.equal(cleanDraft.name, 'متجر النخبة للعطور');
  assert.equal(cleanDraft.slug, 'al-nokhba-perfumes');

  const arSlug = draft.suggestSlugFromStoreName('متجر النخبة');
  assert.equal(draft.validateStoreSlug(arSlug).valid, true);
  assert.equal(draft.validateStoreSlug('admin').valid, false);
  assert.equal(draft.validateStoreSlug('shop-123').valid, false);
  assert.equal(draft.validateStoreSlug('demo-matjari-showcase').valid, false);
  assert.equal(draft.validateStoreSlug('my--store').valid, false);
  assert.equal(draft.validateStoreSlug('al-nokhba-store').valid, true);

  // 2. M06: Allowlisted hub returns (anti-open-redirect)
  assert.equal(nav.safeHubReturn('/ar/hub/stores/?view=store_owner'), '/ar/hub/stores/?view=store_owner');
  assert.equal(nav.safeHubReturn('/en/hub/stores/?view=store_owner'), '/en/hub/stores/?view=store_owner');
  assert.equal(nav.safeHubReturn('https://evil.example/ar/hub/stores'), null);
  assert.equal(nav.safeHubReturn('//evil.example/ar/hub/stores'), null);
  assert.equal(nav.safeHubReturn('/ar/hub/stores?next=https://evil.example'), null);

  // 3. M07: Slug availability check endpoint
  const availRes = await call('slug-check?slug=nokhba-perfumes');
  assert.equal(availRes.status, 200);
  assert.equal((await availRes.json()).available, true);

  const reservedRes = await call('slug-check?slug=admin');
  assert.equal(reservedRes.status, 200);
  assert.equal((await reservedRes.json()).available, false);

  // 4. M07: Create store with readable slug, optional logo, idempotent retry, and slug conflict protection
  const userId1 = 'usr-m07-1';
  const passHash = await auth.passwordHash('StrongPass1234!');
  sqlite
    .prepare("INSERT INTO users(id, username, email, password, role, store_id, is_active) VALUES(?, 'm07user1', 'm07u1@test.example', ?, 'merchant', NULL, 1)")
    .run(userId1, passHash);
  const login1 = await call('auth/login', 'POST', { username: 'm07user1', password: 'StrongPass1234!' });
  assert.equal(login1.status, 200);
  const cookie1 = login1.headers.get('set-cookie').split(';')[0];

  const reqId = '11111111-1111-4111-8111-111111111111';
  const create1 = await call(
    'auth/create-store',
    'POST',
    {
      name: 'متجر النخبة',
      activity_type: 'عطور',
      whatsapp_number: '01012345678',
      slug: 'nokhba-perfumes',
      theme_id: 'boutique',
      client_request_id: reqId,
    },
    cookie1
  );
  assert.equal(create1.status, 200, await create1.clone().text());
  const create1Body = await create1.json();
  assert.equal(create1Body.success, true);
  assert.equal(create1Body.slug, 'nokhba-perfumes');
  assert.equal(create1Body.trial_started, true);
  assert.ok(create1Body.trial_ends_at);
  const createdSession = await (await call('auth/session', 'GET', undefined, cookie1)).json();
  assert.equal(createdSession.store.is_active, 1);
  assert.equal(createdSession.store.effective_status, 'trial');
  assert.equal(createdSession.subscription.status, 'trial');
  assert.equal(createdSession.subscription.remaining_days, 14);
  // Public storefront API leaks ZERO trial fields to buyers
  const publicView = await (await call(`store?id=${create1Body.store_id}`)).json();
  assert.equal(publicView.store.id, create1Body.store_id);
  assert.equal(publicView.store.effective_status, undefined);
  assert.equal(publicView.store.needs_upgrade, undefined);
  assert.equal(publicView.store.plan_name, undefined);

  // Verify slug resolves and is now marked taken
  const takenCheck = await call('slug-check?slug=nokhba-perfumes');
  assert.equal((await takenCheck.json()).available, false);

  // Retry with same client_request_id & name returns 200 idempotently without creating a 2nd store!
  const retry1 = await call(
    'auth/create-store',
    'POST',
    {
      name: 'متجر النخبة',
      activity_type: 'عطور',
      whatsapp_number: '01012345678',
      slug: 'nokhba-perfumes',
      theme_id: 'boutique',
      client_request_id: reqId,
    },
    cookie1
  );
  assert.equal(retry1.status, 200);
  assert.equal((await retry1.json()).already_exists, true);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS c FROM stores').get().c, 1);

  // Second merchant attempting same slug gets 409 SLUG_TAKEN with ZERO orphan store rows!
  const userId2 = 'usr-m07-2';
  sqlite
    .prepare("INSERT INTO users(id, username, email, password, role, store_id, is_active) VALUES(?, 'm07user2', 'm07u2@test.example', ?, 'merchant', NULL, 1)")
    .run(userId2, passHash);
  const login2 = await call('auth/login', 'POST', { username: 'm07user2', password: 'StrongPass1234!' });
  const cookie2 = login2.headers.get('set-cookie').split(';')[0];

  const conflict2 = await call(
    'auth/create-store',
    'POST',
    {
      name: 'متجر آخر',
      activity_type: 'أزياء',
      whatsapp_number: '01099998888',
      slug: 'nokhba-perfumes',
    },
    cookie2
  );
  assert.equal(conflict2.status, 409);
  assert.equal((await conflict2.json()).code, 'SLUG_TAKEN');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS c FROM stores').get().c, 1);
  assert.equal(sqlite.prepare('SELECT store_id FROM users WHERE id=?').get(userId2).store_id, null);

  // 5. M08: Product duplicate prevention when dedupe=true (activate test store first)
  sqlite.prepare('UPDATE stores SET is_active=1 WHERE id=?').run(create1Body.store_id);
  sqlite
    .prepare("UPDATE subscriptions SET status='active', start_date=date('now','-1 day'), end_date=date('now','+30 days'), price=200 WHERE store_id=?")
    .run(create1Body.store_id);

  const p1 = await call(
    'products',
    'POST',
    {
      store_id: create1Body.store_id,
      name: 'عطر مسك',
      price: 450,
      image_data: 'https://example.com/musk.png',
      is_available: 1,
      dedupe: true,
    },
    cookie1
  );
  assert.equal(p1.status, 200);
  const p1Body = await p1.json();

  const p1Retry = await call(
    'products',
    'POST',
    {
      store_id: create1Body.store_id,
      name: 'عطر مسك',
      price: 450,
      image_data: 'https://example.com/musk.png',
      is_available: 1,
      dedupe: true,
    },
    cookie1
  );
  assert.equal(p1Retry.status, 200);
  const p1RetryBody = await p1Retry.json();
  assert.equal(p1RetryBody.deduplicated, true);
  assert.equal(p1RetryBody.product.id, p1Body.product.id);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS c FROM products WHERE store_id=?').get(create1Body.store_id).c, 1);

  // Verify existing mandatory image validation is preserved
  const noImg = await call(
    'products',
    'POST',
    {
      store_id: create1Body.store_id,
      name: 'منتج بلا صورة',
      price: 100,
      image_data: '',
      dedupe: true,
    },
    cookie1
  );
  assert.equal(noImg.status, 400);

  console.log('M05 + M06 + M07 + M08 Wave 2 tests passed.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
