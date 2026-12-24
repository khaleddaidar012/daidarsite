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
for (const file of ['0001_initial_schema.sql', '0027_abandoned_carts.sql']) {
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

const acMod = load('matjari/lib/abandoned-carts.ts');
const HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };

async function callRoute(method, apiPath, body, actor = null, nowMs = Date.now()) {
  const req = new Request(`https://daidarsoluations.com/api/store/${apiPath}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res = await acMod.abandonedCartRoutes(req, DB, actor, apiPath.split('?')[0], HEADERS, nowMs);
  assert.ok(res, `Expected route to handle ${method} ${apiPath}`);
  const data = await res.json();
  return { status: res.status, data };
}

(async () => {
  sqlite.prepare(`INSERT INTO stores (id, name, activity_type) VALUES (?, ?, ?)`).run('store_a', 'متجر النيل', 'ملابس');
  sqlite.prepare(`INSERT INTO stores (id, name, activity_type) VALUES (?, ?, ?)`).run('store_b', 'متجر الفجر', 'أثاث');

  sqlite.prepare(`INSERT INTO products (id, store_id, name, price, image_data, is_available) VALUES (?, ?, ?, ?, ?, ?)`).run('p1', 'store_a', 'جاكيت', 500, '', 1);
  sqlite.prepare(`INSERT INTO products (id, store_id, name, price, image_data, is_available) VALUES (?, ?, ?, ?, ?, ?)`).run('p2', 'store_a', 'حذاء', 400, '', 1);

  const merchantA = { id: 'u_a', role: 'merchant', store_id: 'store_a' };
  const merchantB = { id: 'u_b', role: 'merchant', store_id: 'store_b' };

  // 1. Capture cart with consent
  const rCap = await callRoute('POST', 'stores/store_a/abandoned-carts', {
    customer_name: 'أحمد علي',
    customer_phone: '01012345678',
    consent_contact: true,
    abandon_after_minutes: 30,
    items: [
      { product_id: 'p1', quantity: 1 },
      { product_id: 'p2', quantity: 1 },
    ],
  });
  assert.equal(rCap.status, 201);
  const cartId = rCap.data.cart_id;
  const token = rCap.data.recovery_token;

  // Cross-tenant block
  const rCross = await callRoute('GET', 'stores/store_a/abandoned-carts', undefined, merchantB);
  assert.equal(rCross.status, 403);

  // 2. Reminder BEFORE 30-min abandonment threshold -> blocked (409)
  const createdMs = Date.now();
  const rTooSoon = await callRoute(
    'POST',
    `stores/store_a/abandoned-carts/${cartId}/remind`,
    { idempotency_key: 'rem-early' },
    merchantA,
    createdMs + 5 * 60000
  );
  assert.equal(rTooSoon.status, 409, 'Reminder before abandonment threshold must be blocked');

  // 3. Reminder AFTER 30-min threshold -> succeeds + idempotent duplicate blocked from double-sending!
  const afterThreshold = createdMs + 45 * 60000;
  const rRem1 = await callRoute(
    'POST',
    `stores/store_a/abandoned-carts/${cartId}/remind`,
    { idempotency_key: 'rem-1' },
    merchantA,
    afterThreshold
  );
  assert.equal(rRem1.status, 200);
  assert.equal(rRem1.data.reminder_count, 1);
  assert.ok(rRem1.data.whatsapp_url.startsWith('https://wa.me/201012345678'));

  const rRem1Dup = await callRoute(
    'POST',
    `stores/store_a/abandoned-carts/${cartId}/remind`,
    { idempotency_key: 'rem-1' },
    merchantA,
    afterThreshold
  );
  assert.equal(rRem1Dup.status, 200);
  assert.equal(rRem1Dup.data.deduplicated, true, 'Duplicate reminder idempotency_key must not resend');

  // 4. Recovery link re-checks LIVE price change (p1: 500 -> 650) and unavailability (p2 -> out of stock)!
  sqlite.prepare(`UPDATE products SET price = 650 WHERE id = 'p1'`).run();
  sqlite.prepare(`UPDATE products SET is_available = 0 WHERE id = 'p2'`).run();
  const rRec = await callRoute('GET', `stores/store_a/abandoned-carts/recover?token=${token}`);
  assert.equal(rRec.status, 200);
  assert.equal(rRec.data.has_price_changes, true, 'Must detect live price change on recovery');
  assert.equal(rRec.data.has_unavailable_items, true, 'Must detect out-of-stock item on recovery');
  assert.equal(rRec.data.live_total, 650, 'Live total must reflect current price and exclude unavailable items');

  // 5. Order placed after recovery click -> attributed to 'reminder_click' AND stops further reminders!
  const recResult = await acMod.markAbandonedCartRecoveredOnOrder(DB, {
    storeId: 'store_a',
    orderId: 'ord-rec-1',
    customerPhone: '01012345678',
    recoveryToken: token,
    nowMs: afterThreshold + 60000,
  });
  assert.equal(recResult.recovered, true);
  assert.equal(recResult.recovery_source, 'reminder_click');

  const rAfterPurchase = await callRoute(
    'POST',
    `stores/store_a/abandoned-carts/${cartId}/remind`,
    { idempotency_key: 'rem-after-purchase' },
    merchantA,
    afterThreshold + 120000
  );
  assert.equal(rAfterPurchase.status, 409, 'Reminders MUST stop immediately after order completion');

  // 6. Unsubscribe / Opt-out immediately blocks reminders even if queued!
  const rCap2 = await callRoute('POST', 'stores/store_a/abandoned-carts', {
    customer_name: 'سارة',
    customer_phone: '01199998888',
    consent_contact: true,
    items: [{ product_id: 'p1', quantity: 1 }],
  });
  const cart2Id = rCap2.data.cart_id;
  const token2 = rCap2.data.recovery_token;

  const rUnsub = await callRoute('POST', 'stores/store_a/abandoned-carts/unsubscribe', { token: token2 });
  assert.equal(rUnsub.status, 200);
  assert.equal(rUnsub.data.unsubscribed, true);

  const rAfterUnsub = await callRoute(
    'POST',
    `stores/store_a/abandoned-carts/${cart2Id}/remind`,
    { idempotency_key: 'rem-after-unsub' },
    merchantA,
    afterThreshold
  );
  assert.equal(rAfterUnsub.status, 409, 'Reminders MUST be strictly blocked after opt-out');

  // 7. Organic purchase (no reminder click) separates from reminder recovery!
  const rCap3 = await callRoute('POST', 'stores/store_a/abandoned-carts', {
    customer_name: 'كريم',
    customer_phone: '01277776666',
    consent_contact: true,
    items: [{ product_id: 'p1', quantity: 1 }],
  });
  assert.equal(rCap3.status, 201);
  const organicRes = await acMod.markAbandonedCartRecoveredOnOrder(DB, {
    storeId: 'store_a',
    orderId: 'ord-org-1',
    customerPhone: '01277776666',
    nowMs: afterThreshold,
  });
  assert.equal(organicRes.recovered, true);
  assert.equal(organicRes.recovery_source, 'organic', 'Natural purchase without reminder click must be attributed as organic');

  // Verify stats split cleanly
  const rStats = await callRoute('GET', 'stores/store_a/abandoned-carts', undefined, merchantA, afterThreshold);
  assert.equal(rStats.data.stats.recovered_via_reminder, 1);
  assert.equal(rStats.data.stats.recovered_organic, 1);
  assert.equal(rStats.data.stats.opted_out_count, 1);

  console.log('Task 275 (Abandoned Carts, Consent, Opt-Out, Live Price/Stock Recovery & Attribution) tests PASSED.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
