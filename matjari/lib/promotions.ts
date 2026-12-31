import { selectedVariant } from './flow-products';
import type { EcoDB } from '../../shared/ecosystem';
import type { Actor } from './auth';

export interface StoreCouponRow {
  id: string;
  store_id: string;
  code: string;
  discount_type: 'fixed' | 'percent';
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  max_uses: number | null;
  uses_count: number;
  starts_at: string | null;
  ends_at: string | null;
  excluded_product_ids_json: string;
  is_active: number;
  created_at?: string;
  updated_at?: string;
}

export interface CouponEvalItem {
  product_id: string;
  price: number;
  quantity: number;
}

export interface CouponEvaluationResult {
  valid: boolean;
  error?: string;
  coupon_id?: string;
  code?: string;
  subtotal: number;
  eligible_subtotal: number;
  discount_amount: number;
  final_total: number;
}

const ensuredDbs = new WeakSet<object>();

export async function ensurePromotionsSchema(db: EcoDB): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_coupons (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        code TEXT NOT NULL,
        discount_type TEXT NOT NULL CHECK (discount_type IN ('fixed', 'percent')),
        discount_value REAL NOT NULL CHECK (discount_value > 0),
        min_order_amount REAL NOT NULL DEFAULT 0,
        max_discount_amount REAL,
        max_uses INTEGER,
        uses_count INTEGER NOT NULL DEFAULT 0,
        starts_at TEXT,
        ends_at TEXT,
        excluded_product_ids_json TEXT NOT NULL DEFAULT '[]',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(store_id, code)
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_coupon_redemptions (
        id TEXT PRIMARY KEY,
        coupon_id TEXT NOT NULL,
        store_id TEXT NOT NULL,
        order_id TEXT NOT NULL UNIQUE,
        coupon_code TEXT NOT NULL,
        subtotal_amount REAL NOT NULL DEFAULT 0,
        discount_amount REAL NOT NULL DEFAULT 0,
        final_total REAL NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
    .run();

  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

export function normalizeCouponCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

function parseTimestamp(value: string | null | undefined, endOfDay = false): number {
  if (!value || !value.trim()) return Number.NaN;
  const s = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return Date.parse(`${s}${endOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z'}`);
  }
  return Date.parse(s);
}

export function parseExcludedIds(jsonStr: unknown): Set<string> {
  if (typeof jsonStr !== 'string' || !jsonStr.trim()) return new Set();
  try {
    const arr = JSON.parse(jsonStr);
    if (!Array.isArray(arr)) return new Set();
    return new Set(arr.filter((v): v is string => typeof v === 'string' && v.trim().length > 0));
  } catch {
    return new Set();
  }
}

/**
 * Pure server-side coupon evaluation. Guarantees:
 * - Never returns negative totals
 * - Respects dates, min order, max cap, usage limit, and excluded products
 * - Clear Arabic rejection reasons
 */
export function evaluateCoupon(
  coupon: StoreCouponRow | null | undefined,
  items: CouponEvalItem[],
  nowMs = Date.now()
): CouponEvaluationResult {
  const totalCents = items.reduce(
    (sum, item) => sum + Math.round(Number(item.price || 0) * 100) * Math.max(0, Number(item.quantity || 0)),
    0
  );
  const subtotal = totalCents / 100;

  if (!coupon) {
    return { valid: false, error: 'كود الخصم غير صحيح أو غير موجود لهذا المتجر', subtotal, eligible_subtotal: 0, discount_amount: 0, final_total: subtotal };
  }
  if (Number(coupon.is_active) !== 1) {
    return { valid: false, error: 'هذا الكوبون متوقف حاليًا', subtotal, eligible_subtotal: 0, discount_amount: 0, final_total: subtotal };
  }

  const startMs = parseTimestamp(coupon.starts_at, false);
  if (Number.isFinite(startMs) && nowMs < startMs) {
    return { valid: false, error: 'لم يبدأ موعد تفعيل هذا الكوبون بعد', subtotal, eligible_subtotal: 0, discount_amount: 0, final_total: subtotal };
  }

  const endMs = parseTimestamp(coupon.ends_at, true);
  if (Number.isFinite(endMs) && nowMs > endMs) {
    return { valid: false, error: 'انتهت صلاحية هذا الكوبون', subtotal, eligible_subtotal: 0, discount_amount: 0, final_total: subtotal };
  }

  if (coupon.max_uses !== null && coupon.max_uses !== undefined && Number(coupon.uses_count || 0) >= Number(coupon.max_uses)) {
    return { valid: false, error: 'تم استنفاد الحد الأقصى لاستخدام هذا الكوبون', subtotal, eligible_subtotal: 0, discount_amount: 0, final_total: subtotal };
  }

  const excluded = parseExcludedIds(coupon.excluded_product_ids_json);
  const eligibleCents = items.reduce((sum, item) => {
    if (excluded.has(item.product_id)) return sum;
    return sum + Math.round(Number(item.price || 0) * 100) * Math.max(0, Number(item.quantity || 0));
  }, 0);
  const eligibleSubtotal = eligibleCents / 100;

  if (eligibleCents <= 0) {
    return { valid: false, error: 'لا ينطبق هذا الكوبون على المنتجات المختارة في السلة', subtotal, eligible_subtotal: 0, discount_amount: 0, final_total: subtotal };
  }

  const minAmount = Math.max(0, Number(coupon.min_order_amount || 0));
  if (eligibleSubtotal + 0.001 < minAmount) {
    return {
      valid: false,
      error: `الحد الأدنى للطلب لاستخدام هذا الكوبون هو ${minAmount}`,
      subtotal,
      eligible_subtotal: eligibleSubtotal,
      discount_amount: 0,
      final_total: subtotal,
    };
  }

  let rawDiscountCents = 0;
  if (coupon.discount_type === 'percent') {
    const pct = Math.min(100, Math.max(0, Number(coupon.discount_value || 0)));
    rawDiscountCents = Math.round((eligibleCents * pct) / 100);
    if (coupon.max_discount_amount !== null && coupon.max_discount_amount !== undefined && Number(coupon.max_discount_amount) > 0) {
      rawDiscountCents = Math.min(rawDiscountCents, Math.round(Number(coupon.max_discount_amount) * 100));
    }
  } else {
    rawDiscountCents = Math.round(Math.max(0, Number(coupon.discount_value || 0)) * 100);
  }

  // Strictly clamp discount so final_total is NEVER negative
  const discountCents = Math.min(rawDiscountCents, eligibleCents, totalCents);
  const finalCents = Math.max(0, totalCents - discountCents);

  return {
    valid: true,
    coupon_id: coupon.id,
    code: coupon.code,
    subtotal,
    eligible_subtotal: eligibleSubtotal,
    discount_amount: discountCents / 100,
    final_total: finalCents / 100,
  };
}

/**
 * Calculates the fair refund amount when returning part of a discounted order,
 * allocating the coupon discount proportionally across eligible items.
 */
export function calculatePartialRefundAmount(args: {
  eligibleSubtotal: number;
  orderDiscount: number;
  returnedEligibleSubtotal: number;
  returnedNonEligibleSubtotal?: number;
}): number {
  const nonEligible = Math.max(0, Number(args.returnedNonEligibleSubtotal || 0));
  const retEligible = Math.max(0, Number(args.returnedEligibleSubtotal || 0));
  const totalEligible = Math.max(0, Number(args.eligibleSubtotal || 0));
  const discount = Math.max(0, Math.min(Number(args.orderDiscount || 0), totalEligible));

  const allocatedDiscount =
    totalEligible > 0 ? Math.min(retEligible, (retEligible / totalEligible) * discount) : 0;
  const refund = nonEligible + (retEligible - allocatedDiscount);
  return Math.max(0, Math.round(refund * 100) / 100);
}

/**
 * Concurrency-safe atomic coupon redemption. Only succeeds if `uses_count < max_uses`
 * at the exact SQLite/D1 write instant, preventing double-claim of the last coupon.
 */
export async function redeemCouponAtomically(
  db: EcoDB,
  args: {
    couponId: string;
    storeId: string;
    orderId: string;
    couponCode: string;
    subtotal: number;
    discount: number;
    finalTotal: number;
  }
): Promise<{ redeemed: boolean; error?: string }> {
  await ensurePromotionsSchema(db);
  const updateRes = (await db
    .prepare(
      `UPDATE store_coupons
       SET uses_count = uses_count + 1, updated_at = datetime('now')
       WHERE id = ? AND store_id = ? AND is_active = 1
         AND (max_uses IS NULL OR uses_count < max_uses)`
    )
    .bind(args.couponId, args.storeId)
    .run()) as { meta?: { changes?: number }; changes?: number };

  const changed = Number(updateRes?.meta?.changes ?? updateRes?.changes ?? 0);
  if (changed !== 1) {
    return { redeemed: false, error: 'تم استنفاد الحد الأقصى لاستخدام هذا الكوبون' };
  }

  const redId = `red_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  await db
    .prepare(
      `INSERT INTO store_coupon_redemptions (
        id, coupon_id, store_id, order_id, coupon_code, subtotal_amount, discount_amount, final_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      redId,
      args.couponId,
      args.storeId,
      args.orderId,
      args.couponCode,
      args.subtotal,
      args.discount,
      args.finalTotal
    )
    .run();

  return { redeemed: true };
}

function canManageStore(actor: Actor | null | undefined, storeId: string): boolean {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  return actor.role === 'merchant' && actor.store_id === storeId;
}

export async function promotionRoutes(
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

  // 1. Public Cart Validation: POST stores/:storeId/coupons/validate
  const validateMatch = path.match(/^stores\/([^/]+)\/coupons\/validate$/);
  if (validateMatch && method === 'POST') {
    const storeId = decodeURIComponent(validateMatch[1]);
    await ensurePromotionsSchema(db);

    const body = (await request.json().catch(() => null)) as any;
    if (!body || typeof body !== 'object') {
      return json({ valid: false, error: 'بيانات التحقق غير صالحة' }, 400);
    }

    if (Array.isArray(body.codes) && body.codes.length > 1) {
      return json({ valid: false, error: 'لا يُسمح باستخدام أكثر من كوبون واحد في نفس الطلب' }, 400);
    }

    const code = normalizeCouponCode(body.code);
    if (!code || code.length < 3) {
      return json({ valid: false, error: 'أدخل كود خصم صحيحًا (3 أحرف على الأقل)' }, 400);
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (!rawItems.length || rawItems.length > 50) {
      return json({ valid: false, error: 'السلة فارغة' }, 400);
    }

    const verifiedItems: CouponEvalItem[] = [];
    for (const item of rawItems) {
      const pid = String(item?.product_id || item?.product?.id || '').trim();
      const qty = Number(item?.quantity || 0);
      if (!pid || !Number.isInteger(qty) || qty < 1 || qty > 999) {
        return json({ valid: false, error: 'بيانات أحد المنتجات في السلة غير صالحة' }, 400);
      }
      const prod = (await db
        .prepare('SELECT id, price FROM products WHERE id = ? AND store_id = ? AND is_available = 1')
        .bind(pid, storeId)
        .first()) as { id: string; price: number } | null;
      if (!prod) {
        return json({ valid: false, error: 'أحد المنتجات في السلة غير متاح حاليًا' }, 400);
      }
      const vid = item.variant_id ?? item.product?.variant_id;
      if (vid != null) {
        const variant = await selectedVariant(db,storeId,prod.id,vid);
        if (!variant) return json({valid:false,error:'اختيار غير متاح'},409);
        if (variant.sale_price_minor !== null) prod.price = variant.sale_price_minor/100;
      }
      verifiedItems.push({ product_id: prod.id, price: Number(prod.price), quantity: qty });
    }

    const coupon = (await db
      .prepare('SELECT * FROM store_coupons WHERE store_id = ? AND code = ?')
      .bind(storeId, code)
      .first()) as StoreCouponRow | null;

    const result = evaluateCoupon(coupon, verifiedItems, nowMs);
    return json(result, result.valid ? 200 : 400);
  }

  // 2. Merchant CRUD: GET / POST stores/:storeId/coupons
  const listMatch = path.match(/^stores\/([^/]+)\/coupons$/);
  if (listMatch) {
    const storeId = decodeURIComponent(listMatch[1]);
    if (!canManageStore(actor, storeId)) {
      return json({ success: false, error: 'غير مصرح لك بإدارة كوبونات هذا المتجر' }, 403);
    }
    await ensurePromotionsSchema(db);

    if (method === 'GET') {
      const rows = (await db
        .prepare('SELECT * FROM store_coupons WHERE store_id = ? ORDER BY created_at DESC LIMIT 100')
        .bind(storeId)
        .all()) as { results?: StoreCouponRow[] };
      return json({ success: true, coupons: rows.results || [] });
    }

    if (method === 'POST') {
      const body = (await request.json().catch(() => null)) as any;
      if (!body || typeof body !== 'object') return json({ success: false, error: 'بيانات الكوبون غير صالحة' }, 400);

      const code = normalizeCouponCode(body.code);
      if (code.length < 3) {
        return json({ success: false, error: 'كود الخصم يجب أن يكون 3 أحرف أو أرقام إنجليزية على الأقل' }, 400);
      }

      const discountType = body.discount_type === 'fixed' ? 'fixed' : body.discount_type === 'percent' ? 'percent' : null;
      if (!discountType) return json({ success: false, error: 'نوع الخصم يجب أن يكون ثابتًا أو نسبة مئوية' }, 400);

      const discountValue = Number(body.discount_value);
      if (!Number.isFinite(discountValue) || discountValue <= 0) {
        return json({ success: false, error: 'قيمة الخصم يجب أن تكون أكبر من صفر' }, 400);
      }
      if (discountType === 'percent' && discountValue > 100) {
        return json({ success: false, error: 'نسبة الخصم لا يمكن أن تتجاوز 100%' }, 400);
      }

      const minOrder = Math.max(0, Number(body.min_order_amount || 0));
      const maxDiscount =
        body.max_discount_amount !== undefined && body.max_discount_amount !== null && body.max_discount_amount !== ''
          ? Math.max(0, Number(body.max_discount_amount))
          : null;
      const maxUses =
        body.max_uses !== undefined && body.max_uses !== null && body.max_uses !== ''
          ? Math.floor(Number(body.max_uses))
          : null;
      if (maxUses !== null && (!Number.isFinite(maxUses) || maxUses < 1)) {
        return json({ success: false, error: 'الحد الأقصى للاستخدام يجب أن يكون 1 على الأقل' }, 400);
      }

      const startsAt = typeof body.starts_at === 'string' && body.starts_at.trim() ? body.starts_at.trim().slice(0, 32) : null;
      const endsAt = typeof body.ends_at === 'string' && body.ends_at.trim() ? body.ends_at.trim().slice(0, 32) : null;
      if (startsAt && endsAt && parseTimestamp(endsAt, true) < parseTimestamp(startsAt, false)) {
        return json({ success: false, error: 'تاريخ انتهاء الكوبون يجب أن يكون بعد تاريخ البداية' }, 400);
      }

      const excludedIds = Array.isArray(body.excluded_product_ids)
        ? body.excluded_product_ids.filter((id: unknown) => typeof id === 'string' && id.trim().length > 0).slice(0, 100)
        : [];

      const existing = await db
        .prepare('SELECT id FROM store_coupons WHERE store_id = ? AND code = ?')
        .bind(storeId, code)
        .first();
      if (existing) {
        return json({ success: false, error: 'يوجد كوبون بنفس هذا الكود في متجرك بالفعل' }, 409);
      }

      const id = `cpn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      await db
        .prepare(
          `INSERT INTO store_coupons (
            id, store_id, code, discount_type, discount_value, min_order_amount,
            max_discount_amount, max_uses, starts_at, ends_at, excluded_product_ids_json, is_active
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
        )
        .bind(
          id,
          storeId,
          code,
          discountType,
          discountValue,
          minOrder,
          maxDiscount,
          maxUses,
          startsAt,
          endsAt,
          JSON.stringify(excludedIds)
        )
        .run();

      const created = await db.prepare('SELECT * FROM store_coupons WHERE id = ?').bind(id).first();
      return json({ success: true, coupon: created }, 201);
    }
  }

  // 3. Merchant Toggle / Delete: PUT / DELETE stores/:storeId/coupons/:couponId
  const itemMatch = path.match(/^stores\/([^/]+)\/coupons\/([^/]+)$/);
  if (itemMatch) {
    const storeId = decodeURIComponent(itemMatch[1]);
    const couponId = decodeURIComponent(itemMatch[2]);
    if (!canManageStore(actor, storeId)) {
      return json({ success: false, error: 'غير مصرح لك بتعديل كوبونات هذا المتجر' }, 403);
    }
    await ensurePromotionsSchema(db);

    const existing = (await db
      .prepare('SELECT * FROM store_coupons WHERE id = ? AND store_id = ?')
      .bind(couponId, storeId)
      .first()) as StoreCouponRow | null;
    if (!existing) return json({ success: false, error: 'الكوبون غير موجود' }, 404);

    if (method === 'PUT') {
      const body = (await request.json().catch(() => null)) as any;
      const isActive = body?.is_active === false || body?.is_active === 0 ? 0 : 1;
      await db
        .prepare("UPDATE store_coupons SET is_active = ?, updated_at = datetime('now') WHERE id = ? AND store_id = ?")
        .bind(isActive, couponId, storeId)
        .run();
      const updated = await db.prepare('SELECT * FROM store_coupons WHERE id = ?').bind(couponId).first();
      return json({ success: true, coupon: updated });
    }

    if (method === 'DELETE') {
      if (Number(existing.uses_count || 0) > 0) {
        await db
          .prepare("UPDATE store_coupons SET is_active = 0, updated_at = datetime('now') WHERE id = ? AND store_id = ?")
          .bind(couponId, storeId)
          .run();
        return json({ success: true, deactivated: true });
      }
      await db.prepare('DELETE FROM store_coupons WHERE id = ? AND store_id = ?').bind(couponId, storeId).run();
      return json({ success: true, deleted: true });
    }
  }

  return null;
}
