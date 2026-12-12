const assert = require('node:assert/strict');
const crypto = require('node:crypto');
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
  '0015_kashier_payment_sessions.sql',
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

const TEST_ENV_KEYS = {
  KASHIER_MODE: 'test',
  KASHIER_MERCHANT_ID: 'MID-12345-TEST',
  KASHIER_API_KEY: 'test_payment_api_key_secret_abc',
  KASHIER_SECRET_KEY: 'test_secret_auth_key_xyz',
  KASHIER_ALLOWED_METHODS: 'card,wallet',
};

function signKashierWebhook(apiKey, data) {
  const keys = [...data.signatureKeys].sort();
  const query = keys.map((k) => `${k}=${encodeURIComponent(String(data[k] ?? ''))}`).join('&');
  return crypto.createHmac('sha256', apiKey).update(query).digest('hex');
}

const cookieOf = (res) => (res.headers.get('set-cookie') || '').split(';')[0];

function makeCaller(envOverrides = {}) {
  return (route, method = 'GET', body, cookie = '', extraHeaders = {}) => {
    const hdrs = {
      'Content-Type': 'application/json',
      Origin: 'https://daidarsoluations.com',
      'CF-Connecting-IP': '127.0.0.1',
      ...extraHeaders,
    };
    if (cookie) hdrs.Cookie = cookie;
    if (extraHeaders.Origin === null) delete hdrs.Origin;
    return onRequest({
      env: { DB, ...envOverrides },
      request: new Request('https://daidarsoluations.com/api/' + route, {
        method,
        headers: hdrs,
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    });
  };
}

async function run() {
  // 1. Config endpoint never leaks secrets and respects KASHIER_MODE
  const callUnconfigured = makeCaller();
  const cfgOffRes = await callUnconfigured('payments/kashier/config');
  assert.equal(cfgOffRes.status, 200);
  const cfgOff = await cfgOffRes.json();
  assert.equal(cfgOff.enabled, false);
  assert.equal(cfgOff.mode, 'test');
  assert.equal(cfgOff.allowed_methods, 'card,wallet');

  const callTestCfg = makeCaller(TEST_ENV_KEYS);
  const cfgOnText = await (await callTestCfg('payments/kashier/config')).text();
  assert(!cfgOnText.includes(TEST_ENV_KEYS.KASHIER_API_KEY), 'API key leaked');
  assert(!cfgOnText.includes(TEST_ENV_KEYS.KASHIER_SECRET_KEY), 'Secret key leaked');
  const cfgOn = JSON.parse(cfgOnText);
  assert.equal(cfgOn.enabled, true);
  assert.equal(cfgOn.mode, 'test');
  assert.equal(cfgOn.allowed_methods, 'card,wallet');

  const callLiveCfg = makeCaller({ ...TEST_ENV_KEYS, KASHIER_MODE: 'live' });
  const cfgLive = await (await callLiveCfg('payments/kashier/config')).json();
  assert.equal(cfgLive.enabled, true);
  assert.equal(cfgLive.mode, 'live');

  // 2. Register Merchant A & Merchant B
  const regA = await callTestCfg('auth/register', 'POST', {
    store_name: 'متجر كاشير الأول',
    activity_type: 'ملابس',
    whatsapp_number: '01011112222',
    email: 'merchant.a@gmail.com',
    username: 'merchanta',
    password: 'Password123!',
  });
  assert.equal(regA.status, 200);
  const cookieA = cookieOf(regA);
  const dataA = await regA.json();
  const storeA = dataA.store.id;

  const regB = await callTestCfg('auth/register', 'POST', {
    store_name: 'متجر كاشير الثاني',
    activity_type: 'إلكترونيات',
    whatsapp_number: '01033334444',
    email: 'merchant.b@gmail.com',
    username: 'merchantb',
    password: 'Password123!',
  });
  assert.equal(regB.status, 200);
  const cookieB = cookieOf(regB);
  const dataB = await regB.json();
  const storeB = dataB.store.id;

  // Give Merchant A 1 product and publish 14-day free trial to test trial-day preservation on Kashier upgrade
  const prodRes = await callTestCfg('products', 'POST', {
    store_id: storeA,
    name: 'قميص تجريبي',
    price: 250,
    category: 'ملابس',
    description: 'وصف تجريبي للمنتج',
    image_data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  }, cookieA);
  assert.equal(prodRes.status, 200, await prodRes.clone().text());

  const pubRes = await callTestCfg('trial/publish', 'POST', { consent: true }, cookieA);
  assert.equal(pubRes.status, 200);
  const pubData = await pubRes.json();
  const trialEndIso = pubData.subscription.end_date;
  assert.equal(pubData.subscription.status, 'trial');

  // 3. Session creation validation & auth guards
  const unauthRes = await callTestCfg('payments/kashier/session', 'POST', { plan_id: 'basic', months: 1 });
  assert.equal(unauthRes.status, 401);

  const badMonths = await callTestCfg('payments/kashier/session', 'POST', { plan_id: 'basic', months: 2 }, cookieA);
  assert.equal(badMonths.status, 400);

  const badFeature = await callTestCfg('payments/kashier/session', 'POST', { plan_id: 'basic', features: ['main_store', 'protection_bundle'], months: 1 }, cookieA);
  assert.equal(badFeature.status, 503, 'Kashier availability is checked before reading an unconfigured checkout payload');

  // 4. Reject untrusted non-kashier.io sessionUrl & verify 503 protection when Kashier gateway drops connections
  const callDownKashier = makeCaller({
    ...TEST_ENV_KEYS,
    KASHIER_FETCH: async () => {
      throw new Error('ECONNRESET');
    },
  });
  const downRes = await callDownKashier('payments/kashier/session', 'POST', { plan_id: 'basic', months: 1 }, cookieA);
  assert.equal(downRes.status, 503, 'Downstream Kashier ECONNRESET must return clean 503 so frontend unlocks manual fallback');

  const callEvilKashier = makeCaller({
    ...TEST_ENV_KEYS,
    KASHIER_FETCH: async (url) => {
      if (String(url).includes('/paymentMethods')) {
        return new Response(JSON.stringify({ acceptedPaymentMethods: ['card', 'wallet'] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ _id: 'evil-sess', sessionUrl: 'https://evil.example/steal', status: 'CREATED' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });
  const evilRes = await callEvilKashier('payments/kashier/session', 'POST', { plan_id: 'basic', months: 1 }, cookieA);
  assert.equal(evilRes.status, 500);

  // 5. Create real Test-mode Kashier session for Merchant A (Silver = 350 * 3 = 1050 EGP; ignore client amount)
  // Also simulate a transient ECONNRESET on attempt 1 of paymentMethods preflight to verify auto-retry recovery!
  const capturedCalls = [];
  let preflightAttempts = 0;
  const mockFetch = async (url, init) => {
    const parsedBody = init?.body ? JSON.parse(init.body) : null;
    if (String(url).includes('/paymentMethods')) {
      preflightAttempts++;
      if (preflightAttempts === 1) throw new Error('ECONNRESET');
      return new Response(JSON.stringify({ acceptedPaymentMethods: ['card', 'wallet'] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    capturedCalls.push({ url: String(url), method: init?.method || 'GET', headers: init?.headers || {}, body: parsedBody });
    if (String(url).endsWith('/v3/payment/sessions') && init?.method === 'POST') {
      return new Response(
        JSON.stringify({
          _id: 'kashier_sess_A_001',
          sessionUrl: 'https://payments.kashier.io/session/kashier_sess_A_001?mode=test',
          status: 'CREATED',
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      );
    }
    throw new Error('Unexpected fetch: ' + url);
  };

  const callMockA = makeCaller({ ...TEST_ENV_KEYS, KASHIER_FETCH: mockFetch });
  const sessResA = await callMockA(
    'payments/kashier/session',
    'POST',
    { plan_id: 'silver', features: ['main_store', 'protection_bundle'], months: 3, amount: 1, theme_id: 'boutique', locale: 'ar' },
    cookieA,
    { Referer: 'https://daidarsoluations.com/ar/hub/stores/?view=store_owner&tab=subscription' }
  );
  assert.equal(sessResA.status, 201);
  assert.equal(preflightAttempts, 2, 'Preflight must auto-retry transient ECONNRESET and recover');
  const sessDataA = await sessResA.json();
  assert.equal(sessDataA.amount, 1050);
  assert.equal(sessDataA.currency, 'EGP');
  assert.equal(sessDataA.months, 3);
  assert.equal(sessDataA.mode, 'test');
  assert(sessDataA.sessionUrl.startsWith('https://payments.kashier.io/'));

  assert.equal(capturedCalls.length, 1);
  assert.equal(capturedCalls[0].url, 'https://test-api.kashier.io/v3/payment/sessions');
  assert.equal(capturedCalls[0].headers.Authorization, TEST_ENV_KEYS.KASHIER_SECRET_KEY);
  assert.equal(capturedCalls[0].headers['api-key'], TEST_ENV_KEYS.KASHIER_API_KEY);
  assert.equal(capturedCalls[0].body.amount, '1050.00');
  assert.equal(capturedCalls[0].body.currency, 'EGP');
  assert.equal(capturedCalls[0].body.allowedMethods, 'card,wallet');
  assert.equal(capturedCalls[0].body.paymentType, 'credit');
  assert.equal(capturedCalls[0].body.interactionSource, 'ECOMMERCE');
  assert.equal(capturedCalls[0].body.enable3DS, true);
  assert.equal(capturedCalls[0].body.failureRedirect, true);
  assert(capturedCalls[0].body.cancelUrl.includes('kashier_cancelled=1'));
  assert(capturedCalls[0].body.merchantRedirect.includes(`/ar/hub/stores/?view=store_owner&tab=subscription&kashier_order=${encodeURIComponent(sessDataA.orderId)}`));
  assert.equal(capturedCalls[0].body.serverWebhook, 'https://daidarsoluations.com/api/store/payments/kashier/webhook');

  // 6. Webhook security: works without Origin, rejects missing/bad sig, rejects underpayment & wrong currency
  const webhookBaseData = {
    merchantOrderId: sessDataA.orderId,
    kashierOrderId: 'KASH-ORD-999',
    transactionId: 'TX-999',
    status: 'SUCCESS',
    amount: 1050,
    currency: 'EGP',
    method: 'card',
    signatureKeys: ['amount', 'currency', 'kashierOrderId', 'merchantOrderId', 'status'],
  };

  // Missing signature (no Origin header!)
  const whNoSig = await callMockA('payments/kashier/webhook', 'POST', { event: 'pay', data: webhookBaseData }, '', { Origin: null });
  assert.equal(whNoSig.status, 401);

  // Invalid signature
  const whBadSig = await callMockA('payments/kashier/webhook', 'POST', { event: 'pay', data: webhookBaseData }, '', {
    Origin: null,
    'x-kashier-signature': 'deadbeef0000',
  });
  assert.equal(whBadSig.status, 401);

  // Valid signature, underpayment (500 instead of 1050)
  const underpayData = { ...webhookBaseData, amount: 500 };
  const whUnderpay = await callMockA('payments/kashier/webhook', 'POST', { event: 'pay', data: underpayData }, '', {
    Origin: null,
    'x-kashier-signature': signKashierWebhook(TEST_ENV_KEYS.KASHIER_API_KEY, underpayData),
  });
  assert.equal(whUnderpay.status, 409);

  // Valid signature, wrong currency (USD)
  const badCurData = { ...webhookBaseData, currency: 'USD' };
  const whBadCur = await callMockA('payments/kashier/webhook', 'POST', { event: 'pay', data: badCurData }, '', {
    Origin: null,
    'x-kashier-signature': signKashierWebhook(TEST_ENV_KEYS.KASHIER_API_KEY, badCurData),
  });
  assert.equal(whBadCur.status, 409);

  // 7. Valid PAID webhook activates paid subscription & preserves remaining 14-day trial!
  const validSig = signKashierWebhook(TEST_ENV_KEYS.KASHIER_API_KEY, webhookBaseData);
  const whOk = await callMockA('payments/kashier/webhook', 'POST', { event: 'pay', data: webhookBaseData }, '', {
    Origin: null,
    'x-kashier-signature': validSig,
  });
  assert.equal(whOk.status, 200);
  const whOkJson = await whOk.json();
  assert.equal(whOkJson.activated, true);
  assert.equal(whOkJson.already_activated, false);
  const activatedSubId = whOkJson.subscription_id;
  assert(activatedSubId);

  const subA = sqlite.prepare('SELECT * FROM subscriptions WHERE id=?').get(activatedSubId);
  assert.equal(subA.status, 'active');
  assert.equal(Number(subA.price), 1050);
  // start_date is today so the store remains active immediately; end_date preserves all 14 trial days + 3 paid months
  const trialEndMs = Date.parse(trialEndIso);
  const subEndMs = Date.parse(subA.end_date);
  assert(subEndMs >= trialEndMs + 85 * 86400000, `Paid end_date (${subA.end_date}) must preserve remaining trial days (${trialEndIso}) + 3 months`);
  const notesA = JSON.parse(subA.notes);
  assert.equal(notesA.payment_provider, 'kashier');
  assert.equal(notesA.plan_id, 'silver');
  assert.equal(notesA.kashier_order_id, sessDataA.orderId);
  assert.equal(notesA.months, 3);
  assert.equal(notesA.paid_starts_after_trial, trialEndIso);

  // Conversion event paid_activated recorded strictly once and tagged is_test=1 in test mode
  const paidEventsA1 = sqlite.prepare("SELECT * FROM conversion_events WHERE event_name='paid_activated' AND store_id=?").all(storeA);
  assert.equal(paidEventsA1.length, 1);
  assert.equal(paidEventsA1[0].is_test, 1);

  // 8. Webhook replay idempotency: second identical webhook must NOT create a duplicate subscription or event
  const whReplay = await callMockA('payments/kashier/webhook', 'POST', { event: 'pay', data: webhookBaseData }, '', {
    Origin: null,
    'x-kashier-signature': validSig,
  });
  assert.equal(whReplay.status, 200);
  const whReplayJson = await whReplay.json();
  assert.equal(whReplayJson.activated, true);
  assert.equal(whReplayJson.already_activated, true);
  assert.equal(whReplayJson.subscription_id, activatedSubId);

  const paidEventsA2 = sqlite.prepare("SELECT * FROM conversion_events WHERE event_name='paid_activated' AND store_id=?").all(storeA);
  assert.equal(paidEventsA2.length, 1);

  // 9. Verify endpoint after webhook already activated returns already_activated without hitting Kashier
  const verifyAfterWh = await callMockA('payments/kashier/verify', 'POST', { order_id: sessDataA.orderId }, cookieA);
  assert.equal(verifyAfterWh.status, 200);
  const verifyAfterWhJson = await verifyAfterWh.json();
  assert.equal(verifyAfterWhJson.activated, true);
  assert.equal(verifyAfterWhJson.already_activated, true);
  assert.equal(capturedCalls.length, 1, 'Verify should short-circuit when already activated');

  // 10. Tenant isolation: Merchant B cannot verify Merchant A's order
  const crossVerify = await callMockA('payments/kashier/verify', 'POST', { order_id: sessDataA.orderId }, cookieB);
  assert.equal(crossVerify.status, 404);

  // 11. Live-mode session + direct Verify activation (before webhook arrives)
  let liveVerifyState = 'PENDING';
  const liveUrls = [];
  const callLiveB = makeCaller({
    ...TEST_ENV_KEYS,
    KASHIER_MODE: 'live',
    KASHIER_FETCH: async (url, init) => {
      liveUrls.push(String(url));
      if (String(url).includes('/paymentMethods')) {
        return new Response(JSON.stringify({ acceptedPaymentMethods: ['card', 'wallet'] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (String(url).endsWith('/v3/payment/sessions') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            _id: 'kashier_sess_B_LIVE',
            sessionUrl: 'https://payments.kashier.io/session/kashier_sess_B_LIVE',
            status: 'CREATED',
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (String(url).includes('/v3/payment/sessions/kashier_sess_B_LIVE/payment')) {
        return new Response(
          JSON.stringify({
            data: {
              status: liveVerifyState,
              amount: 200,
              currency: 'EGP',
              transactionId: 'LIVE-TX-777',
              method: 'wallet',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      throw new Error('Unexpected live fetch: ' + url);
    },
  });

  const sessResB = await callLiveB('payments/kashier/session', 'POST', { plan_id: 'basic', months: 1 }, cookieB);
  assert.equal(sessResB.status, 201);
  const sessDataB = await sessResB.json();
  assert.equal(sessDataB.mode, 'live');
  assert.equal(sessDataB.amount, 200);
  assert(liveUrls.some((u) => u.startsWith('https://api.kashier.io/v2/merchants/') && u.endsWith('/paymentMethods')), 'Live mode must preflight api.kashier.io');
  assert(liveUrls.some((u) => u.startsWith('https://api.kashier.io/v3/payment/sessions')), 'Live mode must call api.kashier.io');

  // Pending check does NOT activate paid subscription
  const verifyPending = await callLiveB('payments/kashier/verify', 'POST', { order_id: sessDataB.orderId }, cookieB);
  assert.equal(verifyPending.status, 200);
  const verifyPendingJson = await verifyPending.json();
  assert.equal(verifyPendingJson.activated, false);
  assert.equal(verifyPendingJson.status, 'pending');
  assert.equal(sqlite.prepare("SELECT status FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1").get(storeB).status, 'trial');

  // Now Kashier marks it PAID -> Verify activates paid subscription on store B!
  liveVerifyState = 'PAID';
  const verifyPaid = await callLiveB('payments/kashier/verify', 'POST', { order_id: sessDataB.orderId }, cookieB);
  assert.equal(verifyPaid.status, 200);
  const verifyPaidJson = await verifyPaid.json();
  assert.equal(verifyPaidJson.activated, true);
  assert.equal(verifyPaidJson.already_activated, false);
  assert.equal(sqlite.prepare('SELECT is_active FROM stores WHERE id=?').get(storeB).is_active, 1);
  assert.equal(sqlite.prepare("SELECT status FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1").get(storeB).status, 'active');

  const paidEventsB = sqlite.prepare("SELECT * FROM conversion_events WHERE event_name='paid_activated' AND store_id=?").all(storeB);
  assert.equal(paidEventsB.length, 1);
  assert.equal(paidEventsB[0].is_test, 0, 'Live mode payment must set is_test=0');

  // 12. Migration 0015 rollback leaves existing stores & subscriptions intact
  sqlite.exec('DROP INDEX IF EXISTS idx_kashier_sessions_kashier_id; DROP INDEX IF EXISTS idx_kashier_sessions_store; DROP TABLE IF EXISTS kashier_payment_sessions;');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM stores').get().n, 2);
  assert(sqlite.prepare('SELECT COUNT(*) AS n FROM subscriptions').get().n >= 4);

  console.log('Matjari Kashier Payment Sessions v3 tests passed!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
