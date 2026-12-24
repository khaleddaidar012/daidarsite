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
for (const file of ['0001_initial_schema.sql', '0023_merchant_branding.sql']) {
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

const plansMod = load('matjari/lib/subscription-plans.ts');
const brandingMod = load('matjari/lib/merchant-branding.ts');
const HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };

async function callRoute(method, apiPath, body, actor = null, nowMs = Date.now()) {
  const req = new Request(`https://daidarsoluations.com/api/store/${apiPath}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res = await brandingMod.merchantBrandingRoutes(req, DB, actor, apiPath, HEADERS, nowMs);
  assert.ok(res, `Expected route to handle ${method} ${apiPath}`);
  const data = await res.json();
  return { status: res.status, headers: res.headers, data };
}

(async () => {
  // 0. Verify plan pricing was NOT modified
  assert.equal(plansMod.STORE_PLANS.basic.monthlyPrice, 200);
  assert.equal(plansMod.STORE_PLANS.silver.monthlyPrice, 350);
  assert.equal(plansMod.STORE_PLANS.gold.monthlyPrice, 550);
  assert.equal(plansMod.STORE_PLANS.basic.removeBranding, false);
  assert.equal(plansMod.STORE_PLANS.silver.removeBranding, false);
  assert.equal(plansMod.STORE_PLANS.gold.removeBranding, true);

  const nowMs = Date.parse('2026-12-24T12:00:00Z');
  const futureEnd = '2027-01-24';
  const expiredEnd = '2026-12-01';

  sqlite.prepare(`INSERT INTO stores (id, name, activity_type) VALUES (?, ?, ?)`).run('store_gold', 'متجر الذهب', 'ملابس');
  sqlite.prepare(`INSERT INTO stores (id, name, activity_type) VALUES (?, ?, ?)`).run('store_basic', 'متجر الأساسي', 'أحذية');
  sqlite.prepare(`INSERT INTO stores (id, name, activity_type) VALUES (?, ?, ?)`).run('store_trial', 'متجر تجريبي', 'عطور');

  sqlite.prepare(`INSERT INTO subscriptions (id, store_id, plan_name, status, start_date, end_date, price, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'sub_gold', 'store_gold', 'ذهبي', 'active', '2026-12-24', futureEnd, 550, JSON.stringify({ plan_id: 'gold' })
  );
  sqlite.prepare(`INSERT INTO subscriptions (id, store_id, plan_name, status, start_date, end_date, price, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'sub_basic', 'store_basic', 'أساسي', 'active', '2026-12-24', futureEnd, 200, JSON.stringify({ plan_id: 'basic' })
  );
  sqlite.prepare(`INSERT INTO subscriptions (id, store_id, plan_name, status, start_date, end_date, price, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'sub_trial', 'store_trial', 'تجربة مجانية 14 يومًا', 'trial', '2026-12-24', futureEnd, 0, JSON.stringify({ plan_id: 'gold', is_trial: true })
  );

  const merchantGold = { id: 'u_gold', role: 'merchant', store_id: 'store_gold' };
  const merchantBasic = { id: 'u_basic', role: 'merchant', store_id: 'store_basic' };
  const merchantTrial = { id: 'u_trial', role: 'merchant', store_id: 'store_trial' };

  // 1. Ineligible plans (Basic & Trial) cannot enable Remove Branding -> 403
  const rBasicPut = await callRoute('PUT', 'stores/store_basic/branding', { hide_daidar_branding: true }, merchantBasic, nowMs);
  assert.equal(rBasicPut.status, 403, 'Basic plan must be rejected from hiding Daidar branding');
  assert.equal(rBasicPut.data.code, 'BRANDING_ENTITLEMENT_REQUIRED');

  const rTrialPut = await callRoute('PUT', 'stores/store_trial/branding', { hide_daidar_branding: true }, merchantTrial, nowMs);
  assert.equal(rTrialPut.status, 403, 'Trial plan must be rejected from hiding Daidar branding');

  // 2. Cross-tenant isolation: Basic merchant cannot edit Gold store branding
  const rCross = await callRoute('PUT', 'stores/store_gold/branding', { hide_daidar_branding: true }, merchantBasic, nowMs);
  assert.equal(rCross.status, 403, 'Cross-tenant branding update must be rejected');

  // 3. Eligible Gold plan enables Remove Branding + XSS-sanitized custom footer
  const rGoldPut = await callRoute(
    'PUT',
    'stores/store_gold/branding',
    { hide_daidar_branding: true, custom_footer_text: '<script>alert(1)</script>© متجر الذهب' },
    merchantGold,
    nowMs
  );
  assert.equal(rGoldPut.status, 200);
  assert.equal(rGoldPut.headers.get('Cache-Control'), 'no-store');
  assert.equal(rGoldPut.data.branding.eligible, true);
  assert.equal(rGoldPut.data.branding.hide_daidar_branding_effective, true);
  assert.equal(rGoldPut.data.branding.fallback_active, false);
  assert.equal(rGoldPut.data.branding.custom_footer_text, '© متجر الذهب', 'XSS must be stripped from footer text');

  // 4. Automatic fallback when Gold subscription expires
  sqlite.prepare(`UPDATE subscriptions SET end_date = ?, status = 'expired' WHERE id = 'sub_gold'`).run(expiredEnd);
  const rExpiredGet = await callRoute('GET', 'stores/store_gold/branding', undefined, null, nowMs);
  assert.equal(rExpiredGet.status, 200);
  assert.equal(rExpiredGet.data.branding.eligible, false);
  assert.equal(rExpiredGet.data.branding.hide_daidar_branding_requested, true, 'Saved merchant preference preserved');
  assert.equal(rExpiredGet.data.branding.hide_daidar_branding_effective, false, 'Must fall back to Daidar branding on expiry');
  assert.equal(rExpiredGet.data.branding.fallback_active, true);

  // 5. Automatic reactivation when Gold subscription renews
  sqlite.prepare(`UPDATE subscriptions SET end_date = ?, status = 'active' WHERE id = 'sub_gold'`).run(futureEnd);
  const rRenewedGet = await callRoute('GET', 'stores/store_gold/branding', undefined, null, nowMs);
  assert.equal(rRenewedGet.status, 200);
  assert.equal(rRenewedGet.data.branding.eligible, true);
  assert.equal(rRenewedGet.data.branding.hide_daidar_branding_effective, true, 'Saved preference automatically restores on renewal');
  assert.equal(rRenewedGet.data.branding.fallback_active, false);

  console.log('Task 305 (Merchant Remove Branding & Entitlement Fallback) tests PASSED.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
