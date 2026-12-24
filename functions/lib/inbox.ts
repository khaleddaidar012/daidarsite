// Tasks 274 & 309: D Inbox Unified Messaging Backend Engine
// Internal store messaging, threading, staff assignment, quick replies & atomic inbound deduplication.
// External channels (WhatsApp Cloud API, Messenger, Instagram DM, Email OAuth) transparently report pending_channel_integration until configured.

import { json, type Env } from './store';
import { sanitizeSocialText } from './social';

type InboxDb = NonNullable<Env['DB']>;

export interface InboxActor {
  id: string;
  displayName: string;
  isAdmin: boolean;
}

export const INBOX_CHANNELS = [
  'store_chat',
  'whatsapp_business',
  'messenger',
  'instagram_dm',
  'email',
] as const;

export type InboxChannelId = (typeof INBOX_CHANNELS)[number];

export const INBOX_CHANNEL_SPECS: Record<
  InboxChannelId,
  {
    id: InboxChannelId;
    labelAr: string;
    labelEn: string;
    liveNow: boolean;
    requirementAr: string;
    requirementEn: string;
    envOrScope?: string;
  }
> = {
  store_chat: {
    id: 'store_chat',
    labelAr: 'محادثات المتجر الداخلية',
    labelEn: 'Store Internal Inbox',
    liveNow: true,
    requirementAr: 'يعمل مباشرة داخل دعيدر بدون أي API خارجي.',
    requirementEn: 'Active natively inside Daidar with zero external API required.',
  },
  whatsapp_business: {
    id: 'whatsapp_business',
    labelAr: 'واتساب الأعمال (Cloud API)',
    labelEn: 'WhatsApp Business Cloud API',
    liveNow: false,
    requirementAr: 'يتطلب توثيق Meta Business + رقم WhatsApp Cloud API + Webhook Verify Token.',
    requirementEn: 'Requires Meta Business Verification + WhatsApp Cloud API Phone ID + Webhook token.',
    envOrScope: 'WHATSAPP_ACCESS_TOKEN · WHATSAPP_PHONE_NUMBER_ID · whatsapp_business_messaging',
  },
  messenger: {
    id: 'messenger',
    labelAr: 'فيسبوك ماسنجر',
    labelEn: 'Facebook Messenger',
    liveNow: false,
    requirementAr: 'يتطلب اعتماد Meta App Review لصلاحية pages_messaging وربط الصفحة عبر OAuth.',
    requirementEn: 'Requires Meta App Review for pages_messaging and Page OAuth connection.',
    envOrScope: 'META_APP_ID · META_APP_SECRET · pages_messaging',
  },
  instagram_dm: {
    id: 'instagram_dm',
    labelAr: 'رسائل إنستجرام',
    labelEn: 'Instagram Direct Messages',
    liveNow: false,
    requirementAr: 'يتطلب اعتماد Meta App Review لصلاحية instagram_manage_messages وربط حساب إنستجرام.',
    requirementEn: 'Requires Meta App Review for instagram_manage_messages & IG Business account.',
    envOrScope: 'META_APP_ID · instagram_manage_messages',
  },
  email: {
    id: 'email',
    labelAr: 'البريد الإلكتروني الموحد',
    labelEn: 'Unified Email Threads',
    liveNow: false,
    requirementAr: 'يتطلب ربط Google/Microsoft OAuth أو إعداد خادم بريد IMAP/SMTP موثّق للنشاط.',
    requirementEn: 'Requires verified Google/Microsoft OAuth or authenticated IMAP/SMTP credentials.',
    envOrScope: 'EMAIL_OAUTH_CLIENT_ID / IMAP_HOST · SMTP_HOST',
  },
};

const VALID_CHANNELS = new Set<string>(INBOX_CHANNELS);
const ensuredDbs = new WeakSet<object>();

export async function ensureInboxSchema(db: InboxDb): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS inbox_threads (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        channel TEXT NOT NULL DEFAULT 'store_chat' CHECK (channel IN ('store_chat', 'whatsapp_business', 'messenger', 'instagram_dm', 'email')),
        external_thread_ref TEXT,
        customer_name TEXT NOT NULL DEFAULT '',
        customer_contact TEXT NOT NULL DEFAULT '',
        subject TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'pending', 'resolved')),
        assigned_to TEXT NOT NULL DEFAULT '',
        unread_count INTEGER NOT NULL DEFAULT 0,
        tags_json TEXT NOT NULL DEFAULT '[]',
        linked_order_ref TEXT NOT NULL DEFAULT '',
        last_message_preview TEXT NOT NULL DEFAULT '',
        last_message_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `)
    .run();
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS inbox_messages (
        id TEXT PRIMARY KEY,
        thread_id TEXT NOT NULL,
        owner_id TEXT NOT NULL,
        direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
        external_message_id TEXT,
        sender_name TEXT NOT NULL DEFAULT '',
        body TEXT NOT NULL DEFAULT '',
        delivery_status TEXT NOT NULL DEFAULT 'sent_internal' CHECK (delivery_status IN ('received', 'sent_internal', 'pending_channel_integration', 'failed')),
        created_at INTEGER NOT NULL
      )
    `)
    .run();
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS inbox_quick_replies (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )
    `)
    .run();
  await db
    .prepare(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_inbox_messages_dedupe
        ON inbox_messages(owner_id, external_message_id)
        WHERE external_message_id IS NOT NULL
    `)
    .run();
  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

function parseTags(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((x) => sanitizeSocialText(x, 32)).filter(Boolean).slice(0, 8);
  }
  if (typeof raw === 'string') {
    try {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.map((x) => String(x)).slice(0, 8) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export async function handleInboxRequest(
  request: Request,
  env: Env,
  actor: InboxActor | null,
  options: { nowMs?: () => number } = {}
): Promise<Response> {
  const db = env.DB;
  if (!db) return json({ error: 'قاعدة البيانات غير متاحة حاليًا.' }, 503);
  await ensureInboxSchema(db);

  const url = new URL(request.url);
  const subPath = url.pathname.replace(/^\/api\/inbox\/?/, '').replace(/\/+$/, '');
  const method = request.method.toUpperCase();
  const now = options.nowMs ? options.nowMs() : Date.now();

  // 1. Public Channel Adapters Matrix
  if (subPath === 'channels' && method === 'GET') {
    return json({
      success: true,
      channels: INBOX_CHANNELS.map((c) => INBOX_CHANNEL_SPECS[c]),
    });
  }

  if (!actor) {
    return json({ error: 'يرجى تسجيل الدخول للوصول إلى صندوق المحادثات الموحد D Inbox.' }, 401);
  }

  // 2. Quick Replies CRUD: /api/inbox/quick-replies(/:id)?
  if (subPath === 'quick-replies' && method === 'GET') {
    const res = await db
      .prepare(`SELECT * FROM inbox_quick_replies WHERE owner_id = ? ORDER BY created_at DESC LIMIT 50`)
      .bind(actor.id)
      .all();
    return json({ success: true, quick_replies: res.results || [] });
  }
  if (subPath === 'quick-replies' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const title = sanitizeSocialText(body.title, 80);
    const textBody = sanitizeSocialText(body.body, 1000);
    if (!title || !textBody) return json({ error: 'أدخل عنوان ونص الرد السريع.' }, 400);
    const id = `qr_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    await db
      .prepare(`INSERT INTO inbox_quick_replies (id, owner_id, title, body, created_at) VALUES (?, ?, ?, ?, ?)`)
      .bind(id, actor.id, title, textBody, now)
      .run();
    return json({ success: true, quick_reply: { id, title, body: textBody, created_at: now } }, 201);
  }
  const qrDel = subPath.match(/^quick-replies\/([a-zA-Z0-9_-]+)$/);
  if (qrDel && method === 'DELETE') {
    await db
      .prepare(`DELETE FROM inbox_quick_replies WHERE id = ? AND owner_id = ?`)
      .bind(qrDel[1], actor.id)
      .run();
    return json({ success: true, deleted_id: qrDel[1] });
  }

  // 3. Threads List & Create: /api/inbox/threads
  if ((subPath === '' || subPath === 'threads') && method === 'GET') {
    const channel = url.searchParams.get('channel') || '';
    const status = url.searchParams.get('status') || '';
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();

    const conds = ['owner_id = ?'];
    const binds: unknown[] = [actor.id];
    if (channel && VALID_CHANNELS.has(channel)) {
      conds.push('channel = ?');
      binds.push(channel);
    }
    if (status === 'open' || status === 'pending' || status === 'resolved') {
      conds.push('status = ?');
      binds.push(status);
    }

    const res = await db
      .prepare(`SELECT * FROM inbox_threads WHERE ${conds.join(' AND ')} ORDER BY last_message_at DESC LIMIT 100`)
      .bind(...binds)
      .all<any>();

    const threads = (res.results || [])
      .map((t: any) => ({ ...t, tags: parseTags(t.tags_json) }))
      .filter((t: any) =>
        !q ||
        t.customer_name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.last_message_preview.toLowerCase().includes(q) ||
        t.linked_order_ref.toLowerCase().includes(q)
      );

    return json({
      success: true,
      threads,
      summary: {
        total: threads.length,
        open: threads.filter((t: any) => t.status === 'open').length,
        unread: threads.reduce((acc: number, t: any) => acc + Number(t.unread_count || 0), 0),
      },
    });
  }

  if ((subPath === '' || subPath === 'threads') && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const channel: InboxChannelId = VALID_CHANNELS.has(String(body.channel || ''))
      ? (body.channel as InboxChannelId)
      : 'store_chat';
    const customerName = sanitizeSocialText(body.customer_name, 100);
    const customerContact = sanitizeSocialText(body.customer_contact, 120);
    const subject = sanitizeSocialText(body.subject, 160);
    const initialMsg = sanitizeSocialText(body.message, 2000);
    const linkedOrderRef = sanitizeSocialText(body.linked_order_ref, 64);
    const externalMsgId =
      typeof body.external_message_id === 'string' && body.external_message_id.trim()
        ? body.external_message_id.trim().slice(0, 120)
        : null;
    const direction = body.direction === 'outbound' ? 'outbound' : 'inbound';

    if (!customerName || !initialMsg) {
      return json({ error: 'يرجى إدخال اسم العميل ونص الرسالة.' }, 400);
    }

    // Atomic inbound deduplication check
    if (externalMsgId) {
      const dup = await db
        .prepare(`SELECT id, thread_id FROM inbox_messages WHERE owner_id = ? AND external_message_id = ?`)
        .bind(actor.id, externalMsgId)
        .first<{ id: string; thread_id: string }>();
      if (dup) {
        return json({ success: true, deduplicated: true, thread_id: dup.thread_id, message_id: dup.id });
      }
    }

    const threadId = `thr_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    const msgId = `msg_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    const tags = parseTags(body.tags);
    const spec = INBOX_CHANNEL_SPECS[channel];
    const deliveryStatus =
      direction === 'inbound'
        ? 'received'
        : spec.liveNow
          ? 'sent_internal'
          : 'pending_channel_integration';

    await db
      .prepare(`
        INSERT INTO inbox_threads (
          id, owner_id, channel, customer_name, customer_contact, subject, status,
          assigned_to, unread_count, tags_json, linked_order_ref, last_message_preview,
          last_message_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'open', '', ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        threadId,
        actor.id,
        channel,
        customerName,
        customerContact,
        subject || customerName,
        direction === 'inbound' ? 1 : 0,
        JSON.stringify(tags),
        linkedOrderRef,
        initialMsg.slice(0, 140),
        now,
        now,
        now
      )
      .run();

    await db
      .prepare(`
        INSERT INTO inbox_messages (
          id, thread_id, owner_id, direction, external_message_id, sender_name, body, delivery_status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        msgId,
        threadId,
        actor.id,
        direction,
        externalMsgId,
        direction === 'inbound' ? customerName : actor.displayName,
        initialMsg,
        deliveryStatus,
        now
      )
      .run();

    return json({ success: true, thread_id: threadId, message_id: msgId, delivery_status: deliveryStatus }, 201);
  }

  // 4. Single Thread & Replies: /api/inbox/threads/:id(/messages)?
  const thrMatch = subPath.match(/^threads\/([a-zA-Z0-9_-]+)(?:\/(messages))?$/);
  if (thrMatch) {
    const threadId = thrMatch[1];
    const sub = thrMatch[2] || '';

    const thread = await db.prepare(`SELECT * FROM inbox_threads WHERE id = ?`).bind(threadId).first<any>();
    if (!thread) return json({ error: 'المحادثة غير موجودة.' }, 404);
    if (thread.owner_id !== actor.id) {
      return json({ error: 'غير مصرح لك بالوصول إلى محادثات نشاط آخر.' }, 403);
    }

    if (!sub && method === 'GET') {
      const msgs = await db
        .prepare(`SELECT * FROM inbox_messages WHERE thread_id = ? AND owner_id = ? ORDER BY created_at ASC`)
        .bind(threadId, actor.id)
        .all();
      return json({
        success: true,
        thread: { ...thread, tags: parseTags(thread.tags_json) },
        messages: msgs.results || [],
      });
    }

    if (!sub && method === 'PATCH') {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const nextStatus =
        body.status === 'open' || body.status === 'pending' || body.status === 'resolved'
          ? body.status
          : thread.status;
      const nextAssigned =
        body.assigned_to !== undefined ? sanitizeSocialText(body.assigned_to, 80) : thread.assigned_to;
      const nextUnread = body.mark_read === true ? 0 : thread.unread_count;
      const nextTags = body.tags !== undefined ? JSON.stringify(parseTags(body.tags)) : thread.tags_json;

      await db
        .prepare(`
          UPDATE inbox_threads
          SET status = ?, assigned_to = ?, unread_count = ?, tags_json = ?, updated_at = ?
          WHERE id = ? AND owner_id = ?
        `)
        .bind(nextStatus, nextAssigned, nextUnread, nextTags, now, threadId, actor.id)
        .run();

      const updated = await db.prepare(`SELECT * FROM inbox_threads WHERE id = ?`).bind(threadId).first<any>();
      return json({ success: true, thread: { ...updated, tags: parseTags(updated.tags_json) } });
    }

    if (sub === 'messages' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const msgText = sanitizeSocialText(body.body, 2000);
      if (!msgText) return json({ error: 'أدخل نص الرسالة.' }, 400);

      const direction = body.direction === 'inbound' ? 'inbound' : 'outbound';
      const externalMsgId =
        typeof body.external_message_id === 'string' && body.external_message_id.trim()
          ? body.external_message_id.trim().slice(0, 120)
          : null;

      if (externalMsgId) {
        const dup = await db
          .prepare(`SELECT id FROM inbox_messages WHERE owner_id = ? AND external_message_id = ?`)
          .bind(actor.id, externalMsgId)
          .first<{ id: string }>();
        if (dup) return json({ success: true, deduplicated: true, message_id: dup.id });
      }

      const spec = INBOX_CHANNEL_SPECS[thread.channel as InboxChannelId] || INBOX_CHANNEL_SPECS.store_chat;
      const deliveryStatus =
        direction === 'inbound'
          ? 'received'
          : spec.liveNow
            ? 'sent_internal'
            : 'pending_channel_integration';
      const msgId = `msg_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;

      await db
        .prepare(`
          INSERT INTO inbox_messages (
            id, thread_id, owner_id, direction, external_message_id, sender_name, body, delivery_status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(
          msgId,
          threadId,
          actor.id,
          direction,
          externalMsgId,
          direction === 'inbound' ? thread.customer_name : actor.displayName,
          msgText,
          deliveryStatus,
          now
        )
        .run();

      await db
        .prepare(`
          UPDATE inbox_threads
          SET last_message_preview = ?, last_message_at = ?, updated_at = ?,
              unread_count = CASE WHEN ? = 'inbound' THEN unread_count + 1 ELSE 0 END
          WHERE id = ? AND owner_id = ?
        `)
        .bind(msgText.slice(0, 140), now, now, direction, threadId, actor.id)
        .run();

      return json(
        {
          success: true,
          message: {
            id: msgId,
            thread_id: threadId,
            direction,
            sender_name: direction === 'inbound' ? thread.customer_name : actor.displayName,
            body: msgText,
            delivery_status: deliveryStatus,
            created_at: now,
          },
          external_channel_note_ar: spec.liveNow ? '' : spec.requirementAr,
        },
        201
      );
    }
  }

  return json({ error: 'مسار غير معروف في صندوق المحادثات.' }, 404);
}
