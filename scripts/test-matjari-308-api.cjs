const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { DatabaseSync } = require('node:sqlite');

function load(file, deps = {}) {
  const m = { exports: {} };
  const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function('require', 'module', 'exports', out)(
    (n) => {
      if (deps[n]) return deps[n];
      if (n.startsWith('.')) {
        const resolved = path.resolve(path.dirname(file), n);
        if (fs.existsSync(resolved + '.ts')) return load(resolved + '.ts');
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
for (const file of ['0001_initial_schema.sql', '0026_merchant_api_webhooks.sql']) {
  sqlite.exec(fs.readFileSync('matjari/migrations/' + file, 'utf8'));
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
        const res = sqlite.prepare(sql).run(...args);
        return { meta: { changes: Number(res.changes) }, changes: Number(res.changes) };
      },
    };
  },
};

const apiMod = load('matjari/lib/merchant-api.ts');
const HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };

async function callRoute(method, apiPath, body, { actor = null, bearer = null, idemKey = null, nowMs = Date.parse('2026-12-24T12:00:00Z') } = {}) {
  const reqHeaders = { 'Content-Type': 'application/json' };
  if (bearer) reqHeaders['Authorization'] = `Bearer ${bearer}`;
  if (idemKey) reqHeaders['Idempotency-Key'] = idemKey;
  const req = new Request(`https://daidarsoluations.com/api/store/${apiPath}`, {
    method,
    headers: reqHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res = await apiMod.merchantApiRoutes(req, DB, actor, apiPath.split('?')[0], HEADERS, nowMs);
  assert.ok(res, `Expected route to handle ${method} ${apiPath}`);
  const data = await res.json();
  return { status: res.status, headers: res.headers, data };
}

(async () => {
  sqlite.prepare(`INSERT INTO stores (id, name, activity_type) VALUES (?, ?, ?)`).run('store_a', 'متجر النيل', 'ملابس');
  sqlite.prepare(`INSERT INTO stores (id, name, activity_type) VALUES (?, ?, ?)`).run('store_b', 'متجر الفجر', 'أثاث');
  sqlite.prepare(`INSERT INTO products (id, store_id, name, price, image_data) VALUES (?, ?, ?, ?, ?)`).run('p_a1', 'store_a', 'قميص', 300, '');
  sqlite.prepare(`INSERT INTO products (id, store_id, name, price, image_data) VALUES (?, ?, ?, ?, ?)`).run('p_b1', 'store_b', 'كنبة', 4000, '');

  const merchantA = { id: 'u_a', role: 'merchant', store_id: 'store_a' };
  const merchantB = { id: 'u_b', role: 'merchant', store_id: 'store_b' };

  // 1. Cross-tenant admin portal check
  const rCrossKey = await callRoute('POST', 'stores/store_a/developer/keys', { name: 'Hack', scopes: ['products:read'] }, { actor: merchantB });
  assert.equal(rCrossKey.status, 403);

  // 2. Create scoped API key for Store A (products:read + products:write, rate limit 3/min)
  const rCreate = await callRoute(
    'POST',
    'stores/store_a/developer/keys',
    { name: 'ERP Key', scopes: ['products:read', 'products:write'], rate_limit_per_min: 3 },
    { actor: merchantA }
  );
  assert.equal(rCreate.status, 201);
  const rawKey = rCreate.data.api_key;
  const keyId = rCreate.data.key.id;
  assert.ok(rawKey.startsWith('dk_live_'));

  // DB stores hash only, NEVER raw key; GET list never exposes raw key or hash
  const dbRow = sqlite.prepare('SELECT key_hash FROM store_api_keys WHERE id=?').get(keyId);
  assert.notEqual(dbRow.key_hash, rawKey);
  const rList = await callRoute('GET', 'stores/store_a/developer/keys', undefined, { actor: merchantA });
  assert.equal(rList.data.keys[0].key_hash, undefined);
  assert.equal(rList.data.keys[0].api_key, undefined);

  // 3. v1/products GET returns ONLY Store A products, blocks cross-tenant query
  const rProds = await callRoute('GET', 'v1/products?limit=10&offset=0', undefined, { bearer: rawKey });
  assert.equal(rProds.status, 200);
  assert.equal(rProds.data.data.length, 1);
  assert.equal(rProds.data.data[0].id, 'p_a1');

  const rCrossV1 = await callRoute('GET', 'v1/products?store_id=store_b', undefined, { bearer: rawKey });
  assert.equal(rCrossV1.status, 403, 'Cross-tenant query on v1 API must be blocked');

  // 4. Scope enforcement: key lacks orders:read -> 403
  const rNoScope = await callRoute('GET', 'v1/orders', undefined, { bearer: rawKey });
  assert.equal(rNoScope.status, 403, 'Missing orders:read scope must be rejected');

  // 5. Rate limit enforcement (4th request in same minute -> 429 + Retry-After)
  const rRateLimit = await callRoute('GET', 'v1/products', undefined, { bearer: rawKey });
  assert.equal(rRateLimit.status, 429, 'Exceeding rate_limit_per_min must return 429');
  assert.ok(Number(rRateLimit.headers.get('Retry-After')) >= 1);

  // 6. Idempotent POST v1/products (next minute window)
  const nextMin = Date.parse('2026-12-24T12:02:00Z');
  const rPost1 = await callRoute(
    'POST',
    'v1/products',
    { name: 'بنطلون جينز', price: 450 },
    { bearer: rawKey, idemKey: 'idem-prod-001', nowMs: nextMin }
  );
  assert.equal(rPost1.status, 201);
  const rPost2 = await callRoute(
    'POST',
    'v1/products',
    { name: 'بنطلون جينز', price: 450 },
    { bearer: rawKey, idemKey: 'idem-prod-001', nowMs: nextMin }
  );
  assert.equal(rPost2.status, 201);
  assert.equal(rPost2.headers.get('X-Idempotent-Replay'), 'true');
  assert.equal(rPost2.data.data.id, rPost1.data.data.id, 'Duplicate idempotent write must replay same product ID');

  // 7. Rotate key -> old key immediately returns 401, new key works
  const rRot = await callRoute('POST', `stores/store_a/developer/keys/${keyId}/rotate`, {}, { actor: merchantA });
  assert.equal(rRot.status, 200);
  const newRawKey = rRot.data.api_key;
  const rOldAfterRotate = await callRoute('GET', 'v1/products', undefined, { bearer: rawKey, nowMs: nextMin + 60000 });
  assert.equal(rOldAfterRotate.status, 401, 'Rotated old key must be rejected');
  const rNewAfterRotate = await callRoute('GET', 'v1/products', undefined, { bearer: newRawKey, nowMs: nextMin + 60000 });
  assert.equal(rNewAfterRotate.status, 200);

  // 8. SSRF protection on Webhook URLs
  for (const badUrl of [
    'http://hooks.merchant.com/a',
    'https://localhost/hook',
    'https://127.0.0.1/hook',
    'https://169.254.169.254/latest/meta-data/',
    'https://10.0.0.5/hook',
    'https://[::1]/hook',
    'https://api.internal/hook',
    'https://user:pass@hooks.merchant.com/a',
  ]) {
    const rBadWh = await callRoute(
      'POST',
      'stores/store_a/developer/webhooks',
      { target_url: badUrl, events: ['order.created'] },
      { actor: merchantA }
    );
    assert.equal(rBadWh.status, 400, `SSRF URL must be blocked: ${badUrl}`);
  }

  // Valid HTTPS webhook succeeds and returns signing secret ONCE
  const rGoodWh = await callRoute(
    'POST',
    'stores/store_a/developer/webhooks',
    { target_url: 'https://hooks.merchant.example/daidar', events: ['order.created'] },
    { actor: merchantA }
  );
  assert.equal(rGoodWh.status, 201);
  const whSecret = rGoodWh.data.signing_secret;
  assert.ok(whSecret.startsWith('whsec_'));

  // 9. HMAC-SHA256 webhook signature verification
  const payload = JSON.stringify({ event: 'order.created', order_id: 'ord-1' });
  const tsNow = 1798113600;
  const sig = await apiMod.signWebhookPayload(whSecret, payload, tsNow);
  assert.equal(await apiMod.verifyWebhookSignature(whSecret, payload, sig, 300, tsNow + 10), true);
  assert.equal(await apiMod.verifyWebhookSignature(whSecret, payload + 'tampered', sig, 300, tsNow + 10), false);
  assert.equal(await apiMod.verifyWebhookSignature(whSecret, payload, sig, 300, tsNow + 600), false, 'Expired signature must fail');

  // 10. OpenAPI endpoint returns valid v3.1 contract without secrets
  const rOpenApi = await callRoute('GET', 'v1/openapi.json');
  assert.equal(rOpenApi.status, 200);
  assert.equal(rOpenApi.data.openapi, '3.1.0');

  console.log('Task 308 (Merchant REST API v1, Scopes, Rate Limit, Idempotency, SSRF & HMAC Webhooks) tests PASSED.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
