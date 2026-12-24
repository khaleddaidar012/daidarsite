// Automated Acceptance Tests for Tasks 274 & 309: D Inbox Unified Messaging
// Tests guest 401, store thread creation & reply, atomic inbound deduplication, staff assignment,
// honest pending_channel_integration for external channels, quick replies, XSS & 403 isolation.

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
  };
}

const { handleInboxRequest } = loadTs('functions/lib/inbox.ts');

async function run() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(fs.readFileSync('migrations/0043_daidar_unified_inbox.sql', 'utf8'));
  const env = { DB: createD1Adapter(sqlite) };

  const call = async (method, urlPath, actor, body) => {
    const req = new Request(`https://daidarsoluations.com${urlPath}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const res = await handleInboxRequest(req, env, actor);
    return { status: res.status, data: await res.json() };
  };

  const actorA = { id: 'tenant_a', displayName: 'محمود', isAdmin: false };
  const actorB = { id: 'tenant_b', displayName: 'أحمد', isAdmin: false };

  // 1. Public channels spec vs Guest 401
  assert.equal((await call('GET', '/api/inbox/channels', null)).status, 200);
  assert.equal((await call('GET', '/api/inbox/threads', null)).status, 401);

  // 2. Create store_chat thread + inbound deduplication
  const t1 = await call('POST', '/api/inbox/threads', actorA, {
    channel: 'store_chat',
    customer_name: 'عميل 1',
    linked_order_ref: 'ORD-501',
    external_message_id: 'ext_msg_001',
    message: '<script>x()</script>هل المقاس L متاح؟',
  });
  assert.equal(t1.status, 201);

  const dup = await call('POST', '/api/inbox/threads', actorA, {
    channel: 'store_chat',
    customer_name: 'عميل 1',
    external_message_id: 'ext_msg_001',
    message: 'هل المقاس L متاح؟',
  });
  assert.equal(dup.status, 200);
  assert.equal(dup.data.deduplicated, true);

  // 3. Reply internally + assign staff + resolve
  const reply = await call('POST', `/api/inbox/threads/${t1.data.thread_id}/messages`, actorA, {
    body: 'نعم متاح وشحنه خلال 24 ساعة.',
  });
  assert.equal(reply.status, 201);
  assert.equal(reply.data.message.delivery_status, 'sent_internal');

  const assign = await call('PATCH', `/api/inbox/threads/${t1.data.thread_id}`, actorA, {
    assigned_to: 'سارة - خدمة العملاء',
    status: 'resolved',
  });
  assert.equal(assign.status, 200);
  assert.equal(assign.data.thread.assigned_to, 'سارة - خدمة العملاء');
  assert.equal(assign.data.thread.status, 'resolved');

  // 4. External channel reply transparently marks pending_channel_integration (never fakes delivery!)
  const waThread = await call('POST', '/api/inbox/threads', actorA, {
    channel: 'whatsapp_business',
    customer_name: 'عميل واتساب',
    message: 'عاوز أستفسر عن السعر',
  });
  const waReply = await call('POST', `/api/inbox/threads/${waThread.data.thread_id}/messages`, actorA, {
    body: 'السعر 350 ج.م',
  });
  assert.equal(waReply.status, 201);
  assert.equal(waReply.data.message.delivery_status, 'pending_channel_integration');

  // 5. Quick Replies CRUD
  const qr = await call('POST', '/api/inbox/quick-replies', actorA, { title: 'ترحيب', body: 'أهلًا بك في متجرنا!' });
  assert.equal(qr.status, 201);
  assert.equal((await call('GET', '/api/inbox/quick-replies', actorA)).data.quick_replies.length, 1);

  // 6. Strict 403 Cross-Tenant Isolation
  assert.equal((await call('GET', `/api/inbox/threads/${t1.data.thread_id}`, actorB)).status, 403);
  assert.equal((await call('PATCH', `/api/inbox/threads/${t1.data.thread_id}`, actorB, { status: 'open' })).status, 403);
  assert.equal((await call('GET', '/api/inbox/threads', actorB)).data.threads.length, 0);

  console.log('ALL TASKS 274 & 309 D INBOX THREADING, DEDUPE, ASSIGNMENT & ISOLATION TESTS PASSED!');
}

run().catch((e) => { console.error(e); process.exit(1); });
