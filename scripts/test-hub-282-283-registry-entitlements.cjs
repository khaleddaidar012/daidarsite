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
for (const file of ['0001_identity.sql', '0002_hub_entitlements_quotas.sql']) {
  sqlite.exec(fs.readFileSync('ecosystem/migrations/' + file, 'utf8'));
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

const registry = load('shared/hub-service-registry.ts');
const entitlements = load('shared/hub-entitlements.ts');

(async () => {
  const nowMs = Date.parse('2026-12-24T12:00:00Z');

  // =========================================================================
  // TASK 282: Service Registry, Access Control & Visibility
  // =========================================================================
  assert.equal(registry.HUB_SERVICE_REGISTRY.length, 16, 'All 16 Hub services must be registered');
  assert.equal(registry.getHubService('d_social').requiresStore, false, 'D Social must work without a store');
  assert.equal(registry.getHubService('d_ads').requiresStore, false, 'D Ads must work without a store');
  assert.equal(registry.getHubService('d_crm').requiresStore, false, 'D CRM must work without a store');

  // 1. Visitor (unauthenticated): can access d_tools, blocked from d_store/d_flow, coming_soon hidden
  const visCatalog = registry.resolveUserHubCatalog({ authenticated: false, country: 'EG', nowMs }, 'ar');
  assert.equal(visCatalog.my_services.length, 0);
  assert.ok(visCatalog.discover_services.some((s) => s.key === 'd_tools' && s.allowed === true));
  assert.ok(!visCatalog.discover_services.some((s) => s.key === 'd_booking'), 'coming_soon services must be hidden from visitors');
  assert.equal(registry.canAccessHubService('d_booking', { authenticated: false, nowMs }).reason_code, 'not_ready');
  assert.equal(registry.canAccessHubService('d_flow', { authenticated: false, nowMs }).allowed, false);
  const socialGuest = registry.canAccessHubService('d_social', { authenticated: false, nowMs });
  assert.equal(socialGuest.allowed, false);
  assert.equal(socialGuest.reason_code, 'auth_required');

  // 2. Authenticated account with NO subscriptions
  const noSubCtx = { authenticated: true, hasStore: false, entitlements: [], country: 'EG', nowMs };
  assert.equal(registry.canAccessHubService('d_store', noSubCtx).allowed, true);
  assert.equal(registry.canAccessHubService('d_flow', noSubCtx).reason_code, 'subscription_required');
  assert.equal(registry.canAccessHubService('d_marketing', noSubCtx).reason_code, 'role_missing');

  // 3. Multi-store / active subscriber: "My Services" shown first before discover
  const subCtx = {
    authenticated: true,
    hasStore: true,
    country: 'EG',
    nowMs,
    entitlements: [
      { system: 'store', resource_id: 'store_1', status: 'active', expires_at: nowMs + 86400000 },
      { system: 'store', resource_id: 'store_2', status: 'active', expires_at: nowMs + 86400000 },
      { system: 'flow', resource_id: 'flow_1', status: 'active', expires_at: nowMs + 86400000 },
    ],
  };
  const subCatalog = registry.resolveUserHubCatalog(subCtx, 'en');
  assert.ok(subCatalog.my_services.some((s) => s.key === 'd_store'), 'Subscriber active store must appear in my_services');
  assert.ok(subCatalog.my_services.some((s) => s.key === 'd_flow'), 'Subscriber active flow must appear in my_services');
  assert.equal(subCatalog.request_custom_service.route, '/en/hub/other-services');

  // 4. Expired subscription strictly blocks direct access to gated service
  const expiredCtx = {
    authenticated: true,
    hasStore: true,
    country: 'EG',
    nowMs,
    entitlements: [
      { system: 'flow', resource_id: 'flow_1', status: 'active', expires_at: nowMs - 1000 },
    ],
  };
  const expiredDecision = registry.canAccessHubService('d_flow', expiredCtx);
  assert.equal(expiredDecision.allowed, false, 'Expired subscription must block direct service access');
  assert.equal(expiredDecision.reason_code, 'subscription_expired');

  // 5. Business WITHOUT a store can use d_crm with active entitlement
  const noStoreCrmCtx = {
    authenticated: true,
    hasStore: false,
    country: 'EG',
    nowMs,
    entitlements: [{ system: 'd_crm', resource_id: 'crm_1', status: 'active', expires_at: nowMs + 86400000 }],
  };
  assert.equal(registry.canAccessHubService('d_crm', noStoreCrmCtx).allowed, true);

  // =========================================================================
  // TASK 283: Plans, Legacy Price Protection, Atomic Quotas, Downgrade & Refund
  // =========================================================================
  assert.equal(entitlements.HUB_PLAN_CATALOG.basic.monthly_price_egp, 200);
  assert.equal(entitlements.HUB_PLAN_CATALOG.silver.monthly_price_egp, 350);
  assert.equal(entitlements.HUB_PLAN_CATALOG.gold.monthly_price_egp, 550);

  // 6. Legacy price protection + external cost disclosure
  const legacyQuote = entitlements.resolveRenewalQuote({
    planId: 'basic',
    existingContractPrice: 150,
    isExistingAccount: true,
  });
  assert.equal(legacyQuote.renewal_monthly_price, 150, 'Legacy contract rate must be preserved');
  assert.equal(legacyQuote.legacy_price_protected, true);
  assert.ok(legacyQuote.external_costs_disclosure_ar.includes('إعلانات'));

  // 7. Idempotent retry on quota consumption does NOT double-count
  const q1 = await entitlements.consumeWorkspaceQuota(DB, {
    workspaceId: 'ws_1',
    periodKey: '2026-12',
    metric: 'social_posts',
    limitCount: 2,
    amount: 1,
    idempotencyKey: 'post-retry-1',
    actorId: 'u_1',
    nowMs,
  });
  assert.equal(q1.allowed, true);
  assert.equal(q1.used_count, 1);

  const q1Retry = await entitlements.consumeWorkspaceQuota(DB, {
    workspaceId: 'ws_1',
    periodKey: '2026-12',
    metric: 'social_posts',
    limitCount: 2,
    amount: 1,
    idempotencyKey: 'post-retry-1',
    actorId: 'u_1',
    nowMs,
  });
  assert.equal(q1Retry.allowed, true);
  assert.equal(q1Retry.deduplicated, true);
  assert.equal(q1Retry.used_count, 1, 'Retry must NOT double-count quota');

  // 8. Concurrency race on the LAST remaining unit (used=1, limit=2 -> only 1 left!)
  const [raceA, raceB] = await Promise.all([
    entitlements.consumeWorkspaceQuota(DB, {
      workspaceId: 'ws_1',
      periodKey: '2026-12',
      metric: 'social_posts',
      limitCount: 2,
      amount: 1,
      idempotencyKey: 'post-race-A',
      actorId: 'u_1',
      nowMs,
    }),
    entitlements.consumeWorkspaceQuota(DB, {
      workspaceId: 'ws_1',
      periodKey: '2026-12',
      metric: 'social_posts',
      limitCount: 2,
      amount: 1,
      idempotencyKey: 'post-race-B',
      actorId: 'u_1',
      nowMs,
    }),
  ]);
  const winners = [raceA, raceB].filter((r) => r.allowed).length;
  assert.equal(winners, 1, 'Exactly ONE concurrent call may claim the last remaining quota unit');

  // 9. Downgrade impact: ZERO data deletion, marks over-limit metrics read-only
  const dg = entitlements.evaluateDowngradeImpact('basic', { products: 240, staff_seats: 2 });
  assert.equal(dg.data_deleted, false);
  assert.equal(dg.over_limit_metrics.length, 2);
  assert.equal(dg.over_limit_metrics[0].mode, 'read_only_over_limit');

  // 10. Refund revocation cancels entitlement without deleting data
  sqlite.prepare(`INSERT INTO ec_users (id, email, name, created_at) VALUES ('u_ref', 'ref@example.com', 'Ref', ?)`).run(nowMs);
  sqlite.prepare(`INSERT INTO ec_entitlements (system, resource_id, user_id, status, starts_at, expires_at, plan, updated_at) VALUES ('store', 'store_ref', 'u_ref', 'active', ?, ?, 'gold', ?)`).run(nowMs - 1000, nowMs + 86400000, nowMs);
  const refundRes = await entitlements.applyRefundEntitlementRevocation(DB, {
    system: 'store',
    resourceId: 'store_ref',
    actorId: 'admin_1',
    nowMs,
  });
  assert.equal(refundRes.revoked, true);
  assert.equal(refundRes.data_deleted, false);
  const afterRefund = sqlite.prepare(`SELECT status FROM ec_entitlements WHERE system='store' AND resource_id='store_ref'`).get();
  assert.equal(afterRefund.status, 'cancelled');

  console.log('Tasks 282 & 283 (Hub Service Registry, Permissions, Quotas, Concurrency & Refund) tests PASSED.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
