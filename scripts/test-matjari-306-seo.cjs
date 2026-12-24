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
  '0005_domain_requests.sql',
  '0006_existing_domain_links.sql',
  '0007_store_short_links.sql',
  '0024_merchant_custom_seo.sql',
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
};

const seoMod = load('matjari/lib/merchant-seo.ts');
const HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };

async function callRoute(method, apiPath, body, actor = null, expectText = false) {
  const req = new Request(`https://daidarsoluations.com/api/store/${apiPath}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res = await seoMod.merchantSeoRoutes(req, DB, actor, apiPath.split('?')[0], HEADERS);
  assert.ok(res, `Expected route to handle ${method} ${apiPath}`);
  const payload = expectText ? await res.text() : await res.json();
  return { status: res.status, headers: res.headers, data: payload };
}

(async () => {
  // Seed two isolated stores: store_a (custom domain) and store_b (short link)
  sqlite.prepare(`INSERT INTO stores (id, name, activity_type, currency) VALUES (?, ?, ?, ?)`).run('store_a', 'متجر النيل', 'ملابس', 'ج.م');
  sqlite.prepare(`INSERT INTO stores (id, name, activity_type, currency) VALUES (?, ?, ?, ?)`).run('store_b', 'متجر الفجر', 'أثاث', 'SAR');

  sqlite.prepare(`INSERT INTO store_domain_links (domain, store_id, status, created_by) VALUES (?, ?, ?, ?)`).run('nile.example.com', 'store_a', 'active', 'u_a');
  sqlite.prepare(`INSERT OR REPLACE INTO store_short_links (slug, store_id, is_primary) VALUES (?, ?, 1)`).run('fajr-home', 'store_b');

  sqlite.prepare(`INSERT INTO products (id, store_id, name, description, price, image_data, is_available) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    'prod_a1', 'store_a', 'جاكيت شتوي فاخر', 'خامة ممتازة', 950, 'data:image/png;base64,AAAA', 1
  );
  sqlite.prepare(`INSERT INTO products (id, store_id, name, description, price, image_data, is_available) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    'prod_a_hidden', 'store_a', 'منتج غير متاح', 'مخفي', 400, 'data:image/png;base64,AAAA', 0
  );
  sqlite.prepare(`INSERT INTO products (id, store_id, name, description, price, image_data, is_available) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    'prod_b1', 'store_b', 'طاولة خشب زان', 'صناعة دمياط', 3200, 'data:image/png;base64,AAAA', 1
  );

  const merchantA = { id: 'u_a', role: 'merchant', store_id: 'store_a' };
  const merchantB = { id: 'u_b', role: 'merchant', store_id: 'store_b' };

  // 1. Cross-tenant isolation: Merchant B blocked from Store A SEO
  const rCross = await callRoute('PUT', 'stores/store_a/seo', { seo_title_ar: 'اختراق' }, merchantB);
  assert.equal(rCross.status, 403, 'Merchant B must be blocked from editing Store A SEO');

  // 2. Reject unsafe OG URL and invalid GSC token
  const rBadOg = await callRoute('PUT', 'stores/store_a/seo', { og_image_url: 'javascript:alert(1)' }, merchantA);
  assert.equal(rBadOg.status, 400, 'Unsafe javascript: OG image URL must be rejected');

  const rBadGsc = await callRoute('PUT', 'stores/store_a/seo', { gsc_verification_token: '<meta name=x>' }, merchantA);
  assert.equal(rBadGsc.status, 400, 'HTML injection in GSC token must be rejected');

  // 3. Save custom AR/EN SEO with XSS sanitization & verify canonical + hreflang + Store JSON-LD
  const rSave = await callRoute(
    'PUT',
    'stores/store_a/seo',
    {
      seo_title_ar: '<script>alert(1)</script>متجر النيل للملابس الشتوية',
      seo_description_ar: '<b>أفضل</b> تشكيلة ملابس شتوية في مصر',
      seo_title_en: 'Nile Winter Apparel',
      seo_description_en: 'Shop premium winter jackets in Egypt',
      og_image_url: 'https://nile.example.com/og.jpg',
      allow_indexing: true,
      gsc_verification_token: 'abc123_DEF-456789',
    },
    merchantA
  );
  assert.equal(rSave.status, 200);
  assert.equal(rSave.data.meta_ar.title, 'متجر النيل للملابس الشتوية');
  assert.ok(!rSave.data.meta_ar.description.includes('<b>'), 'HTML tags must be stripped');
  assert.equal(rSave.data.meta_ar.canonical, 'https://nile.example.com');
  assert.equal(rSave.data.meta_en.title, 'Nile Winter Apparel');
  assert.equal(rSave.data.meta_ar.hreflang.ar, 'https://nile.example.com?lang=ar');
  assert.equal(rSave.data.meta_ar.hreflang.en, 'https://nile.example.com?lang=en');
  assert.equal(rSave.data.meta_ar.robots, 'index, follow');
  assert.equal(rSave.data.meta_ar.json_ld['@type'], 'Store');

  // 4. Product SEO + Product JSON-LD + Loop-free 301 Redirects
  const rP1 = await callRoute(
    'PUT',
    'stores/store_a/products/prod_a1/seo',
    { slug: 'winter-jacket-v1', seo_title: 'جاكيت شتوي أصلي', seo_description: 'جاكيت دافئ مقاوم للمطر' },
    merchantA
  );
  assert.equal(rP1.status, 200);
  assert.equal(rP1.data.meta.canonical, 'https://nile.example.com/p/winter-jacket-v1');
  assert.equal(rP1.data.meta.json_ld['@type'], 'Product');
  assert.equal(rP1.data.meta.json_ld.offers.price, 950);
  assert.equal(rP1.data.meta.json_ld.offers.priceCurrency, 'EGP');
  assert.equal(rP1.data.meta.json_ld.offers.availability, 'https://schema.org/InStock');

  // Change slug v1 -> v2 (creates 301 v1 -> v2)
  const rP2 = await callRoute('PUT', 'stores/store_a/products/prod_a1/seo', { slug: 'winter-jacket-v2' }, merchantA);
  assert.equal(rP2.status, 200);
  assert.equal(rP2.data.redirect_created, true);

  // Change slug v2 -> v3 (flattens v1 -> v3, creates v2 -> v3)
  const rP3 = await callRoute('PUT', 'stores/store_a/products/prod_a1/seo', { slug: 'winter-jacket-v3' }, merchantA);
  assert.equal(rP3.status, 200);
  const resV1 = await callRoute('GET', 'stores/store_a/seo/resolve-redirect?slug=winter-jacket-v1');
  assert.equal(resV1.data.redirected, true);
  assert.equal(resV1.data.status_code, 301);
  assert.equal(resV1.data.to_slug, 'winter-jacket-v3', 'Redirect chain must flatten directly to v3');

  // Change slug back v3 -> v1 (must NOT create a loop!)
  await callRoute('PUT', 'stores/store_a/products/prod_a1/seo', { slug: 'winter-jacket-v1' }, merchantA);
  const resLoopCheck = await callRoute('GET', 'stores/store_a/seo/resolve-redirect?slug=winter-jacket-v1');
  assert.equal(resLoopCheck.data.redirected, false, 'Current active slug must never redirect (zero loops)');
  const resV3ToV1 = await callRoute('GET', 'stores/store_a/seo/resolve-redirect?slug=winter-jacket-v3');
  assert.equal(resV3ToV1.data.to_slug, 'winter-jacket-v1');

  // 5. robots.txt disallows cart, checkout, account, admin
  const rRobots = await callRoute('GET', 'stores/store_a/seo/robots.txt', undefined, null, true);
  assert.equal(rRobots.status, 200);
  assert.ok(rRobots.data.includes('Disallow: /cart'));
  assert.ok(rRobots.data.includes('Disallow: /checkout'));
  assert.ok(rRobots.data.includes('Disallow: /account'));
  assert.ok(rRobots.data.includes('Sitemap: https://nile.example.com/sitemap.xml'));

  // 6. sitemap.xml contains ONLY store_a available products, zero store_b leakage
  const rSitemap = await callRoute('GET', 'stores/store_a/seo/sitemap.xml', undefined, null, true);
  assert.equal(rSitemap.status, 200);
  assert.ok(rSitemap.data.includes('<loc>https://nile.example.com</loc>'));
  assert.ok(rSitemap.data.includes('<loc>https://nile.example.com/p/winter-jacket-v1</loc>'));
  assert.ok(!rSitemap.data.includes('prod_a_hidden'), 'Unavailable product must not appear in sitemap');
  assert.ok(!rSitemap.data.includes('prod_b1'), 'Store B product must NEVER leak into Store A sitemap');

  // 7. Disabling indexing switches robots.txt to Disallow: / and empties sitemap
  await callRoute('PUT', 'stores/store_a/seo', { allow_indexing: false }, merchantA);
  const rNoIndexRobots = await callRoute('GET', 'stores/store_a/seo/robots.txt', undefined, null, true);
  assert.ok(rNoIndexRobots.data.includes('Disallow: /'));
  const rNoIndexSitemap = await callRoute('GET', 'stores/store_a/seo/sitemap.xml', undefined, null, true);
  assert.ok(!rNoIndexSitemap.data.includes('winter-jacket-v1'), 'Noindex store sitemap must stay empty');

  console.log('Task 306 (Per-Store Custom SEO, JSON-LD, Sitemap, Robots & Loop-Free 301) tests PASSED.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
