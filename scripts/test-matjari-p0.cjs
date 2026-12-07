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

const utm = load('shared/utm.ts');
const demo = load('shared/demo-store.ts');
const auth = load('matjari/lib/auth.ts');
const { onRequest } = load('matjari/functions/api/[[route]].ts', { '../../lib/auth': auth });

const call = (route, method = 'GET', body, origin = 'https://test.example') =>
  onRequest({
    env: { DB },
    request: new Request('https://test.example/api/' + route, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Origin: origin,
        'CF-Connecting-IP': '127.0.0.1',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  });

async function run() {
  // 1. M02: UTM sanitization & internal path allowlist
  const parsed = utm.extractAllowedUtm(
    '?utm_source=facebook&utm_medium=cpc&utm_campaign=launch_dec&utm_term=user@mail.com&utm_content=01012345678&token=secret123'
  );
  assert.deepEqual(parsed, {
    utm_source: 'facebook',
    utm_medium: 'cpc',
    utm_campaign: 'launch_dec',
  });
  assert.equal(
    utm.appendAllowedUtm('/ar/hub/stores', parsed),
    '/ar/hub/stores?utm_source=facebook&utm_medium=cpc&utm_campaign=launch_dec'
  );
  assert.equal(
    utm.appendAllowedUtm('/en/request?service=ecommerce', parsed),
    '/en/request?service=ecommerce&utm_source=facebook&utm_medium=cpc&utm_campaign=launch_dec'
  );
  assert.equal(utm.isAllowedInternalPath('//evil.example/phish'), false);
  assert.equal(utm.isAllowedInternalPath('https://evil.example/ar/hub/stores'), false);
  assert.equal(utm.isAllowedInternalPath('/ar/hub/stores'), true);
  assert.equal(utm.isAllowedInternalPath('/en/hub/stores'), true);
  assert.equal(utm.appendAllowedUtm('https://evil.example', parsed), '/ar/hub/stores');

  // 2. M04: Public Demo Store reads work without login & without DB records
  const storeRes = await call(`store?id=${demo.DEMO_STORE_ID}`);
  assert.equal(storeRes.status, 200);
  const storeBody = await storeRes.json();
  assert.equal(storeBody.success, true);
  assert.equal(storeBody.store.id, demo.DEMO_STORE_ID);
  assert.equal(storeBody.store.is_demo, true);
  assert.equal(storeBody.store.whatsapp_number, '');

  const prodRes = await call(`products?store_id=${demo.DEMO_STORE_ID}`);
  assert.equal(prodRes.status, 200);
  const prodBody = await prodRes.json();
  assert.equal(prodBody.success, true);
  assert.ok(Array.isArray(prodBody.products) && prodBody.products.length >= 6);
  assert.ok(prodBody.products.every((p) => p.store_id === demo.DEMO_STORE_ID));

  // 3. M04: Server-side hard block on demo orders, visits, and mutations
  const orderRes = await call('orders', 'POST', {
    store_id: demo.DEMO_STORE_ID,
    customer_name: 'Test Buyer',
    customer_phone: '01012345678',
    items: [{ product: { id: 'demo-prod-watch' }, quantity: 1 }],
  });
  assert.equal(orderRes.status, 403);
  const orderBody = await orderRes.json();
  assert.equal(orderBody.success, false);
  assert.equal(orderBody.demo, true);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS c FROM orders').get().c, 0);

  const visitRes = await call('visit', 'POST', {
    store_id: demo.DEMO_STORE_ID,
    device: 'mobile',
  });
  assert.equal(visitRes.status, 200);
  const visitBody = await visitRes.json();
  assert.equal(visitBody.demo, true);
  assert.equal(visitBody.recorded, false);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS c FROM traffic_stats').get().c, 0);

  const mutateStoreRes = await call('store', 'PUT', { id: demo.DEMO_STORE_ID, name: 'Hacked' });
  assert.ok([401, 403].includes(mutateStoreRes.status));
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS c FROM stores').get().c, 0);

  console.log('M02 + M04 P0 tests passed.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
