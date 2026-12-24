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
for (const file of [
  '0001_initial_schema.sql',
  '0009_order_notes.sql',
  '0022_product_reviews.sql',
]) {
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
  async batch(statements) {
    sqlite.exec('BEGIN');
    try {
      const out = [];
      for (const s of statements) out.push(await s.run());
      sqlite.exec('COMMIT');
      return out;
    } catch (err) {
      sqlite.exec('ROLLBACK');
      throw err;
    }
  },
};

const reviewsMod = load('matjari/lib/product-reviews.ts');
const HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };

async function callRoute(method, apiPath, body, actor = null) {
  const req = new Request(`https://daidarsoluations.com/api/store/${apiPath}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res = await reviewsMod.productReviewRoutes(req, DB, actor, apiPath, HEADERS);
  assert.ok(res, `Expected route to handle ${method} ${apiPath}`);
  const data = await res.json();
  return { status: res.status, data };
}

(async () => {
  // Seed two isolated stores, products, and orders
  sqlite.prepare(`INSERT INTO stores (id, name, activity_type) VALUES (?, ?, ?)`).run('store_a', 'متجر النيل', 'ملابس');
  sqlite.prepare(`INSERT INTO stores (id, name, activity_type) VALUES (?, ?, ?)`).run('store_b', 'متجر الفجر', 'أثاث');

  sqlite.prepare(`INSERT INTO products (id, store_id, name, price, image_data) VALUES (?, ?, ?, ?, ?)`).run(
    'prod_a1', 'store_a', 'جاكيت شتوي', 850, 'data:image/png;base64,AAAA'
  );
  sqlite.prepare(`INSERT INTO products (id, store_id, name, price, image_data) VALUES (?, ?, ?, ?, ?)`).run(
    'prod_a2', 'store_a', 'حذاء رياضي', 600, 'data:image/png;base64,AAAA'
  );
  sqlite.prepare(`INSERT INTO products (id, store_id, name, price, image_data) VALUES (?, ?, ?, ?, ?)`).run(
    'prod_b1', 'store_b', 'طاولة خشب', 2200, 'data:image/png;base64,AAAA'
  );

  // Eligible delivered order for prod_a1
  sqlite.prepare(`INSERT INTO orders (id, store_id, customer_name, customer_phone, customer_address, items_json, total_price, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'ORD-1001',
    'store_a',
    'أحمد محمد علي',
    '01012345678',
    'القاهرة - مدينة نصر',
    JSON.stringify([{ product: { id: 'prod_a1', name: 'جاكيت شتوي' }, quantity: 1 }]),
    850,
    'delivered'
  );

  // Eligible shipped order for prod_a1 (second buyer)
  sqlite.prepare(`INSERT INTO orders (id, store_id, customer_name, customer_phone, items_json, total_price, status) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    'ORD-1002',
    'store_a',
    'سارة حسن',
    '+20 11 9876 5432',
    JSON.stringify([{ product_id: 'prod_a1', quantity: 2 }]),
    1700,
    'shipped'
  );

  // Ineligible: still 'new'
  sqlite.prepare(`INSERT INTO orders (id, store_id, customer_name, customer_phone, items_json, total_price, status) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    'ORD-NEW',
    'store_a',
    'كريم سامي',
    '01200001111',
    JSON.stringify([{ product_id: 'prod_a1', quantity: 1 }]),
    850,
    'new'
  );

  // Ineligible: cancelled
  sqlite.prepare(`INSERT INTO orders (id, store_id, customer_name, customer_phone, items_json, total_price, status) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    'ORD-CANCEL',
    'store_a',
    'منى طارق',
    '01500002222',
    JSON.stringify([{ product_id: 'prod_a1', quantity: 1 }]),
    850,
    'cancelled'
  );

  // Order belonging to store_b
  sqlite.prepare(`INSERT INTO orders (id, store_id, customer_name, customer_phone, items_json, total_price, status) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    'ORD-B1',
    'store_b',
    'طارق محمود',
    '01055556666',
    JSON.stringify([{ product_id: 'prod_b1', quantity: 1 }]),
    2200,
    'delivered'
  );

  const merchantA = { id: 'u_a', role: 'merchant', store_id: 'store_a' };
  const merchantB = { id: 'u_b', role: 'merchant', store_id: 'store_b' };

  // 1. Ineligible buyers rejected
  const rWrongOrder = await callRoute('POST', 'stores/store_a/products/prod_a1/reviews', {
    order_id: 'ORD-NOPE',
    customer_phone: '01012345678',
    rating: 5,
    comment: 'تقييم وهمي',
  });
  assert.equal(rWrongOrder.status, 403, 'Non-existent order must be rejected');

  const rWrongPhone = await callRoute('POST', 'stores/store_a/products/prod_a1/reviews', {
    order_id: 'ORD-1001',
    customer_phone: '01099999999',
    rating: 5,
  });
  assert.equal(rWrongPhone.status, 403, 'Wrong phone must be rejected');

  const rNewOrder = await callRoute('POST', 'stores/store_a/products/prod_a1/reviews', {
    order_id: 'ORD-NEW',
    customer_phone: '01200001111',
    rating: 5,
  });
  assert.equal(rNewOrder.status, 403, 'Unshipped new order must be rejected');

  const rCancelOrder = await callRoute('POST', 'stores/store_a/products/prod_a1/reviews', {
    order_id: 'ORD-CANCEL',
    customer_phone: '01500002222',
    rating: 4,
  });
  assert.equal(rCancelOrder.status, 403, 'Cancelled order must be rejected');

  const rWrongProduct = await callRoute('POST', 'stores/store_a/products/prod_a2/reviews', {
    order_id: 'ORD-1001',
    customer_phone: '01012345678',
    rating: 5,
  });
  assert.equal(rWrongProduct.status, 403, 'Order without this product must be rejected');

  const rCrossStoreOrder = await callRoute('POST', 'stores/store_a/products/prod_a1/reviews', {
    order_id: 'ORD-B1',
    customer_phone: '01055556666',
    rating: 5,
  });
  assert.equal(rCrossStoreOrder.status, 403, 'Cross-store order must be rejected');

  // 2. Eligible buyer with XSS payload + international phone format -> 201, sanitized, masked privacy
  const rOk1 = await callRoute('POST', 'stores/store_a/products/prod_a1/reviews', {
    order_id: 'ORD-1001',
    customer_phone: '+20 10-1234-5678',
    rating: 5,
    comment: '<script>alert("xss")</script><img src=x onerror=alert(1)> خامة ممتازة وتوصيل سريع',
  });
  assert.equal(rOk1.status, 201, 'Eligible buyer review should succeed');
  assert.equal(rOk1.data.review.reviewer_label, 'أحمد م.', 'Customer name must be privacy-masked');
  assert.equal(rOk1.data.review.verified_purchase, true);
  assert.ok(!rOk1.data.review.comment.includes('<script'), 'XSS script tag must be stripped');
  assert.ok(!rOk1.data.review.comment.includes('<img'), 'XSS img tag must be stripped');
  assert.ok(!rOk1.data.review.comment.includes('onerror='), 'XSS handler must be stripped');
  assert.ok(rOk1.data.review.comment.includes('خامة ممتازة وتوصيل سريع'), 'Clean Arabic text preserved');
  assert.equal(rOk1.data.review.customer_phone, undefined, 'Phone must never be exposed publicly');
  assert.equal(rOk1.data.review.order_id, undefined, 'Order ID must never be exposed publicly');
  assert.equal(rOk1.data.summary.average_rating, 5);
  assert.equal(rOk1.data.summary.published_count, 1);

  // 3. Duplicate submission on same (store, product, order) -> 409
  const rDup = await callRoute('POST', 'stores/store_a/products/prod_a1/reviews', {
    order_id: 'ORD-1001',
    customer_phone: '01012345678',
    rating: 4,
    comment: 'تكرار',
  });
  assert.equal(rDup.status, 409, 'Duplicate review for same order+product must be rejected');

  // 4. Second buyer submits 1-star negative review -> average becomes (5 + 1) / 2 = 3.0
  const rOk2 = await callRoute('POST', 'stores/store_a/products/prod_a1/reviews', {
    order_id: 'ORD-1002',
    customer_phone: '01198765432',
    rating: 1,
    comment: 'المقاس كان أصغر من المتوقع',
  });
  assert.equal(rOk2.status, 201);
  assert.equal(rOk2.data.review.reviewer_label, 'سارة ح.');
  assert.equal(rOk2.data.summary.average_rating, 3);
  assert.equal(rOk2.data.summary.published_count, 2);
  const review2Id = rOk2.data.review.id;

  // 5. Cross-tenant isolation: Merchant B cannot list, moderate, or read audit of Store A
  const rTenantList = await callRoute('GET', 'stores/store_a/reviews', undefined, merchantB);
  assert.equal(rTenantList.status, 403, 'Merchant B must be blocked from Store A reviews');

  const rTenantMod = await callRoute(
    'PUT',
    `stores/store_a/reviews/${review2Id}/moderate`,
    { action: 'reply', reply: 'محاولة اختراق' },
    merchantB
  );
  assert.equal(rTenantMod.status, 403, 'Merchant B must be blocked from moderating Store A');

  const rTenantAudit = await callRoute(
    'GET',
    `stores/store_a/reviews/${review2Id}/audit`,
    undefined,
    merchantB
  );
  assert.equal(rTenantAudit.status, 403, 'Merchant B must be blocked from Store A audit logs');

  // 6. Anti-censorship moderation: hiding without valid policy category or short note -> 400
  const rBadHide = await callRoute(
    'PUT',
    `stores/store_a/reviews/${review2Id}/moderate`,
    { action: 'hide', reason_category: 'negative', note: 'لا يعجبني' },
    merchantA
  );
  assert.equal(rBadHide.status, 400, 'Hiding a review merely for being negative must be rejected');

  // 7. Public report + Merchant reply + Policy hide + Average recalculation + Audit trail
  const rReport = await callRoute('POST', `stores/store_a/reviews/${review2Id}/report`, {
    reason: 'محتوى غير مرتبط بالمنتج',
  });
  assert.equal(rReport.status, 200);

  const rReply = await callRoute(
    'PUT',
    `stores/store_a/reviews/${review2Id}/moderate`,
    { action: 'reply', reply: 'نعتذر عن ذلك، تواصل معنا للاستبدال المجاني' },
    merchantA
  );
  assert.equal(rReply.status, 200);
  assert.equal(rReply.data.review.merchant_reply, 'نعتذر عن ذلك، تواصل معنا للاستبدال المجاني');

  const rHide = await callRoute(
    'PUT',
    `stores/store_a/reviews/${review2Id}/moderate`,
    { action: 'hide', reason_category: 'spam', note: 'تقييم مكرر يحتوي روابط خارجية مخالفة' },
    merchantA
  );
  assert.equal(rHide.status, 200);
  assert.equal(rHide.data.product_summary.published_count, 1, 'Hidden review must be excluded from published count');
  assert.equal(rHide.data.product_summary.average_rating, 5, 'Average must recalculate from published reviews only');

  // Public storefront now sees only 1 published review and average 5.0
  const rPublic = await callRoute('GET', 'stores/store_a/products/prod_a1/reviews');
  assert.equal(rPublic.status, 200);
  assert.equal(rPublic.data.reviews.length, 1);
  assert.equal(rPublic.data.summary.average_rating, 5);

  // Batch summaries map reflects published-only average
  const rSummaries = await callRoute('GET', 'stores/store_a/review-summaries');
  assert.equal(rSummaries.status, 200);
  assert.deepEqual(rSummaries.data.summaries['prod_a1'], { average_rating: 5, published_count: 1 });

  // Restore review -> average returns to 3.0 and count to 2
  const rRestore = await callRoute(
    'PUT',
    `stores/store_a/reviews/${review2Id}/moderate`,
    { action: 'restore', note: 'بعد المراجعة ثبت أنه تقييم حقيقي' },
    merchantA
  );
  assert.equal(rRestore.status, 200);
  assert.equal(rRestore.data.product_summary.published_count, 2);
  assert.equal(rRestore.data.product_summary.average_rating, 3);

  // Audit log records every single moderation action
  const rAudit = await callRoute('GET', `stores/store_a/reviews/${review2Id}/audit`, undefined, merchantA);
  assert.equal(rAudit.status, 200);
  const actions = rAudit.data.logs.map((l) => l.action);
  for (const expected of ['created', 'reported', 'replied', 'hidden', 'restored']) {
    assert.ok(actions.includes(expected), `Audit log must contain action '${expected}'`);
  }

  console.log('Task 304 (Product Reviews & Moderation) tests PASSED (all assertions green).');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
