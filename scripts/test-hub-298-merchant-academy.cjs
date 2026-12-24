// Automated Acceptance Tests for Task 298: D Academy for Merchants
// Verifies public curriculum without partner commission leaks, cross-device progress sync,
// guest 401 on writes, cross-user isolation, and NEVER granting financial tiers/entitlements.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { DatabaseSync } = require('node:sqlite');

function loadTs(file) {
  const full = path.resolve(file);
  const out = ts.transpileModule(fs.readFileSync(full, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', out)(
    (spec) => {
      if (spec.startsWith('.')) {
        const target = path.resolve(path.dirname(full), spec);
        if (fs.existsSync(target + '.ts')) return loadTs(target + '.ts');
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
        bind(...values) { args = values; return this; },
        async run() { return sqlite.prepare(sql).run(...args); },
        async first() { const r = sqlite.prepare(sql).get(...args); return r === undefined ? null : r; },
        async all() { return { results: sqlite.prepare(sql).all(...args) }; },
      };
    },
    async batch(stmts) { const o = []; for (const s of stmts) o.push(await s.run()); return o; },
  };
}

const { handleMerchantAcademyRequest } = loadTs('functions/lib/merchant-academy.ts');

async function run() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(fs.readFileSync('migrations/0042_daidar_merchant_academy.sql', 'utf8'));
  const env = { DB: createD1Adapter(sqlite) };

  const call = async (method, urlPath, actor, body) => {
    const req = new Request(`https://daidarsoluations.com${urlPath}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const res = await handleMerchantAcademyRequest(req, env, actor);
    return { status: res.status, data: await res.json() };
  };

  // 1. Public curriculum accessible to guests without partner commissions; writes require auth (401)
  const pub = await call('GET', '/api/academy/tracks', null);
  assert.equal(pub.status, 200);
  assert.equal(pub.data.includes_partner_commissions, false);
  assert.equal(pub.data.grants_financial_rank_or_entitlement, false);
  assert.ok(pub.data.tracks.length >= 4);
  const fullJson = JSON.stringify(pub.data);
  assert.ok(!fullJson.includes('20%') && !fullJson.includes('30%'), 'Partner commission tiers must remain strictly separate');

  const guestWrite = await call('POST', '/api/academy/progress', null, { lesson_id: 'store-01-create', status: 'completed' });
  assert.equal(guestWrite.status, 401);

  // 2. Device 1 completes a lesson -> Device 2 resumes cleanly; never grants rank/entitlement
  const userA = { id: 'merchant_a', displayName: 'تاجر أ' };
  const userB = { id: 'merchant_b', displayName: 'تاجر ب' };

  const complete1 = await call('POST', '/api/academy/progress', userA, {
    lesson_id: 'store-01-create',
    status: 'completed',
    notes: 'أنشأت متجري',
  });
  assert.equal(complete1.status, 200);
  assert.equal(complete1.data.grants_financial_rank_or_entitlement, false);
  assert.equal(complete1.data.summary.completed_lessons, 1);

  // Simulate resuming from second device (fresh GET)
  const resumeA = await call('GET', '/api/academy/tracks', userA);
  assert.equal(resumeA.data.summary.completed_lessons, 1);
  assert.equal(resumeA.data.summary.next_lesson_id, 'store-02-theme-share');

  // User B progress is completely isolated
  const listB = await call('GET', '/api/academy/tracks', userB);
  assert.equal(listB.data.summary.completed_lessons, 0);

  // Unknown lesson ID rejected cleanly (404)
  const unknown = await call('POST', '/api/academy/progress', userA, { lesson_id: 'nonexistent', status: 'completed' });
  assert.equal(unknown.status, 404);

  // Reset lesson progress
  const reset = await call('DELETE', '/api/academy/progress/store-01-create', userA);
  assert.equal(reset.status, 200);
  assert.equal((await call('GET', '/api/academy/tracks', userA)).data.summary.completed_lessons, 0);

  console.log('ALL TASK 298 MERCHANT ACADEMY CROSS-DEVICE PROGRESS & SEPARATION TESTS PASSED!');
}

run().catch((e) => { console.error(e); process.exit(1); });
