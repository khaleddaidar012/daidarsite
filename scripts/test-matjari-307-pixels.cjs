// Automated Acceptance Tests for Task 307 (+ 142): Store Pixels & Conversion Events
// Covers consent denial, duplicate event/webhook dedupe, cancelled orders, multi-store 403 isolation,
// invalid/XSS Pixel IDs, currency normalization, and zero unauthorized PII leakage.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { DatabaseSync } = require('node:sqlite');

function loadTs(file) {
  const full = path.resolve(file);
  const out = ts.transpileModule(fs.readFileSync(full, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', out)(
    (spec) => {
      if (spec.startsWith('.')) {
        const target = path.resolve(path.dirname(full), spec);
        if (fs.existsSync(target + '.ts')) return loadTs(target + '.ts');
      }
      return require(spec);
    },
    mod,
    mod.exports
  );
  return mod.exports;
}

function createD1Adapter(sqlite) {
  return {
    prepare(sql) {
      let args = [];
      return {
        bind(...values) { args = values; return this; },
        async run() { return sqlite.prepare(sql).run(...args); },
        async first() { const r = sqlite.prepare(sql).get(...args); return r === undefined ? null : r; },
        async all() { return { results: sqlite.prepare(sql).all(...args) }; },
      };
    },
  };
}

const { storePixelsRoutes } = loadTs('matjari/lib/store-pixels.ts');

async function run() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(`
    CREATE TABLE stores (id TEXT PRIMARY KEY, name TEXT, currency TEXT DEFAULT 'ج.م');
    INSERT INTO stores VALUES ('store_a', 'متجر أ', 'ج.م');
    INSERT INTO stores VALUES ('store_b', 'متجر ب', 'SAR');
  `);
  sqlite.exec(fs.readFileSync('matjari/migrations/0034_store_pixels_events.sql', 'utf8'));
  const db = createD1Adapter(sqlite);

  const call = async (method, apiPath, actor, body) => {
    const req = new Request(`https://daidarsoluations.com/api/${apiPath}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const res = await storePixelsRoutes(req, db, actor, apiPath, {});
    return { status: res.status, data: await res.json() };
  };

  const actorA = { id: 'u_a', role: 'merchant', store_id: 'store_a' };
  const actorB = { id: 'u_b', role: 'merchant', store_id: 'store_b' };

  // 1. Reject arbitrary script injection in Pixel IDs; accept official IDs
  const xssAttempt = await call('PUT', 'stores/store_a/pixels', actorA, {
    meta_pixel_id: '<script>alert(1)</script>',
  });
  assert.equal(xssAttempt.status, 400);
  assert.equal(xssAttempt.data.code, 'INVALID_PIXEL_ID');

  const saved = await call('PUT', 'stores/store_a/pixels', actorA, {
    meta_pixel_id: '123456789012345',
    tiktok_pixel_id: 'C1A2B3C4D5E6F7G8',
    ga4_measurement_id: 'G-ABCD123456',
    gtm_container_id: 'GTM-XYZ1234',
    require_consent: true,
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.data.config.meta_pixel_id, '123456789012345');

  // 2. Multi-store 403 Isolation
  assert.equal((await call('GET', 'stores/store_a/pixels', actorB)).status, 403);
  assert.equal((await call('PUT', 'stores/store_a/pixels', actorB, { meta_pixel_id: '999999999999' })).status, 403);
  assert.equal((await call('GET', 'stores/store_a/pixels/debug', actorB)).status, 403);

  // 3. Consent Denied -> MUST NOT dispatch
  const denied = await call('POST', 'pixels/event', null, {
    store_id: 'store_a',
    event_name: 'ViewContent',
    consent_granted: false,
    value: 200,
  });
  assert.equal(denied.status, 200);
  assert.equal(denied.data.dispatched, false);
  assert.equal(denied.data.status, 'blocked_consent');

  // 4. Cancelled Order Purchase -> MUST NOT count
  const cancelled = await call('POST', 'pixels/event', null, {
    store_id: 'store_a',
    event_name: 'Purchase',
    order_id: 'ord_99',
    order_status: 'cancelled',
    consent_granted: true,
    value: 500,
  });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.data.dispatched, false);
  assert.equal(cancelled.data.status, 'ignored_cancelled');

  // 5. Valid Purchase + PII Stripping + Currency Normalization + Duplicate Webhook/Event Dedupe
  const p1 = await call('POST', 'pixels/event', null, {
    store_id: 'store_a',
    event_name: 'Purchase',
    order_id: 'ord_100',
    order_status: 'confirmed',
    consent_granted: true,
    value: 650,
    metadata: {
      product_category: 'shoes',
      customer_phone: '01012345678',
      customer_email: 'buyer@example.com',
      note_leak: 'reach me at 01122334455',
    },
  });
  assert.equal(p1.status, 201);
  assert.equal(p1.data.dispatched, true);
  assert.equal(p1.data.currency, 'EGP');
  assert.equal(p1.data.event_id, 'ev_purchase_ord_100');
  assert.equal(p1.data.pii_stripped_count, 3, 'All raw PII keys & embedded phone numbers must be stripped!');
  assert.equal(p1.data.sanitized_metadata.product_category, 'shoes');
  assert.equal(p1.data.sanitized_metadata.customer_phone, undefined);

  // Duplicate event replay -> deduplicated!
  const dup = await call('POST', 'pixels/event', null, {
    store_id: 'store_a',
    event_name: 'Purchase',
    order_id: 'ord_100',
    order_status: 'confirmed',
    consent_granted: true,
    value: 650,
  });
  assert.equal(dup.status, 200);
  assert.equal(dup.data.deduplicated, true);

  // Store B SAR currency check
  const pB = await call('POST', 'pixels/event', null, {
    store_id: 'store_b',
    event_name: 'AddToCart',
    consent_granted: true,
    value: 150,
  });
  assert.equal(pB.status, 201);
  assert.equal(pB.data.currency, 'SAR');

  // Debug log strictly isolated per store
  const dbgA = await call('GET', 'stores/store_a/pixels/debug', actorA);
  assert.equal(dbgA.data.events.length, 1);

  console.log('ALL TASK 307 STORE PIXELS, CONSENT, DEDUPE, PII STRIPPING & MULTI-STORE TESTS PASSED!');
}

run().catch((e) => { console.error(e); process.exit(1); });
