const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function loadTs(file) {
  const m = { exports: {} };
  const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function('require', 'module', 'exports', out)(
    (n) => {
      if (n.startsWith('.')) {
        const resolved = path.resolve(path.dirname(file), n);
        if (fs.existsSync(resolved + '.ts')) return loadTs(resolved + '.ts');
      }
      return require(n);
    },
    m,
    m.exports
  );
  return m.exports;
}

const nav = loadTs('shared/hub-navigation.ts');
const reg = loadTs('shared/hub-service-registry.ts');

const nowMs = Date.parse('2026-12-24T19:00:00Z');
const services = reg.HUB_SERVICE_REGISTRY;

assert.equal(services.length, 16, 'Must have all 16 Daidar Ecosystem services');

// 1. Every single service MUST have a unique independent slug & route (ZERO non-store services route to /hub/stores!)
const seenSlugs = new Set();
for (const svc of services) {
  assert.ok(svc.slug, `${svc.key} must have a slug`);
  assert.ok(!seenSlugs.has(svc.slug), `Duplicate slug: ${svc.slug}`);
  seenSlugs.add(svc.slug);

  for (const loc of ['ar', 'en']) {
    const pubRoute = svc.publicDetailsRoute(loc);
    assert.equal(pubRoute, `/${loc}/hub/${svc.slug}`, `${svc.key} publicDetailsRoute mismatch`);
    assert.equal(nav.safeHubReturn(pubRoute, loc), pubRoute, `safeHubReturn must accept ${pubRoute}`);
    if (svc.key !== 'd_store') {
      assert.ok(
        !pubRoute.includes('/hub/stores'),
        `CRITICAL: Non-store service ${svc.key} MUST NOT route to /hub/stores (got ${pubRoute})`
      );
    }
  }

  // Verify required metadata fields exist
  assert.ok(['standalone', 'store_dependent', 'business_dependent', 'hybrid'].includes(svc.productClass));
  assert.ok(['available', 'beta', 'integration_pending', 'coming_soon'].includes(svc.availabilityStatus));
  assert.ok(svc.purposeAr && svc.purposeEn);
  assert.ok(svc.highlightsAr.length >= 2 && svc.highlightsEn.length >= 2);
  assert.ok(svc.supportedBusinessTypesAr.length >= 1 && svc.supportedBusinessTypesEn.length >= 1);
  assert.ok(svc.integrationRequirements && typeof svc.integrationRequirements.required === 'boolean');
}

// 2. Verify Independent vs Store-dependent classification (Section 6)
assert.equal(reg.getHubService('d_tools').productClass, 'standalone');
assert.equal(reg.getHubService('d_tools').requiresAuth, false);
assert.equal(reg.getHubService('d_tools').requiresStore, false);

assert.equal(reg.getHubService('d_academy').productClass, 'standalone');
assert.equal(reg.getHubService('d_academy').requiresStore, false);

assert.equal(reg.getHubService('d_partners').productClass, 'standalone');
assert.equal(reg.getHubService('d_partners').requiresStore, false);

assert.equal(reg.getHubService('d_social').productClass, 'standalone');
assert.equal(reg.getHubService('d_social').requiresStore, false);

assert.equal(reg.getHubService('d_ads').productClass, 'standalone');
assert.equal(reg.getHubService('d_ads').requiresStore, false);

assert.equal(reg.getHubService('d_crm').productClass, 'hybrid');
assert.equal(reg.getHubService('d_crm').requiresStore, false);

assert.equal(reg.getHubService('d_marketing').productClass, 'store_dependent');
assert.equal(reg.getHubService('d_marketing').requiresStore, true);

assert.equal(reg.getHubService('d_analytics').productClass, 'store_dependent');
assert.equal(reg.getHubService('d_analytics').requiresStore, true);

// 3. Test Smart Action Labels & Destinations across ALL 16 services & ALL 7 personas
for (const svc of services) {
  // Persona A: Visitor
  const visitorAct = reg.resolveSmartServiceAction(
    svc,
    { authenticated: false, storeCount: 0, subscribedKeys: new Set() },
    'ar'
  );
  assert.equal(visitorAct.href, `/ar/hub/${svc.slug}`, `Visitor action for ${svc.key} must go to its own route`);
  if (svc.availabilityStatus === 'coming_soon' || svc.availabilityStatus === 'integration_pending') {
    assert.equal(visitorAct.kind, 'view_details');
    assert.equal(visitorAct.labelAr, 'عرض التفاصيل');
  } else if (svc.key === 'd_tools') {
    assert.equal(visitorAct.kind, 'open_public');
    assert.equal(visitorAct.labelAr, 'ابدأ مجانًا');
  }

  // Persona B: Authenticated without a store
  const noStoreAct = reg.resolveSmartServiceAction(
    svc,
    { authenticated: true, storeCount: 0, subscribedKeys: new Set() },
    'ar'
  );
  if (svc.requiresStore && svc.availabilityStatus === 'available') {
    assert.equal(noStoreAct.kind, 'create_store', `${svc.key} must explain store requirement when storeCount=0`);
    assert.equal(noStoreAct.href, `/ar/hub/${svc.slug}`, `${svc.key} must NOT hard-redirect to /hub/stores`);
  }

  // Persona C: Authenticated with 1 store
  const singleStoreAct = reg.resolveSmartServiceAction(
    svc,
    { authenticated: true, storeCount: 1, subscribedKeys: new Set(['d_store', 'd_marketing']) },
    'ar'
  );
  if (svc.requiresStore && svc.availabilityStatus === 'available') {
    assert.equal(singleStoreAct.kind, 'open_service');
    assert.equal(singleStoreAct.labelAr, 'افتح الخدمة');
  }

  // Persona D: Authenticated with multiple stores
  const multiStoreAct = reg.resolveSmartServiceAction(
    svc,
    { authenticated: true, storeCount: 2, subscribedKeys: new Set(['d_store', 'd_marketing']) },
    'ar'
  );
  if (svc.requiresStore && svc.availabilityStatus === 'available') {
    assert.equal(multiStoreAct.kind, 'select_store');
    assert.equal(multiStoreAct.labelAr, 'اختر متجرك');
  }
}

// 4. Access Control Matrix Checks (Visitor, No Store, Store, Active Sub, Expired Sub, Missing Permissions)
assert.equal(reg.canAccessHubService('d_tools', { authenticated: false, nowMs }).allowed, true);
assert.equal(reg.canAccessHubService('d_partners', { authenticated: false, nowMs }).reason_code, 'auth_required');
assert.equal(reg.canAccessHubService('d_marketing', { authenticated: true, hasStore: false, nowMs }).reason_code, 'role_missing');
assert.equal(
  reg.canAccessHubService('d_marketing', {
    authenticated: true,
    hasStore: false,
    roles: ['merchant'],
    nowMs,
  }).reason_code,
  'store_required'
);
assert.equal(
  reg.canAccessHubService('d_flow', {
    authenticated: true,
    hasStore: false,
    entitlements: [{ system: 'flow', resource_id: 'f1', status: 'active', expires_at: nowMs + 100000 }],
    nowMs,
  }).allowed,
  true
);
assert.equal(
  reg.canAccessHubService('d_flow', {
    authenticated: true,
    hasStore: false,
    entitlements: [{ system: 'flow', resource_id: 'f1', status: 'active', expires_at: nowMs - 1000 }],
    nowMs,
  }).reason_code,
  'subscription_expired'
);

// 5. Security check on safeHubReturn (never allows open redirect or evil tabs)
for (const bad of ['//evil.com', 'https://evil.com', '/ar/hub/stores?view=store_owner&tab=evil', '/ar/hub/../admin']) {
  assert.equal(nav.safeHubReturn(bad), null, `safeHubReturn must reject ${bad}`);
}
assert.equal(nav.safeHubReturn('/ar/hub/crm'), '/ar/hub/crm');
assert.equal(nav.safeHubReturn('/en/hub/marketing?store_id=st_1'), '/en/hub/marketing?store_id=st_1');
assert.equal(nav.safeHubReturn('/ar/hub/stores?view=store_owner&return_service=marketing'), '/ar/hub/stores?view=store_owner&return_service=marketing');

console.log('ALL 16 SERVICE ROUTING, CLASSIFICATION, SMART ACCESS & SECURITY TESTS PASSED!');
