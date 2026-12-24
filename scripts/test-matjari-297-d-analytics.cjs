const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { DatabaseSync } = require('node:sqlite');

function loadTs(file, deps = {}) {
  const m = { exports: {} };
  const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function('require', 'module', 'exports', out)(
    (n) => {
      if (deps[n]) return deps[n];
      if (n.startsWith('.')) {
        const resolved = path.resolve(path.dirname(file), n);
        if (fs.existsSync(resolved + '.ts')) return loadTs(resolved + '.ts', deps);
      }
      return require(n);
    },
    m,
    m.exports
  );
  return m.exports;
}

const sqlite = new DatabaseSync(':memory:');
sqlite.exec(`
  CREATE TABLE stores (id TEXT PRIMARY KEY, name TEXT NOT NULL, currency TEXT NOT NULL DEFAULT 'EGP', is_active INTEGER DEFAULT 1);
  CREATE TABLE orders (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    customer_name TEXT,
    customer_phone TEXT,
    total_price REAL NOT NULL,
    status TEXT NOT NULL,
    items_json TEXT,
    notes TEXT,
    is_test INTEGER DEFAULT 0,
    created_at TEXT NOT NULL
  );
`);
sqlite.exec(fs.readFileSync('matjari/migrations/0033_store_first_party_analytics.sql', 'utf8'));

// Seed 2 stores with DIFFERENT currencies (EGP vs SAR) to verify multi-currency + strict isolation!
sqlite.prepare("INSERT INTO stores (id, name, currency) VALUES ('store_eg', 'متجر النيل', 'EGP')").run();
sqlite.prepare("INSERT INTO stores (id, name, currency) VALUES ('store_sa', 'متجر الرياض', 'SAR')").run();

// Seed Cairo-time current window (2026-12-10..2026-12-20) & previous equal window (2026-11-29..2026-12-09)
sqlite.prepare(`
  INSERT INTO orders (id, store_id, customer_name, total_price, status, items_json, notes, is_test, created_at) VALUES
  ('ord_eg_1', 'store_eg', 'عميل 1', 500, 'delivered', '[{"id":"p1","name":"تيشيرت","quantity":2,"price":250}]', 'utm_source=facebook', 0, '2026-12-15 10:00:00'),
  ('ord_eg_2', 'store_eg', 'عميل 2', 300, 'new', '[{"id":"p2","name":"حذاء","quantity":1,"price":300}]', 'utm_source=whatsapp', 0, '2026-12-16 12:00:00'),
  ('ord_eg_3', 'store_eg', 'عميل ملغي', 200, 'cancelled', '[{"id":"p1","name":"تيشيرت","quantity":1,"price":200}]', 'utm_source=facebook', 0, '2026-12-17 12:00:00'),
  ('ord_eg_test', 'store_eg', 'طلب تجريبي', 9999, 'delivered', '[]', '', 1, '2026-12-18 12:00:00'),
  ('ord_eg_prev', 'store_eg', 'عميل سابق', 250, 'delivered', '[{"id":"p1","name":"تيشيرت","quantity":1,"price":250}]', 'utm_source=facebook', 0, '2026-12-02 10:00:00'),
  ('ord_sa_1', 'store_sa', 'عميل السعودية', 400, 'delivered', '[{"id":"ps1","name":"عطر","quantity":1,"price":400}]', 'utm_source=instagram', 0, '2026-12-15 10:00:00')
`).run();

const DB = {
  prepare(sql) {
    let args = [];
    return {
      bind(...values) { args = values; return this; },
      async first() { return sqlite.prepare(sql).get(...args) || null; },
      async all() { return { results: sqlite.prepare(sql).all(...args) }; },
      async run() {
        const res = sqlite.prepare(sql).run(...args);
        return { meta: { changes: Number(res.changes) }, changes: Number(res.changes) };
      },
    };
  },
  async batch(stmts) {
    for (const s of stmts) await s.run();
  },
};

const dAnalytics = loadTs('matjari/lib/d-analytics.ts');
const merchantEg = { id: 'u_eg', role: 'merchant', store_id: 'store_eg' };
const merchantSa = { id: 'u_sa', role: 'merchant', store_id: 'store_sa' };
const superAdmin = { id: 'u_adm', role: 'super_admin', store_id: null };

async function call(pathSuffix, method = 'GET', actor = merchantEg, body = undefined) {
  const url = `https://daidarsoluations.com/api/${pathSuffix}`;
  const req = new Request(url, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const res = await dAnalytics.dAnalyticsRoutes(req, DB, actor, pathSuffix.split('?')[0], {});
  assert.ok(res, `Route not matched for ${pathSuffix}`);
  return { status: res.status, data: await res.json() };
}

(async () => {
  // 1. Collect first-party storefront events for store_eg
  for (const ev of [
    { store_id: 'store_eg', event_type: 'store_visit', session_id: 's1', utm_source: 'facebook' },
    { store_id: 'store_eg', event_type: 'store_visit', session_id: 's2', utm_source: 'whatsapp' },
    { store_id: 'store_eg', event_type: 'product_view', session_id: 's1', product_id: 'p1', utm_source: 'facebook' },
    { store_id: 'store_eg', event_type: 'add_to_cart', session_id: 's1', product_id: 'p1', utm_source: 'facebook' },
  ]) {
    const r = await call('analytics/event', 'POST', null, ev);
    assert.equal(r.status, 201);
  }
  // Pin event timestamps into our test window
  sqlite.prepare("UPDATE store_analytics_events SET created_at = '2026-12-15 09:00:00'").run();

  // 2. Unauthenticated blocked -> 401
  const unauth = await call('stores/store_eg/analytics?from=2026-12-10&to=2026-12-20', 'GET', null);
  assert.equal(unauth.status, 401);

  // 3. Cross-tenant isolation: merchantEg CANNOT read store_sa -> 403!
  const crossTenant = await call('stores/store_sa/analytics?from=2026-12-10&to=2026-12-20', 'GET', merchantEg);
  assert.equal(crossTenant.status, 403, 'Cross-tenant analytics access MUST be blocked with 403');

  // 4. Exact Order Ledger Match (EGP store):
  // Non-cancelled orders: 500 + 300 = 800 (test order 9999 excluded, cancelled 200 excluded!)
  // Net Collected Revenue (delivered only): 500 (separate from Gross Orders 800 & Cancelled 200!)
  // Previous window (2026-11-29..2026-12-09): 250 -> +100% collected delta!
  const egRes = await call('stores/store_eg/analytics?from=2026-12-10&to=2026-12-20', 'GET', merchantEg);
  assert.equal(egRes.status, 200);
  assert.equal(egRes.data.currency, 'EGP');
  assert.equal(egRes.data.accounting_disclaimer.is_net_profit, false, 'Must NEVER label revenue as net profit');
  assert.equal(egRes.data.metrics.gross_orders_amount, 800);
  assert.equal(egRes.data.metrics.cancelled_or_returned_amount, 200);
  assert.equal(egRes.data.metrics.net_collected_revenue, 500);
  assert.equal(egRes.data.metrics.orders_count, 2);
  assert.equal(egRes.data.metrics.delivered_count, 1);
  assert.equal(egRes.data.metrics.cancelled_count, 1);
  assert.equal(egRes.data.metrics.visits, 2);
  assert.equal(egRes.data.metrics.conversion_rate, 100);
  assert.equal(egRes.data.metrics.ad_spend_amount, null, 'Ad spend must be null when 291 not linked');
  assert.equal(egRes.data.comparison.collected_revenue_delta_pct, 100);

  // 5. Source filter: facebook only -> 1 delivered order (500), 1 cancelled (200), 1 visit
  const fbRes = await call('stores/store_eg/analytics?from=2026-12-10&to=2026-12-20&source=facebook', 'GET', merchantEg);
  assert.equal(fbRes.status, 200);
  assert.equal(fbRes.data.metrics.gross_orders_amount, 500);
  assert.equal(fbRes.data.metrics.net_collected_revenue, 500);
  assert.equal(fbRes.data.metrics.cancelled_or_returned_amount, 200);
  assert.equal(fbRes.data.metrics.visits, 1);

  // 6. Second currency (SAR) + Missing/Zero events -> ZERO NaN/Infinity!
  const saRes = await call('stores/store_sa/analytics?from=2026-12-10&to=2026-12-20', 'GET', merchantSa);
  assert.equal(saRes.status, 200);
  assert.equal(saRes.data.currency, 'SAR');
  assert.equal(saRes.data.metrics.net_collected_revenue, 400);
  assert.equal(saRes.data.metrics.visits, 0);
  assert.equal(saRes.data.metrics.conversion_rate, null, 'Conversion rate must be null when visits=0 (no NaN/Infinity)');
  assert.equal(saRes.data.comparison.collected_revenue_delta_pct, null, 'Delta must be null when previous=0');

  // 7. Super Admin can inspect any store when explicitly requested
  const admRes = await call('stores/store_sa/analytics?from=2026-12-10&to=2026-12-20', 'GET', superAdmin);
  assert.equal(admRes.status, 200);

  console.log('ALL TASK 297 D ANALYTICS LEDGER, MULTI-CURRENCY, MISSING-DATA & ISOLATION TESTS PASSED!');
})();
