import type { EcoDB } from '../../shared/ecosystem';
import type { Actor } from './auth';

export const ALLOWED_HIDE_REASON_CATEGORIES = [
  'spam',
  'abusive',
  'unrelated',
  'privacy',
  'fraud',
] as const;

export type HideReasonCategory = (typeof ALLOWED_HIDE_REASON_CATEGORIES)[number];

export const ELIGIBLE_REVIEW_ORDER_STATUSES = new Set([
  'delivered',
  'shipped',
]);

export interface ProductReviewSummary {
  average_rating: number;
  published_count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface PublicProductReview {
  id: string;
  product_id: string;
  rating: number;
  comment: string;
  reviewer_label: string;
  verified_purchase: true;
  merchant_reply: string;
  merchant_replied_at: string | null;
  created_at: string;
}

const ensuredDbs = new WeakSet<object>();

export async function ensureProductReviewsSchema(db: EcoDB): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS product_reviews (
      id TEXT PRIMARY KEY,
      store_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      order_id TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      comment TEXT NOT NULL DEFAULT '',
      reviewer_label TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      is_reported INTEGER NOT NULL DEFAULT 0,
      report_reason TEXT NOT NULL DEFAULT '',
      hide_reason_category TEXT NOT NULL DEFAULT '',
      hide_reason_note TEXT NOT NULL DEFAULT '',
      merchant_reply TEXT NOT NULL DEFAULT '',
      merchant_replied_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(store_id, product_id, order_id)
    )
  `).run();

  await db.prepare(`
    CREATE INDEX IF NOT EXISTS idx_product_reviews_product_status
      ON product_reviews(store_id, product_id, status, created_at)
  `).run();

  await db.prepare(`
    CREATE INDEX IF NOT EXISTS idx_product_reviews_store_status
      ON product_reviews(store_id, status, is_reported, created_at)
  `).run();

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS product_review_audit_logs (
      id TEXT PRIMARY KEY,
      review_id TEXT NOT NULL,
      store_id TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      reason_category TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `).run();

  await db.prepare(`
    CREATE INDEX IF NOT EXISTS idx_review_audit_review
      ON product_review_audit_logs(review_id, created_at)
  `).run();

  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

/**
 * Strips HTML tags, script/style payloads, inline handlers, and control characters
 * to prevent stored XSS while keeping clean Arabic/English plain text.
 */
export function sanitizeReviewText(input: unknown, maxLength = 1000): string {
  if (typeof input !== 'string') return '';
  let text = input
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/?[a-zA-Z!][^>]*>/g, ' ')
    .replace(/javascript\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .replace(/on[a-z]+\s*=/gi, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length > maxLength) {
    text = text.slice(0, maxLength).trim();
  }
  return text;
}

/**
 * Masks customer name to protect buyer identity on public storefronts.
 * Example: "أحمد محمد علي" -> "أحمد م." | "Ahmed Mohamed" -> "Ahmed M."
 */
export function maskReviewerName(rawName: unknown): string {
  const clean = sanitizeReviewText(rawName, 80);
  if (!clean) return 'عميل متجر';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 24);
  }
  const first = parts[0].slice(0, 20);
  const secondInitial = Array.from(parts[1])[0] || '';
  return secondInitial ? `${first} ${secondInitial}.` : first;
}

/**
 * Normalizes phone digits so "+20 10-1234-5678", "201012345678", and "01012345678"
 * compare accurately without exposing raw numbers.
 */
export function normalizePhoneForMatch(phone: unknown): string {
  if (typeof phone !== 'string') return '';
  let digits = phone.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('20') && digits.length >= 11) {
    digits = '0' + digits.slice(2);
  }
  return digits;
}

export function orderContainsProduct(itemsJson: unknown, productId: string): boolean {
  if (typeof itemsJson !== 'string' || !itemsJson.trim() || !productId) return false;
  try {
    const parsed = JSON.parse(itemsJson);
    if (!Array.isArray(parsed)) return false;
    return parsed.some((item: any) => {
      if (!item || typeof item !== 'object') return false;
      return (
        item.product_id === productId ||
        item.id === productId ||
        item.product?.id === productId
      );
    });
  } catch {
    return false;
  }
}

export function isValidHideReasonCategory(value: unknown): value is HideReasonCategory {
  return (
    typeof value === 'string' &&
    (ALLOWED_HIDE_REASON_CATEGORIES as readonly string[]).includes(value)
  );
}

function canManageStoreReviews(actor: Actor | null | undefined, storeId: string): boolean {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  return actor.role === 'merchant' && actor.store_id === storeId;
}

function generateId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

export async function getProductReviewSummary(
  db: EcoDB,
  storeId: string,
  productId: string
): Promise<ProductReviewSummary> {
  const res = (await db
    .prepare(
      `SELECT rating, COUNT(*) as cnt
       FROM product_reviews
       WHERE store_id = ? AND product_id = ? AND status = 'published'
       GROUP BY rating`
    )
    .bind(storeId, productId)
    .all()) as { results?: Array<{ rating: number; cnt: number }> };

  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let totalCount = 0;
  let totalScore = 0;

  for (const row of res.results || []) {
    const r = Number(row.rating) as 1 | 2 | 3 | 4 | 5;
    const c = Number(row.cnt || 0);
    if (r >= 1 && r <= 5 && c > 0) {
      distribution[r] = c;
      totalCount += c;
      totalScore += r * c;
    }
  }

  return {
    average_rating: totalCount > 0 ? Math.round((totalScore / totalCount) * 10) / 10 : 0,
    published_count: totalCount,
    distribution,
  };
}

export async function getStoreReviewSummaries(
  db: EcoDB,
  storeId: string
): Promise<Record<string, { average_rating: number; published_count: number }>> {
  const res = (await db
    .prepare(
      `SELECT product_id, COUNT(*) as cnt, AVG(rating) as avg_rating
       FROM product_reviews
       WHERE store_id = ? AND status = 'published'
       GROUP BY product_id`
    )
    .bind(storeId)
    .all()) as { results?: Array<{ product_id: string; cnt: number; avg_rating: number }> };

  const map: Record<string, { average_rating: number; published_count: number }> = {};
  for (const row of res.results || []) {
    const cnt = Number(row.cnt || 0);
    if (row.product_id && cnt > 0) {
      map[row.product_id] = {
        average_rating: Math.round(Number(row.avg_rating || 0) * 10) / 10,
        published_count: cnt,
      };
    }
  }
  return map;
}

export function serializePublicReview(row: any): PublicProductReview {
  return {
    id: String(row.id),
    product_id: String(row.product_id),
    rating: Number(row.rating),
    comment: String(row.comment || ''),
    reviewer_label: String(row.reviewer_label || 'عميل متجر'),
    verified_purchase: true,
    merchant_reply: String(row.merchant_reply || ''),
    merchant_replied_at: row.merchant_replied_at || null,
    created_at: String(row.created_at || ''),
  };
}

export async function productReviewRoutes(
  request: Request,
  db: EcoDB,
  actor: Actor | null | undefined,
  path: string,
  headers: Record<string, string>
): Promise<Response | null> {
  const method = request.method;
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers });

  // 1. Batch summaries for all products in a store (public storefront)
  // GET stores/:storeId/review-summaries
  const summariesMatch = path.match(/^stores\/([^/]+)\/review-summaries$/);
  if (summariesMatch && method === 'GET') {
    const storeId = decodeURIComponent(summariesMatch[1]);
    await ensureProductReviewsSchema(db);
    const summaries = await getStoreReviewSummaries(db, storeId);
    return json({ success: true, summaries });
  }

  // 2. Public product reviews list & verified-buyer submission
  // GET/POST stores/:storeId/products/:productId/reviews
  const productReviewsMatch = path.match(/^stores\/([^/]+)\/products\/([^/]+)\/reviews$/);
  if (productReviewsMatch) {
    const storeId = decodeURIComponent(productReviewsMatch[1]);
    const productId = decodeURIComponent(productReviewsMatch[2]);
    await ensureProductReviewsSchema(db);

    if (method === 'GET') {
      const product = await db
        .prepare('SELECT id FROM products WHERE id = ? AND store_id = ?')
        .bind(productId, storeId)
        .first();
      if (!product) {
        return json({ success: false, error: 'المنتج غير موجود في هذا المتجر' }, 404);
      }

      const [summary, rowsRes] = await Promise.all([
        getProductReviewSummary(db, storeId, productId),
        db
          .prepare(
            `SELECT id, product_id, rating, comment, reviewer_label, merchant_reply, merchant_replied_at, created_at
             FROM product_reviews
             WHERE store_id = ? AND product_id = ? AND status = 'published'
             ORDER BY created_at DESC
             LIMIT 100`
          )
          .bind(storeId, productId)
          .all() as Promise<{ results?: any[] }>,
      ]);

      return json({
        success: true,
        summary,
        reviews: (rowsRes.results || []).map(serializePublicReview),
      });
    }

    if (method === 'POST') {
      const body = (await request.json().catch(() => null)) as any;
      if (!body || typeof body !== 'object') {
        return json({ success: false, error: 'بيانات التقييم غير صالحة' }, 400);
      }

      const rating = Number(body.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return json({ success: false, error: 'اختر تقييمًا صحيحًا بين 1 و5 نجوم' }, 400);
      }

      const orderId = typeof body.order_id === 'string' ? body.order_id.trim() : '';
      const customerPhone = normalizePhoneForMatch(body.customer_phone);
      if (!orderId || !customerPhone || customerPhone.length < 7) {
        return json(
          { success: false, error: 'يرجى إدخال رقم الطلب ورقم الهاتف المستخدم في الطلب للتحقق من الشراء' },
          400
        );
      }

      const product = await db
        .prepare('SELECT id FROM products WHERE id = ? AND store_id = ?')
        .bind(productId, storeId)
        .first();
      if (!product) {
        return json({ success: false, error: 'المنتج غير موجود في هذا المتجر' }, 404);
      }

      const order = (await db
        .prepare(
          `SELECT id, store_id, customer_name, customer_phone, items_json, status
           FROM orders
           WHERE id = ? AND store_id = ?`
        )
        .bind(orderId, storeId)
        .first()) as any;

      if (!order) {
        return json(
          { success: false, error: 'تعذر التحقق من الطلب؛ تأكد من رقم الطلب وأنه تابع لهذا المتجر' },
          403
        );
      }

      if (normalizePhoneForMatch(order.customer_phone) !== customerPhone) {
        return json(
          { success: false, error: 'رقم الهاتف لا يطابق بيانات الطلب' },
          403
        );
      }

      if (!ELIGIBLE_REVIEW_ORDER_STATUSES.has(String(order.status || ''))) {
        return json(
          { success: false, error: 'يتاح التقييم فقط بعد شحن الطلب أو استلامه' },
          403
        );
      }

      if (!orderContainsProduct(order.items_json, productId)) {
        return json(
          { success: false, error: 'هذا المنتج غير موجود ضمن عناصر الطلب المحدد' },
          403
        );
      }

      const duplicate = await db
        .prepare(
          `SELECT id FROM product_reviews
           WHERE store_id = ? AND product_id = ? AND order_id = ?`
        )
        .bind(storeId, productId, orderId)
        .first();

      if (duplicate) {
        return json(
          { success: false, error: 'تم تسجيل تقييم لهذا المنتج على نفس الطلب مسبقًا' },
          409
        );
      }

      const comment = sanitizeReviewText(body.comment ?? '', 1000);
      const reviewerLabel = maskReviewerName(order.customer_name);
      const reviewId = generateId('rev');
      const auditId = generateId('raud');

      await db
        .prepare(
          `INSERT INTO product_reviews (
            id, store_id, product_id, order_id, rating, comment, reviewer_label, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 'published')`
        )
        .bind(reviewId, storeId, productId, orderId, rating, comment, reviewerLabel)
        .run();

      await db
        .prepare(
          `INSERT INTO product_review_audit_logs (
            id, review_id, store_id, actor_id, actor_role, action, reason_category, note
          ) VALUES (?, ?, ?, ?, 'customer', 'created', '', 'Verified buyer submission')`
        )
        .bind(auditId, reviewId, storeId, `order:${orderId}`)
        .run();

      const createdRow = await db
        .prepare(
          `SELECT id, product_id, rating, comment, reviewer_label, merchant_reply, merchant_replied_at, created_at
           FROM product_reviews WHERE id = ?`
        )
        .bind(reviewId)
        .first();

      const summary = await getProductReviewSummary(db, storeId, productId);

      return json(
        {
          success: true,
          review: serializePublicReview(createdRow),
          summary,
        },
        201
      );
    }
  }

  // 3. Public report endpoint (flag abuse/spam without deleting review)
  // POST stores/:storeId/reviews/:reviewId/report
  const reportMatch = path.match(/^stores\/([^/]+)\/reviews\/([^/]+)\/report$/);
  if (reportMatch && method === 'POST') {
    const storeId = decodeURIComponent(reportMatch[1]);
    const reviewId = decodeURIComponent(reportMatch[2]);
    await ensureProductReviewsSchema(db);

    const body = (await request.json().catch(() => null)) as any;
    const reason = sanitizeReviewText(body?.reason ?? '', 300);
    if (reason.length < 3) {
      return json({ success: false, error: 'يرجى توضيح سبب الإبلاغ بإيجاز' }, 400);
    }

    const existing = (await db
      .prepare('SELECT id, store_id, status FROM product_reviews WHERE id = ? AND store_id = ?')
      .bind(reviewId, storeId)
      .first()) as any;

    if (!existing) {
      return json({ success: false, error: 'التقييم غير موجود' }, 404);
    }

    await db
      .prepare(
        `UPDATE product_reviews
         SET is_reported = 1, report_reason = ?, updated_at = datetime('now')
         WHERE id = ? AND store_id = ?`
      )
      .bind(reason, reviewId, storeId)
      .run();

    await db
      .prepare(
        `INSERT INTO product_review_audit_logs (
          id, review_id, store_id, actor_id, actor_role, action, reason_category, note
        ) VALUES (?, ?, ?, ?, ?, 'reported', '', ?)`
      )
      .bind(
        generateId('raud'),
        reviewId,
        storeId,
        actor?.id || 'visitor',
        actor?.role || 'visitor',
        reason
      )
      .run();

    return json({ success: true, reported: true });
  }

  // 4. Merchant / Admin: List all reviews for store
  // GET stores/:storeId/reviews
  const listMerchantMatch = path.match(/^stores\/([^/]+)\/reviews$/);
  if (listMerchantMatch && method === 'GET') {
    const storeId = decodeURIComponent(listMerchantMatch[1]);
    if (!canManageStoreReviews(actor, storeId)) {
      return json({ success: false, error: 'غير مصرح لك بإدارة تقييمات هذا المتجر' }, 403);
    }

    await ensureProductReviewsSchema(db);
    const url = new URL(request.url);
    const filter = url.searchParams.get('status') || 'all';

    let where = 'r.store_id = ?';
    if (filter === 'published') where += " AND r.status = 'published'";
    else if (filter === 'hidden') where += " AND r.status = 'hidden'";
    else if (filter === 'reported') where += ' AND r.is_reported = 1';

    const [rowsRes, statsRow] = await Promise.all([
      db
        .prepare(
          `SELECT r.id, r.store_id, r.product_id, r.rating, r.comment, r.reviewer_label,
                  r.status, r.is_reported, r.report_reason, r.hide_reason_category,
                  r.hide_reason_note, r.merchant_reply, r.merchant_replied_at,
                  r.created_at, r.updated_at,
                  COALESCE(p.name, '') as product_name
           FROM product_reviews r
           LEFT JOIN products p ON p.id = r.product_id AND p.store_id = r.store_id
           WHERE ${where}
           ORDER BY r.is_reported DESC, r.created_at DESC
           LIMIT 200`
        )
        .bind(storeId)
        .all() as Promise<{ results?: any[] }>,
      db
        .prepare(
          `SELECT
             COUNT(*) as total_count,
             SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published_count,
             SUM(CASE WHEN status = 'hidden' THEN 1 ELSE 0 END) as hidden_count,
             SUM(CASE WHEN is_reported = 1 THEN 1 ELSE 0 END) as reported_count,
             AVG(CASE WHEN status = 'published' THEN rating END) as average_rating
           FROM product_reviews
           WHERE store_id = ?`
        )
        .bind(storeId)
        .first() as Promise<any>,
    ]);

    return json({
      success: true,
      stats: {
        total_count: Number(statsRow?.total_count || 0),
        published_count: Number(statsRow?.published_count || 0),
        hidden_count: Number(statsRow?.hidden_count || 0),
        reported_count: Number(statsRow?.reported_count || 0),
        average_rating:
          statsRow?.average_rating != null
            ? Math.round(Number(statsRow.average_rating) * 10) / 10
            : 0,
      },
      reviews: rowsRes.results || [],
    });
  }

  // 5. Merchant / Admin: Moderate review (hide with policy reason / restore / reply / dismiss_report)
  // PUT stores/:storeId/reviews/:reviewId/moderate
  const moderateMatch = path.match(/^stores\/([^/]+)\/reviews\/([^/]+)\/moderate$/);
  if (moderateMatch && method === 'PUT') {
    const storeId = decodeURIComponent(moderateMatch[1]);
    const reviewId = decodeURIComponent(moderateMatch[2]);
    if (!canManageStoreReviews(actor, storeId)) {
      return json({ success: false, error: 'غير مصرح لك بإدارة تقييمات هذا المتجر' }, 403);
    }

    await ensureProductReviewsSchema(db);
    const existing = (await db
      .prepare('SELECT * FROM product_reviews WHERE id = ? AND store_id = ?')
      .bind(reviewId, storeId)
      .first()) as any;

    if (!existing) {
      return json({ success: false, error: 'التقييم غير موجود في هذا المتجر' }, 404);
    }

    const body = (await request.json().catch(() => null)) as any;
    const action = typeof body?.action === 'string' ? body.action.trim() : '';

    if (action === 'hide') {
      const reasonCategory = body?.reason_category;
      const reasonNote = sanitizeReviewText(body?.note ?? '', 400);
      if (!isValidHideReasonCategory(reasonCategory)) {
        return json(
          {
            success: false,
            error:
              'لا يُسمح بإخفاء التقييم لمجرد كونه سلبيًا؛ يجب اختيار سبب مخالفة معتمد (spam, abusive, unrelated, privacy, fraud)',
          },
          400
        );
      }
      if (reasonNote.length < 5) {
        return json(
          { success: false, error: 'يرجى كتابة ملاحظة توضيحية (5 أحرف على الأقل) لتسجيلها في سجل المراجعة' },
          400
        );
      }

      await db
        .prepare(
          `UPDATE product_reviews
           SET status = 'hidden',
               hide_reason_category = ?,
               hide_reason_note = ?,
               updated_at = datetime('now')
           WHERE id = ? AND store_id = ?`
        )
        .bind(reasonCategory, reasonNote, reviewId, storeId)
        .run();

      await db
        .prepare(
          `INSERT INTO product_review_audit_logs (
            id, review_id, store_id, actor_id, actor_role, action, reason_category, note
          ) VALUES (?, ?, ?, ?, ?, 'hidden', ?, ?)`
        )
        .bind(
          generateId('raud'),
          reviewId,
          storeId,
          actor!.id,
          actor!.role,
          reasonCategory,
          reasonNote
        )
        .run();
    } else if (action === 'restore') {
      const note = sanitizeReviewText(body?.note ?? 'إعادة نشر التقييم', 300) || 'إعادة نشر التقييم';
      await db
        .prepare(
          `UPDATE product_reviews
           SET status = 'published',
               hide_reason_category = '',
               hide_reason_note = '',
               is_reported = 0,
               updated_at = datetime('now')
           WHERE id = ? AND store_id = ?`
        )
        .bind(reviewId, storeId)
        .run();

      await db
        .prepare(
          `INSERT INTO product_review_audit_logs (
            id, review_id, store_id, actor_id, actor_role, action, reason_category, note
          ) VALUES (?, ?, ?, ?, ?, 'restored', '', ?)`
        )
        .bind(generateId('raud'), reviewId, storeId, actor!.id, actor!.role, note)
        .run();
    } else if (action === 'reply') {
      const reply = sanitizeReviewText(body?.reply ?? '', 600);
      if (reply.length < 2) {
        return json({ success: false, error: 'اكتب ردًا مناسبًا قبل الحفظ' }, 400);
      }

      await db
        .prepare(
          `UPDATE product_reviews
           SET merchant_reply = ?,
               merchant_replied_at = datetime('now'),
               updated_at = datetime('now')
           WHERE id = ? AND store_id = ?`
        )
        .bind(reply, reviewId, storeId)
        .run();

      await db
        .prepare(
          `INSERT INTO product_review_audit_logs (
            id, review_id, store_id, actor_id, actor_role, action, reason_category, note
          ) VALUES (?, ?, ?, ?, ?, 'replied', '', ?)`
        )
        .bind(generateId('raud'), reviewId, storeId, actor!.id, actor!.role, reply)
        .run();
    } else if (action === 'dismiss_report') {
      const note = sanitizeReviewText(body?.note ?? 'تمت المراجعة ولا توجد مخالفة', 300);
      await db
        .prepare(
          `UPDATE product_reviews
           SET is_reported = 0, updated_at = datetime('now')
           WHERE id = ? AND store_id = ?`
        )
        .bind(reviewId, storeId)
        .run();

      await db
        .prepare(
          `INSERT INTO product_review_audit_logs (
            id, review_id, store_id, actor_id, actor_role, action, reason_category, note
          ) VALUES (?, ?, ?, ?, ?, 'dismiss_report', '', ?)`
        )
        .bind(generateId('raud'), reviewId, storeId, actor!.id, actor!.role, note)
        .run();
    } else {
      return json({ success: false, error: 'إجراء المراجعة غير مدعوم' }, 400);
    }

    const updated = await db
      .prepare('SELECT * FROM product_reviews WHERE id = ? AND store_id = ?')
      .bind(reviewId, storeId)
      .first();
    const productSummary = await getProductReviewSummary(db, storeId, existing.product_id);

    return json({
      success: true,
      review: updated,
      product_summary: productSummary,
    });
  }

  // 6. Merchant / Admin: View audit log for a review
  // GET stores/:storeId/reviews/:reviewId/audit
  const auditMatch = path.match(/^stores\/([^/]+)\/reviews\/([^/]+)\/audit$/);
  if (auditMatch && method === 'GET') {
    const storeId = decodeURIComponent(auditMatch[1]);
    const reviewId = decodeURIComponent(auditMatch[2]);
    if (!canManageStoreReviews(actor, storeId)) {
      return json({ success: false, error: 'غير مصرح لك بعرض سجل مراجعة هذا المتجر' }, 403);
    }

    await ensureProductReviewsSchema(db);
    const logsRes = (await db
      .prepare(
        `SELECT id, review_id, actor_id, actor_role, action, reason_category, note, created_at
         FROM product_review_audit_logs
         WHERE review_id = ? AND store_id = ?
         ORDER BY created_at DESC`
      )
      .bind(reviewId, storeId)
      .all()) as { results?: any[] };

    return json({ success: true, logs: logsRes.results || [] });
  }

  return null;
}
