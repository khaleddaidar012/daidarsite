// Task 307 (+ 142): Store Pixel Settings & Conversion Events Backend Engine
// Strictly enforces store_id isolation, official ID formats, cookie consent,
// cancelled-order exclusion, duplicate event_id deduplication, and zero PII leakage.

import type { Actor } from './auth';
import {
  PIXEL_STANDARD_EVENTS,
  createPixelEventId,
  sanitizePixelEventMetadata,
  validatePixelIdField,
  type PixelEventName,
} from '../../shared/pixel-events';

type DB = { prepare(sql: string): any };
const ensuredDbs = new WeakSet<object>();

export async function ensureStorePixelsSchema(db: DB): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_pixel_configs (
        store_id TEXT PRIMARY KEY,
        meta_pixel_id TEXT NOT NULL DEFAULT '',
        tiktok_pixel_id TEXT NOT NULL DEFAULT '',
        ga4_measurement_id TEXT NOT NULL DEFAULT '',
        gtm_container_id TEXT NOT NULL DEFAULT '',
        google_ads_id TEXT NOT NULL DEFAULT '',
        snap_pixel_id TEXT NOT NULL DEFAULT '',
        capi_configured INTEGER NOT NULL DEFAULT 0,
        require_consent INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_pixel_events_log (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        event_id TEXT NOT NULL,
        event_name TEXT NOT NULL CHECK (event_name IN ('PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'Purchase')),
        source_channel TEXT NOT NULL DEFAULT 'browser' CHECK (source_channel IN ('browser', 'server')),
        value REAL NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'EGP',
        order_id TEXT,
        order_status TEXT,
        consent_granted INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'recorded' CHECK (status IN ('recorded', 'blocked_consent', 'ignored_cancelled')),
        sanitized_meta_json TEXT NOT NULL DEFAULT '{}',
        pii_stripped_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(store_id, event_id, source_channel)
      )
    `)
    .run();
  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

function canManageStore(actor: Actor | null, storeId: string): boolean {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  return Boolean(actor.store_id && actor.store_id === storeId);
}

function normalizeCurrency(raw: unknown): string {
  const s = String(raw || 'EGP').trim().toUpperCase();
  if (s === 'ج.م' || s === 'جنيه') return 'EGP';
  if (s === 'ر.س') return 'SAR';
  if (s === 'د.أ') return 'JOD';
  if (s === 'د.إ') return 'AED';
  return /^[A-Z]{3}$/.test(s) ? s : 'EGP';
}

export async function storePixelsRoutes(
  request: Request,
  db: DB,
  actor: Actor | null,
  path: string,
  headers: Record<string, string>
): Promise<Response | null> {
  const method = request.method.toUpperCase();
  const jsonRes = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...headers, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });

  // 1. Public Storefront Pixel Config (IDs ONLY, never secrets): GET /api/stores/:id/pixels/public
  const pubMatch = path.match(/^stores\/([^/]+)\/pixels\/public$/);
  if (pubMatch && method === 'GET') {
    await ensureStorePixelsSchema(db);
    const storeId = decodeURIComponent(pubMatch[1]);
    const row = await db
      .prepare(`SELECT * FROM store_pixel_configs WHERE store_id = ?`)
      .bind(storeId)
      .first();
    return jsonRes({
      success: true,
      config: {
        store_id: storeId,
        meta_pixel_id: row?.meta_pixel_id || '',
        tiktok_pixel_id: row?.tiktok_pixel_id || '',
        ga4_measurement_id: row?.ga4_measurement_id || '',
        gtm_container_id: row?.gtm_container_id || '',
        google_ads_id: row?.google_ads_id || '',
        snap_pixel_id: row?.snap_pixel_id || '',
        require_consent: row ? Boolean(row.require_consent) : true,
      },
    });
  }

  // 2. Conversion Event Collector (with Consent, Cancelled Order, Dedupe & PII Stripping): POST /api/pixels/event
  if (path === 'pixels/event' && method === 'POST') {
    await ensureStorePixelsSchema(db);
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonRes({ error: 'بيانات غير صالحة.' }, 400);
    }

    const storeId = typeof body.store_id === 'string' ? body.store_id.trim() : '';
    const eventName = typeof body.event_name === 'string' ? body.event_name.trim() : '';
    if (!storeId || !(PIXEL_STANDARD_EVENTS as readonly string[]).includes(eventName)) {
      return jsonRes({ error: 'معرّف المتجر أو اسم الحدث غير صحيح.' }, 400);
    }

    const storeRow = await db.prepare(`SELECT id, currency FROM stores WHERE id = ?`).bind(storeId).first();
    if (!storeRow) return jsonRes({ error: 'المتجر غير موجود.' }, 404);

    const cfg = await db.prepare(`SELECT * FROM store_pixel_configs WHERE store_id = ?`).bind(storeId).first();
    const requireConsent = cfg ? Boolean(cfg.require_consent) : true;
    const consentGranted = body.consent_granted === true;

    const sourceChannel = body.source_channel === 'server' ? 'server' : 'browser';
    const orderId = typeof body.order_id === 'string' && body.order_id.trim() ? body.order_id.trim().slice(0, 80) : null;
    const orderStatus = typeof body.order_status === 'string' ? body.order_status.trim().toLowerCase() : null;
    const eventId =
      typeof body.event_id === 'string' && body.event_id.trim()
        ? body.event_id.trim().slice(0, 80)
        : createPixelEventId(eventName as PixelEventName, orderId || undefined);

    const value = Number.isFinite(Number(body.value)) ? Math.max(0, Number(body.value)) : 0;
    const currency = normalizeCurrency(body.currency || storeRow.currency);
    const { sanitized, strippedPiiKeys } = sanitizePixelEventMetadata(
      (body.metadata as Record<string, unknown>) || {}
    );

    // Gate A: Consent Denied -> NEVER dispatch external tracking!
    if (requireConsent && !consentGranted) {
      return jsonRes({
        success: true,
        dispatched: false,
        status: 'blocked_consent',
        event_id: eventId,
        pii_stripped_count: strippedPiiKeys.length,
      });
    }

    // Gate B: Purchase on cancelled / returned order -> NEVER count as conversion!
    if (eventName === 'Purchase' && (orderStatus === 'cancelled' || orderStatus === 'returned' || orderStatus === 'ملغي')) {
      return jsonRes({
        success: true,
        dispatched: false,
        status: 'ignored_cancelled',
        event_id: eventId,
      });
    }

    // Gate C: Atomic Deduplication on (store_id, event_id, source_channel)
    const dup = await db
      .prepare(`SELECT id FROM store_pixel_events_log WHERE store_id = ? AND event_id = ? AND source_channel = ?`)
      .bind(storeId, eventId, sourceChannel)
      .first();
    if (dup) {
      return jsonRes({
        success: true,
        dispatched: false,
        deduplicated: true,
        event_id: eventId,
      });
    }

    await db
      .prepare(`
        INSERT INTO store_pixel_events_log (
          id, store_id, event_id, event_name, source_channel, value, currency,
          order_id, order_status, consent_granted, status, sanitized_meta_json, pii_stripped_count
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'recorded', ?, ?)
      `)
      .bind(
        `px_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`,
        storeId,
        eventId,
        eventName,
        sourceChannel,
        value,
        currency,
        orderId,
        orderStatus,
        consentGranted ? 1 : 0,
        JSON.stringify(sanitized),
        strippedPiiKeys.length
      )
      .run();

    return jsonRes(
      {
        success: true,
        dispatched: true,
        deduplicated: false,
        event_id: eventId,
        currency,
        value,
        sanitized_metadata: sanitized,
        pii_stripped_count: strippedPiiKeys.length,
      },
      201
    );
  }

  // 3. Authenticated Merchant Pixel Settings & Debug Log: /api/stores/:id/pixels(/debug)?
  const mgmtMatch = path.match(/^stores\/([^/]+)\/pixels(?:\/(debug))?$/);
  if (mgmtMatch) {
    await ensureStorePixelsSchema(db);
    const storeId = decodeURIComponent(mgmtMatch[1]);
    const sub = mgmtMatch[2] || '';
    if (!canManageStore(actor, storeId)) {
      return jsonRes({ error: 'غير مصرح لك بإدارة إعدادات التتبع لهذا المتجر.' }, 403);
    }

    if (sub === 'debug' && method === 'GET') {
      const logs = await db
        .prepare(`SELECT * FROM store_pixel_events_log WHERE store_id = ? ORDER BY created_at DESC LIMIT 40`)
        .bind(storeId)
        .all();
      return jsonRes({ success: true, events: logs.results || [] });
    }

    if (!sub && method === 'GET') {
      const row = await db.prepare(`SELECT * FROM store_pixel_configs WHERE store_id = ?`).bind(storeId).first();
      return jsonRes({
        success: true,
        config: {
          store_id: storeId,
          meta_pixel_id: row?.meta_pixel_id || '',
          tiktok_pixel_id: row?.tiktok_pixel_id || '',
          ga4_measurement_id: row?.ga4_measurement_id || '',
          gtm_container_id: row?.gtm_container_id || '',
          google_ads_id: row?.google_ads_id || '',
          snap_pixel_id: row?.snap_pixel_id || '',
          capi_configured: Boolean(row?.capi_configured),
          require_consent: row ? Boolean(row.require_consent) : true,
          updated_at: row?.updated_at || null,
        },
      });
    }

    if (!sub && method === 'PUT') {
      let body: Record<string, unknown>;
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return jsonRes({ error: 'بيانات غير صالحة.' }, 400);
      }

      const fields = [
        'meta_pixel_id',
        'tiktok_pixel_id',
        'ga4_measurement_id',
        'gtm_container_id',
        'google_ads_id',
        'snap_pixel_id',
      ] as const;

      const validated: Record<string, string> = {};
      for (const f of fields) {
        const res = validatePixelIdField(f, body[f]);
        if (!res.valid) {
          return jsonRes({ error: res.errorAr, field: f, code: 'INVALID_PIXEL_ID' }, 400);
        }
        validated[f] = res.value;
      }

      const requireConsent = body.require_consent !== false;

      await db
        .prepare(`
          INSERT INTO store_pixel_configs (
            store_id, meta_pixel_id, tiktok_pixel_id, ga4_measurement_id,
            gtm_container_id, google_ads_id, snap_pixel_id, require_consent, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(store_id) DO UPDATE SET
            meta_pixel_id = excluded.meta_pixel_id,
            tiktok_pixel_id = excluded.tiktok_pixel_id,
            ga4_measurement_id = excluded.ga4_measurement_id,
            gtm_container_id = excluded.gtm_container_id,
            google_ads_id = excluded.google_ads_id,
            snap_pixel_id = excluded.snap_pixel_id,
            require_consent = excluded.require_consent,
            updated_at = datetime('now')
        `)
        .bind(
          storeId,
          validated.meta_pixel_id,
          validated.tiktok_pixel_id,
          validated.ga4_measurement_id,
          validated.gtm_container_id,
          validated.google_ads_id,
          validated.snap_pixel_id,
          requireConsent ? 1 : 0
        )
        .run();

      return jsonRes({
        success: true,
        config: {
          store_id: storeId,
          ...validated,
          capi_configured: false,
          require_consent: requireConsent,
        },
      });
    }
  }

  return null;
}
