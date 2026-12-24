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
sqlite.exec('PRAGMA foreign_keys=ON');
sqlite.exec(fs.readFileSync('migrations/0039_daidar_community_mvp.sql', 'utf8'));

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

const community = loadTs('functions/lib/community.ts', {
  './store': {
    json: (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
  },
});

const env = { DB };
const merchantA = { id: 'user-merchant-a', displayName: 'أحمد التاجر', isAdmin: false };
const merchantB = { id: 'user-merchant-b', displayName: 'سارة المتجر', isAdmin: false };
const spammer = { id: 'user-spammer', displayName: 'حساب مخالف', isAdmin: false };
const admin = { id: 'user-admin', displayName: 'إدارة دعيدر', isAdmin: true };

async function call(pathSuffix, method = 'GET', actor = merchantA, body = undefined) {
  const req = new Request(`https://daidarsoluations.com/api/community/${pathSuffix}`, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const res = await community.handleCommunityRequest(req, env, actor);
  const data = await res.json();
  return { status: res.status, data };
}

(async () => {
  // 1. Closed community: Unauthenticated visitor blocked with 401
  const guestRes = await call('posts', 'GET', null);
  assert.equal(guestRes.status, 401, 'Visitors must be blocked from closed merchant community');

  // 2. True empty state (ZERO fake posts or members)
  const emptyRes = await call('posts', 'GET', merchantA);
  assert.equal(emptyRes.status, 200);
  assert.equal(emptyRes.data.posts.length, 0, 'Initial community feed must be truly empty');

  // 3. Privacy Guard (Tasks 278 & 311): Blocks phone, email, order ID, national ID
  const phoneLeak = await call('posts', 'POST', merchantA, {
    post_type: 'question',
    category: 'stores',
    title: 'استفسار عن طلب عميل',
    body: 'العميل رقمه 01012345678 وطلب تغيير العنوان',
  });
  assert.equal(phoneLeak.status, 422);
  assert.equal(phoneLeak.data.code, 'pii_blocked');

  const emailLeak = await call('posts', 'POST', merchantA, {
    post_type: 'question',
    category: 'stores',
    title: 'استفسار عن حساب عميل',
    body: 'بريد العميل هو customer.test@example.com فهل أعدل الطلب؟',
  });
  assert.equal(emailLeak.status, 422);
  assert.equal(emailLeak.data.code, 'pii_blocked');

  const orderLeak = await call('posts', 'POST', merchantA, {
    post_type: 'question',
    category: 'sales',
    title: 'مشكلة في شحن طلب',
    body: 'رقم الطلب ORD-88421 متأخر مع شركة الشحن',
  });
  assert.equal(orderLeak.status, 422);
  assert.equal(orderLeak.data.code, 'pii_blocked');

  // 4. Anti-Spam: Reject >2 URLs
  const spamLinks = await call('posts', 'POST', merchantA, {
    post_type: 'discussion',
    category: 'marketing',
    title: 'عروض روابط كثيرة',
    body: 'ادخل https://a.com و https://b.com و https://c.com الآن للتخفيض',
  });
  assert.equal(spamLinks.status, 422, 'Excessive URLs must be rejected as spam');

  // 5. XSS Sanitization: strips <script> and raw HTML tags
  const xssPost = await call('posts', 'POST', merchantA, {
    post_type: 'question',
    category: 'stores',
    title: '<script>alert(1)</script>أفضل طريقة لترتيب تصنيفات الملابس؟',
    body: '<img src=x onerror=alert(1)>كيف أرتب تصنيفات متجر ملابس رجالي لزيادة سرعة تصفح المشتري؟',
  });
  assert.equal(xssPost.status, 201);
  assert.ok(!xssPost.data.post.title.includes('<script>'), 'Script tags must be stripped');
  assert.ok(!xssPost.data.post.body.includes('<img'), 'HTML tags must be stripped');
  assert.equal(xssPost.data.post.author_user_id, undefined, 'Must never expose raw author_user_id');

  const postId = xssPost.data.post.id;

  // 6. Duplicate title guard
  const dupRes = await call('posts', 'POST', merchantA, {
    post_type: 'question',
    category: 'stores',
    title: 'أفضل طريقة لترتيب تصنيفات الملابس؟',
    body: 'محتوى مكرر لنفس العنوان خلال دقائق قليلة للاختبار.',
  });
  assert.equal(dupRes.status, 409, 'Duplicate title in short window must be rejected');

  // 7. 1-Vote-Per-User Atomic Constraint (Feature/Post Voting)
  const v1 = await call(`posts/${postId}/vote`, 'POST', merchantA, {});
  assert.equal(v1.status, 200);
  assert.equal(v1.data.voted, true);
  assert.equal(v1.data.votes_count, 1);

  const v2 = await call(`posts/${postId}/vote`, 'POST', merchantB, {});
  assert.equal(v2.data.voted, true);
  assert.equal(v2.data.votes_count, 2);

  // Toggling again removes vote instead of double-voting
  const v3 = await call(`posts/${postId}/vote`, 'POST', merchantA, {});
  assert.equal(v3.data.voted, false);
  assert.equal(v3.data.votes_count, 1);

  // 8. Comments, Accepted Solution & Permissions
  const c1 = await call(`posts/${postId}/comments`, 'POST', merchantB, {
    body: 'قسّم التصنيفات إلى 5 أقسام رئيسية واضحة مثل القمصان والبناطيل والأحذية.',
  });
  assert.equal(c1.status, 201);
  const commentId = c1.data.comment.id;

  // Non-author tries to mark solution -> 403
  const illegalSolve = await call(`posts/${postId}/solve`, 'POST', merchantB, { comment_id: commentId });
  assert.equal(illegalSolve.status, 403, 'Non-author cannot accept a solution');

  // Author marks solution -> 200
  const okSolve = await call(`posts/${postId}/solve`, 'POST', merchantA, { comment_id: commentId });
  assert.equal(okSolve.status, 200);

  // Non-author tries to delete -> 403
  const illegalDel = await call(`posts/${postId}`, 'DELETE', merchantB);
  assert.equal(illegalDel.status, 403);

  // 9. Reports, Moderation, Ban & Pilot Metrics (Tasks 278 & 311)
  const modForbidden = await call('moderation', 'GET', merchantA);
  assert.equal(modForbidden.status, 403, 'Only platform admin can access moderation queue');

  const spamPost = await call('posts', 'POST', spammer, {
    post_type: 'feature_request',
    category: 'feature_ideas',
    title: 'اقتراح ميزة للمراجعة والإشراف',
    body: 'محتوى تجريبي لاختبار نظام الإبلاغ والإخفاء وحظر المخالفين.',
  });
  assert.equal(spamPost.status, 201);
  const spamPostId = spamPost.data.post.id;

  const rep = await call('reports', 'POST', merchantA, {
    target_type: 'post',
    target_id: spamPostId,
    reason: 'spam',
    details: 'محتوى دعائي مخالف',
  });
  assert.equal(rep.status, 201);

  const modQueue = await call('moderation', 'GET', admin);
  assert.equal(modQueue.status, 200);
  assert.equal(modQueue.data.open_reports.length, 1);
  assert.equal(modQueue.data.pilot_metrics.solved_questions, 1);
  assert.ok(modQueue.data.pilot_metrics.participants >= 2);

  // Admin hides spam post & bans spammer
  await call('moderation/action', 'POST', admin, { action: 'hide_post', target_id: spamPostId });
  const hiddenGet = await call(`posts/${spamPostId}`, 'GET', merchantA);
  assert.equal(hiddenGet.status, 404, 'Hidden post must not be visible to regular users');
  const adminGet = await call(`posts/${spamPostId}`, 'GET', admin);
  assert.equal(adminGet.status, 200, 'Admin can inspect hidden post');

  await call('moderation/action', 'POST', admin, { action: 'ban_user', target_id: spammer.id, reason: 'تكرار السبام' });
  const bannedAttempt = await call('posts', 'POST', spammer, {
    post_type: 'discussion',
    category: 'general',
    title: 'محاولة نشر بعد الحظر',
    body: 'يجب رفض هذا المنشور لأن المستخدم محظور من المشرف.',
  });
  assert.equal(bannedAttempt.status, 403, 'Banned user must be blocked from posting');

  // Unban restores ability
  await call('moderation/action', 'POST', admin, { action: 'unban_user', target_id: spammer.id });

  // Rate limit test (5 posts per 15 min)
  for (let i = 0; i < 4; i++) {
    const r = await call('posts', 'POST', spammer, {
      post_type: 'discussion',
      category: 'general',
      title: `منشور اختبار رقم ${i + 10}`,
      body: `تفاصيل اختبار معدل النشر رقم ${i + 10} للتحقق من مكافحة السبام.`,
    });
    assert.equal(r.status, 201);
  }
  const rateLimited = await call('posts', 'POST', spammer, {
    post_type: 'discussion',
    category: 'general',
    title: 'منشور سادس يتجاوز الحد',
    body: 'يجب رفض هذا المنشور برمز 429 بسبب تجاوز حد النشر السريع.',
  });
  assert.equal(rateLimited.status, 429, '6th post in 15 min window must trigger 429 rate limit');

  // Author deletes own post -> soft-deleted
  const delOwn = await call(`posts/${postId}`, 'DELETE', merchantA);
  assert.equal(delOwn.status, 200);
  const afterDel = await call(`posts/${postId}`, 'GET', merchantA);
  assert.equal(afterDel.status, 404);

  console.log('ALL TASKS 311 & 278 COMMUNITY MVP SECURITY, PRIVACY, VOTING, ANTI-SPAM & MODERATION TESTS PASSED!');
})();
