// Automated Acceptance Tests for Tasks 267 & 268: D Ship Zones, Out-of-Coverage Guard,
// Idempotent Waybill Recovery, Lifecycle & Cross-Tenant Isolation.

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

const { handleShippingRequest } = loadTs('functions/lib/shipping.ts');

async function run() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(fs.readFileSync('migrations/0044_daidar_shipping.sql', 'utf8'));
  const env = { DB: createD1Adapter(sqlite) };

  const call = async (method, urlPath, actor, body) => {
    const req = new Request(`https://daidarsoluations.com${urlPath}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const res = await handleShippingRequest(req, env, actor);
    return { status: res.status, data: await res.json() };
  };

  const actorA = { id: 'merchant_a', displayName: 'تاجر أ', isAdmin: false };
  const actorB = { id: 'merchant_b', displayName: 'تاجر ب', isAdmin: false };

  // 1. Public carriers spec vs Guest 401
  assert.equal((await call('GET', '/api/shipping/carriers', null)).status, 200);
  assert.equal((await call('GET', '/api/shipping/zones', null)).status, 401);

  // 2. Configure Cairo zone (base 55 + extra kg 10 + COD 10)
  const z = await call('POST', '/api/shipping/zones', actorA, {
    zone_code: 'CAIRO',
    zone_name: 'القاهرة الكبرى',
    base_fee: 55,
    extra_kg_fee: 10,
    cod_fee: 10,
    currency: 'EGP',
  });
  assert.equal(z.status, 201);

  // 3. Accurate quote for 3 kg + COD -> 55 + 2*10 + 10 = 85 EGP
  const qOk = await call('POST', '/api/shipping/quote', actorA, {
    zone_code: 'CAIRO',
    weight_kg: 3,
    is_cod: true,
  });
  assert.equal(qOk.status, 200);
  assert.equal(qOk.data.quote.total_shipping_fee, 85);

  // 4. Out-of-coverage zone MUST fail with 422 OUT_OF_COVERAGE — NEVER free shipping!
  const qOut = await call('POST', '/api/shipping/quote', actorA, {
    zone_code: 'ASWAN',
    weight_kg: 1,
    is_cod: false,
  });
  assert.equal(qOut.status, 422);
  assert.equal(qOut.data.code, 'OUT_OF_COVERAGE');
  assert.equal(qOut.data.free_shipping_fallback_blocked, true);

  // 5. Idempotent Shipment Creation (retry after drop recovers SAME tracking_number without duplicate AWB!)
  const s1 = await call('POST', '/api/shipping/shipments', actorA, {
    idempotency_key: 'ord_777_cairo',
    order_ref: 'ORD-777',
    recipient_name: 'أحمد علي',
    zone_code: 'CAIRO',
    weight_kg: 2,
    cod_amount: 500,
  });
  assert.equal(s1.status, 201);
  assert.equal(s1.data.shipment.shipping_fee, 75); // 55 + 10 + 10

  const s1Retry = await call('POST', '/api/shipping/shipments', actorA, {
    idempotency_key: 'ord_777_cairo',
    order_ref: 'ORD-777',
    recipient_name: 'أحمد علي',
    zone_code: 'CAIRO',
    weight_kg: 2,
    cod_amount: 500,
  });
  assert.equal(s1Retry.status, 200);
  assert.equal(s1Retry.data.idempotent_replay, true);
  assert.equal(s1Retry.data.shipment.tracking_number, s1.data.shipment.tracking_number);

  // 6. Lifecycle: Delivered + COD settlement + Returned + Cross-tenant 403
  const deliv = await call('PATCH', `/api/shipping/shipments/${s1.data.shipment.id}`, actorA, {
    status: 'delivered',
    cod_settled: true,
    note: 'تم التحصيل بالكامل',
  });
  assert.equal(deliv.status, 200);
  assert.equal(deliv.data.shipment.status, 'delivered');
  assert.equal(deliv.data.shipment.cod_settled, true);
  assert.equal(deliv.data.shipment.timeline.length, 2);

  assert.equal((await call('PATCH', `/api/shipping/shipments/${s1.data.shipment.id}`, actorB, { status: 'cancelled' })).status, 403);
  assert.equal((await call('GET', '/api/shipping/shipments', actorB)).data.shipments.length, 0);

  console.log('ALL TASKS 267 & 268 D SHIP QUOTING, OUT-OF-COVERAGE, IDEMPOTENCY & LIFECYCLE TESTS PASSED!');
}

run().catch((e) => { console.error(e); process.exit(1); });
