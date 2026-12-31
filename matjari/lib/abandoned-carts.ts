import { selectedVariant } from './flow-products';
import type { EcoDB } from '../../shared/ecosystem';
import type { Actor } from './auth';

export const DEFAULT_ABANDON_MINUTES = 30;
export const DEFAULT_MAX_REMINDERS = 2;
export const ATTRIBUTION_WINDOW_DAYS = 7;

export interface AbandonedCartItemSnapshot {
  product_id: string;
  variant_id?: string;
  name: string;
  price: number;
  quantity: number;
}

export interface RecoveredCartItemCheck {
  product_id: string;
  variant_id?: string;
  name: string;
  snapshot_price: number;
  current_price: number;
  quantity: number;
  is_available: boolean;
  price_changed: boolean;
}

const ensuredDbs = new WeakSet<object>();

export async function ensureAbandonedCartsSchema(db: EcoDB): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_abandoned_carts (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        recovery_token TEXT NOT NULL UNIQUE,
        customer_name TEXT NOT NULL DEFAULT '',
        customer_phone TEXT NOT NULL,
        phone_normalized TEXT NOT NULL,
        consent_contact INTEGER NOT NULL DEFAULT 0,
        opted_out INTEGER NOT NULL DEFAULT 0,
        opted_out_at TEXT,
        items_json TEXT NOT NULL,
        snapshot_total REAL NOT NULL DEFAULT 0,
        abandon_after_minutes INTEGER NOT NULL DEFAULT 30,
        status TEXT NOT NULL DEFAULT 'open',
        reminder_count INTEGER NOT NULL DEFAULT 0,
        max_reminders INTEGER NOT NULL DEFAULT 2,
        last_reminder_at TEXT,
        clicked_recovery_at TEXT,
        recovered_order_id TEXT,
        recovery_source TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_abandoned_cart_reminders (
        id TEXT PRIMARY KEY,
        cart_id TEXT NOT NULL,
        store_id TEXT NOT NULL,
        channel TEXT NOT NULL DEFAULT 'whatsapp_manual',
        actor_id TEXT NOT NULL,
        idempotency_key TEXT UNIQUE,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
    .run();

  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

export function normalizeBuyerPhone(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('20') && digits.length >= 11) digits = '0' + digits.slice(2);
  return digits;
}

function generateSecureToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function parseSqlDateMs(val: string | null | undefined): number {
  if (!val) return Number.NaN;
  const iso = val.includes('T') ? val : val.replace(' ', 'T') + 'Z';
  return Date.parse(iso);
}

export function isCartReminderEligible(cart: any, nowMs = Date.now()): { eligible: boolean; reason?: string } {
  if (!cart) return { eligible: false, reason: 'السلة غير موجودة' };
  if (cart.status === 'recovered' || cart.recovered_order_id) {
    return { eligible: false, reason: 'تم إتمام الطلب بالفعل — تم إيقاف التذكير تلقائيًا' };
  }
  if (Number(cart.opted_out) === 1 || cart.status === 'opted_out') {
    return { eligible: false, reason: 'سحب العميل موافقته على التذكير — ممنوع الإرسال' };
  }
  if (Number(cart.consent_contact) !== 1) {
    return { eligible: false, reason: 'لم يمنح العميل موافقة صريحة للتواصل بشأن السلة' };
  }
  const maxRem = Math.max(1, Number(cart.max_reminders || DEFAULT_MAX_REMINDERS));
  if (Number(cart.reminder_count || 0) >= maxRem) {
    return { eligible: false, reason: 'تم الوصول للحد الأقصى لعدد التذكيرات لهذه السلة' };
  }
  const updatedMs = parseSqlDateMs(cart.updated_at || cart.created_at);
  const thresholdMs = Math.max(1, Number(cart.abandon_after_minutes || DEFAULT_ABANDON_MINUTES)) * 60000;
  if (Number.isFinite(updatedMs) && nowMs - updatedMs < thresholdMs) {
    return { eligible: false, reason: 'لم تمر مهلة الهجر المحددة بعد' };
  }
  return { eligible: true };
}

/**
 * Called automatically when a real order is placed in POST /orders.
 * Stops any further reminders and records accurate attribution:
 * - 'reminder_click' ONLY if buyer clicked a recovery link within the 7-day window.
 * - 'organic' otherwise (separating natural purchases from reminder recoveries!).
 */
export async function markAbandonedCartRecoveredOnOrder(
  db: EcoDB,
  args: {
    storeId: string;
    orderId: string;
    customerPhone: string;
    recoveryToken?: string;
    nowMs?: number;
  }
): Promise<{ recovered: boolean; recovery_source: '' | 'reminder_click' | 'organic' }> {
  await ensureAbandonedCartsSchema(db);
  const nowMs = args.nowMs ?? Date.now();
  const phoneNorm = normalizeBuyerPhone(args.customerPhone);

  let cart: any = null;
  if (args.recoveryToken && args.recoveryToken.trim()) {
    cart = await db
      .prepare("SELECT * FROM store_abandoned_carts WHERE store_id = ? AND recovery_token = ? AND status = 'open' LIMIT 1")
      .bind(args.storeId, args.recoveryToken.trim())
      .first();
  }
  if (!cart && phoneNorm) {
    cart = await db
      .prepare("SELECT * FROM store_abandoned_carts WHERE store_id = ? AND phone_normalized = ? AND status = 'open' ORDER BY updated_at DESC LIMIT 1")
      .bind(args.storeId, phoneNorm)
      .first();
  }
  if (!cart) return { recovered: false, recovery_source: '' };

  const clickedMs = parseSqlDateMs(cart.clicked_recovery_at);
  const withinWindow =
    Number.isFinite(clickedMs) &&
    Number(cart.reminder_count || 0) > 0 &&
    nowMs - clickedMs <= ATTRIBUTION_WINDOW_DAYS * 86400000;

  const source: 'reminder_click' | 'organic' = withinWindow ? 'reminder_click' : 'organic';

  await db
    .prepare(
      `UPDATE store_abandoned_carts
       SET status = 'recovered',
           recovered_order_id = ?,
           recovery_source = ?,
           updated_at = datetime('now')
       WHERE id = ? AND store_id = ?`
    )
    .bind(args.orderId, source, cart.id, args.storeId)
    .run();

  return { recovered: true, recovery_source: source };
}

function canManageStore(actor: Actor | null | undefined, storeId: string): boolean {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  return actor.role === 'merchant' && actor.store_id === storeId;
}

export async function abandonedCartRoutes(
  request: Request,
  db: EcoDB,
  actor: Actor | null | undefined,
  path: string,
  headers: Record<string, string>,
  nowMs = Date.now()
): Promise<Response | null> {
  const method = request.method;
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...headers, 'Cache-Control': 'no-store' },
    });

  // 1. Public Cart Capture (with explicit consent flag)
  // POST stores/:storeId/abandoned-carts
  const captureMatch = path.match(/^stores\/([^/]+)\/abandoned-carts$/);
  if (captureMatch && method === 'POST') {
    const storeId = decodeURIComponent(captureMatch[1]);
    await ensureAbandonedCartsSchema(db);

    const body = (await request.json().catch(() => null)) as any;
    if (!body || typeof body !== 'object') return json({ success: false, error: 'بيانات السلة غير صالحة' }, 400);

    const phoneNorm = normalizeBuyerPhone(body.customer_phone);
    if (!phoneNorm || phoneNorm.length < 7) {
      return json({ success: false, error: 'رقم الهاتف غير صالح' }, 400);
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (!rawItems.length || rawItems.length > 50) {
      return json({ success: false, error: 'السلة فارغة' }, 400);
    }

    // Verify items from live products table (no stale/fake prices!)
    const snapshots: AbandonedCartItemSnapshot[] = [];
    let snapshotCents = 0;
    for (const item of rawItems) {
      const pid = String(item?.product_id || item?.product?.id || '').trim();
      const qty = Number(item?.quantity || 0);
      if (!pid || !Number.isInteger(qty) || qty < 1 || qty > 999) continue;
      const prod = (await db
        .prepare('SELECT id, name, price FROM products WHERE id = ? AND store_id = ? AND is_available = 1')
        .bind(pid, storeId)
        .first()) as { id: string; name: string; price: number } | null;
      if (!prod) continue;
      const vid = item.variant_id ?? item.product?.variant_id;
      if (vid != null) {
        const variant = await selectedVariant(db,storeId,prod.id,vid);
        if (!variant) continue;
        if (variant.sale_price_minor !== null) prod.price = variant.sale_price_minor/100;
        if (variant.name) prod.name += ' · ' + variant.name;
      }
      snapshots.push({ product_id: prod.id, variant_id:vid, name: prod.name, price: Number(prod.price), quantity: qty });
      snapshotCents += Math.round(Number(prod.price) * 100) * qty;
    }

    if (!snapshots.length) {
      return json({ success: false, error: 'لا توجد منتجات متاحة لحفظها في السلة' }, 400);
    }

    const consent = body.consent_contact === true || body.consent_contact === 1 ? 1 : 0;
    const customerName = typeof body.customer_name === 'string' ? body.customer_name.trim().slice(0, 120) : '';
    const abandonMinutes = Math.min(1440, Math.max(5, Number(body.abandon_after_minutes || DEFAULT_ABANDON_MINUTES)));
    const snapshotTotal = snapshotCents / 100;

    // Respect previous opt-out by same phone in this store
    const optedOutBefore = await db
      .prepare("SELECT id FROM store_abandoned_carts WHERE store_id = ? AND phone_normalized = ? AND opted_out = 1 LIMIT 1")
      .bind(storeId, phoneNorm)
      .first();

    const existingOpen = (await db
      .prepare("SELECT id, recovery_token FROM store_abandoned_carts WHERE store_id = ? AND phone_normalized = ? AND status = 'open' ORDER BY updated_at DESC LIMIT 1")
      .bind(storeId, phoneNorm)
      .first()) as { id: string; recovery_token: string } | null;

    if (existingOpen) {
      await db
        .prepare(
          `UPDATE store_abandoned_carts
           SET customer_name = ?, items_json = ?, snapshot_total = ?,
               consent_contact = CASE WHEN opted_out = 1 THEN 0 ELSE ? END,
               updated_at = datetime('now')
           WHERE id = ? AND store_id = ?`
        )
        .bind(customerName, JSON.stringify(snapshots), snapshotTotal, optedOutBefore ? 0 : consent, existingOpen.id, storeId)
        .run();
      return json({ success: true, cart_id: existingOpen.id, recovery_token: existingOpen.recovery_token });
    }

    const id = `ac_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const token = generateSecureToken();
    await db
      .prepare(
        `INSERT INTO store_abandoned_carts (
          id, store_id, recovery_token, customer_name, customer_phone, phone_normalized,
          consent_contact, opted_out, items_json, snapshot_total, abandon_after_minutes, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        storeId,
        token,
        customerName,
        String(body.customer_phone).trim().slice(0, 30),
        phoneNorm,
        optedOutBefore ? 0 : consent,
        optedOutBefore ? 1 : 0,
        JSON.stringify(snapshots),
        snapshotTotal,
        abandonMinutes,
        optedOutBefore ? 'opted_out' : 'open'
      )
      .run();

    return json({ success: true, cart_id: id, recovery_token: token }, 201);
  }

  // 2. Public Secure Cart Recovery (Re-validates live price & availability!)
  // GET stores/:storeId/abandoned-carts/recover?token=...
  const recoverMatch = path.match(/^stores\/([^/]+)\/abandoned-carts\/recover$/);
  if (recoverMatch && method === 'GET') {
    const storeId = decodeURIComponent(recoverMatch[1]);
    const url = new URL(request.url);
    const token = (url.searchParams.get('token') || '').trim();
    if (!token) return json({ success: false, error: 'رابط الاستعادة غير مكتمل' }, 400);

    await ensureAbandonedCartsSchema(db);
    const cart = (await db
      .prepare('SELECT * FROM store_abandoned_carts WHERE store_id = ? AND recovery_token = ?')
      .bind(storeId, token)
      .first()) as any;
    if (!cart) return json({ success: false, error: 'رابط استعادة السلة غير صالح أو منتهٍ' }, 404);

    if (cart.status === 'recovered') {
      return json({ success: true, already_recovered: true, items: [], live_total: 0 });
    }

    // Record recovery click for accurate reminder attribution
    await db
      .prepare("UPDATE store_abandoned_carts SET clicked_recovery_at = COALESCE(clicked_recovery_at, datetime('now')) WHERE id = ?")
      .bind(cart.id)
      .run();

    let savedItems: AbandonedCartItemSnapshot[] = [];
    try {
      savedItems = JSON.parse(cart.items_json || '[]');
    } catch {
      savedItems = [];
    }

    const checkedItems: RecoveredCartItemCheck[] = [];
    let liveCents = 0;
    let hasPriceChanges = false;
    let hasUnavailableItems = false;

    for (const item of savedItems) {
      const liveProd = (await db
        .prepare('SELECT id, name, price, is_available FROM products WHERE id = ? AND store_id = ?')
        .bind(item.product_id, storeId)
        .first()) as { id: string; name: string; price: number; is_available: number } | null;

      if (liveProd && item.variant_id) {
        const variant = await selectedVariant(db,storeId,item.product_id,item.variant_id);
        if (!variant) liveProd.is_available = 0;
        else {
          if (variant.sale_price_minor !== null) liveProd.price = variant.sale_price_minor/100;
          if (variant.name) liveProd.name += ' · ' + variant.name;
        }
      }
      const available = Boolean(liveProd && Number(liveProd.is_available) === 1);
      const currentPrice = liveProd ? Number(liveProd.price) : item.price;
      const priceChanged = available && Math.abs(currentPrice - Number(item.price)) > 0.001;

      if (!available) hasUnavailableItems = true;
      if (priceChanged) hasPriceChanges = true;
      if (available) liveCents += Math.round(currentPrice * 100) * item.quantity;

      checkedItems.push({
        product_id: item.product_id, variant_id:item.variant_id,
        name: liveProd?.name || item.name,
        snapshot_price: Number(item.price),
        current_price: currentPrice,
        quantity: item.quantity,
        is_available: available,
        price_changed: priceChanged,
      });
    }

    return json({
      success: true,
      already_recovered: false,
      recovery_token: token,
      items: checkedItems,
      snapshot_total: Number(cart.snapshot_total || 0),
      live_total: liveCents / 100,
      has_price_changes: hasPriceChanges,
      has_unavailable_items: hasUnavailableItems,
    });
  }

  // 3. Public Buyer Opt-Out / Unsubscribe (Immediately stops all reminders!)
  // POST stores/:storeId/abandoned-carts/unsubscribe
  const unsubMatch = path.match(/^stores\/([^/]+)\/abandoned-carts\/unsubscribe$/);
  if (unsubMatch && method === 'POST') {
    const storeId = decodeURIComponent(unsubMatch[1]);
    await ensureAbandonedCartsSchema(db);
    const body = (await request.json().catch(() => null)) as any;
    const token = typeof body?.token === 'string' ? body.token.trim() : '';
    if (!token) return json({ success: false, error: 'رمز إلغاء الاشتراك مطلوب' }, 400);

    const cart = (await db
      .prepare('SELECT id, phone_normalized FROM store_abandoned_carts WHERE store_id = ? AND recovery_token = ?')
      .bind(storeId, token)
      .first()) as { id: string; phone_normalized: string } | null;
    if (!cart) return json({ success: false, error: 'السلة غير موجودة' }, 404);

    // Opt out ALL open carts for this buyer in this store
    await db
      .prepare(
        `UPDATE store_abandoned_carts
         SET opted_out = 1, consent_contact = 0, status = CASE WHEN status = 'open' THEN 'opted_out' ELSE status END,
             opted_out_at = datetime('now'), updated_at = datetime('now')
         WHERE store_id = ? AND phone_normalized = ?`
      )
      .bind(storeId, cart.phone_normalized)
      .run();

    return json({ success: true, unsubscribed: true });
  }

  // 4. Merchant: List abandoned carts & attribution stats
  // GET stores/:storeId/abandoned-carts
  if (captureMatch && method === 'GET') {
    const storeId = decodeURIComponent(captureMatch[1]);
    if (!canManageStore(actor, storeId)) {
      return json({ success: false, error: 'غير مصرح لك بعرض السلات المتروكة لهذا المتجر' }, 403);
    }
    await ensureAbandonedCartsSchema(db);

    const rowsRes = (await db
      .prepare(
        `SELECT * FROM store_abandoned_carts
         WHERE store_id = ?
         ORDER BY updated_at DESC
         LIMIT 150`
      )
      .bind(storeId)
      .all()) as { results?: any[] };

    const carts = (rowsRes.results || []).map((c) => {
      const eligibility = isCartReminderEligible(c, nowMs);
      let items: AbandonedCartItemSnapshot[] = [];
      try {
        items = JSON.parse(c.items_json || '[]');
      } catch {
        items = [];
      }
      return {
        id: c.id,
        customer_name: c.customer_name || 'عميل',
        customer_phone: c.customer_phone,
        consent_contact: Number(c.consent_contact) === 1,
        opted_out: Number(c.opted_out) === 1,
        items,
        snapshot_total: Number(c.snapshot_total || 0),
        status: c.status,
        reminder_count: Number(c.reminder_count || 0),
        max_reminders: Number(c.max_reminders || DEFAULT_MAX_REMINDERS),
        last_reminder_at: c.last_reminder_at,
        recovered_order_id: c.recovered_order_id,
        recovery_source: c.recovery_source || '',
        recovery_token: c.recovery_token,
        reminder_eligible: eligibility.eligible,
        reminder_block_reason: eligibility.reason || '',
        updated_at: c.updated_at,
      };
    });

    const stats = {
      total_carts: carts.length,
      eligible_for_reminder: carts.filter((c) => c.reminder_eligible).length,
      recovered_via_reminder: carts.filter((c) => c.status === 'recovered' && c.recovery_source === 'reminder_click').length,
      recovered_organic: carts.filter((c) => c.status === 'recovered' && c.recovery_source === 'organic').length,
      opted_out_count: carts.filter((c) => c.opted_out).length,
      attribution_window_days: ATTRIBUTION_WINDOW_DAYS,
    };

    return json({ success: true, stats, carts });
  }

  // 5. Merchant: Record & prepare manual WhatsApp reminder (enforces consent, opt-out, cap & idempotency!)
  // POST stores/:storeId/abandoned-carts/:cartId/remind
  const remindMatch = path.match(/^stores\/([^/]+)\/abandoned-carts\/([^/]+)\/remind$/);
  if (remindMatch && method === 'POST') {
    const storeId = decodeURIComponent(remindMatch[1]);
    const cartId = decodeURIComponent(remindMatch[2]);
    if (!canManageStore(actor, storeId)) {
      return json({ success: false, error: 'غير مصرح لك بإرسال تذكيرات لهذا المتجر' }, 403);
    }
    await ensureAbandonedCartsSchema(db);

    const body = (await request.json().catch(() => ({}))) as any;
    const idemKey = typeof body?.idempotency_key === 'string' && body.idempotency_key.trim()
      ? `${storeId}:${cartId}:${body.idempotency_key.trim()}`
      : null;

    if (idemKey) {
      const dup = await db
        .prepare('SELECT id FROM store_abandoned_cart_reminders WHERE idempotency_key = ?')
        .bind(idemKey)
        .first();
      if (dup) {
        return json({ success: true, deduplicated: true });
      }
    }

    const cart = (await db
      .prepare('SELECT * FROM store_abandoned_carts WHERE id = ? AND store_id = ?')
      .bind(cartId, storeId)
      .first()) as any;
    if (!cart) return json({ success: false, error: 'السلة غير موجودة' }, 404);

    const eligibility = isCartReminderEligible(cart, nowMs);
    if (!eligibility.eligible) {
      return json({ success: false, error: eligibility.reason || 'التذكير غير مسموح لهذه السلة' }, 409);
    }

    // Atomic increment enforcing max_reminders & open status & opted_out=0
    const upd = (await db
      .prepare(
        `UPDATE store_abandoned_carts
         SET reminder_count = reminder_count + 1,
             last_reminder_at = datetime('now')
         WHERE id = ? AND store_id = ? AND status = 'open' AND opted_out = 0 AND consent_contact = 1
           AND reminder_count < max_reminders`
      )
      .bind(cartId, storeId)
      .run()) as { meta?: { changes?: number }; changes?: number };

    const changed = Number(upd?.meta?.changes ?? upd?.changes ?? 0);
    if (changed !== 1) {
      return json({ success: false, error: 'تعذر إرسال التذكير — قد تكون السلة استُعيدت أو أُلغي الاشتراك أو بلغت الحد الأقصى' }, 409);
    }

    const remId = `rem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    await db
      .prepare(
        `INSERT INTO store_abandoned_cart_reminders (id, cart_id, store_id, channel, actor_id, idempotency_key)
         VALUES (?, ?, ?, 'whatsapp_manual', ?, ?)`
      )
      .bind(remId, cartId, storeId, actor!.id, idemKey)
      .run();

    const phoneDigits = String(cart.phone_normalized || '').startsWith('0')
      ? '20' + String(cart.phone_normalized).slice(1)
      : String(cart.phone_normalized || '');

    const msg = `أهلًا ${cart.customer_name || ''}، لاحظنا أنك تركت منتجات في سلتك. يمكنك استكمال طلبك بسهولة عبر الرابط التالي (سيتم تحديث الأسعار والتوافر تلقائيًا): https://daidarsoluations.com/ar/hub/stores/?view=storefront&store_id=${encodeURIComponent(storeId)}&recover_cart=${encodeURIComponent(cart.recovery_token)}`;
    const whatsappUrl = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(msg)}`;

    return json({
      success: true,
      reminder_id: remId,
      reminder_count: Number(cart.reminder_count || 0) + 1,
      whatsapp_url: whatsappUrl,
    });
  }

  return null;
}
