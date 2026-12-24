// Automated Acceptance Tests for Task 285: D Social Compose, Per-Channel Preview,
// Media Validation, Product Import & Drift Guard, Drafts/Calendar & Tenant Isolation.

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
          const stmt = sqlite.prepare(sql);
          return stmt.run(...args);
        },
        async first() {
          const stmt = sqlite.prepare(sql);
          const row = stmt.get(...args);
          return row === undefined ? null : row;
        },
        async all() {
          const stmt = sqlite.prepare(sql);
          return { results: stmt.all(...args) };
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

const { handleSocialRequest } = loadTs('functions/lib/social.ts');

async function run() {
  const sqlite = new DatabaseSync(':memory:');
  const migrationSql = fs.readFileSync('migrations/0040_daidar_social_compose.sql', 'utf8');
  sqlite.exec(migrationSql);
  const db = createD1Adapter(sqlite);
  const env = { DB: db };

  const fixedNow = Date.parse('2026-12-24T18:00:00Z');
  const futureSchedule = '2027-01-15T12:00:00.000Z';
  const pastSchedule = '2026-12-01T10:00:00.000Z';

  // Mutable live store catalog for testing price change & product deletion
  let liveCatalog = [
    {
      id: 'prod_shirt_1',
      store_id: 'store_alpha',
      store_name: 'متجر ألفا',
      name: 'قميص قطن مصري',
      description: 'خامة قطن 100%',
      price: 350,
      currency: 'ج.م',
      image_url: 'https://daidarsoluations.com/uploads/shirt.webp',
      link_url: 'https://daidarsoluations.com/ar/hub/stores/?store=store_alpha&product=prod_shirt_1',
      active: 1,
    },
  ];

  const opts = {
    nowMs: () => fixedNow,
    resolveStoreProducts: async (ownerId) => (ownerId === 'user_merchant' ? liveCatalog : []),
  };

  const call = async (method, urlPath, actor, body) => {
    const req = new Request(`https://daidarsoluations.com${urlPath}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const res = await handleSocialRequest(req, env, actor, opts);
    return { status: res.status, data: await res.json() };
  };

  const standaloneActor = { id: 'user_standalone', displayName: 'أحمد مستقل', isAdmin: false };
  const merchantActor = { id: 'user_merchant', displayName: 'محمود تاجر', isAdmin: false };
  const otherActor = { id: 'user_other', displayName: 'مستخدم آخر', isAdmin: false };

  // 1. Public channel specs vs Guest 401 gate
  {
    const ch = await call('GET', '/api/social/channels', null);
    assert.equal(ch.status, 200);
    assert.equal(ch.data.integration_status, 'pending_oauth_review');
    assert.equal(ch.data.channels.length, 3);

    const guestList = await call('GET', '/api/social/posts', null);
    assert.equal(guestList.status, 401, 'Guests must be blocked from private social drafts');

    const guestCreate = await call('POST', '/api/social/posts', null, { base_caption: 'test' });
    assert.equal(guestCreate.status, 401);
  }

  // 2. Standalone Business (NO store required!) + XSS sanitization + per-channel override + media checks
  let standalonePostId = '';
  {
    const prods = await call('GET', '/api/social/products', standaloneActor);
    assert.equal(prods.status, 200);
    assert.equal(prods.data.has_store, false);
    assert.deepEqual(prods.data.products, []);

    // Create standalone draft with NO image -> FB eligible, IG ineligible (missing image), TikTok ineligible (Phase 2)
    const created = await call('POST', '/api/social/posts', standaloneActor, {
      workspace_type: 'standalone',
      base_caption: '<script>alert(1)</script><b>عرض خاص للاستشارات</b>',
      link_url: 'https://daidarsoluations.com/ar/hub',
      targets: [
        { channel: 'facebook_page', custom_caption: 'نسخة مخصصة لفيسبوك' },
        { channel: 'instagram_business' },
        { channel: 'tiktok_business' },
      ],
    });
    assert.equal(created.status, 201);
    standalonePostId = created.data.post.id;
    assert.equal(created.data.post.status, 'draft');
    assert.equal(created.data.post.base_caption, 'عرض خاص للاستشارات', 'XSS tags must be stripped');

    const fbEval = created.data.post.evaluations.find((e) => e.channel === 'facebook_page');
    const igEval = created.data.post.evaluations.find((e) => e.channel === 'instagram_business');
    const ttEval = created.data.post.evaluations.find((e) => e.channel === 'tiktok_business');
    assert.equal(fbEval.eligible, true);
    assert.equal(fbEval.effectiveCaption, 'نسخة مخصصة لفيسبوك');
    assert.equal(igEval.eligible, false, 'IG must be ineligible without image');
    assert.ok(igEval.ineligibleReasonAr.includes('صورة'));
    assert.equal(ttEval.eligible, false, 'TikTok must clearly report Phase 2 exclusion');
    assert.ok(ttEval.ineligibleReasonAr.includes('288'));
  }

  // 3. Incompatible media formats (.svg, aspect ratio out of bounds) & unsafe link protocol
  {
    const badLink = await call('POST', '/api/social/posts', standaloneActor, {
      base_caption: 'اختبار رابط',
      link_url: 'javascript:alert(1)',
    });
    assert.equal(badLink.status, 400);
    assert.equal(badLink.data.code, 'INVALID_LINK_URL');

    const badSvg = await call('POST', '/api/social/posts', standaloneActor, {
      base_caption: 'اختبار صورة SVG',
      media_url: 'https://daidarsoluations.com/icon.svg',
      targets: [{ channel: 'instagram_business' }],
      status: 'scheduled_pending_integration',
      review_confirmed: true,
      scheduled_at_utc: futureSchedule,
    });
    assert.equal(badSvg.status, 400);
    assert.equal(badSvg.data.code, 'NO_ELIGIBLE_DESTINATIONS');

    const badAspect = await call('POST', '/api/social/posts', standaloneActor, {
      base_caption: 'اختبار أبعاد غير متوافقة',
      media_url: 'https://daidarsoluations.com/tall.jpg',
      media_width: 200,
      media_height: 1000, // ratio 0.2 < 0.8
      targets: [{ channel: 'instagram_business' }],
      status: 'scheduled_pending_integration',
      review_confirmed: true,
      scheduled_at_utc: futureSchedule,
    });
    assert.equal(badAspect.status, 400);
    const igEv = badAspect.data.evaluations.find((e) => e.channel === 'instagram_business');
    assert.equal(igEv.eligible, false);
    assert.ok(igEv.ineligibleReasonAr.includes('نسبة أبعاد'));
  }

  // 4. Review confirmation & destination & schedule-time gates (NEVER schedules without review!)
  {
    const noReview = await call('POST', '/api/social/posts', standaloneActor, {
      base_caption: 'منشور جاهز',
      targets: [{ channel: 'facebook_page' }],
      status: 'scheduled_pending_integration',
      review_confirmed: false,
      scheduled_at_utc: futureSchedule,
    });
    assert.equal(noReview.status, 400);
    assert.equal(noReview.data.code, 'REVIEW_CONFIRMATION_REQUIRED');

    const noDest = await call('POST', '/api/social/posts', standaloneActor, {
      base_caption: 'منشور بلا وجهات',
      targets: [],
      status: 'scheduled_pending_integration',
      review_confirmed: true,
      scheduled_at_utc: futureSchedule,
    });
    assert.equal(noDest.status, 400);
    assert.equal(noDest.data.code, 'NO_ELIGIBLE_DESTINATIONS');

    const pastTime = await call('POST', '/api/social/posts', standaloneActor, {
      base_caption: 'موعد قديم',
      targets: [{ channel: 'facebook_page' }],
      status: 'scheduled_pending_integration',
      review_confirmed: true,
      scheduled_at_utc: pastSchedule,
    });
    assert.equal(pastTime.status, 400);
    assert.equal(pastTime.data.code, 'INVALID_SCHEDULE_TIME');
  }

  // 5. Store Product Import + Price Change Guard + Deleted Product Guard + Sync & Schedule
  let merchantPostId = '';
  {
    const prods = await call('GET', '/api/social/products', merchantActor);
    assert.equal(prods.status, 200);
    assert.equal(prods.data.products.length, 1);
    const p = prods.data.products[0];

    // Import product into draft at 350 EGP
    const imported = await call('POST', '/api/social/posts', merchantActor, {
      workspace_type: 'store',
      store_id: p.store_id,
      source_product_id: p.id,
      source_product_name: p.name,
      source_product_price: p.price,
      source_product_currency: p.currency,
      base_caption: `${p.name} بسعر ${p.price} ${p.currency}`,
      media_url: p.image_url,
      media_width: 1080,
      media_height: 1080,
      link_url: p.link_url,
      targets: [{ channel: 'facebook_page' }, { channel: 'instagram_business' }],
    });
    assert.equal(imported.status, 201);
    merchantPostId = imported.data.post.id;
    assert.equal(imported.data.post.product_drift.status, 'ok');
    const igEval = imported.data.post.evaluations.find((e) => e.channel === 'instagram_business');
    assert.equal(igEval.eligible, true);
    assert.ok(igEval.warningsAr.some((w) => w.includes('غير قابلة للنقر') || w.includes('لا تظهر قابلة للنقر')));

    // Simulate price change BEFORE confirmation (350 -> 420 EGP)
    liveCatalog[0].price = 420;
    const preflightPrice = await call('POST', `/api/social/posts/${merchantPostId}/validate`, merchantActor);
    assert.equal(preflightPrice.status, 200);
    assert.equal(preflightPrice.data.ready_for_schedule, false);
    assert.equal(preflightPrice.data.product_drift.status, 'price_changed');
    assert.equal(preflightPrice.data.product_drift.snapshotPrice, 350);
    assert.equal(preflightPrice.data.product_drift.livePrice, 420);

    const blockedSchedule = await call('PATCH', `/api/social/posts/${merchantPostId}`, merchantActor, {
      status: 'scheduled_pending_integration',
      review_confirmed: true,
      scheduled_at_utc: futureSchedule,
      scheduled_timezone: 'Africa/Cairo',
    });
    assert.equal(blockedSchedule.status, 409, 'Must block scheduling when imported product price changed!');
    assert.equal(blockedSchedule.data.code, 'PRODUCT_PRICE_CHANGED');

    // Sync live price & schedule -> succeeds as scheduled_pending_integration (NEVER falsely published!)
    const syncedAndScheduled = await call('PATCH', `/api/social/posts/${merchantPostId}`, merchantActor, {
      sync_product_price: true,
      base_caption: `${p.name} بسعر 420 ${p.currency}`,
      status: 'scheduled_pending_integration',
      review_confirmed: true,
      scheduled_at_utc: futureSchedule,
      scheduled_timezone: 'Africa/Cairo',
    });
    assert.equal(syncedAndScheduled.status, 200);
    assert.equal(syncedAndScheduled.data.post.status, 'scheduled_pending_integration');
    assert.equal(syncedAndScheduled.data.post.source_product_price, 420);
    assert.equal(syncedAndScheduled.data.post.scheduled_at_utc, futureSchedule);
    assert.equal(syncedAndScheduled.data.post.scheduled_timezone, 'Africa/Cairo');
    assert.ok(syncedAndScheduled.data.post.targets.every((t) => t.delivery_status === 'pending_integration'));

    // Simulate product deletion -> validate detects deleted & blocks rescheduling until detached
    liveCatalog = [];
    const preflightDeleted = await call('POST', `/api/social/posts/${merchantPostId}/validate`, merchantActor);
    assert.equal(preflightDeleted.status, 200);
    assert.equal(preflightDeleted.data.ready_for_schedule, false);
    assert.equal(preflightDeleted.data.product_drift.status, 'deleted');

    const blockedDeleted = await call('PATCH', `/api/social/posts/${merchantPostId}`, merchantActor, {
      status: 'scheduled_pending_integration',
      scheduled_at_utc: '2027-01-20T15:00:00.000Z',
    });
    assert.equal(blockedDeleted.status, 409, 'Must block confirmation when imported product was deleted!');
    assert.equal(blockedDeleted.data.code, 'PRODUCT_DELETED');

    // Detaching deleted product allows scheduling/cancelling cleanly
    const detachedAndCancelled = await call('PATCH', `/api/social/posts/${merchantPostId}`, merchantActor, {
      detach_product: true,
      status: 'cancelled',
    });
    assert.equal(detachedAndCancelled.status, 200);
    assert.equal(detachedAndCancelled.data.post.status, 'cancelled');
    assert.equal(detachedAndCancelled.data.post.source_product_id, null);
    assert.ok(detachedAndCancelled.data.post.targets.every((t) => t.delivery_status === 'cancelled'));
  }

  // 6. Strict Cross-Tenant Isolation (403 on read/update/validate/delete + empty list)
  {
    const crossGet = await call('GET', `/api/social/posts/${standalonePostId}`, otherActor);
    assert.equal(crossGet.status, 403);

    const crossPatch = await call('PATCH', `/api/social/posts/${standalonePostId}`, otherActor, {
      base_caption: 'hacked',
    });
    assert.equal(crossPatch.status, 403);

    const crossValidate = await call('POST', `/api/social/posts/${standalonePostId}/validate`, otherActor);
    assert.equal(crossValidate.status, 403);

    const crossDel = await call('DELETE', `/api/social/posts/${standalonePostId}`, otherActor);
    assert.equal(crossDel.status, 403);

    const otherList = await call('GET', '/api/social/posts', otherActor);
    assert.equal(otherList.status, 200);
    assert.equal(otherList.data.posts.length, 0, 'Other tenant must never see another tenant drafts');
  }

  // 7. Month & Channel Filtering + Delete own draft
  {
    const monthList = await call('GET', '/api/social/posts?month=2027-01&channel=instagram_business', merchantActor);
    assert.equal(monthList.status, 200);
    assert.equal(monthList.data.posts.length, 1);

    const delOwn = await call('DELETE', `/api/social/posts/${standalonePostId}`, standaloneActor);
    assert.equal(delOwn.status, 200);
    const afterDel = await call('GET', '/api/social/posts', standaloneActor);
    assert.equal(afterDel.data.posts.length, 0);
  }

  console.log('ALL TASK 285 D SOCIAL COMPOSER, MEDIA, PRODUCT DRIFT, CALENDAR & ISOLATION TESTS PASSED!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
