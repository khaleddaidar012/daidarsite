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
        const base = path.resolve(path.dirname(resolved), n);
        if (fs.existsSync(base + '.ts')) return load(base + '.ts');
        if (fs.existsSync(path.join(base, 'index.ts'))) return load(path.join(base, 'index.ts'));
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
  '0013_trial_and_soft_delete.sql',
  '0014_orders_idempotency_and_analytics.sql',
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

const auth = load('matjari/lib/auth.ts');
const { onRequest } = load('matjari/functions/api/[[route]].ts', { '../../lib/auth': auth });
const conv = load('shared/conversion-events.ts');

const call = (route, method = 'GET', body, cookie = '', origin = 'https://test.example', ip = '127.0.0.1') =>
  onRequest({
    env: { DB },
    request: new Request('https://test.example/api/' + route, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
        Origin: origin,
        'CF-Connecting-IP': ip,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  });

const jsonOk = async (res) => {
  const txt = await res.clone().text();
  assert.equal(res.status, 200, txt);
  return JSON.parse(txt);
};
const cookieOf = (res) => (res.headers.get('set-cookie') || '').split(';')[0];

async function run() {
  // ── 1. Unit checks for M15 PII scrubbing & event contract ──
  const scrubbedMeta = conv.sanitizeEventMeta({
    locale: 'ar',
    source_cta: 'hero_primary',
    email: 'secret@example.com',
    phone: '01012345678',
    token: 'eyJhbGciOiJIUzI1NiJ9.payload.sig',
    channel: 'mailto:bad@example.com',
    plan_tier: '01099887766',
  });
  assert.deepEqual(scrubbedMeta, { locale: 'ar', source_cta: 'hero_primary' });

  const scrubbedUtm = conv.sanitizeEventUtm({
    utm_source: 'facebook',
    utm_campaign: 'matjari-dec',
    utm_medium: 'user@email.com',
    utm_term: 'https://evil.example/x',
    utm_content: '01012345678',
  });
  assert.deepEqual(scrubbedUtm, { utm_source: 'facebook', utm_campaign: 'matjari-dec' });

  // ── 2. Setup Super Admin & Test Merchant ──
  const adminHash = await auth.passwordHash('AdminWave4Pass123!');
  sqlite.prepare("INSERT INTO users(id,username,email,password,role,is_active) VALUES('adm-w4','adminw4','admin@w4.test',?,'super_admin',1)").run(adminHash);
  const adminRes = await call('auth/login', 'POST', { username: 'adminw4', password: 'AdminWave4Pass123!' }, '', 'https://test.example', '10.1.0.1');
  await jsonOk(adminRes);
  const adminCookie = cookieOf(adminRes);

  // Client funnel events + PII rejection + internal/demo/test isolation
  for (const forbidden of ['store_created', 'first_product_added', 'trial_published', 'first_real_order', 'payment_proof_submitted', 'paid_activated']) {
    assert.equal((await call('events', 'POST', { event_name: forbidden })).status, 403);
  }
  assert.equal((await call('events', 'POST', { event_name: 'made_up_event' })).status, 400);

  const analyticsCookie = 'matjari_growth_consent=analytics; matjari_growth_context=' + encodeURIComponent(JSON.stringify({
    visitor: crypto.randomUUID(), session: crypto.randomUUID(), first: { utm_source: 'facebook' },
    last: { utm_source: 'facebook', utm_campaign: 'launch-q4', utm_medium: 'bad@email.com' },
    landing: '/ar/hub/stores', browser: 'facebook', device: 'mobile',
  }));
  const ev1 = await jsonOk(
    await call('events', 'POST', {
      event_name: 'campaign_visit',
      dedupe_key: 'visit:sess-1',
      utm: { utm_source: 'facebook', utm_campaign: 'launch-q4', utm_medium: 'bad@email.com' },
      meta: { locale: 'ar', password: 'secret', customer_name: 'Ali' },
    }, analyticsCookie)
  );
  assert.equal(ev1.recorded, true);
  // Replay with same dedupe_key -> deduplicated!
  const ev1Replay = await jsonOk(
    await call('events', 'POST', { event_name: 'campaign_visit', dedupe_key: 'visit:sess-1' })
  );
  assert.equal(ev1Replay.deduplicated, true);
  const keyWithDigits = 'store_previewed:global:12345678-1234-4321-9876-123456789012';
  assert.equal((await jsonOk(await call('events','POST',{event_name:'store_previewed',dedupe_key:keyWithDigits}))).recorded,true);
  assert.equal((await jsonOk(await call('events','POST',{event_name:'store_previewed',dedupe_key:keyWithDigits}))).deduplicated,true);

  // Admin internal event + demo event + test event -> excluded from real funnel counts!
  await jsonOk(await call('events', 'POST', { event_name: 'campaign_visit', dedupe_key: 'visit:admin-1' }, adminCookie));
  await jsonOk(await call('events', 'POST', { event_name: 'demo_opened', dedupe_key: 'demo:sess-1', is_demo: true }));
  await jsonOk(await call('events', 'POST', { event_name: 'start_clicked', dedupe_key: 'start:test-1', is_test: true }));
  await jsonOk(await call('events', 'POST', { event_name: 'start_clicked', dedupe_key: 'start:real-1', utm: { utm_source: 'facebook', utm_campaign: 'launch-q4' } }));

  // Verify stored row has zero PII
  const storedVisit = sqlite.prepare("SELECT * FROM conversion_events WHERE dedupe_key='visit:sess-1'").get();
  assert.equal(storedVisit.utm_source, 'facebook');
  assert.equal(storedVisit.utm_campaign, 'launch-q4');
  assert.equal(storedVisit.utm_medium, null);
  assert.equal(storedVisit.meta_json, JSON.stringify({ locale: 'ar' }));

  // ── 3. Register merchant, add 2 products, verify draft blocks real orders but allows isolated test order ──
  const reg = await call(
    'auth/register',
    'POST',
    {
      store_name: 'متجر اختبار الموجة الرابعة',
      activity_type: 'أحذية',
      whatsapp_number: '01022334455',
      email: 'w4-merchant@example.com',
      username: 'w4merchant',
      password: 'Password123!',
      utm: { utm_source: 'facebook', utm_campaign: 'launch-q4' },
    },
    '',
    'https://test.example',
    '10.1.0.2'
  );
  const regData = await jsonOk(reg);
  const mCookie = cookieOf(reg);
  const storeId = regData.store.id;

  const p1 = await jsonOk(await call('products', 'POST', { store_id: storeId, name: 'حذاء رياضي', price: 600, image_data: 'https://example.com/shoe1.png' }, mCookie));
  const p2 = await jsonOk(await call('products', 'POST', { store_id: storeId, name: 'حذاء رسمي', price: 850, image_data: 'https://example.com/shoe2.png' }, mCookie));

  // Verify auto-trial started on signup, then temporarily pause to awaiting_activation to verify draft blocks real guest orders
  assert.equal(regData.store.is_active, 1);
  assert.equal(regData.store.effective_status, 'trial');
  const savedSub = sqlite.prepare('SELECT id,status,start_date,end_date FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').get(storeId);
  sqlite.prepare('UPDATE stores SET is_active=0 WHERE id=?').run(storeId);
  sqlite.prepare("UPDATE subscriptions SET status='awaiting_activation' WHERE id=?").run(savedSub.id);

  // Draft store blocks real guest order (403)
  assert.equal(
    (await call('orders', 'POST', {
      store_id: storeId,
      customer_name: 'ضيف',
      customer_phone: '01099001122',
      items: [{ product: { id: p1.product.id }, quantity: 1 }],
      total_price: 600,
    })).status,
    403
  );
  // Anonymous buyer CANNOT submit is_test=true (403)
  assert.equal(
    (await call('orders', 'POST', {
      store_id: storeId,
      customer_name: 'ضيف',
      customer_phone: '01099001122',
      items: [{ product: { id: p1.product.id }, quantity: 1 }],
      total_price: 600,
      is_test: true,
    })).status,
    403
  );

  // Owner CAN submit isolated test order even in draft state; NEVER enters orders table or analytics!
  const testOrder = await jsonOk(
    await call(
      'orders',
      'POST',
      {
        store_id: storeId,
        customer_name: 'اختبار المالك',
        customer_phone: '01022334455',
        items: [{ product: { id: p1.product.id }, quantity: 2 }],
        total_price: 1,
        is_test: true,
        client_request_id: 'owner-test-key-1',
      },
      mCookie
    )
  );
  assert.match(testOrder.orderId, /^test-/);
  assert.equal(testOrder.is_test, true);
  assert.equal(testOrder.total_price, 1200);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM orders WHERE store_id=?').get(storeId).n, 0);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM test_orders WHERE store_id=?').get(storeId).n, 1);
  // Owner can track test order; anonymous gets 404
  assert.equal((await call(`orders/track?id=${testOrder.orderId}&store_id=${storeId}`)).status, 404);
  const trackedTest = await jsonOk(await call(`orders/track?id=${testOrder.orderId}&store_id=${storeId}`, 'GET', undefined, mCookie));
  assert.equal(trackedTest.order.is_test, true);
  assert.equal(trackedTest.order.total_price, 1200);

  // ── 4. Restore 14-day Trial -> Real Guest Checkout + Retry Idempotency + Live Tracking ──
  sqlite.prepare('UPDATE stores SET is_active=1 WHERE id=?').run(storeId);
  sqlite.prepare("UPDATE subscriptions SET status='trial' WHERE id=?").run(savedSub.id);
  await jsonOk(await call('trial/publish', 'POST', { consent: true }, mCookie));

  const guestPayload = {
    store_id: storeId,
    customer_name: 'سارة محمود',
    customer_phone: '01155667788',
    customer_address: '', // optional when not needed for delivery!
    items: [
      { product: { id: p1.product.id, price: 0 }, quantity: 1 },
      { product: { id: p2.product.id, price: 0 }, quantity: 2 },
    ],
    total_price: 0, // tampered client total -> server MUST compute 600 + 1700 = 2300
    client_request_id: 'guest-idem-001',
    utm: { utm_source: 'facebook', utm_campaign: 'launch-q4' },
  };
  const realOrder1 = await jsonOk(await call('orders', 'POST', guestPayload));
  assert.match(realOrder1.orderId, /^ord-/);
  assert.equal(realOrder1.total_price, 2300);
  assert.equal(realOrder1.is_test, false);
  assert.equal(realOrder1.deduplicated, undefined);

  // Retry with SAME client_request_id -> deduplicated, exact same orderId, still 1 order in DB!
  const realOrder1Retry = await jsonOk(await call('orders', 'POST', guestPayload));
  assert.equal(realOrder1Retry.orderId, realOrder1.orderId);
  assert.equal(realOrder1Retry.deduplicated, true);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM orders WHERE store_id=?').get(storeId).n, 1);

  // Live buyer tracking returns status with ZERO PII!
  const track1 = await jsonOk(await call(`orders/track?id=${realOrder1.orderId}&store_id=${storeId}`));
  assert.equal(track1.order.status, 'new');
  assert.equal(track1.order.total_price, 2300);
  assert.equal(track1.order.item_count, 3);
  assert.equal(track1.order.customer_phone, undefined);
  assert.equal(track1.order.customer_name, undefined);

  // Merchant updates status to shipped -> buyer tracker reflects shipped immediately!
  await jsonOk(await call(`orders?id=${realOrder1.orderId}&store_id=${storeId}`, 'PUT', { status: 'shipped' }, mCookie));
  const track2 = await jsonOk(await call(`orders/track?id=${realOrder1.orderId}&store_id=${storeId}`));
  assert.equal(track2.order.status, 'shipped');

  // Second real order -> first_real_order event stays strictly 1 (deduplicated per store)
  await jsonOk(await call('orders', 'POST', { ...guestPayload, client_request_id: 'guest-idem-002' }));
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM orders WHERE store_id=?').get(storeId).n, 2);

  // ── 5. Payment Proof Submitted vs Paid Activated (distinct & recorded strictly once!) ──
  const receipt = 'data:image/png;base64,iVBORw0KGgo=';
  const payReqRes = await call('subscription-requests', 'POST', { plan_id: 'basic', proof: receipt }, mCookie);
  assert.equal(payReqRes.status, 201);
  const payReqId = (await payReqRes.json()).request.id;

  // Before approval: payment_proof_submitted=1, paid_activated=0!
  const funnelBeforePay = await jsonOk(await call('admin/funnel?range=30d', 'GET', undefined, adminCookie));
  const stageBefore = (ev) => funnelBeforePay.funnel.stages.find((s) => s.event === ev)?.count;
  assert.equal(stageBefore('payment_proof_submitted'), 1);
  assert.equal(stageBefore('paid_activated'), 0);

  // Approve once (and replay -> 409)
  await jsonOk(await call(`admin/subscription-requests/${payReqId}/review`, 'POST', { status: 'approved' }, adminCookie));
  assert.equal((await call(`admin/subscription-requests/${payReqId}/review`, 'POST', { status: 'approved' }, adminCookie)).status, 409);

  // Non-admin blocked from funnel endpoint
  assert.equal((await call('admin/funnel?range=30d', 'GET', undefined, mCookie)).status, 403);

  // Verify complete real funnel & exclusions
  const funnelAfter = await jsonOk(await call('admin/funnel?range=30d', 'GET', undefined, adminCookie));
  const stage = (ev) => funnelAfter.funnel.stages.find((s) => s.event === ev)?.count;
  assert.equal(funnelAfter.funnel.stages.length, conv.FUNNEL_STAGE_ORDER.length);
  assert.equal(stage('campaign_visit'), 1);
  assert.equal(stage('start_clicked'), 1);
  assert.equal(stage('demo_opened'), 1);
  assert.equal(stage('store_created'), 1);
  assert.equal(stage('first_product_added'), 1);
  assert.equal(stage('order_contact_ready'), 1);
  assert.equal(stage('trial_published'), 1);
  assert.equal(stage('first_real_order'), 1);
  assert.equal(stage('payment_proof_submitted'), 1);
  assert.equal(stage('paid_activated'), 1);
  assert.equal(funnelAfter.funnel.excluded.internal, 1);
  assert.equal(funnelAfter.funnel.excluded.demo, 0);
  assert.equal(funnelAfter.funnel.excluded.test, 1);
  assert.ok(funnelAfter.funnel.utm_campaigns.some((u) => u.utm_source === 'facebook' && u.utm_campaign === 'launch-q4'));

  // ── 6. M16 Rollback safety verification for 0013 and 0014 ──
  sqlite.exec(`
    DROP INDEX IF EXISTS idx_conversion_events_name_time;
    DROP INDEX IF EXISTS idx_conversion_events_store;
    DROP INDEX IF EXISTS idx_test_orders_store;
    DROP TABLE IF EXISTS conversion_events;
    DROP TABLE IF EXISTS test_orders;
    DROP TABLE IF EXISTS order_idempotency;
    DROP INDEX IF EXISTS idx_deleted_stores_active;
    DROP INDEX IF EXISTS idx_trial_audit_store;
    DROP INDEX IF EXISTS idx_trial_claims_user;
    DROP INDEX IF EXISTS idx_trial_claims_store;
    DROP TABLE IF EXISTS deleted_stores;
    DROP TABLE IF EXISTS trial_audit_logs;
    DROP TABLE IF EXISTS trial_claims;
  `);
  // Core tables and existing store/orders/products/subscriptions remain 100% intact after rollback!
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM stores WHERE id=?').get(storeId).n, 1);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM products WHERE store_id=?').get(storeId).n, 2);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM orders WHERE store_id=?').get(storeId).n, 2);

  console.log('M14 + M15 + M16 Wave 4 tests passed (orders idempotency, isolated test orders, live tracking, 15-event funnel, PII scrubbing, and safe rollback).');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
