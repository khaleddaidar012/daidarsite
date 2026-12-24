// Task 269: D Pay Merchant Payments Backend Engine
// Strictly separated from Daidar subscription billing & partner wallets.
// NEVER stores raw card data, NEVER accepts unverified browser returns as paid,
// verifies HMAC-SHA256 webhooks + exact amount/currency + deduplication + partial refunds.

import { json, type Env } from './store';
import { sanitizeSocialText } from './social';

type PayDb = NonNullable<Env['DB']>;

export interface PayActor {
  id: string;
  displayName: string;
  isAdmin: boolean;
}

export const PAYMENT_METHOD_CATALOG = [
  { code: 'cod', labelAr: 'الدفع عند الاستلام (COD)', labelEn: 'Cash on Delivery (COD)', requiresGateway: false },
  { code: 'instapay', labelAr: 'تحويل إنستا باي (InstaPay)', labelEn: 'InstaPay Transfer', requiresGateway: false },
  { code: 'vodafone_cash', labelAr: 'فودافون كاش / محافظ إلكترونية', labelEn: 'Vodafone Cash / Mobile Wallets', requiresGateway: false },
  { code: 'bank_transfer', labelAr: 'تحويل بنكي مباشر', labelEn: 'Direct Bank Transfer', requiresGateway: false },
  { code: 'kashier_merchant', labelAr: 'بوابة كاشير (حساب التاجر)', labelEn: 'Kashier Merchant Gateway', requiresGateway: true },
  { code: 'paymob_merchant', labelAr: 'بوابة باي موب (Paymob)', labelEn: 'Paymob Merchant Gateway', requiresGateway: true },
  { code: 'fawry_merchant', labelAr: 'فوري (Fawry Pay)', labelEn: 'Fawry Pay', requiresGateway: true },
] as const;

const VALID_METHODS = new Set<string>(PAYMENT_METHOD_CATALOG.map((m) => m.code));
const FORBIDDEN_CARD_KEYS = ['card_number', 'pan', 'cvv', 'cvc', 'card_expiry', 'expiry_month', 'expiry_year'];
const ensuredDbs = new WeakSet<object>();

export async function ensurePaymentsSchema(db: PayDb): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS merchant_payment_methods (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        method_code TEXT NOT NULL,
        display_label TEXT NOT NULL,
        instructions TEXT NOT NULL DEFAULT '',
        account_handle TEXT NOT NULL DEFAULT '',
        enabled INTEGER NOT NULL DEFAULT 1,
        requires_gateway_api INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL,
        UNIQUE(owner_id, method_code)
      )
    `)
    .run();
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS merchant_payment_transactions (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        ledger_scope TEXT NOT NULL DEFAULT 'merchant_customer_payments',
        order_ref TEXT NOT NULL,
        customer_name TEXT NOT NULL DEFAULT '',
        method_code TEXT NOT NULL,
        expected_amount REAL NOT NULL,
        paid_amount REAL NOT NULL DEFAULT 0,
        refunded_amount REAL NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'EGP',
        status TEXT NOT NULL DEFAULT 'pending',
        proof_source TEXT NOT NULL DEFAULT 'unverified',
        last_webhook_event_id TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `)
    .run();
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS merchant_payment_webhook_events (
        event_id TEXT PRIMARY KEY,
        transaction_id TEXT NOT NULL,
        owner_id TEXT NOT NULL,
        received_at INTEGER NOT NULL
      )
    `)
    .run();
  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function hasForbiddenCardData(body: Record<string, unknown>): boolean {
  for (const key of Object.keys(body)) {
    if (FORBIDDEN_CARD_KEYS.includes(key.toLowerCase())) return true;
  }
  return false;
}

export async function signMerchantPaymentWebhook(secret: string, rawBody: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function handlePaymentsRequest(
  request: Request,
  env: Env,
  actor: PayActor | null,
  options: { webhookSecret?: string; nowMs?: () => number } = {}
): Promise<Response> {
  const db = env.DB;
  if (!db) return json({ error: 'قاعدة البيانات غير متاحة حاليًا.' }, 503);
  await ensurePaymentsSchema(db);

  const url = new URL(request.url);
  const subPath = url.pathname.replace(/^\/api\/payments\/?/, '').replace(/\/+$/, '');
  const method = request.method.toUpperCase();
  const now = options.nowMs ? options.nowMs() : Date.now();

  // 1. Public Payment Catalog
  if (subPath === 'catalog' && method === 'GET') {
    return json({
      success: true,
      ledger_scope: 'merchant_customer_payments',
      separated_from_daidar_subscriptions: true,
      separated_from_partner_wallet: true,
      stores_card_data: false,
      interest_or_late_fees: false,
      methods: PAYMENT_METHOD_CATALOG,
    });
  }

  // 2. Signed Server-to-Server Gateway Webhook: POST /api/payments/webhook
  if (subPath === 'webhook' && method === 'POST') {
    const secret = options.webhookSecret || '';
    if (!secret) {
      return json({ error: 'بوابة الدفع غير مفعّلة بمفتاح Webhook في هذه البيئة.', code: 'GATEWAY_NOT_CONFIGURED' }, 503);
    }
    const rawBody = await request.text();
    const sigHeader = (request.headers.get('x-daidar-pay-signature') || '').trim().toLowerCase();
    const expectedSig = await signMerchantPaymentWebhook(secret, rawBody);
    if (!sigHeader || sigHeader !== expectedSig) {
      return json({ error: 'توقيع إشعار الدفع غير صالح.', code: 'INVALID_WEBHOOK_SIGNATURE' }, 401);
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return json({ error: 'صيغة JSON غير صحيحة.' }, 400);
    }

    const eventId = String(payload.event_id || '').trim();
    const txId = String(payload.transaction_id || '').trim();
    const paidAmount = Number(payload.amount);
    const currency = String(payload.currency || '').trim().toUpperCase();
    const eventStatus = String(payload.status || '').trim().toLowerCase();

    if (!eventId || !txId) return json({ error: 'معرّف الحدث أو المعاملة مفقود.' }, 400);

    // Atomic webhook replay deduplication
    const seen = await db
      .prepare(`SELECT event_id FROM merchant_payment_webhook_events WHERE event_id = ?`)
      .bind(eventId)
      .first();
    if (seen) {
      return json({ success: true, deduplicated: true, event_id: eventId });
    }

    const tx = await db
      .prepare(`SELECT * FROM merchant_payment_transactions WHERE id = ?`)
      .bind(txId)
      .first<any>();
    if (!tx) return json({ error: 'المعاملة غير موجودة.' }, 404);

    if (eventStatus === 'paid') {
      if (currency !== String(tx.currency).toUpperCase()) {
        return json({ error: 'اختلاف عملة الدفع عن عملة الطلب.', code: 'CURRENCY_MISMATCH' }, 409);
      }
      if (!Number.isFinite(paidAmount) || Math.abs(paidAmount - Number(tx.expected_amount)) > 0.01) {
        return json({ error: 'المبلغ المدفوع لا يطابق قيمة الطلب المطلوبة.', code: 'AMOUNT_MISMATCH' }, 409);
      }

      await db
        .prepare(`INSERT INTO merchant_payment_webhook_events (event_id, transaction_id, owner_id, received_at) VALUES (?, ?, ?, ?)`)
        .bind(eventId, txId, tx.owner_id, now)
        .run();
      await db
        .prepare(`
          UPDATE merchant_payment_transactions
          SET status = 'paid', paid_amount = ?, proof_source = 'signed_webhook', last_webhook_event_id = ?, updated_at = ?
          WHERE id = ?
        `)
        .bind(round2(paidAmount), eventId, now, txId)
        .run();

      return json({ success: true, transaction_id: txId, status: 'paid', proof_source: 'signed_webhook' });
    }

    // Failed webhook
    await db
      .prepare(`INSERT INTO merchant_payment_webhook_events (event_id, transaction_id, owner_id, received_at) VALUES (?, ?, ?, ?)`)
      .bind(eventId, txId, tx.owner_id, now)
      .run();
    await db
      .prepare(`UPDATE merchant_payment_transactions SET status = 'failed', last_webhook_event_id = ?, updated_at = ? WHERE id = ? AND status = 'pending'`)
      .bind(eventId, now, txId)
      .run();
    return json({ success: true, transaction_id: txId, status: 'failed' });
  }

  // Authenticated Merchant Endpoints
  if (!actor) return json({ error: 'يرجى تسجيل الدخول للوصول إلى مدفوعات التاجر D Pay.' }, 401);

  // 3. Payment Methods CRUD: /api/payments/methods
  if (subPath === 'methods' && method === 'GET') {
    const res = await db
      .prepare(`SELECT * FROM merchant_payment_methods WHERE owner_id = ? ORDER BY method_code ASC`)
      .bind(actor.id)
      .all<any>();
    return json({
      success: true,
      methods: (res.results || []).map((m: any) => ({ ...m, enabled: Boolean(m.enabled), requires_gateway_api: Boolean(m.requires_gateway_api) })),
    });
  }

  if (subPath === 'methods' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    if (hasForbiddenCardData(body)) {
      return json({ error: 'ممنوع إرسال أو تخزين بيانات البطاقات البنكية داخل دعيدر.', code: 'CARD_DATA_FORBIDDEN' }, 400);
    }
    const code = String(body.method_code || '').trim();
    if (!VALID_METHODS.has(code)) return json({ error: 'وسيلة دفع غير معروفة.' }, 400);
    const meta = PAYMENT_METHOD_CATALOG.find((m) => m.code === code)!;
    const label = sanitizeSocialText(body.display_label, 80) || meta.labelAr;
    const instructions = sanitizeSocialText(body.instructions, 300);
    const handle = sanitizeSocialText(body.account_handle, 120);
    const enabled = body.enabled !== false;

    const id = `pm_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    await db
      .prepare(`
        INSERT INTO merchant_payment_methods (
          id, owner_id, method_code, display_label, instructions, account_handle, enabled, requires_gateway_api, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(owner_id, method_code) DO UPDATE SET
          display_label = excluded.display_label,
          instructions = excluded.instructions,
          account_handle = excluded.account_handle,
          enabled = excluded.enabled,
          updated_at = excluded.updated_at
      `)
      .bind(id, actor.id, code, label, instructions, handle, enabled ? 1 : 0, meta.requiresGateway ? 1 : 0, now)
      .run();

    const saved = await db
      .prepare(`SELECT * FROM merchant_payment_methods WHERE owner_id = ? AND method_code = ?`)
      .bind(actor.id, code)
      .first<any>();
    return json({ success: true, method: { ...saved, enabled: Boolean(saved.enabled) } }, 201);
  }

  // 4. Transactions & Payment Links: /api/payments/transactions
  if ((subPath === '' || subPath === 'transactions') && method === 'GET') {
    const res = await db
      .prepare(`SELECT * FROM merchant_payment_transactions WHERE owner_id = ? ORDER BY updated_at DESC LIMIT 100`)
      .bind(actor.id)
      .all<any>();
    const list = res.results || [];
    const netCollected = round2(
      list.reduce((acc: number, t: any) => acc + Math.max(0, Number(t.paid_amount || 0) - Number(t.refunded_amount || 0)), 0)
    );
    return json({
      success: true,
      ledger_scope: 'merchant_customer_payments',
      transactions: list,
      summary: {
        total: list.length,
        pending: list.filter((t: any) => t.status === 'pending').length,
        paid: list.filter((t: any) => t.status === 'paid' || t.status === 'partially_refunded').length,
        net_collected: netCollected,
      },
    });
  }

  if ((subPath === '' || subPath === 'transactions') && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    if (hasForbiddenCardData(body)) {
      return json({ error: 'ممنوع إرسال أو تخزين بيانات البطاقات البنكية داخل دعيدر.', code: 'CARD_DATA_FORBIDDEN' }, 400);
    }
    const orderRef = sanitizeSocialText(body.order_ref, 64);
    const customerName = sanitizeSocialText(body.customer_name, 100);
    const methodCode = VALID_METHODS.has(String(body.method_code || '')) ? String(body.method_code) : 'instapay';
    const expectedAmount = Number(body.expected_amount);
    const currency = sanitizeSocialText(body.currency, 8).toUpperCase() || 'EGP';

    if (!orderRef || !Number.isFinite(expectedAmount) || expectedAmount <= 0) {
      return json({ error: 'أدخل رقم الطلب والمبلغ المطلوب تحصيله بشكل صحيح.' }, 400);
    }

    // CRITICAL: Browser return or client status flag NEVER creates an already-paid transaction!
    const id = `tx_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    await db
      .prepare(`
        INSERT INTO merchant_payment_transactions (
          id, owner_id, ledger_scope, order_ref, customer_name, method_code,
          expected_amount, paid_amount, refunded_amount, currency, status, proof_source, created_at, updated_at
        ) VALUES (?, ?, 'merchant_customer_payments', ?, ?, ?, ?, 0, 0, ?, 'pending', 'unverified', ?, ?)
      `)
      .bind(id, actor.id, orderRef, customerName, methodCode, round2(expectedAmount), currency, now, now)
      .run();

    const saved = await db.prepare(`SELECT * FROM merchant_payment_transactions WHERE id = ?`).bind(id).first();
    return json({ success: true, transaction: saved }, 201);
  }

  // 5. Confirm Manual Transfer or Partial/Full Refund: /api/payments/transactions/:id/(confirm-manual|refund)
  const txMatch = subPath.match(/^transactions\/([a-zA-Z0-9_-]+)\/(confirm-manual|refund)$/);
  if (txMatch && method === 'POST') {
    const txId = txMatch[1];
    const action = txMatch[2];
    const tx = await db.prepare(`SELECT * FROM merchant_payment_transactions WHERE id = ?`).bind(txId).first<any>();
    if (!tx) return json({ error: 'المعاملة غير موجودة.' }, 404);
    if (tx.owner_id !== actor.id) return json({ error: 'غير مصرح لك بتعديل معاملات نشاط آخر.' }, 403);

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

    if (action === 'confirm-manual') {
      if (tx.status !== 'pending') return json({ error: 'المعاملة ليست في حالة انتظار.' }, 409);
      // Only manual/COD methods can be manually confirmed; gateway transactions require signed_webhook!
      const meta = PAYMENT_METHOD_CATALOG.find((m) => m.code === tx.method_code);
      if (meta?.requiresGateway) {
        return json(
          { error: 'معاملات بوابات الدفع الإلكترونية لا تُثبت يدويًا ولا بعودة المتصفح؛ يلزم إشعار Webhook موقّع من البوابة.', code: 'REQUIRES_SIGNED_WEBHOOK' },
          400
        );
      }
      await db
        .prepare(`
          UPDATE merchant_payment_transactions
          SET status = 'paid', paid_amount = expected_amount, proof_source = 'manual_merchant_confirmation', updated_at = ?
          WHERE id = ? AND owner_id = ?
        `)
        .bind(now, txId, actor.id)
        .run();
      const updated = await db.prepare(`SELECT * FROM merchant_payment_transactions WHERE id = ?`).bind(txId).first();
      return json({ success: true, transaction: updated });
    }

    if (action === 'refund') {
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        return json({ error: 'أدخل مبلغ استرداد صالحًا.' }, 400);
      }
      const remaining = round2(Number(tx.paid_amount) - Number(tx.refunded_amount));
      if (amount > remaining + 0.001) {
        return json({ error: 'مبلغ الاسترداد يتجاوز المبلغ المحصّل المتبقي.', code: 'REFUND_EXCEEDS_PAID' }, 400);
      }
      const nextRefunded = round2(Number(tx.refunded_amount) + amount);
      const nextStatus = nextRefunded >= Number(tx.paid_amount) - 0.001 ? 'refunded' : 'partially_refunded';
      await db
        .prepare(`
          UPDATE merchant_payment_transactions
          SET refunded_amount = ?, status = ?, updated_at = ?
          WHERE id = ? AND owner_id = ?
        `)
        .bind(nextRefunded, nextStatus, now, txId, actor.id)
        .run();
      const updated = await db.prepare(`SELECT * FROM merchant_payment_transactions WHERE id = ?`).bind(txId).first();
      return json({ success: true, transaction: updated });
    }
  }

  return json({ error: 'مسار غير معروف في D Pay.' }, 404);
}
