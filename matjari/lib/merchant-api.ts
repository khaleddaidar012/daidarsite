import type { EcoDB } from '../../shared/ecosystem';
import type { Actor } from './auth';

export const ALLOWED_API_SCOPES = [
  'products:read',
  'products:write',
  'orders:read',
  'orders:write',
  'customers:read',
  'inventory:read',
  'webhooks:manage',
] as const;

export type MerchantApiScope = (typeof ALLOWED_API_SCOPES)[number];

export const ALLOWED_WEBHOOK_EVENTS = [
  'order.created',
  'order.updated',
  'product.created',
  'product.updated',
] as const;

export type WebhookEventType = (typeof ALLOWED_WEBHOOK_EVENTS)[number];

const ensuredDbs = new WeakSet<object>();

export async function ensureMerchantApiSchema(db: EcoDB): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_api_keys (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        name TEXT NOT NULL,
        key_prefix TEXT NOT NULL,
        key_hash TEXT NOT NULL UNIQUE,
        scopes_json TEXT NOT NULL DEFAULT '["products:read","orders:read"]',
        rate_limit_per_min INTEGER NOT NULL DEFAULT 60,
        last_used_at TEXT,
        revoked_at TEXT,
        created_by TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_api_rate_limits (
        bucket_key TEXT PRIMARY KEY,
        hits INTEGER NOT NULL DEFAULT 0,
        expires_at INTEGER NOT NULL
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_api_idempotency (
        store_id TEXT NOT NULL,
        idempotency_key TEXT NOT NULL,
        method TEXT NOT NULL,
        path TEXT NOT NULL,
        status_code INTEGER NOT NULL,
        response_json TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (store_id, idempotency_key)
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_webhook_subscriptions (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        target_url TEXT NOT NULL,
        events_json TEXT NOT NULL DEFAULT '["order.created"]',
        signing_secret TEXT NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        failure_count INTEGER NOT NULL DEFAULT 0,
        last_status_code INTEGER,
        last_error TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_webhook_deliveries (
        id TEXT PRIMARY KEY,
        subscription_id TEXT NOT NULL,
        store_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        signature TEXT NOT NULL,
        attempt_count INTEGER NOT NULL DEFAULT 1,
        max_attempts INTEGER NOT NULL DEFAULT 3,
        status TEXT NOT NULL DEFAULT 'pending',
        http_status INTEGER,
        last_error TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
    .run();

  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

export async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function signWebhookPayload(
  secret: string,
  payload: string,
  timestampSec = Math.floor(Date.now() / 1000)
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBytes = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`${timestampSec}.${payload}`)
  );
  const hex = Array.from(new Uint8Array(sigBytes))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `t=${timestampSec},v1=${hex}`;
}

export async function verifyWebhookSignature(
  secret: string,
  payload: string,
  signatureHeader: string,
  maxDriftSec = 300,
  nowSec = Math.floor(Date.now() / 1000)
): Promise<boolean> {
  const match = /^t=(\d+),v1=([a-f0-9]{64})$/.exec(signatureHeader.trim());
  if (!match) return false;
  const ts = Number(match[1]);
  if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > maxDriftSec) return false;
  const expected = await signWebhookPayload(secret, payload, ts);
  return expected === signatureHeader.trim();
}

/**
 * Strict SSRF guard for merchant webhook target URLs:
 * - HTTPS only (no http, file, javascript, etc.)
 * - Rejects credentials in URL (user:pass@host)
 * - Rejects localhost, private RFC1918 IPv4, link-local / cloud metadata (169.254.x.x),
 *   loopback, IPv6 private/link-local, and internal TLDs (.local, .internal, .localhost).
 */
export function validateWebhookUrl(raw: unknown): { valid: boolean; url?: string; error?: string } {
  if (typeof raw !== 'string' || !raw.trim() || raw.length > 500) {
    return { valid: false, error: 'رابط الـ Webhook غير صالح' };
  }
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return { valid: false, error: 'صيغة رابط الـ Webhook غير صحيحة' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, error: 'يجب أن يبدأ رابط الـ Webhook بـ https:// فقط' };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, error: 'لا يُسمح بتضمين بيانات دخول داخل رابط الـ Webhook' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || !host.includes('.')) {
    return { valid: false, error: 'نطاق الـ Webhook غير مسموح (محلي أو داخلي)' };
  }

  const blockedSuffixes = ['.localhost', '.local', '.internal', '.lan', '.home', '.arpa'];
  if (host === 'localhost' || blockedSuffixes.some((s) => host.endsWith(s))) {
    return { valid: false, error: 'لا يُسمح بعناوين محلية أو داخلية (حماية SSRF)' };
  }

  // IPv6 loopback / private / link-local / mapped IPv4
  if (host.includes(':')) {
    if (
      host === '::1' ||
      host === '::' ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe80') ||
      host.startsWith('::ffff:')
    ) {
      return { valid: false, error: 'لا يُسمح بعناوين IPv6 داخلية أو خاصة (حماية SSRF)' };
    }
    return { valid: false, error: 'استخدم اسم نطاق عام (HTTPS domain) بدل عنوان IP مباشر' };
  }

  // IPv4 literal check (block ALL private, loopback, link-local, metadata, and raw IP literals)
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    return { valid: false, error: 'لا يُسمح بعناوين IP مباشرة للـ Webhook (استخدم نطاق HTTPS عامًا)' };
  }

  return { valid: true, url: parsed.toString() };
}

function generateRawApiKey(): { rawKey: string; prefix: string } {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const rawKey = `dk_live_${hex}`;
  return { rawKey, prefix: rawKey.slice(0, 14) };
}

function generateWebhookSecret(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return (
    'whsec_' +
    Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  );
}

function sanitizeScopes(raw: unknown): MerchantApiScope[] {
  if (!Array.isArray(raw)) return [];
  const allowed = new Set<string>(ALLOWED_API_SCOPES);
  const unique = new Set<MerchantApiScope>();
  for (const s of raw) {
    if (typeof s === 'string' && allowed.has(s)) unique.add(s as MerchantApiScope);
  }
  return Array.from(unique);
}

function sanitizeEvents(raw: unknown): WebhookEventType[] {
  if (!Array.isArray(raw)) return [];
  const allowed = new Set<string>(ALLOWED_WEBHOOK_EVENTS);
  const unique = new Set<WebhookEventType>();
  for (const e of raw) {
    if (typeof e === 'string' && allowed.has(e)) unique.add(e as WebhookEventType);
  }
  return Array.from(unique);
}

function canManageStore(actor: Actor | null | undefined, storeId: string): boolean {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  return actor.role === 'merchant' && actor.store_id === storeId;
}

export function buildMerchantOpenApiSpec() {
  return {
    openapi: '3.1.0',
    info: {
      title: 'Daidar Matjari Merchant API',
      version: '1.0.0',
      description: 'Versioned, scoped, tenant-isolated REST API for Daidar Matjari stores.',
    },
    servers: [{ url: 'https://daidarsoluations.com/api/store/v1' }],
    components: {
      securitySchemes: {
        BearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'dk_live_...' },
      },
    },
    security: [{ BearerAuth: [] }],
    paths: {
      '/products': {
        get: { summary: 'List store products (paginated, scope: products:read)' },
        post: { summary: 'Create a product (idempotent via Idempotency-Key, scope: products:write)' },
      },
      '/orders': {
        get: { summary: 'List store orders (paginated, scope: orders:read)' },
      },
      '/customers': {
        get: { summary: 'List aggregated store customers (paginated, scope: customers:read)' },
      },
    },
  };
}

async function authenticateBearerApiKey(
  request: Request,
  db: EcoDB,
  nowMs: number
): Promise<
  | { ok: true; keyId: string; storeId: string; scopes: Set<string>; rateLimitPerMin: number }
  | { ok: false; status: number; error: string; retryAfterSec?: number }
> {
  const authHeader = request.headers.get('Authorization') || '';
  const match = /^Bearer\s+(dk_live_[a-f0-9]{16,96})$/i.exec(authHeader.trim());
  if (!match) {
    return { ok: false, status: 401, error: 'مفتاح API مفقود أو غير صالح' };
  }

  const keyHash = await sha256Hex(match[1]);
  const keyRow = (await db
    .prepare(
      `SELECT id, store_id, scopes_json, rate_limit_per_min, revoked_at
       FROM store_api_keys
       WHERE key_hash = ?`
    )
    .bind(keyHash)
    .first()) as any;

  if (!keyRow || keyRow.revoked_at) {
    return { ok: false, status: 401, error: 'مفتاح API غير صالح أو تم إلغاؤه' };
  }

  // Per-key 1-minute sliding bucket rate limit
  const minuteBucket = Math.floor(nowMs / 60000);
  const bucketKey = `${keyRow.id}:${minuteBucket}`;
  const limit = Math.max(1, Number(keyRow.rate_limit_per_min || 60));

  await db
    .prepare(
      `INSERT INTO store_api_rate_limits (bucket_key, hits, expires_at)
       VALUES (?, 1, ?)
       ON CONFLICT(bucket_key) DO UPDATE SET hits = hits + 1`
    )
    .bind(bucketKey, (minuteBucket + 1) * 60000)
    .run();

  const bucketRow = (await db
    .prepare('SELECT hits FROM store_api_rate_limits WHERE bucket_key = ?')
    .bind(bucketKey)
    .first()) as { hits?: number } | null;

  if (Number(bucketRow?.hits || 0) > limit) {
    const retryAfterSec = Math.max(1, Math.ceil(((minuteBucket + 1) * 60000 - nowMs) / 1000));
    return {
      ok: false,
      status: 429,
      error: 'تم تجاوز حد الطلبات المسموح به في الدقيقة',
      retryAfterSec,
    };
  }

  await db
    .prepare("UPDATE store_api_keys SET last_used_at = datetime('now') WHERE id = ?")
    .bind(keyRow.id)
    .run();

  let scopes: string[] = [];
  try {
    scopes = JSON.parse(keyRow.scopes_json || '[]');
  } catch {
    scopes = [];
  }

  return {
    ok: true,
    keyId: String(keyRow.id),
    storeId: String(keyRow.store_id),
    scopes: new Set(scopes),
    rateLimitPerMin: limit,
  };
}

export async function merchantApiRoutes(
  request: Request,
  db: EcoDB,
  actor: Actor | null | undefined,
  path: string,
  headers: Record<string, string>,
  nowMs = Date.now()
): Promise<Response | null> {
  const method = request.method;
  const json = (body: unknown, status = 200, extraHeaders?: Record<string, string>) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...headers, 'Cache-Control': 'no-store', ...(extraHeaders || {}) },
    });

  // =========================================================================
  // A. VERSIONED PUBLIC MERCHANT API: /api/store/v1/*
  // =========================================================================
  if (path === 'v1/openapi.json' && method === 'GET') {
    return json(buildMerchantOpenApiSpec(), 200);
  }

  if (path.startsWith('v1/')) {
    await ensureMerchantApiSchema(db);
    const auth = await authenticateBearerApiKey(request, db, nowMs);
    if (!auth.ok) {
      return json(
        { success: false, error: auth.error },
        auth.status,
        auth.retryAfterSec ? { 'Retry-After': String(auth.retryAfterSec) } : undefined
      );
    }

    const url = new URL(request.url);
    // Strict cross-tenant protection: reject any attempt to request another store_id
    const requestedStoreId = url.searchParams.get('store_id');
    if (requestedStoreId && requestedStoreId !== auth.storeId) {
      return json({ success: false, error: 'لا يُسمح بالوصول لبيانات متجر آخر بهذا المفتاح' }, 403);
    }

    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || 20)));
    const offset = Math.max(0, Number(url.searchParams.get('offset') || 0));

    // GET v1/products
    if (path === 'v1/products' && method === 'GET') {
      if (!auth.scopes.has('products:read')) {
        return json({ success: false, error: 'المفتاح لا يملك صلاحية products:read' }, 403);
      }
      const rows = (await db
        .prepare(
          `SELECT id, name, description, price, category, is_available, created_at, updated_at
           FROM products
           WHERE store_id = ?
           ORDER BY created_at DESC
           LIMIT ? OFFSET ?`
        )
        .bind(auth.storeId, limit, offset)
        .all()) as { results?: any[] };

      return json({
        success: true,
        data: rows.results || [],
        pagination: { limit, offset, count: (rows.results || []).length },
      });
    }

    // POST v1/products (idempotent write via Idempotency-Key header)
    if (path === 'v1/products' && method === 'POST') {
      if (!auth.scopes.has('products:write')) {
        return json({ success: false, error: 'المفتاح لا يملك صلاحية products:write' }, 403);
      }

      const idemKey = (request.headers.get('Idempotency-Key') || '').trim().slice(0, 128);
      if (idemKey) {
        const prev = (await db
          .prepare('SELECT status_code, response_json FROM store_api_idempotency WHERE store_id = ? AND idempotency_key = ?')
          .bind(auth.storeId, idemKey)
          .first()) as { status_code: number; response_json: string } | null;
        if (prev) {
          return new Response(prev.response_json, {
            status: prev.status_code,
            headers: { ...headers, 'Cache-Control': 'no-store', 'X-Idempotent-Replay': 'true' },
          });
        }
      }

      const body = (await request.json().catch(() => null)) as any;
      if (!body || typeof body !== 'object') return json({ success: false, error: 'بيانات المنتج غير صالحة' }, 400);
      if (body.store_id && body.store_id !== auth.storeId) {
        return json({ success: false, error: 'لا يُسمح بإنشاء منتج في متجر آخر' }, 403);
      }
      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 160) : '';
      const price = Number(body.price);
      if (!name || !Number.isFinite(price) || price < 0) {
        return json({ success: false, error: 'يلزم تحديد اسم المنتج وسعر صالح' }, 400);
      }
      const description = typeof body.description === 'string' ? body.description.trim().slice(0, 2000) : '';
      const category = typeof body.category === 'string' && body.category.trim() ? body.category.trim().slice(0, 80) : 'عام';
      const productId = `prod_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

      await db
        .prepare(
          `INSERT INTO products (id, store_id, name, description, price, category, image_data, is_available)
           VALUES (?, ?, ?, ?, ?, ?, '', 1)`
        )
        .bind(productId, auth.storeId, name, description, price, category)
        .run();

      const payloadObj = {
        success: true,
        data: { id: productId, name, description, price, category, is_available: 1 },
      };
      const payloadStr = JSON.stringify(payloadObj);

      if (idemKey) {
        await db
          .prepare(
            `INSERT OR IGNORE INTO store_api_idempotency (store_id, idempotency_key, method, path, status_code, response_json)
             VALUES (?, ?, 'POST', 'v1/products', 201, ?)`
          )
          .bind(auth.storeId, idemKey, payloadStr)
          .run();
      }

      return json(payloadObj, 201);
    }

    // GET v1/orders (clean DTO without internal fields)
    if (path === 'v1/orders' && method === 'GET') {
      if (!auth.scopes.has('orders:read')) {
        return json({ success: false, error: 'المفتاح لا يملك صلاحية orders:read' }, 403);
      }
      const rows = (await db
        .prepare(
          `SELECT id, customer_name, total_price, status, created_at
           FROM orders
           WHERE store_id = ?
           ORDER BY created_at DESC
           LIMIT ? OFFSET ?`
        )
        .bind(auth.storeId, limit, offset)
        .all()) as { results?: any[] };

      return json({
        success: true,
        data: rows.results || [],
        pagination: { limit, offset, count: (rows.results || []).length },
      });
    }

    // GET v1/customers (aggregated store customers without raw sensitive fields)
    if (path === 'v1/customers' && method === 'GET') {
      if (!auth.scopes.has('customers:read')) {
        return json({ success: false, error: 'المفتاح لا يملك صلاحية customers:read' }, 403);
      }
      const rows = (await db
        .prepare(
          `SELECT customer_name, COUNT(*) as orders_count, SUM(total_price) as total_spent, MAX(created_at) as last_order_at
           FROM orders
           WHERE store_id = ?
           GROUP BY customer_phone
           ORDER BY last_order_at DESC
           LIMIT ? OFFSET ?`
        )
        .bind(auth.storeId, limit, offset)
        .all()) as { results?: any[] };

      return json({
        success: true,
        data: rows.results || [],
        pagination: { limit, offset, count: (rows.results || []).length },
      });
    }

    return json({ success: false, error: 'المسار غير موجود في v1 API' }, 404);
  }

  // =========================================================================
  // B. MERCHANT DEVELOPER PORTAL ROUTES: keys & webhooks management
  // =========================================================================
  const keysMatch = path.match(/^stores\/([^/]+)\/developer\/keys$/);
  if (keysMatch) {
    const storeId = decodeURIComponent(keysMatch[1]);
    if (!canManageStore(actor, storeId)) {
      return json({ success: false, error: 'غير مصرح لك بإدارة مفاتيح API لهذا المتجر' }, 403);
    }
    await ensureMerchantApiSchema(db);

    if (method === 'GET') {
      const rows = (await db
        .prepare(
          `SELECT id, name, key_prefix, scopes_json, rate_limit_per_min, last_used_at, revoked_at, created_at
           FROM store_api_keys
           WHERE store_id = ?
           ORDER BY created_at DESC
           LIMIT 50`
        )
        .bind(storeId)
        .all()) as { results?: any[] };

      return json({
        success: true,
        keys: (rows.results || []).map((r) => ({
          id: r.id,
          name: r.name,
          key_prefix: r.key_prefix,
          scopes: JSON.parse(r.scopes_json || '[]'),
          rate_limit_per_min: r.rate_limit_per_min,
          last_used_at: r.last_used_at,
          revoked_at: r.revoked_at,
          created_at: r.created_at,
        })),
      });
    }

    if (method === 'POST') {
      const body = (await request.json().catch(() => null)) as any;
      const name = typeof body?.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 80) : 'مفتاح متجر';
      const scopes = sanitizeScopes(body?.scopes);
      if (!scopes.length) {
        return json({ success: false, error: 'اختر صلاحية واحدة على الأقل (scope)' }, 400);
      }
      const rateLimitPerMin = Math.min(300, Math.max(1, Number(body?.rate_limit_per_min || 60)));
      const { rawKey, prefix } = generateRawApiKey();
      const keyHash = await sha256Hex(rawKey);
      const id = `key_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

      await db
        .prepare(
          `INSERT INTO store_api_keys (id, store_id, name, key_prefix, key_hash, scopes_json, rate_limit_per_min, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(id, storeId, name, prefix, keyHash, JSON.stringify(scopes), rateLimitPerMin, actor!.id)
        .run();

      // Raw key returned ONCE only!
      return json(
        {
          success: true,
          api_key: rawKey,
          key: { id, name, key_prefix: prefix, scopes, rate_limit_per_min: rateLimitPerMin },
        },
        201
      );
    }
  }

  // Rotate API key
  const rotateMatch = path.match(/^stores\/([^/]+)\/developer\/keys\/([^/]+)\/rotate$/);
  if (rotateMatch && method === 'POST') {
    const storeId = decodeURIComponent(rotateMatch[1]);
    const keyId = decodeURIComponent(rotateMatch[2]);
    if (!canManageStore(actor, storeId)) return json({ success: false, error: 'غير مصرح' }, 403);
    await ensureMerchantApiSchema(db);

    const existing = (await db
      .prepare('SELECT id, name, scopes_json, rate_limit_per_min FROM store_api_keys WHERE id = ? AND store_id = ? AND revoked_at IS NULL')
      .bind(keyId, storeId)
      .first()) as any;
    if (!existing) return json({ success: false, error: 'المفتاح غير موجود أو ملغى' }, 404);

    const { rawKey, prefix } = generateRawApiKey();
    const keyHash = await sha256Hex(rawKey);
    const newId = `key_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

    await db
      .prepare("UPDATE store_api_keys SET revoked_at = datetime('now') WHERE id = ? AND store_id = ?")
      .bind(keyId, storeId)
      .run();
    await db
      .prepare(
        `INSERT INTO store_api_keys (id, store_id, name, key_prefix, key_hash, scopes_json, rate_limit_per_min, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(newId, storeId, existing.name, prefix, keyHash, existing.scopes_json, existing.rate_limit_per_min, actor!.id)
      .run();

    return json({
      success: true,
      api_key: rawKey,
      rotated_from: keyId,
      key: { id: newId, name: existing.name, key_prefix: prefix, scopes: JSON.parse(existing.scopes_json || '[]') },
    });
  }

  // Revoke API key
  const revokeMatch = path.match(/^stores\/([^/]+)\/developer\/keys\/([^/]+)$/);
  if (revokeMatch && method === 'DELETE') {
    const storeId = decodeURIComponent(revokeMatch[1]);
    const keyId = decodeURIComponent(revokeMatch[2]);
    if (!canManageStore(actor, storeId)) return json({ success: false, error: 'غير مصرح' }, 403);
    await ensureMerchantApiSchema(db);

    await db
      .prepare("UPDATE store_api_keys SET revoked_at = datetime('now') WHERE id = ? AND store_id = ?")
      .bind(keyId, storeId)
      .run();
    return json({ success: true, revoked: true });
  }

  // Webhooks CRUD
  const webhooksMatch = path.match(/^stores\/([^/]+)\/developer\/webhooks$/);
  if (webhooksMatch) {
    const storeId = decodeURIComponent(webhooksMatch[1]);
    if (!canManageStore(actor, storeId)) return json({ success: false, error: 'غير مصرح' }, 403);
    await ensureMerchantApiSchema(db);

    if (method === 'GET') {
      const rows = (await db
        .prepare(
          `SELECT id, target_url, events_json, is_active, failure_count, last_status_code, last_error, created_at
           FROM store_webhook_subscriptions
           WHERE store_id = ?
           ORDER BY created_at DESC`
        )
        .bind(storeId)
        .all()) as { results?: any[] };

      return json({
        success: true,
        webhooks: (rows.results || []).map((w) => ({
          id: w.id,
          target_url: w.target_url,
          events: JSON.parse(w.events_json || '[]'),
          is_active: w.is_active,
          failure_count: w.failure_count,
          last_status_code: w.last_status_code,
          last_error: w.last_error,
          created_at: w.created_at,
        })),
      });
    }

    if (method === 'POST') {
      const body = (await request.json().catch(() => null)) as any;
      const urlCheck = validateWebhookUrl(body?.target_url);
      if (!urlCheck.valid || !urlCheck.url) {
        return json({ success: false, error: urlCheck.error || 'رابط Webhook غير مسموح' }, 400);
      }
      const events = sanitizeEvents(body?.events);
      if (!events.length) {
        return json({ success: false, error: 'اختر حدثًا واحدًا على الأقل للـ Webhook' }, 400);
      }

      const id = `wh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      const signingSecret = generateWebhookSecret();
      await db
        .prepare(
          `INSERT INTO store_webhook_subscriptions (id, store_id, target_url, events_json, signing_secret, is_active)
           VALUES (?, ?, ?, ?, ?, 1)`
        )
        .bind(id, storeId, urlCheck.url, JSON.stringify(events), signingSecret)
        .run();

      // Signing secret shown ONCE only!
      return json(
        {
          success: true,
          signing_secret: signingSecret,
          webhook: { id, target_url: urlCheck.url, events, is_active: 1 },
        },
        201
      );
    }
  }

  const webhookDelMatch = path.match(/^stores\/([^/]+)\/developer\/webhooks\/([^/]+)$/);
  if (webhookDelMatch && method === 'DELETE') {
    const storeId = decodeURIComponent(webhookDelMatch[1]);
    const webhookId = decodeURIComponent(webhookDelMatch[2]);
    if (!canManageStore(actor, storeId)) return json({ success: false, error: 'غير مصرح' }, 403);
    await ensureMerchantApiSchema(db);
    await db
      .prepare('DELETE FROM store_webhook_subscriptions WHERE id = ? AND store_id = ?')
      .bind(webhookId, storeId)
      .run();
    return json({ success: true, deleted: true });
  }

  return null;
}
