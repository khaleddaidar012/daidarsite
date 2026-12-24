// Automated Acceptance Tests for Task 269: D Pay Merchant Customer Payments
// Tests card-data prohibition, separation from Daidar billing, HMAC-signed webhook verification,
// amount/currency mismatch rejection (409), replay deduplication, partial/full refunds & 403 isolation.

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

const { handlePaymentsRequest, signMerchantPaymentWebhook } = loadTs('functions/lib/payments.ts');

async function run() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(fs.readFileSync('migrations/0045_daidar_merchant_payments.sql', 'utf8'));
  const env = { DB: createD1Adapter(sqlite) };
  const secret = 'test_merchant_gateway_hmac_secret';

  const call = async (method, urlPath, actor, body, extraHeaders = {}) => {
    const raw = typeof body === 'string' ? body : body ? JSON.stringify(body) : undefined;
    const req = new Request(`https://daidarsoluations.com${urlPath}`, {
      method,
      headers: { ...(raw ? { 'Content-Type': 'application/json' } : {}), ...extraHeaders },
      body: raw,
    });
    const res = await handlePaymentsRequest(req, env, actor, { webhookSecret: secret });
    return { status: res.status, data: await res.json() };
  };

  const actorA = { id: 'merchant_a', displayName: 'تاجر أ', isAdmin: false };
  const actorB = { id: 'merchant_b', displayName: 'تاجر ب', isAdmin: false };

  // 1. Public catalog proves separation & zero card storage & zero usury
  const cat = await call('GET', '/api/payments/catalog', null);
  assert.equal(cat.status, 200);
  assert.equal(cat.data.separated_from_daidar_subscriptions, true);
  assert.equal(cat.data.separated_from_partner_wallet, true);
  assert.equal(cat.data.stores_card_data, false);
  assert.equal(cat.data.interest_or_late_fees, false);
  assert.equal((await call('GET', '/api/payments/transactions', null)).status, 401);

  // 2. Reject raw card data immediately (400 CARD_DATA_FORBIDDEN)
  const cardAttempt = await call('POST', '/api/payments/transactions', actorA, {
    order_ref: 'ORD-1',
    expected_amount: 500,
    card_number: '4111111111111111',
  });
  assert.equal(cardAttempt.status, 400);
  assert.equal(cardAttempt.data.code, 'CARD_DATA_FORBIDDEN');

  // 3. Create gateway payment transaction -> always pending/unverified (browser return alone NEVER marks paid!)
  const tx = await call('POST', '/api/payments/transactions', actorA, {
    order_ref: 'ORD-900',
    customer_name: 'عميل كاشير',
    method_code: 'kashier_merchant',
    expected_amount: 400,
    currency: 'EGP',
  });
  assert.equal(tx.status, 201);
  assert.equal(tx.data.transaction.status, 'pending');
  const txId = tx.data.transaction.id;

  // Gateway tx CANNOT be confirmed manually without signed webhook!
  const manualBlocked = await call('POST', `/api/payments/transactions/${txId}/confirm-manual`, actorA, {});
  assert.equal(manualBlocked.status, 400);
  assert.equal(manualBlocked.data.code, 'REQUIRES_SIGNED_WEBHOOK');

  // 4. Signed Webhook Security: invalid signature (401), currency mismatch (409), amount mismatch (409), valid (200) + replay dedupe!
  const badSig = await call('POST', '/api/payments/webhook', null, { event_id: 'ev_1', transaction_id: txId, status: 'paid', amount: 400, currency: 'EGP' }, { 'x-daidar-pay-signature': 'fake' });
  assert.equal(badSig.status, 401);

  const sendSigned = async (obj) => {
    const raw = JSON.stringify(obj);
    const sig = await signMerchantPaymentWebhook(secret, raw);
    return call('POST', '/api/payments/webhook', null, raw, { 'x-daidar-pay-signature': sig });
  };

  assert.equal((await sendSigned({ event_id: 'ev_cur', transaction_id: txId, status: 'paid', amount: 400, currency: 'USD' })).status, 409);
  assert.equal((await sendSigned({ event_id: 'ev_amt', transaction_id: txId, status: 'paid', amount: 100, currency: 'EGP' })).status, 409);

  const okHook = await sendSigned({ event_id: 'ev_ok_1', transaction_id: txId, status: 'paid', amount: 400, currency: 'EGP' });
  assert.equal(okHook.status, 200);
  assert.equal(okHook.data.status, 'paid');

  // Duplicate webhook replay MUST deduplicate cleanly!
  const replay = await sendSigned({ event_id: 'ev_ok_1', transaction_id: txId, status: 'paid', amount: 400, currency: 'EGP' });
  assert.equal(replay.status, 200);
  assert.equal(replay.data.deduplicated, true);

  // 5. Partial Refund -> Full Refund -> Over-Refund Blocked (400)
  const r1 = await call('POST', `/api/payments/transactions/${txId}/refund`, actorA, { amount: 150 });
  assert.equal(r1.status, 200);
  assert.equal(r1.data.transaction.status, 'partially_refunded');
  assert.equal(r1.data.transaction.refunded_amount, 150);

  const over = await call('POST', `/api/payments/transactions/${txId}/refund`, actorA, { amount: 300 });
  assert.equal(over.status, 400);
  assert.equal(over.data.code, 'REFUND_EXCEEDS_PAID');

  const r2 = await call('POST', `/api/payments/transactions/${txId}/refund`, actorA, { amount: 250 });
  assert.equal(r2.status, 200);
  assert.equal(r2.data.transaction.status, 'refunded');

  // 6. Strict 403 Cross-Tenant Isolation
  assert.equal((await call('POST', `/api/payments/transactions/${txId}/refund`, actorB, { amount: 10 })).status, 403);
  assert.equal((await call('GET', '/api/payments/transactions', actorB)).data.transactions.length, 0);

  console.log('ALL TASK 269 D PAY SEPARATION, HMAC WEBHOOK, MISMATCH, DEDUPE, REFUND & ISOLATION TESTS PASSED!');
}

run().catch((e) => { console.error(e); process.exit(1); });
