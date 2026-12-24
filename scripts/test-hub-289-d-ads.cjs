// Automated Acceptance Tests for Task 289: D Ads Draft Wizard, Currency/Billing/Link/Budget Guards,
// Strict Platform-Fee Separation, Idempotency & Cross-Tenant Isolation.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { DatabaseSync } = require('node:sqlite');

function loadTs(file) {
  const full = path.resolve(file);
  const src = fs.readFileSync(full, 'utf8');
  const out = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', out)(
    (spec) => {
      if (spec.startsWith('.')) {
        const target = path.resolve(path.dirname(full), spec);
        if (fs.existsSync(target + '.ts')) return loadTs(target + '.ts');
        if (fs.existsSync(target + '.js')) return require(target + '.js');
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
        bind(...values) {
          args = values;
          return this;
        },
        async run() {
          return sqlite.prepare(sql).run(...args);
        },
        async first() {
          const r = sqlite.prepare(sql).get(...args);
          return r === undefined ? null : r;
        },
        async all() {
          return { results: sqlite.prepare(sql).all(...args) };
        },
      };
    },
    async batch(statements) {
      const out = [];
      for (const s of statements) out.push(await s.run());
      return out;
    },
  };
}

const { handleAdsRequest } = loadTs('functions/lib/ads.ts');

async function run() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(fs.readFileSync('migrations/0041_daidar_ads_drafts.sql', 'utf8'));
  const db = createD1Adapter(sqlite);
  const env = { DB: db };

  const fixedNow = Date.parse('2026-12-24T19:00:00Z');
  const brokenUrls = new Set(['https://broken.daidarsoluations.com/404']);

  const opts = {
    nowMs: () => fixedNow,
    checkUrlReachable: async (url) => !brokenUrls.has(url),
    resolveStoreProducts: async (ownerId) =>
      ownerId === 'merchant_1'
        ? [
            {
              id: 'p_shoes_1',
              store_id: 'store_1',
              store_name: 'متجر الأحذية',
              name: 'حذاء جلد طبيعي',
              description: 'صناعة مصرية',
              price: 750,
              currency: 'EGP',
              image_url: 'https://daidarsoluations.com/uploads/shoe.webp',
              link_url: 'https://daidarsoluations.com/ar/hub/stores/?store=store_1&product=p_shoes_1',
              active: 1,
            },
          ]
        : [],
  };

  const call = async (method, urlPath, actor, body) => {
    const req = new Request(`https://daidarsoluations.com${urlPath}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const res = await handleAdsRequest(req, env, actor, opts);
    return { status: res.status, data: await res.json() };
  };

  const standaloneActor = { id: 'standalone_1', displayName: 'سارة مستقل', isAdmin: false };
  const merchantActor = { id: 'merchant_1', displayName: 'خالد تاجر', isAdmin: false };
  const otherActor = { id: 'other_1', displayName: 'مستخدم آخر', isAdmin: false };

  // 1. Public meta endpoint vs Guest 401 gate
  {
    const meta = await call('GET', '/api/ads/meta', null);
    assert.equal(meta.status, 200);
    assert.equal(meta.data.min_daily_budget.EGP, 60);
    assert.equal(meta.data.integration_status, 'pending_meta_oauth');

    const guestList = await call('GET', '/api/ads/campaigns', null);
    assert.equal(guestList.status, 401);
  }

  // 2. Standalone business (no store) saves draft -> NEVER activates or charges money!
  let standaloneDraftId = '';
  {
    const prods = await call('GET', '/api/ads/products', standaloneActor);
    assert.equal(prods.status, 200);
    assert.equal(prods.data.has_store, false);

    const draft = await call('POST', '/api/ads/campaigns', standaloneActor, {
      workspace_type: 'standalone',
      campaign_name: 'حملة استشارات هندسية',
      objective: 'messages',
      currency: 'EGP',
      daily_budget: 40, // below min — still allowed to save as DRAFT without activating!
      duration_days: 5,
      status: 'draft',
    });
    assert.equal(draft.status, 201);
    standaloneDraftId = draft.data.campaign.id;
    assert.equal(draft.data.campaign.status, 'draft');
    assert.equal(draft.data.campaign.external_execution_status, 'not_submitted');
    assert.equal(draft.data.campaign.actual_spent, 0);
    assert.equal(draft.data.campaign.daidar_platform_fee, 0);
    assert.equal(draft.data.campaign.charged_by_daidar, 0);
  }

  // Helper valid base payload for testing each individual guard
  const validPayload = () => ({
    workspace_type: 'store',
    store_id: 'store_1',
    source_product_id: 'p_shoes_1',
    source_product_name: 'حذاء جلد طبيعي',
    campaign_name: 'حملة حذاء جلد طبيعي',
    ad_account_ref: 'act_123456789',
    ad_account_currency: 'EGP',
    ad_account_has_payment_method: true,
    page_ref: 'صفحة متجر الأحذية',
    objective: 'traffic',
    target_country: 'EG',
    headline: 'خصم 20% على الأحذية الجلدية',
    primary_text: 'اطلب الآن مع شحن سريع لجميع المحافظات',
    creative_url: 'https://daidarsoluations.com/uploads/shoe.webp',
    destination_url: 'https://daidarsoluations.com/ar/hub/stores/?store=store_1&product=p_shoes_1',
    currency: 'EGP',
    daily_budget: 100,
    duration_days: 7,
    spend_cap: 700,
    status: 'ready_pending_oauth',
    spend_confirmed: true,
  });

  // 3. Currency Mismatch Guard (USD account vs EGP campaign)
  {
    const res = await call('POST', '/api/ads/campaigns', merchantActor, {
      ...validPayload(),
      ad_account_currency: 'USD',
      currency: 'EGP',
    });
    assert.equal(res.status, 400);
    assert.equal(res.data.code, 'CURRENCY_MISMATCH');
  }

  // 4. Missing Payment Method Guard
  {
    const res = await call('POST', '/api/ads/campaigns', merchantActor, {
      ...validPayload(),
      ad_account_has_payment_method: false,
    });
    assert.equal(res.status, 400);
    assert.equal(res.data.code, 'PAYMENT_METHOD_MISSING');
  }

  // 5. Broken / Local Destination URL Guard
  {
    const localUrl = await call('POST', '/api/ads/campaigns', merchantActor, {
      ...validPayload(),
      destination_url: 'http://127.0.0.1:3000/bad',
    });
    assert.equal(localUrl.status, 400);
    assert.equal(localUrl.data.code, 'INVALID_DESTINATION_URL');

    const unreachable = await call('POST', '/api/ads/campaigns', merchantActor, {
      ...validPayload(),
      destination_url: 'https://broken.daidarsoluations.com/404',
    });
    assert.equal(unreachable.status, 400);
    assert.equal(unreachable.data.code, 'DESTINATION_URL_UNREACHABLE');
  }

  // 6. Below-Minimum Budget & Low Spend Cap & Missing Explicit Spend Confirmation Guards
  {
    const lowBudget = await call('POST', '/api/ads/campaigns', merchantActor, {
      ...validPayload(),
      daily_budget: 30, // EGP min is 60
      spend_cap: 210,
    });
    assert.equal(lowBudget.status, 400);
    assert.equal(lowBudget.data.code, 'BUDGET_BELOW_MINIMUM');

    const lowCap = await call('POST', '/api/ads/campaigns', merchantActor, {
      ...validPayload(),
      daily_budget: 100,
      duration_days: 7,
      spend_cap: 300, // < 700 total
    });
    assert.equal(lowCap.status, 400);
    assert.equal(lowCap.data.code, 'SPEND_CAP_TOO_LOW');

    const unconfirmed = await call('POST', '/api/ads/campaigns', merchantActor, {
      ...validPayload(),
      spend_confirmed: false,
    });
    assert.equal(unconfirmed.status, 400);
    assert.equal(unconfirmed.data.code, 'SPEND_CONFIRMATION_REQUIRED');
  }

  // 7. Valid Approved Draft + Fee Separation + Idempotency Deduplication + Zero Fake Spend
  let merchantCampaignId = '';
  {
    const payload = { ...validPayload(), idempotency_key: 'idem_launch_001' };
    const first = await call('POST', '/api/ads/campaigns', merchantActor, payload);
    assert.equal(first.status, 201);
    merchantCampaignId = first.data.campaign.id;
    assert.equal(first.data.campaign.status, 'ready_pending_oauth');
    assert.equal(first.data.campaign.external_execution_status, 'pending_meta_oauth');
    assert.equal(first.data.campaign.total_budget, 700);
    assert.equal(first.data.campaign.spend_cap, 700);
    assert.equal(first.data.campaign.daidar_platform_fee, 0, 'Daidar fee must be strictly separated as 0');
    assert.equal(first.data.campaign.actual_spent, 0, 'Zero real spend before Meta OAuth');
    assert.equal(first.data.campaign.approved_by_user_id, merchantActor.id);

    // Double-click / slow-network replay with same idempotency_key MUST NOT create a duplicate!
    const replay = await call('POST', '/api/ads/campaigns', merchantActor, payload);
    assert.equal(replay.status, 200);
    assert.equal(replay.data.idempotent_replay, true);
    assert.equal(replay.data.campaign.id, merchantCampaignId);

    const list = await call('GET', '/api/ads/campaigns', merchantActor);
    assert.equal(list.data.campaigns.length, 1);
  }

  // 8. Strict Cross-Tenant Isolation (403) + Cancel & Delete own draft
  {
    assert.equal((await call('GET', `/api/ads/campaigns/${merchantCampaignId}`, otherActor)).status, 403);
    assert.equal(
      (await call('PATCH', `/api/ads/campaigns/${merchantCampaignId}`, otherActor, { status: 'cancelled' })).status,
      403
    );
    assert.equal((await call('POST', `/api/ads/campaigns/${merchantCampaignId}/preflight`, otherActor)).status, 403);
    assert.equal((await call('DELETE', `/api/ads/campaigns/${merchantCampaignId}`, otherActor)).status, 403);
    assert.equal((await call('GET', '/api/ads/campaigns', otherActor)).data.campaigns.length, 0);

    const cancelled = await call('PATCH', `/api/ads/campaigns/${merchantCampaignId}`, merchantActor, {
      status: 'cancelled',
    });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.data.campaign.status, 'cancelled');

    const deleted = await call('DELETE', `/api/ads/campaigns/${standaloneDraftId}`, standaloneActor);
    assert.equal(deleted.status, 200);
  }

  console.log('ALL TASK 289 D ADS SAFETY, CURRENCY, BILLING, URL, BUDGET, IDEMPOTENCY & ISOLATION TESTS PASSED!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
