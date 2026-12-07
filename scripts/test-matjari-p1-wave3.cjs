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
const storeStatus = load('matjari/lib/store-status.ts');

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
  // ── 1. Unit checks for M11 Trial Countdown, Warning, Exact Expiry & Early Upgrade ──
  const now = Date.parse('2026-12-07T12:00:00.000Z');
  const twoDaysLeft = storeStatus.serializeStoreSubscription(
    { status: 'trial', start_date: '2026-11-25T12:00:00.000Z', end_date: '2026-12-09T12:00:00.000Z', price: 0 },
    true,
    now
  );
  assert.equal(twoDaysLeft.is_trial, true);
  assert.equal(twoDaysLeft.plan_tier, 'trial');
  assert.equal(twoDaysLeft.remaining_days, 2);
  assert.equal(twoDaysLeft.trial_warning, true);
  assert.equal(twoDaysLeft.trial_expired, false);

  const sixHoursLeft = storeStatus.serializeStoreSubscription(
    { status: 'trial', start_date: '2026-11-23T18:00:00.000Z', end_date: '2026-12-07T18:00:00.000Z', price: 0 },
    true,
    now
  );
  assert.equal(sixHoursLeft.remaining_hours, 6);
  assert.equal(sixHoursLeft.trial_warning, true);

  const exactExpirySub = { status: 'trial', start_date: '2026-11-23T12:00:00.000Z', end_date: '2026-12-07T12:00:00.000Z', price: 0 };
  assert.equal(storeStatus.effectiveStoreStatus(1, 1, exactExpirySub, now), 'expired');
  assert.equal(storeStatus.serializeStoreSubscription(exactExpirySub, true, now).trial_expired, true);

  // Early upgrade preserves remaining trial days without going scheduled
  const paidStart = storeStatus.computePaidStartFromCurrent(
    { status: 'trial', start_date: '2026-12-07T12:00:00.000Z', end_date: '2026-12-21T12:00:00.000Z', price: 0 },
    now
  );
  assert.equal(paidStart.startDate, '2026-12-07');
  assert.equal(storeStatus.addCalendarMonths(paidStart.baseMs, 1), '2027-01-21');

  // ── 2. Create Super Admin ──
  const adminHash = await auth.passwordHash('SuperAdminPass123!');
  sqlite.prepare("INSERT INTO users(id,username,email,password,role,is_active) VALUES('admin-1','superadmin','admin@daidar.test',?,'super_admin',1)").run(adminHash);
  const adminLogin = await call('auth/login', 'POST', { username: 'superadmin', password: 'SuperAdminPass123!' }, '', 'https://test.example', '10.0.0.1');
  await jsonOk(adminLogin);
  const adminCookie = cookieOf(adminLogin);

  // ── 3. M09: Merchant Self-Serve 14-Day Trial Publish & Draft Prep ──
  const regRes = await call(
    'auth/register',
    'POST',
    {
      store_name: 'متجر التجربة الذاتية',
      activity_type: 'إكسسوارات',
      whatsapp_number: '01012345678',
      email: 'trial-self@example.com',
      username: 'trialself',
      password: 'Password123!',
    },
    '',
    'https://test.example',
    '10.0.0.2'
  );
  const regData = await jsonOk(regRes);
  const mCookie = cookieOf(regRes);
  const selfStoreId = regData.store.id;

  assert.equal(regData.store.is_active, 0);
  assert.equal(regData.subscription.status, 'awaiting_activation');
  // Session shows trial_eligible = true
  const sessBefore = await jsonOk(await call('auth/session', 'GET', undefined, mCookie));
  assert.equal(sessBefore.store.trial_eligible, true);

  // Missing consent -> 400
  assert.equal((await call('trial/publish', 'POST', { consent: false }, mCookie)).status, 400);
  // 0 products -> 400 NO_PRODUCTS
  const noProdRes = await call('trial/publish', 'POST', { consent: true }, mCookie);
  assert.equal(noProdRes.status, 400);
  assert.equal((await noProdRes.json()).code, 'NO_PRODUCTS');

  // Draft prep: merchant CAN add first product while awaiting_activation!
  const p1 = await jsonOk(
    await call(
      'products',
      'POST',
      { store_id: selfStoreId, name: 'ساعة كلاسيك', price: 350, image_data: 'https://example.com/watch.png' },
      mCookie
    )
  );
  assert.ok(p1.product?.id);

  // Publish with spoofed future date -> server ignores client date and sets exact 14 days
  const pubData = await jsonOk(
    await call('trial/publish', 'POST', { consent: true, end_date: '2035-01-01', duration_days: 999 }, mCookie)
  );
  assert.equal(pubData.store.is_active, 1);
  assert.equal(pubData.store.effective_status, 'trial');
  assert.equal(pubData.store.trial_eligible, false);
  assert.equal(pubData.subscription.status, 'trial');
  assert.equal(pubData.subscription.is_trial, true);
  assert.equal(pubData.subscription.remaining_days, 14);
  assert.ok(!String(pubData.subscription.end_date).startsWith('2035'));

  // Idempotent double publish
  const pubAgain = await jsonOk(await call('trial/publish', 'POST', { consent: true }, mCookie));
  assert.equal(pubAgain.already_active, true);
  assert.equal(pubAgain.subscription.end_date, pubData.subscription.end_date);

  // ── 4. M11: Strict Buyer Privacy on Public Storefront API ──
  const anonStore = await jsonOk(await call(`store?id=${selfStoreId}`));
  assert.equal(anonStore.store.name, 'متجر التجربة الذاتية');
  assert.equal(anonStore.store.effective_status, undefined);
  assert.equal(anonStore.store.needs_upgrade, undefined);
  assert.equal(anonStore.store.is_paid_subscription, undefined);
  assert.equal(anonStore.store.plan_name, undefined);
  assert.equal(anonStore.store.trial_eligible, undefined);

  // Owner still sees full status
  const ownerStore = await jsonOk(await call(`store?id=${selfStoreId}`, 'GET', undefined, mCookie));
  assert.equal(ownerStore.store.effective_status, 'trial');
  assert.equal(ownerStore.store.needs_upgrade, true);

  // PublicStorefront source guard: UpgradeBanner must be gated by isStoreOwner
  const storefrontSrc = fs.readFileSync('matjari/src/components/PublicStorefront.tsx', 'utf8');
  assert.match(storefrontSrc, /store && needsUpgrade && isStoreOwner && !isDemo/);

  // Real buyer order works during active trial
  const placed = await jsonOk(
    await call('orders', 'POST', {
      store_id: selfStoreId,
      customer_name: 'مشتري تجريبي',
      customer_phone: '01099887766',
      customer_address: 'القاهرة',
      items: [{ product: { id: p1.product.id }, quantity: 2 }],
      total_price: 700,
    })
  );
  assert.ok(placed.orderId);

  // ── 5. M11: Early Upgrade During Active Trial Preserves Remaining Days ──
  const receipt = 'data:image/png;base64,iVBORw0KGgo=';
  const payReqRes = await call('subscription-requests', 'POST', { features: ['main_store'], proof: receipt }, mCookie);
  assert.equal(payReqRes.status, 201);
  const payReqId = (await payReqRes.json()).request.id;
  const trialEndBeforeUpgrade = pubData.subscription.end_date;
  await jsonOk(await call(`admin/subscription-requests/${payReqId}/review`, 'POST', { status: 'approved' }, adminCookie));
  const upgradedSession = await jsonOk(await call('auth/session', 'GET', undefined, mCookie));
  assert.equal(upgradedSession.store.effective_status, 'active');
  assert.equal(upgradedSession.store.is_paid_subscription, true);
  assert.equal(upgradedSession.subscription.is_paid, true);
  // Paid end date must be > 35 days from now (14 trial days + 1 month!)
  const diffDays = (Date.parse(upgradedSession.subscription.end_date) - Date.now()) / 86400000;
  assert.ok(diffDays > 38, `Expected paid end_date to preserve remaining trial days, got ${diffDays.toFixed(1)} days (trial was ${trialEndBeforeUpgrade}, new end ${upgradedSession.subscription.end_date})`);

  // ── 6. M10: Admin Trial on Create (OFF vs ON), Activate Later, Separate Extend ──
  const offCreated = await jsonOk(
    await call(
      'admin/merchants',
      'POST',
      {
        store_name: 'متجر بدون تجربة',
        activity_type: 'أحذية',
        whatsapp_number: '01055551111',
        username: 'admin-off-store',
        password: 'Password123!',
      },
      adminCookie
    )
  );
  assert.equal(offCreated.merchant.store.is_active, 0);
  assert.equal(offCreated.merchant.subscription.status, 'awaiting_activation');
  assert.equal(offCreated.merchant.trial_eligible, true);

  const onCreated = await jsonOk(
    await call(
      'admin/merchants',
      'POST',
      {
        store_name: 'متجر بتجربة إدارية',
        activity_type: 'عطور',
        whatsapp_number: '01055552222',
        username: 'admin-on-store',
        password: 'Password123!',
        activate_trial: true,
      },
      adminCookie
    )
  );
  assert.equal(onCreated.merchant.store.is_active, 1);
  assert.equal(onCreated.merchant.store.effective_status, 'trial');
  assert.equal(onCreated.merchant.subscription.is_trial, true);
  assert.equal(onCreated.merchant.subscription.remaining_days, 14);
  assert.equal(onCreated.merchant.trial_eligible, false);

  // Non-admin blocked from activate-trial & extend-trial
  assert.equal((await call(`admin/merchants/${offCreated.merchant.store.id}/activate-trial`, 'POST', {}, mCookie)).status, 403);
  assert.equal((await call(`admin/merchants/${onCreated.merchant.store.id}/extend-trial`, 'POST', { days: 5, reason: 'hack' }, mCookie)).status, 403);

  // Paid store cannot have trial activated or extended
  assert.equal((await call(`admin/merchants/${selfStoreId}/activate-trial`, 'POST', {}, adminCookie)).status, 409);
  assert.equal((await call(`admin/merchants/${selfStoreId}/extend-trial`, 'POST', { days: 5, reason: 'not allowed' }, adminCookie)).status, 409);

  // Admin activates trial later on eligible store
  const activatedLater = await jsonOk(
    await call(`admin/merchants/${offCreated.merchant.store.id}/activate-trial`, 'POST', {}, adminCookie)
  );
  assert.equal(activatedLater.store.effective_status, 'trial');
  assert.equal(activatedLater.subscription.remaining_days, 14);
  // Cannot activate a second time
  assert.equal((await call(`admin/merchants/${offCreated.merchant.store.id}/activate-trial`, 'POST', {}, adminCookie)).status, 409);

  // Separate extend-trial requires valid days & reason
  assert.equal((await call(`admin/merchants/${onCreated.merchant.store.id}/extend-trial`, 'POST', { days: 5, reason: '' }, adminCookie)).status, 400);
  assert.equal((await call(`admin/merchants/${onCreated.merchant.store.id}/extend-trial`, 'POST', { days: 40, reason: 'too long' }, adminCookie)).status, 400);
  const extended = await jsonOk(
    await call(
      `admin/merchants/${onCreated.merchant.store.id}/extend-trial`,
      'POST',
      { days: 7, reason: 'مساعدة في إدخال أول المنتجات' },
      adminCookie
    )
  );
  assert.ok(extended.subscription.remaining_days >= 20);
  const extendAudit = sqlite
    .prepare("SELECT * FROM trial_audit_logs WHERE store_id=? AND action='admin_extend_trial'")
    .get(onCreated.merchant.store.id);
  assert.equal(extendAudit.actor_id, 'admin-1');
  assert.equal(extendAudit.reason, 'مساعدة في إدخال أول المنتجات');

  // ── 7. M11: Expired Trial Blocks Buyer Orders, Preserves Owner Read Access ──
  const onStoreId = onCreated.merchant.store.id;
  const onLogin = await jsonOk(await call('auth/login', 'POST', { username: 'admin-on-store', password: 'Password123!' }, '', 'https://test.example', '10.0.0.3'));
  const onCookie = cookieOf(await call('auth/login', 'POST', { username: 'admin-on-store', password: 'Password123!' }, '', 'https://test.example', '10.0.0.4'));
  const pOn = await jsonOk(await call('products', 'POST', { store_id: onStoreId, name: 'عطر عود', price: 250, image_data: 'https://example.com/oud.png' }, onCookie));
  // Force trial expiry
  sqlite.prepare("UPDATE subscriptions SET end_date='2025-01-01T00:00:00.000Z' WHERE store_id=?").run(onStoreId);
  assert.equal((await call(`store?id=${onStoreId}`)).status, 404);
  const blockedOrderRes = await call('orders', 'POST', {
    store_id: onStoreId,
    customer_name: 'عميل',
    customer_phone: '01000001111',
    items: [{ product: { id: pOn.product.id }, quantity: 1 }],
    total_price: 250,
  });
  assert.equal(blockedOrderRes.status, 403);
  const blockedOrderBody = await blockedOrderRes.json();
  assert.match(blockedOrderBody.error, /غير متاح لاستقبال طلبات جديدة/);
  // Owner can still read session, orders, products, stats — cannot mutate products
  assert.equal((await call('auth/session', 'GET', undefined, onCookie)).status, 200);
  assert.equal((await call(`orders?store_id=${onStoreId}`, 'GET', undefined, onCookie)).status, 200);
  assert.equal((await call(`products?store_id=${onStoreId}`, 'GET', undefined, onCookie)).status, 200);
  assert.equal((await call('products', 'POST', { store_id: onStoreId, name: 'جديد', price: 10, image_data: 'https://example.com/x.png' }, onCookie)).status, 403);
  // Cannot re-claim trial on expired trial store
  assert.equal((await call('trial/publish', 'POST', { consent: true }, onCookie)).status, 409);

  // ── 8. M13: Restorable Soft Delete & Admin Restore ──
  // Hard DELETE is blocked (405)
  assert.equal((await call(`admin/merchants/${selfStoreId}`, 'DELETE', undefined, adminCookie)).status, 405);
  // Non-admin blocked
  assert.equal((await call(`admin/merchants/${selfStoreId}/soft-delete`, 'POST', { confirm_name: 'متجر التجربة الذاتية' }, mCookie)).status, 403);
  // Wrong confirm name -> 400
  assert.equal((await call(`admin/merchants/${selfStoreId}/soft-delete`, 'POST', { confirm_name: 'اسم خطأ' }, adminCookie)).status, 400);

  // Reserve a custom slug to verify slug stays reserved after soft-delete
  sqlite.prepare('UPDATE store_short_links SET is_primary=0 WHERE store_id=?').run(selfStoreId);
  sqlite.prepare('INSERT INTO store_short_links(slug,store_id,is_primary) VALUES(?,?,1)').run('reserved-shop', selfStoreId);

  // Perform soft-delete with exact store name
  const delRes = await jsonOk(
    await call(`admin/merchants/${selfStoreId}/soft-delete`, 'POST', { confirm_name: 'متجر التجربة الذاتية', reason: 'اختبار حذف' }, adminCookie)
  );
  assert.equal(delRes.retention_days, 30);
  assert.ok(delRes.retention_until);
  // Idempotent repeat
  const delAgain = await jsonOk(
    await call(`admin/merchants/${selfStoreId}/soft-delete`, 'POST', { confirm_name: 'متجر التجربة الذاتية' }, adminCookie)
  );
  assert.equal(delAgain.already_deleted, true);

  // Hidden from public, orders, merchant session, and default admin list
  assert.equal((await call(`store?id=${selfStoreId}`)).status, 404);
  assert.equal((await call('orders', 'POST', {
    store_id: selfStoreId,
    customer_name: 'عميل',
    customer_phone: '01011112222',
    items: [{ product: { id: p1.product.id }, quantity: 1 }],
    total_price: 350,
  })).status, 404);
  const ownerAfterDel = await jsonOk(await call('auth/session', 'GET', undefined, mCookie));
  assert.equal(ownerAfterDel.store, null);
  assert.ok(ownerAfterDel.deleted_store_notice?.retention_until);

  const defaultMerchants = await jsonOk(await call('admin/merchants', 'GET', undefined, adminCookie));
  assert.equal(defaultMerchants.merchants.some((m) => m.store.id === selfStoreId), false);
  const deletedList = await jsonOk(await call('admin/merchants?deleted=1', 'GET', undefined, adminCookie));
  assert.equal(deletedList.merchants.some((m) => m.store.id === selfStoreId && m.is_deleted === true), true);

  // Slug stays reserved, products & orders & user remain intact in DB!
  const slugCheck = await jsonOk(await call('slug-check?slug=reserved-shop'));
  assert.equal(slugCheck.available, false);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM products WHERE store_id=?').get(selfStoreId).n, 1);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM orders WHERE store_id=?').get(selfStoreId).n, 1);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM users WHERE store_id=?').get(selfStoreId).n, 1);

  // Restore paid store -> comes back active with all data!
  const restoredPaid = await jsonOk(await call(`admin/merchants/${selfStoreId}/restore`, 'POST', {}, adminCookie));
  assert.equal(restoredPaid.is_active, 1);
  assert.equal(restoredPaid.effective_status, 'active');
  assert.equal((await call(`store?id=${selfStoreId}`)).status, 200);

  // Soft-delete & restore EXPIRED store -> restores as INACTIVE / EXPIRED without granting new trial!
  await jsonOk(await call(`admin/merchants/${onStoreId}/soft-delete`, 'POST', { confirm_name: 'متجر بتجربة إدارية' }, adminCookie));
  const restoredExpired = await jsonOk(await call(`admin/merchants/${onStoreId}/restore`, 'POST', {}, adminCookie));
  assert.equal(restoredExpired.is_active, 0);
  assert.equal(restoredExpired.effective_status, 'awaiting_activation');
  assert.equal((await call(`store?id=${onStoreId}`)).status, 404);
  // Still cannot claim another free trial after soft-delete & restore!
  assert.equal((await call('trial/publish', 'POST', { consent: true }, onCookie)).status, 409);

  console.log('M09 + M10 + M11 + M13 Wave 3 tests passed.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
