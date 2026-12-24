import type { Actor } from './auth';
import { getStorePlan, STORE_PLANS } from './subscription-plans';
import { hasActivePaidSubscription, parseSubscriptionNotes } from './store-status';

type DB = { prepare(sql: string): any; batch(statements: any[]): Promise<unknown> };

export const SALES_REPORT_TIMEZONE = 'Africa/Cairo';
export const ORDER_STATUS_LIST = [
  'new',
  'contacted',
  'preparing',
  'shipped',
  'delivered',
  'cancelled',
] as const;

export type NormalizedOrderStatus = (typeof ORDER_STATUS_LIST)[number];

const ensuredDbs = new WeakSet<object>();

export async function ensureOrderExportSchema(db: DB): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_order_export_logs (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        filters_json TEXT NOT NULL DEFAULT '{}',
        row_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
      )
    `)
    .run();
  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

/**
 * Parses SQLite datetime ('YYYY-MM-DD HH:MM:SS' in UTC) or ISO string into a UTC Date.
 */
export function parseOrderTimestamp(raw: unknown): Date | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const trimmed = raw.trim();
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(trimmed)
    ? trimmed.replace(' ', 'T') + 'Z'
    : /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
      ? `${trimmed}T00:00:00Z`
      : trimmed;
  const d = new Date(iso);
  return Number.isFinite(d.getTime()) ? d : null;
}

/**
 * Formats a Date into 'YYYY-MM-DD' in Africa/Cairo timezone.
 */
export function toCairoDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SALES_REPORT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function toCairoDateTimeString(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SALES_REPORT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')}`;
}

export function normalizeOrderStatus(raw: unknown): NormalizedOrderStatus {
  if (raw === 'completed_via_whatsapp') return 'new';
  if (typeof raw === 'string' && (ORDER_STATUS_LIST as readonly string[]).includes(raw)) {
    return raw as NormalizedOrderStatus;
  }
  return 'new';
}

function normalizeSearchQuery(value: string): string {
  return value
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .trim();
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * RFC-4180 CSV cell escaping with strict Spreadsheet Formula Injection neutralization.
 * Prefixes cells starting with =, +, -, @, TAB, or CR (even after leading spaces) with a single apostrophe (').
 */
export function serializeCsvCell(raw: unknown): string {
  let str = raw === null || raw === undefined ? '' : String(raw);
  // Neutralize formula triggers at start of cell or after leading whitespace
  if (/^[=+\-@\t\r]/.test(str) || /^\s+[=+\-@]/.test(str)) {
    str = "'" + str;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface GoldReportsEntitlement {
  sales_reports_allowed: boolean;
  order_export_allowed: boolean;
  plan_id: string;
}

export async function getGoldReportsEntitlement(
  db: DB,
  storeId: string,
  nowMs = Date.now()
): Promise<GoldReportsEntitlement> {
  const [storeRow, ownerRow, subRow] = (await Promise.all([
    db.prepare('SELECT is_active FROM stores WHERE id = ?').bind(storeId).first(),
    db.prepare("SELECT is_active FROM users WHERE store_id = ? AND role = 'merchant' ORDER BY created_at LIMIT 1").bind(storeId).first(),
    db.prepare('SELECT status, start_date, end_date, price, notes FROM subscriptions WHERE store_id = ? ORDER BY created_at DESC LIMIT 1').bind(storeId).first(),
  ])) as [any, any, any];

  const paidActive = hasActivePaidSubscription(
    ownerRow?.is_active ?? 1,
    storeRow?.is_active ?? 0,
    subRow,
    nowMs
  );
  if (!paidActive) {
    return {
      sales_reports_allowed: false,
      order_export_allowed: false,
      plan_id: subRow?.status === 'trial' ? 'trial' : 'free',
    };
  }

  const notes = parseSubscriptionNotes(subRow?.notes);
  const rawPlanId =
    notes.plan_id ??
    (Array.isArray(notes.features)
      ? notes.features
          .find((f: unknown): f is string => typeof f === 'string' && f.startsWith('store_plan:'))
          ?.slice('store_plan:'.length)
      : undefined);

  const plan = getStorePlan(rawPlanId) ?? STORE_PLANS.basic;
  return {
    sales_reports_allowed: plan.salesReports === true,
    order_export_allowed: plan.orderExport === true,
    plan_id: plan.id,
  };
}

function canAccessStoreReports(actor: Actor | null | undefined, storeId: string): boolean {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  return actor.role === 'merchant' && actor.store_id === storeId;
}

function parseDateRangeParams(url: URL, nowMs = Date.now()): { ok: true; from: string; to: string } | { ok: false; error: string } {
  const todayCairo = toCairoDateKey(new Date(nowMs));
  const defaultFrom = toCairoDateKey(new Date(nowMs - 29 * 86400000));
  const from = (url.searchParams.get('from') || defaultFrom).trim();
  const to = (url.searchParams.get('to') || todayCairo).trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
    return { ok: false, error: 'صيغة التاريخ غير صحيحة (استخدم YYYY-MM-DD).' };
  }
  const fromMs = Date.parse(`${from}T00:00:00Z`);
  const toMs = Date.parse(`${to}T00:00:00Z`);
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs) || fromMs > toMs) {
    return { ok: false, error: 'نطاق التاريخ غير صالح (تاريخ البداية يجب أن يسبق تاريخ النهاية).' };
  }
  if ((toMs - fromMs) / 86400000 > 366) {
    return { ok: false, error: 'الحد الأقصى لنطاق التقرير هو 366 يومًا.' };
  }
  return { ok: true, from, to };
}

function parseOrderItemsSnapshot(itemsJson: unknown): Array<{ id: string; name: string; quantity: number; price: number }> {
  if (typeof itemsJson !== 'string' || !itemsJson.trim()) return [];
  try {
    const arr = JSON.parse(itemsJson);
    if (!Array.isArray(arr)) return [];
    return arr.map((item: any) => {
      const prod = item?.product && typeof item.product === 'object' ? item.product : item;
      const qty = Math.max(0, Number(item?.quantity ?? 1) || 0);
      const price = Math.max(0, Number(prod?.price ?? item?.price ?? 0) || 0);
      return {
        id: String(prod?.id ?? item?.product_id ?? ''),
        name: String(prod?.name ?? item?.name ?? 'منتج'),
        quantity: qty,
        price,
      };
    });
  } catch {
    return [];
  }
}

function filterOrders(
  rows: any[],
  from: string,
  to: string,
  statusFilter: string,
  searchQuery: string
) {
  const q = normalizeSearchQuery(searchQuery);
  const phoneQ = q.replace(/[\s()+-]/g, '');

  return rows
    .map((row) => {
      const ts = parseOrderTimestamp(row.created_at);
      const cairoDate = ts ? toCairoDateKey(ts) : '';
      const cairoDateTime = ts ? toCairoDateTimeString(ts) : String(row.created_at || '');
      const status = normalizeOrderStatus(row.status);
      return { ...row, _cairoDate: cairoDate, _cairoDateTime: cairoDateTime, _status: status };
    })
    .filter((row) => {
      if (row._cairoDate < from || row._cairoDate > to) return false;
      if (statusFilter && row._status !== statusFilter) return false;
      if (q) {
        const hayName = normalizeSearchQuery(String(row.customer_name || ''));
        const hayId = normalizeSearchQuery(String(row.id || ''));
        const hayPhone = String(row.customer_phone || '').replace(/[\s()+-]/g, '');
        const matches =
          hayName.includes(q) ||
          hayId.includes(q) ||
          (phoneQ.length > 0 && hayPhone.includes(phoneQ));
        if (!matches) return false;
      }
      return true;
    });
}

export async function salesReportAndExportRoutes(
  request: Request,
  db: DB,
  actor: Actor | null | undefined,
  path: string,
  headers: Record<string, string>
): Promise<Response | null> {
  if (request.method !== 'GET') return null;

  const salesMatch = path.match(/^stores\/([^/]+)\/reports\/sales$/);
  const exportMatch = path.match(/^stores\/([^/]+)\/orders\/export\.csv$/);
  if (!salesMatch && !exportMatch) return null;

  const storeId = decodeURIComponent((salesMatch || exportMatch)![1]);
  const url = new URL(request.url);

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...headers, 'Cache-Control': 'no-store' },
    });

  if (!actor) return json({ success: false, error: 'يرجى تسجيل الدخول' }, 401);
  if (!canAccessStoreReports(actor, storeId)) {
    return json({ success: false, error: 'غير مصرح لك بالوصول إلى تقارير أو تصدير طلبات هذا المتجر' }, 403);
  }

  // Server-authoritative Gold plan enforcement (Basic, Silver, Trial, Free, Expired => 403!)
  const entitlement = await getGoldReportsEntitlement(db, storeId);
  if (salesMatch && !entitlement.sales_reports_allowed) {
    return json(
      {
        success: false,
        code: 'GOLD_PLAN_REQUIRED',
        plan_id: entitlement.plan_id,
        error: 'تقارير مبيعات المتجر متاحة حصريًا للباقة الذهبية (Gold).',
      },
      403
    );
  }
  if (exportMatch && !entitlement.order_export_allowed) {
    return json(
      {
        success: false,
        code: 'GOLD_PLAN_REQUIRED',
        plan_id: entitlement.plan_id,
        error: 'تصدير طلبات المتجر إلى CSV متاح حصريًا للباقة الذهبية (Gold).',
      },
      403
    );
  }

  const range = parseDateRangeParams(url);
  if (!range.ok) return json({ success: false, error: range.error }, 400);

  const rawStatus = (url.searchParams.get('status') || '').trim();
  if (rawStatus && !(ORDER_STATUS_LIST as readonly string[]).includes(rawStatus)) {
    return json({ success: false, error: 'حالة الطلب غير صالحة في التصفية.' }, 400);
  }
  const searchQuery = (url.searchParams.get('q') || '').trim();

  const [storeRow, ordersRes] = (await Promise.all([
    db.prepare('SELECT id, name, currency FROM stores WHERE id = ?').bind(storeId).first(),
    db.prepare('SELECT * FROM orders WHERE store_id = ? ORDER BY created_at DESC').bind(storeId).all(),
  ])) as [any, { results?: any[] }];

  if (!storeRow) return json({ success: false, error: 'المتجر غير موجود' }, 404);

  const filtered = filterOrders(ordersRes.results || [], range.from, range.to, rawStatus, searchQuery);

  // =========================================================================
  // 1. TASK 165 — STORE SALES REPORTS (JSON)
  // =========================================================================
  if (salesMatch) {
    let totalOrders = 0;
    let nonCancelledOrders = 0;
    let cancelledOrders = 0;
    let deliveredOrders = 0;
    let grossSales = 0;
    let deliveredRevenue = 0;
    let cancelledValue = 0;
    let totalItemsSold = 0;

    const statusBreakdown: Record<NormalizedOrderStatus, { count: number; total_value: number }> = {
      new: { count: 0, total_value: 0 },
      contacted: { count: 0, total_value: 0 },
      preparing: { count: 0, total_value: 0 },
      shipped: { count: 0, total_value: 0 },
      delivered: { count: 0, total_value: 0 },
      cancelled: { count: 0, total_value: 0 },
    };

    const dailyMap = new Map<
      string,
      { date: string; orders_count: number; gross_sales: number; delivered_revenue: number; cancelled_count: number }
    >();
    const productMap = new Map<string, { product_id: string; name: string; units_sold: number; revenue: number }>();

    for (const order of filtered) {
      const price = Math.max(0, Number(order.total_price) || 0);
      const st = order._status as NormalizedOrderStatus;
      totalOrders++;
      statusBreakdown[st].count++;
      statusBreakdown[st].total_value = round2(statusBreakdown[st].total_value + price);

      const day = dailyMap.get(order._cairoDate) || {
        date: order._cairoDate,
        orders_count: 0,
        gross_sales: 0,
        delivered_revenue: 0,
        cancelled_count: 0,
      };
      day.orders_count++;

      if (st === 'cancelled') {
        cancelledOrders++;
        cancelledValue = round2(cancelledValue + price);
        day.cancelled_count++;
      } else {
        nonCancelledOrders++;
        grossSales = round2(grossSales + price);
        day.gross_sales = round2(day.gross_sales + price);
        if (st === 'delivered') {
          deliveredOrders++;
          deliveredRevenue = round2(deliveredRevenue + price);
          day.delivered_revenue = round2(day.delivered_revenue + price);
        }

        const items = parseOrderItemsSnapshot(order.items_json);
        for (const it of items) {
          totalItemsSold += it.quantity;
          const key = it.id || it.name;
          const prev = productMap.get(key) || { product_id: it.id, name: it.name, units_sold: 0, revenue: 0 };
          prev.units_sold += it.quantity;
          prev.revenue = round2(prev.revenue + it.price * it.quantity);
          productMap.set(key, prev);
        }
      }

      dailyMap.set(order._cairoDate, day);
    }

    const aov = nonCancelledOrders > 0 ? round2(grossSales / nonCancelledOrders) : 0;
    const dailySeries = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue || b.units_sold - a.units_sold)
      .slice(0, 10);

    return json({
      success: true,
      plan_id: entitlement.plan_id,
      currency: storeRow.currency || 'ج.م',
      range: {
        from: range.from,
        to: range.to,
        timezone: SALES_REPORT_TIMEZONE,
        status: rawStatus || 'all',
      },
      methodology: {
        timezone: SALES_REPORT_TIMEZONE,
        included_in_gross_sales: ['new', 'contacted', 'preparing', 'shipped', 'delivered'],
        included_in_delivered_revenue: ['delivered'],
        excluded_from_sales: ['cancelled', 'test_orders'],
      },
      metrics: {
        total_orders: totalOrders,
        non_cancelled_orders: nonCancelledOrders,
        delivered_orders: deliveredOrders,
        cancelled_orders: cancelledOrders,
        gross_sales: grossSales,
        delivered_revenue: deliveredRevenue,
        cancelled_value: cancelledValue,
        average_order_value: aov,
        total_items_sold: totalItemsSold,
      },
      status_breakdown: statusBreakdown,
      daily_series: dailySeries,
      top_products: topProducts,
    });
  }

  // =========================================================================
  // 2. TASK 166 — ORDER CSV EXPORT (UTF-8 BOM + Formula Neutralized)
  // =========================================================================
  const csvHeaders = [
    'order_id',
    'created_at_cairo',
    'status',
    'customer_name',
    'customer_phone',
    'customer_address',
    'items_summary',
    'items_count',
    'total_price',
    'currency',
    'notes',
  ];

  const currency = storeRow.currency || 'ج.م';
  const lines: string[] = [csvHeaders.join(',')];

  for (const order of filtered) {
    const items = parseOrderItemsSnapshot(order.items_json);
    const itemsCount = items.reduce((sum, it) => sum + it.quantity, 0);
    const itemsSummary = items.map((it) => `${it.name} x${it.quantity} (${it.price})`).join(' | ');

    const rowCells = [
      order.id,
      order._cairoDateTime,
      order._status,
      order.customer_name || '',
      order.customer_phone || '',
      order.customer_address || '',
      itemsSummary,
      itemsCount,
      round2(Number(order.total_price) || 0),
      currency,
      order.notes || '',
    ];

    lines.push(rowCells.map(serializeCsvCell).join(','));
  }

  await ensureOrderExportSchema(db);
  await db
    .prepare(
      `INSERT INTO store_order_export_logs (id, store_id, actor_id, filters_json, row_count)
       VALUES (?, ?, ?, ?, ?)`
    )
    .bind(
      `oexp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      storeId,
      actor.id,
      JSON.stringify({ from: range.from, to: range.to, status: rawStatus || 'all', has_query: Boolean(searchQuery) }),
      filtered.length
    )
    .run();

  const filename = `orders-${storeId.replace(/[^a-zA-Z0-9_-]/g, '')}-${range.from}-to-${range.to}.csv`;
  const csvBody = '\uFEFF' + lines.join('\r\n') + '\r\n';

  return new Response(csvBody, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
