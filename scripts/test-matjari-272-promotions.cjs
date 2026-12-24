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
for (const file of ['0001_initial_schema.sql', '0025_store_promotions.sql']) {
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

const promoMod = load('matjari/lib/promotions.ts');
const HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };

async function callRoute(method, apiPath, body, actor = null, nowMs = Date.parse('2026-12-24T12:00:00Z')) {
  const req = new Request(`https://daidarsoluations.com/api/store/${apiPath}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res = await promoMod.promotionRoutes(req, DB, actor, apiPath, HEADERS, nowMs);
  assert.ok(res, `Expected route to handle ${method} ${apiPath}`);
  const data = await res.json();
  return { status: res.status, data };
}

(async () => {
  sqlite.prepare(`INSERT INTO stores (id, name, activity_type) VALUES (?, ?, ?)`).run('store_a', 'متجر النيل', 'ملابس');
  sqlite.prepare(`INSERT INTO stores (id, name, activity_type) VALUES (?, ?, ?)`).run('store_b', 'متجر الفجر', 'أثاث');

  sqlite.prepare(`INSERT INTO products (id, store_id, name, price, image_data) VALUES (?, ?, ?, ?, ?)`).run(
    'prod_a1', 'store_a', 'جاكيت', 500, 'data:image/png;base64,AAAA'
  );
  sqlite.prepare(`INSERT INTO products (id, store_id, name, price, image_data) VALUES (?, ?, ?, ?, ?)`).run(
    'prod_a2', 'store_a', 'منتج مستثنى', 300, 'data:image/png;base64,AAAA'
  );

  const merchantA = { id: 'u_a', role: 'merchant', store_id: 'store_a' };
  const merchantB = { id: 'u_b', role: 'merchant', store_id: 'store_b' };

  // 1. Cross-tenant isolation
  const rCross = await callRoute('POST', 'stores/store_a/coupons', { code: 'HACK10', discount_type: 'percent', discount_value: 10 }, merchantB);
  assert.equal(rCross.status, 403, 'Merchant B must be blocked from creating Store A coupons');

  // 2. Percentage coupon with cap (20% capped at 150, min order 400, excludes prod_a2)
  const rCreatePct = await callRoute(
    'POST',
    'stores/store_a/coupons',
    {
      code: 'WINTER20',
      discount_type: 'percent',
      discount_value: 20,
      min_order_amount: 400,
      max_discount_amount: 150,
      max_uses: 1,
      starts_at: '2026-12-01',
      ends_at: '2026-12-31',
      excluded_product_ids: ['prod_a2'],
    },
    merchantA
  );
  assert.equal(rCreatePct.status, 201);
  const couponId = rCreatePct.data.coupon.id;

  // Validate on 2x prod_a1 (1000 subtotal): 20% = 200 -> capped at 150 -> final 850
  const rValPct = await callRoute('POST', 'stores/store_a/coupons/validate', {
    code: 'winter20',
    items: [{ product_id: 'prod_a1', quantity: 2 }],
  });
  assert.equal(rValPct.status, 200);
  assert.equal(rValPct.data.valid, true);
  assert.equal(rValPct.data.subtotal, 1000);
  assert.equal(rValPct.data.discount_amount, 150);
  assert.equal(rValPct.data.final_total, 850);

  // Excluded product only -> rejected in Arabic
  const rValExcl = await callRoute('POST', 'stores/store_a/coupons/validate', {
    code: 'WINTER20',
    items: [{ product_id: 'prod_a2', quantity: 2 }],
  });
  assert.equal(rValExcl.status, 400);
  assert.equal(rValExcl.data.valid, false);
  assert.ok(rValExcl.data.error.includes('لا ينطبق'));

  // Expired date -> rejected in Arabic
  const rValExpired = await callRoute(
    'POST',
    'stores/store_a/coupons/validate',
    { code: 'WINTER20', items: [{ product_id: 'prod_a1', quantity: 2 }] },
    null,
    Date.parse('2027-01-05T12:00:00Z')
  );
  assert.equal(rValExpired.status, 400);
  assert.ok(rValExpired.data.error.includes('انتهت صلاحية'));

  // Multi-coupon stacking rejected
  const rStack = await callRoute('POST', 'stores/store_a/coupons/validate', {
    code: 'WINTER20',
    codes: ['WINTER20', 'BIG500'],
    items: [{ product_id: 'prod_a1', quantity: 2 }],
  });
  assert.equal(rStack.status, 400);

  // 3. Fixed coupon larger than order subtotal -> NEVER negative total!
  const rCreateBig = await callRoute(
    'POST',
    'stores/store_a/coupons',
    { code: 'BIG500', discount_type: 'fixed', discount_value: 500 },
    merchantA
  );
  assert.equal(rCreateBig.status, 201);
  const rValBig = await callRoute('POST', 'stores/store_a/coupons/validate', {
    code: 'BIG500',
    items: [{ product_id: 'prod_a2', quantity: 1 }], // subtotal 300
  });
  assert.equal(rValBig.status, 200);
  assert.equal(rValBig.data.discount_amount, 300);
  assert.equal(rValBig.data.final_total, 0, 'Final total must NEVER be negative');

  // 4. Concurrency test on last remaining coupon (max_uses = 1)
  const [red1, red2] = await Promise.all([
    promoMod.redeemCouponAtomically(DB, {
      couponId,
      storeId: 'store_a',
      orderId: 'ord-race-1',
      couponCode: 'WINTER20',
      subtotal: 1000,
      discount: 150,
      finalTotal: 850,
    }),
    promoMod.redeemCouponAtomically(DB, {
      couponId,
      storeId: 'store_a',
      orderId: 'ord-race-2',
      couponCode: 'WINTER20',
      subtotal: 1000,
      discount: 150,
      finalTotal: 850,
    }),
  ]);
  const succeeded = [red1, red2].filter((r) => r.redeemed).length;
  assert.equal(succeeded, 1, 'Exactly ONE concurrent redemption of the last coupon must succeed');

  // 5. Partial refund calculation on a discounted order (1000 subtotal, 200 discount, returning 500 -> refund 400)
  const refundAmt = promoMod.calculatePartialRefundAmount({
    eligibleSubtotal: 1000,
    orderDiscount: 200,
    returnedEligibleSubtotal: 500,
  });
  assert.equal(refundAmt, 400, 'Partial refund must deduct proportional share of coupon discount');

  console.log('Task 272 (Promotions & Coupons Engine, Concurrency & Partial Refund) tests PASSED.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
