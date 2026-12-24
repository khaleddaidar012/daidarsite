// Tasks 267 & 268: D Ship Foundation & Operations Backend Engine
// Shipping zones & weight/COD quoting (NEVER converts out-of-coverage errors into free shipping!),
// idempotent shipment creation (recovers existing tracking number without duplicate waybill),
// lifecycle transitions (delivered/returned/cancelled) & COD settlement tracking.

import { json, type Env } from './store';
import { sanitizeSocialText } from './social';

type ShipDb = NonNullable<Env['DB']>;

export interface ShipActor {
  id: string;
  displayName: string;
  isAdmin: boolean;
}

export const SHIPPING_CARRIERS = [
  {
    code: 'merchant_fleet',
    labelAr: 'توصيل التاجر / المندوب الداخلي',
    labelEn: 'Merchant Own Fleet / Local Courier',
    liveNow: true,
    requirementAr: 'يعمل مباشرة الآن بناءً على مناطق وأسعار الشحن التي يحددها التاجر.',
    requirementEn: 'Works natively today using your custom shipping zones and rates.',
  },
  {
    code: 'bosta',
    labelAr: 'بوسطة (Bosta Egypt)',
    labelEn: 'Bosta Egypt',
    liveNow: false,
    requirementAr: 'يتطلب حساب تاجر مفعّل لدى Bosta ومفتاح API وسر Webhook للطباعة والتتبع الفوري.',
    requirementEn: 'Requires an active Bosta merchant account, API key, and webhook secret.',
    envOrScope: 'BOSTA_API_KEY · BOSTA_WEBHOOK_SECRET',
  },
  {
    code: 'aramex',
    labelAr: 'أرامكس (Aramex)',
    labelEn: 'Aramex',
    liveNow: false,
    requirementAr: 'يتطلب عقد شحن تجاري مع Aramex وبيانات الحساب الرسمي لتوليد البوالص.',
    requirementEn: 'Requires an Aramex commercial contract and account credentials.',
    envOrScope: 'ARAMEX_ACCOUNT_NUMBER · ARAMEX_USERNAME · ARAMEX_PASSWORD',
  },
  {
    code: 'mylerz',
    labelAr: 'مايلرز (Mylerz)',
    labelEn: 'Mylerz',
    liveNow: false,
    requirementAr: 'يتطلب حساب تاجر Mylerz ومفتاح API معتمد للربط الآلي وتحصيل COD.',
    requirementEn: 'Requires a Mylerz merchant account and API credentials for automated AWB & COD.',
    envOrScope: 'MYLERZ_API_KEY · MYLERZ_MERCHANT_ID',
  },
] as const;

const VALID_CARRIERS = new Set<string>(SHIPPING_CARRIERS.map((c) => c.code));
const VALID_STATUSES = new Set(['created', 'picked_up', 'in_transit', 'delivered', 'returned', 'cancelled']);
const ensuredDbs = new WeakSet<object>();

export async function ensureShippingSchema(db: ShipDb): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS shipping_zones (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        zone_code TEXT NOT NULL,
        zone_name TEXT NOT NULL,
        base_fee REAL NOT NULL,
        extra_kg_fee REAL NOT NULL DEFAULT 0,
        cod_fee REAL NOT NULL DEFAULT 0,
        estimated_days TEXT NOT NULL DEFAULT '1-3',
        currency TEXT NOT NULL DEFAULT 'EGP',
        active INTEGER NOT NULL DEFAULT 1,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        UNIQUE(owner_id, zone_code)
      )
    `)
    .run();
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS shipping_shipments (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        idempotency_key TEXT,
        order_ref TEXT NOT NULL,
        carrier_code TEXT NOT NULL DEFAULT 'merchant_fleet' CHECK (carrier_code IN ('merchant_fleet', 'bosta', 'aramex', 'mylerz')),
        tracking_number TEXT NOT NULL,
        recipient_name TEXT NOT NULL,
        recipient_phone TEXT NOT NULL DEFAULT '',
        zone_code TEXT NOT NULL,
        address TEXT NOT NULL DEFAULT '',
        weight_kg REAL NOT NULL DEFAULT 1,
        shipping_fee REAL NOT NULL,
        cod_amount REAL NOT NULL DEFAULT 0,
        cod_settled INTEGER NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'EGP',
        status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'picked_up', 'in_transit', 'delivered', 'returned', 'cancelled')),
        external_sync_status TEXT NOT NULL DEFAULT 'local_only' CHECK (external_sync_status IN ('local_only', 'pending_carrier_api')),
        timeline_json TEXT NOT NULL DEFAULT '[]',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `)
    .run();
  await db
    .prepare(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_shipping_shipments_idempotency
        ON shipping_shipments(owner_id, idempotency_key)
        WHERE idempotency_key IS NOT NULL
    `)
    .run();
  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function parseTimeline(raw: unknown): Array<{ status: string; note: string; at: number }> {
  if (typeof raw !== 'string') return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export async function handleShippingRequest(
  request: Request,
  env: Env,
  actor: ShipActor | null,
  options: { nowMs?: () => number } = {}
): Promise<Response> {
  const db = env.DB;
  if (!db) return json({ error: 'قاعدة البيانات غير متاحة حاليًا.' }, 503);
  await ensureShippingSchema(db);

  const url = new URL(request.url);
  const subPath = url.pathname.replace(/^\/api\/shipping\/?/, '').replace(/\/+$/, '');
  const method = request.method.toUpperCase();
  const now = options.nowMs ? options.nowMs() : Date.now();

  if (subPath === 'carriers' && method === 'GET') {
    return json({ success: true, carriers: SHIPPING_CARRIERS });
  }

  if (!actor) {
    return json({ error: 'يرجى تسجيل الدخول للوصول إلى إدارة الشحن D Ship.' }, 401);
  }

  // 1. Zones CRUD: /api/shipping/zones
  if (subPath === 'zones' && method === 'GET') {
    const res = await db
      .prepare(`SELECT * FROM shipping_zones WHERE owner_id = ? ORDER BY zone_name ASC`)
      .bind(actor.id)
      .all();
    return json({ success: true, zones: res.results || [] });
  }

  if (subPath === 'zones' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const zoneCode = sanitizeSocialText(body.zone_code, 32).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const zoneName = sanitizeSocialText(body.zone_name, 80);
    const baseFee = Number(body.base_fee);
    const extraKgFee = Number.isFinite(Number(body.extra_kg_fee)) ? Math.max(0, Number(body.extra_kg_fee)) : 0;
    const codFee = Number.isFinite(Number(body.cod_fee)) ? Math.max(0, Number(body.cod_fee)) : 0;
    const estimatedDays = sanitizeSocialText(body.estimated_days, 24) || '1-3';
    const currency = sanitizeSocialText(body.currency, 8).toUpperCase() || 'EGP';

    if (!zoneCode || !zoneName || !Number.isFinite(baseFee) || baseFee < 0) {
      return json({ error: 'أدخل كود واسم المنطقة وسعر الشحن الأساسي بشكل صحيح.' }, 400);
    }

    const id = `zn_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    await db
      .prepare(`
        INSERT INTO shipping_zones (
          id, owner_id, zone_code, zone_name, base_fee, extra_kg_fee, cod_fee, estimated_days, currency, active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
        ON CONFLICT(owner_id, zone_code) DO UPDATE SET
          zone_name = excluded.zone_name,
          base_fee = excluded.base_fee,
          extra_kg_fee = excluded.extra_kg_fee,
          cod_fee = excluded.cod_fee,
          estimated_days = excluded.estimated_days,
          currency = excluded.currency,
          active = 1,
          updated_at = excluded.updated_at
      `)
      .bind(id, actor.id, zoneCode, zoneName, round2(baseFee), round2(extraKgFee), round2(codFee), estimatedDays, currency, now, now)
      .run();

    const saved = await db
      .prepare(`SELECT * FROM shipping_zones WHERE owner_id = ? AND zone_code = ?`)
      .bind(actor.id, zoneCode)
      .first();
    return json({ success: true, zone: saved }, 201);
  }

  const delZone = subPath.match(/^zones\/([a-zA-Z0-9_-]+)$/);
  if (delZone && method === 'DELETE') {
    const existing = await db.prepare(`SELECT owner_id FROM shipping_zones WHERE id = ?`).bind(delZone[1]).first<any>();
    if (!existing) return json({ error: 'منطقة الشحن غير موجودة.' }, 404);
    if (existing.owner_id !== actor.id) return json({ error: 'غير مصرح.' }, 403);
    await db.prepare(`DELETE FROM shipping_zones WHERE id = ? AND owner_id = ?`).bind(delZone[1], actor.id).run();
    return json({ success: true, deleted_id: delZone[1] });
  }

  // 2. Shipping Rate Quote (STRICTLY NEVER falls back to free shipping on out-of-coverage!): POST /api/shipping/quote
  if (subPath === 'quote' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const zoneCode = sanitizeSocialText(body.zone_code, 32).toUpperCase();
    const weightKg = Number(body.weight_kg ?? 1);
    const isCod = Boolean(body.is_cod);

    if (!zoneCode || !Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 500) {
      return json({ error: 'بيانات المنطقة أو الوزن غير صالحة لحساب الشحن.', code: 'INVALID_QUOTE_INPUT' }, 400);
    }

    const zone = await db
      .prepare(`SELECT * FROM shipping_zones WHERE owner_id = ? AND zone_code = ? AND active = 1`)
      .bind(actor.id, zoneCode)
      .first<any>();

    if (!zone) {
      // CRITICAL Task 267 rule: NEVER convert out-of-coverage or pricing error into 0 / free shipping!
      return json(
        {
          error: `المنطقة (${zoneCode}) خارج نطاق التغطية حاليًا — لا يمكن إتمام تسعير الشحن تلقائيًا.`,
          code: 'OUT_OF_COVERAGE',
          free_shipping_fallback_blocked: true,
        },
        422
      );
    }

    const extraWeight = Math.max(0, Math.ceil(weightKg) - 1);
    const shippingFee = round2(Number(zone.base_fee) + extraWeight * Number(zone.extra_kg_fee) + (isCod ? Number(zone.cod_fee) : 0));

    return json({
      success: true,
      quote: {
        zone_code: zone.zone_code,
        zone_name: zone.zone_name,
        weight_kg: weightKg,
        is_cod: isCod,
        base_fee: Number(zone.base_fee),
        extra_weight_fee: round2(extraWeight * Number(zone.extra_kg_fee)),
        cod_fee: isCod ? Number(zone.cod_fee) : 0,
        total_shipping_fee: shippingFee,
        currency: zone.currency,
        estimated_days: zone.estimated_days,
      },
    });
  }

  // 3. Shipments List & Idempotent Creation: /api/shipping/shipments
  if ((subPath === '' || subPath === 'shipments') && method === 'GET') {
    const res = await db
      .prepare(`SELECT * FROM shipping_shipments WHERE owner_id = ? ORDER BY updated_at DESC LIMIT 100`)
      .bind(actor.id)
      .all<any>();
    const shipments = (res.results || []).map((s: any) => ({
      ...s,
      cod_settled: Boolean(s.cod_settled),
      timeline: parseTimeline(s.timeline_json),
    }));
    const pendingCod = round2(
      shipments
        .filter((s: any) => s.status === 'delivered' && !s.cod_settled)
        .reduce((acc: number, s: any) => acc + Number(s.cod_amount || 0), 0)
    );
    return json({
      success: true,
      shipments,
      summary: {
        total: shipments.length,
        in_transit: shipments.filter((s: any) => ['created', 'picked_up', 'in_transit'].includes(s.status)).length,
        delivered: shipments.filter((s: any) => s.status === 'delivered').length,
        returned: shipments.filter((s: any) => s.status === 'returned').length,
        pending_cod_settlement: pendingCod,
      },
    });
  }

  if ((subPath === '' || subPath === 'shipments') && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const idemKey =
      typeof body.idempotency_key === 'string' && body.idempotency_key.trim()
        ? body.idempotency_key.trim().slice(0, 80)
        : null;

    // Task 268 critical acceptance test: recover existing tracking number without issuing duplicate waybill!
    if (idemKey) {
      const existing = await db
        .prepare(`SELECT * FROM shipping_shipments WHERE owner_id = ? AND idempotency_key = ?`)
        .bind(actor.id, idemKey)
        .first<any>();
      if (existing) {
        return json({
          success: true,
          idempotent_replay: true,
          shipment: { ...existing, cod_settled: Boolean(existing.cod_settled), timeline: parseTimeline(existing.timeline_json) },
        });
      }
    }

    const orderRef = sanitizeSocialText(body.order_ref, 64);
    const recipientName = sanitizeSocialText(body.recipient_name, 100);
    const recipientPhone = sanitizeSocialText(body.recipient_phone, 32);
    const zoneCode = sanitizeSocialText(body.zone_code, 32).toUpperCase();
    const address = sanitizeSocialText(body.address, 240);
    const carrierCode = VALID_CARRIERS.has(String(body.carrier_code || ''))
      ? String(body.carrier_code)
      : 'merchant_fleet';
    const weightKg = Number.isFinite(Number(body.weight_kg)) && Number(body.weight_kg) > 0 ? Number(body.weight_kg) : 1;
    const codAmount = Number.isFinite(Number(body.cod_amount)) ? Math.max(0, Number(body.cod_amount)) : 0;

    if (!orderRef || !recipientName || !zoneCode) {
      return json({ error: 'أدخل رقم الطلب واسم المستلم ومنطقة الشحن.' }, 400);
    }

    const zone = await db
      .prepare(`SELECT * FROM shipping_zones WHERE owner_id = ? AND zone_code = ? AND active = 1`)
      .bind(actor.id, zoneCode)
      .first<any>();
    if (!zone) {
      return json(
        { error: `المنطقة (${zoneCode}) خارج نطاق التغطية — أضف المنطقة في جدول الأسعار أولًا.`, code: 'OUT_OF_COVERAGE' },
        422
      );
    }

    const extraWeight = Math.max(0, Math.ceil(weightKg) - 1);
    const shippingFee = round2(Number(zone.base_fee) + extraWeight * Number(zone.extra_kg_fee) + (codAmount > 0 ? Number(zone.cod_fee) : 0));
    const id = `shp_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    const trackingNumber = `DSH-${zoneCode.slice(0, 4)}-${crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
    const externalSyncStatus = carrierCode === 'merchant_fleet' ? 'local_only' : 'pending_carrier_api';
    const timeline = [
      {
        status: 'created',
        note:
          carrierCode === 'merchant_fleet'
            ? 'تم إنشاء الشحنة داخليًا وجاهزة للتسليم للمندوب.'
            : `تم إنشاء سجل الشحنة محليًا بانتظار ربط API شركة ${carrierCode}.`,
        at: now,
      },
    ];

    await db
      .prepare(`
        INSERT INTO shipping_shipments (
          id, owner_id, idempotency_key, order_ref, carrier_code, tracking_number,
          recipient_name, recipient_phone, zone_code, address, weight_kg, shipping_fee,
          cod_amount, cod_settled, currency, status, external_sync_status, timeline_json, created_at, updated_at
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,0,?,'created',?,?,?,?)
      `)
      .bind(
        id,
        actor.id,
        idemKey,
        orderRef,
        carrierCode,
        trackingNumber,
        recipientName,
        recipientPhone,
        zoneCode,
        address,
        weightKg,
        shippingFee,
        round2(codAmount),
        zone.currency,
        externalSyncStatus,
        JSON.stringify(timeline),
        now,
        now
      )
      .run();

    const saved = await db.prepare(`SELECT * FROM shipping_shipments WHERE id = ?`).bind(id).first<any>();
    return json(
      {
        success: true,
        shipment: { ...saved, cod_settled: Boolean(saved.cod_settled), timeline },
      },
      201
    );
  }

  // 4. Update Shipment Status / Return / Cancel / COD Settlement: PATCH /api/shipping/shipments/:id
  const shpMatch = subPath.match(/^shipments\/([a-zA-Z0-9_-]+)$/);
  if (shpMatch && method === 'PATCH') {
    const existing = await db.prepare(`SELECT * FROM shipping_shipments WHERE id = ?`).bind(shpMatch[1]).first<any>();
    if (!existing) return json({ error: 'الشحنة غير موجودة.' }, 404);
    if (existing.owner_id !== actor.id) return json({ error: 'غير مصرح لك بتعديل شحنة نشاط آخر.' }, 403);

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const nextStatus =
      body.status && VALID_STATUSES.has(String(body.status)) ? String(body.status) : existing.status;
    const nextCodSettled =
      body.cod_settled !== undefined ? Boolean(body.cod_settled) : Boolean(existing.cod_settled);
    const note = sanitizeSocialText(body.note, 200);

    const timeline = parseTimeline(existing.timeline_json);
    if (nextStatus !== existing.status || note) {
      timeline.push({ status: nextStatus, note: note || `تحديث الحالة إلى ${nextStatus}`, at: now });
    }

    await db
      .prepare(`
        UPDATE shipping_shipments
        SET status = ?, cod_settled = ?, timeline_json = ?, updated_at = ?
        WHERE id = ? AND owner_id = ?
      `)
      .bind(nextStatus, nextCodSettled ? 1 : 0, JSON.stringify(timeline), now, existing.id, actor.id)
      .run();

    const updated = await db.prepare(`SELECT * FROM shipping_shipments WHERE id = ?`).bind(existing.id).first<any>();
    return json({
      success: true,
      shipment: { ...updated, cod_settled: Boolean(updated.cod_settled), timeline },
    });
  }

  return json({ error: 'مسار غير معروف في D Ship.' }, 404);
}
