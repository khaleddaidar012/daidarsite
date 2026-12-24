// Task 297: D Analytics Backend Engine
// First-party merchant analytics isolated per store_id (NO Super Admin platform data).
// Strictly separates Orders vs Cancelled/Returned vs Collected Revenue (never labeled "Profit").

import type { Actor } from './auth';
import {
  ANALYTICS_TRAFFIC_SOURCES,
  D_ANALYTICS_METRIC_DICTIONARY,
  MERCHANT_ANALYTICS_EVENTS,
  normalizeAnalyticsSource,
  safeConversionRate,
  safePercentDelta,
  type AnalyticsTrafficSource,
  type MerchantAnalyticsEventType,
} from '../../shared/analytics-dictionary';
import {
  normalizeOrderStatus,
  parseOrderTimestamp,
  SALES_REPORT_TIMEZONE,
  toCairoDateKey,
} from './sales-reports';

type DB = { prepare(sql: string): any };

const ensuredDbs = new WeakSet<object>();

export async function ensureStoreAnalyticsSchema(db: DB): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_analytics_events (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        event_type TEXT NOT NULL CHECK (event_type IN ('store_visit', 'product_view', 'add_to_cart', 'checkout_started')),
        session_id TEXT NOT NULL DEFAULT '',
        product_id TEXT,
        source_channel TEXT NOT NULL DEFAULT 'direct',
        utm_source TEXT,
        utm_campaign TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
      )
    `)
    .run();
  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function addDaysToDateKey(dateKey: string, daysDelta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + daysDelta));
  return dt.toISOString().slice(0, 10);
}

function parseDateWindow(url: URL, nowMs = Date.now()) {
  const todayKey = toCairoDateKey(new Date(nowMs));
  const rangeParam = url.searchParams.get('range') || '';
  const fromRaw = url.searchParams.get('from') || '';
  const toRaw = url.searchParams.get('to') || '';

  let from: string;
  let to: string;
  if (/^\d{4}-\d{2}-\d{2}$/.test(fromRaw) && /^\d{4}-\d{2}-\d{2}$/.test(toRaw) && fromRaw <= toRaw) {
    from = fromRaw;
    to = toRaw;
  } else {
    const days = rangeParam === '7d' ? 7 : rangeParam === '90d' ? 90 : 30;
    to = todayKey;
    from = addDaysToDateKey(todayKey, -(days - 1));
  }

  // Calculate equal previous period immediately preceding `from`
  const fromUtc = Date.parse(`${from}T00:00:00Z`);
  const toUtc = Date.parse(`${to}T00:00:00Z`);
  const spanDays = Math.min(366, Math.max(1, Math.round((toUtc - fromUtc) / 86400000) + 1));
  const prevTo = addDaysToDateKey(from, -1);
  const prevFrom = addDaysToDateKey(from, -spanDays);

  return { from, to, prevFrom, prevTo, spanDays };
}

function extractOrderSource(order: Record<string, unknown>): AnalyticsTrafficSource {
  const rawUtm = typeof order.utm_source === 'string' ? order.utm_source : null;
  const rawNotes = typeof order.notes === 'string' ? order.notes : '';
  const utmMatch = rawNotes.match(/utm_source=([a-z0-9_-]+)/i);
  return normalizeAnalyticsSource(rawUtm || utmMatch?.[1] || null, null);
}

function parseOrderItems(itemsJson: unknown): Array<{ id: string; name: string; quantity: number; price: number }> {
  if (typeof itemsJson !== 'string' || !itemsJson.trim()) return [];
  try {
    const arr = JSON.parse(itemsJson);
    if (!Array.isArray(arr)) return [];
    return arr.map((it: any) => ({
      id: String(it?.product_id || it?.id || it?.name || 'item'),
      name: String(it?.name || it?.title || 'منتج'),
      quantity: Math.max(0, Number(it?.quantity) || 0),
      price: Math.max(0, Number(it?.price) || 0),
    }));
  } catch {
    return [];
  }
}

function aggregateWindow(
  orders: Array<Record<string, unknown>>,
  events: Array<Record<string, unknown>>,
  from: string,
  to: string,
  sourceFilter: string
) {
  let grossOrdersAmount = 0;
  let cancelledAmount = 0;
  let collectedRevenue = 0;
  let ordersCount = 0;
  let cancelledCount = 0;
  let deliveredCount = 0;

  const sourceBuckets = new Map<
    AnalyticsTrafficSource,
    { visits: number; orders: number; delivered_orders: number; collected_revenue: number }
  >();
  const ensureBucket = (src: AnalyticsTrafficSource) => {
    let b = sourceBuckets.get(src);
    if (!b) {
      b = { visits: 0, orders: 0, delivered_orders: 0, collected_revenue: 0 };
      sourceBuckets.set(src, b);
    }
    return b;
  };

  const productMap = new Map<
    string,
    { id: string; name: string; views: number; units_sold: number; collected_revenue: number }
  >();

  let visits = 0;
  let productViews = 0;
  let addToCarts = 0;
  let checkoutStarts = 0;
  const uniqueVisitSessions = new Set<string>();

  for (const ev of events) {
    const dt = parseOrderTimestamp(ev.created_at);
    if (!dt) continue;
    const key = toCairoDateKey(dt);
    if (key < from || key > to) continue;
    const src = normalizeAnalyticsSource(String(ev.source_channel || ev.utm_source || ''), null);
    if (sourceFilter && sourceFilter !== 'all' && src !== sourceFilter) continue;

    const type = String(ev.event_type || '');
    if (type === 'store_visit') {
      visits++;
      if (ev.session_id) uniqueVisitSessions.add(String(ev.session_id));
      ensureBucket(src).visits++;
    } else if (type === 'product_view') {
      productViews++;
      const pid = String(ev.product_id || '').trim();
      if (pid) {
        const cur = productMap.get(pid) || { id: pid, name: pid, views: 0, units_sold: 0, collected_revenue: 0 };
        cur.views++;
        productMap.set(pid, cur);
      }
    } else if (type === 'add_to_cart') {
      addToCarts++;
    } else if (type === 'checkout_started') {
      checkoutStarts++;
    }
  }

  for (const ord of orders) {
    if (Number(ord.is_test || 0) === 1) continue;
    const dt = parseOrderTimestamp(ord.created_at);
    if (!dt) continue;
    const key = toCairoDateKey(dt);
    if (key < from || key > to) continue;

    const src = extractOrderSource(ord);
    if (sourceFilter && sourceFilter !== 'all' && src !== sourceFilter) continue;

    const status = normalizeOrderStatus(ord.status);
    const total = Math.max(0, Number(ord.total_price) || 0);

    if (status === 'cancelled') {
      cancelledCount++;
      cancelledAmount += total;
      continue;
    }

    ordersCount++;
    grossOrdersAmount += total;
    const b = ensureBucket(src);
    b.orders++;

    if (status === 'delivered') {
      deliveredCount++;
      collectedRevenue += total;
      b.delivered_orders++;
      b.collected_revenue = round2(b.collected_revenue + total);

      for (const item of parseOrderItems(ord.items_json)) {
        const cur = productMap.get(item.id) || {
          id: item.id,
          name: item.name,
          views: 0,
          units_sold: 0,
          collected_revenue: 0,
        };
        cur.name = item.name || cur.name;
        cur.units_sold += item.quantity;
        cur.collected_revenue = round2(cur.collected_revenue + item.quantity * item.price);
        productMap.set(item.id, cur);
      }
    }
  }

  const effectiveVisits = Math.max(visits, uniqueVisitSessions.size);
  const aov = ordersCount > 0 ? round2(grossOrdersAmount / ordersCount) : 0;

  return {
    visits: effectiveVisits,
    product_views: productViews,
    add_to_carts: addToCarts,
    checkout_starts: checkoutStarts,
    orders_count: ordersCount,
    delivered_count: deliveredCount,
    cancelled_count: cancelledCount,
    gross_orders_amount: round2(grossOrdersAmount),
    cancelled_or_returned_amount: round2(cancelledAmount),
    net_collected_revenue: round2(collectedRevenue),
    average_order_value: aov,
    conversion_rate: safeConversionRate(ordersCount, effectiveVisits),
    sources: Array.from(sourceBuckets.entries())
      .map(([source, data]) => ({
        source,
        visits: data.visits,
        orders: data.orders,
        delivered_orders: data.delivered_orders,
        collected_revenue: round2(data.collected_revenue),
        conversion_rate: safeConversionRate(data.orders, data.visits),
      }))
      .sort((a, b) => b.collected_revenue - a.collected_revenue || b.visits - a.visits),
    top_products: Array.from(productMap.values())
      .sort((a, b) => b.collected_revenue - a.collected_revenue || b.views - a.views)
      .slice(0, 10),
  };
}

export async function dAnalyticsRoutes(
  request: Request,
  db: DB,
  actor: Actor | null,
  path: string,
  headers: Record<string, string>
): Promise<Response | null> {
  const method = request.method;
  const jsonRes = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...headers, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });

  // 1. Public Storefront First-Party Event Collector: POST /api/analytics/event
  if (path === 'analytics/event' && method === 'POST') {
    await ensureStoreAnalyticsSchema(db);
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonRes({ error: 'Invalid JSON payload' }, 400);
    }

    const storeId = typeof body.store_id === 'string' ? body.store_id.trim() : '';
    const eventType = typeof body.event_type === 'string' ? body.event_type.trim() : '';
    if (
      !storeId ||
      !(MERCHANT_ANALYTICS_EVENTS as readonly string[]).includes(eventType)
    ) {
      return jsonRes({ error: 'Invalid store_id or event_type' }, 422);
    }

    const storeExists = await db.prepare('SELECT id FROM stores WHERE id = ?').bind(storeId).first();
    if (!storeExists) return jsonRes({ error: 'Store not found' }, 404);

    const sessionId = typeof body.session_id === 'string' ? body.session_id.trim().slice(0, 80) : '';
    const productId = typeof body.product_id === 'string' ? body.product_id.trim().slice(0, 80) : null;
    const utmSource = typeof body.utm_source === 'string' ? body.utm_source.trim().slice(0, 64) : null;
    const utmCampaign = typeof body.utm_campaign === 'string' ? body.utm_campaign.trim().slice(0, 80) : null;
    const referrer = typeof body.referrer === 'string' ? body.referrer.trim().slice(0, 120) : null;
    const sourceChannel = normalizeAnalyticsSource(utmSource, referrer);

    const id = `ev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    await db
      .prepare(
        `INSERT INTO store_analytics_events(id, store_id, event_type, session_id, product_id, source_channel, utm_source, utm_campaign)
         VALUES(?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        storeId,
        eventType as MerchantAnalyticsEventType,
        sessionId,
        productId,
        sourceChannel,
        utmSource,
        utmCampaign
      )
      .run();

    return jsonRes({ ok: true, id, source_channel: sourceChannel }, 201);
  }

  // 2. Merchant Store D Analytics Workspace: GET /api/stores/:id/analytics
  const match = path.match(/^stores\/([^/]+)\/analytics$/);
  if (!match || method !== 'GET') return null;

  const storeId = decodeURIComponent(match[1]);
  if (!actor) return jsonRes({ error: 'تسجيل الدخول مطلوب.' }, 401);

  // Strict Cross-Tenant Isolation: merchant / store_staff can ONLY read their own store!
  const isSuperAdmin = actor.role === 'super_admin';
  if (!isSuperAdmin && actor.store_id !== storeId) {
    return jsonRes({ error: 'غير مصرح لك بالوصول إلى تحليلات متجر آخر.' }, 403);
  }

  await ensureStoreAnalyticsSchema(db);
  const storeRow = (await db
    .prepare('SELECT id, name, currency FROM stores WHERE id = ?')
    .bind(storeId)
    .first()) as { id: string; name: string; currency?: string } | null;

  if (!storeRow) return jsonRes({ error: 'المتجر غير موجود.' }, 404);

  const url = new URL(request.url);
  const rawSource = (url.searchParams.get('source') || 'all').toLowerCase();
  const sourceFilter =
    rawSource === 'all' || (ANALYTICS_TRAFFIC_SOURCES as readonly string[]).includes(rawSource)
      ? rawSource
      : 'all';

  const window = parseDateWindow(url);

  const [ordersRes, eventsRes] = (await Promise.all([
    db.prepare('SELECT * FROM orders WHERE store_id = ?').bind(storeId).all(),
    db.prepare('SELECT * FROM store_analytics_events WHERE store_id = ?').bind(storeId).all(),
  ])) as [{ results?: Array<Record<string, unknown>> }, { results?: Array<Record<string, unknown>> }];

  const allOrders = ordersRes?.results || [];
  const allEvents = eventsRes?.results || [];

  const current = aggregateWindow(allOrders, allEvents, window.from, window.to, sourceFilter);
  const previous = aggregateWindow(allOrders, allEvents, window.prevFrom, window.prevTo, sourceFilter);

  return jsonRes({
    store_id: storeRow.id,
    store_name: storeRow.name,
    currency: storeRow.currency || 'EGP',
    timezone: SALES_REPORT_TIMEZONE,
    period: {
      from: window.from,
      to: window.to,
      previous_from: window.prevFrom,
      previous_to: window.prevTo,
      span_days: window.spanDays,
      source_filter: sourceFilter,
    },
    accounting_disclaimer: {
      is_net_profit: false,
      ar: 'الأرقام تعبّر عن قيمة الطلبات وصافي التحصيل الفعلي بعد الملغي والمرتجع، ولا تمثل صافي ربح بعد تكلفة البضاعة والمصروفات.',
      en: 'Figures represent Gross Orders and Net Collected Revenue after cancellations/returns — NOT net profit after COGS or expenses.',
    },
    metrics: {
      gross_orders_amount: current.gross_orders_amount,
      cancelled_or_returned_amount: current.cancelled_or_returned_amount,
      net_collected_revenue: current.net_collected_revenue,
      orders_count: current.orders_count,
      delivered_count: current.delivered_count,
      cancelled_count: current.cancelled_count,
      average_order_value: current.average_order_value,
      visits: current.visits,
      conversion_rate: current.conversion_rate,
      ad_spend_amount: null, // Populated only when D Ads (Task 291) is linked
    },
    comparison: {
      gross_orders_delta_pct: safePercentDelta(current.gross_orders_amount, previous.gross_orders_amount),
      collected_revenue_delta_pct: safePercentDelta(current.net_collected_revenue, previous.net_collected_revenue),
      orders_delta_pct: safePercentDelta(current.orders_count, previous.orders_count),
      visits_delta_pct: safePercentDelta(current.visits, previous.visits),
      previous_gross_orders_amount: previous.gross_orders_amount,
      previous_net_collected_revenue: previous.net_collected_revenue,
      previous_orders_count: previous.orders_count,
      previous_visits: previous.visits,
    },
    funnel: [
      { stage: 'store_visit', label_ar: 'زيارات المتجر', label_en: 'Store Visits', count: current.visits },
      { stage: 'product_view', label_ar: 'مشاهدات المنتجات', label_en: 'Product Views', count: current.product_views },
      { stage: 'add_to_cart', label_ar: 'إضافة للسلة', label_en: 'Add to Cart', count: current.add_to_carts },
      { stage: 'checkout_started', label_ar: 'بدء إتمام الطلب', label_en: 'Checkout Started', count: current.checkout_starts },
      { stage: 'orders_placed', label_ar: 'الطلبات المسجّلة', label_en: 'Orders Placed', count: current.orders_count },
      { stage: 'orders_delivered', label_ar: 'الطلبات المحصّلة (مسلّمة)', label_en: 'Delivered / Collected', count: current.delivered_count },
    ],
    sources: current.sources,
    top_products: current.top_products,
    dictionary: D_ANALYTICS_METRIC_DICTIONARY,
  });
}
