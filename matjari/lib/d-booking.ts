import { digest, type Actor } from './auth';

type DB = { prepare(sql: string): any; batch(statements: any[]): Promise<unknown> };

export const BOOKING_STATUSES = ['pending', 'confirmed', 'cancelled', 'attended', 'no_show'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

const BUCKET_MS = 15 * 60 * 1000; // 15-minute atomic lock granularity
const MANAGE_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const ensuredDbs = new WeakSet<object>();

export async function ensureBookingSchema(db: DB): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS booking_services (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK(duration_minutes >= 15 AND duration_minutes <= 480),
        buffer_minutes INTEGER NOT NULL DEFAULT 0 CHECK(buffer_minutes >= 0 AND buffer_minutes <= 120),
        price REAL NOT NULL DEFAULT 0 CHECK(price >= 0),
        staff_name TEXT NOT NULL DEFAULT 'الفريق الأساسي',
        branch_name TEXT NOT NULL DEFAULT 'الفرع الرئيسي',
        timezone TEXT NOT NULL DEFAULT 'Africa/Cairo',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS booking_availability_rules (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        service_id TEXT NOT NULL,
        day_of_week INTEGER NOT NULL CHECK(day_of_week >= 0 AND day_of_week <= 6),
        start_time TEXT NOT NULL DEFAULT '10:00',
        end_time TEXT NOT NULL DEFAULT '18:00',
        is_closed INTEGER NOT NULL DEFAULT 0,
        UNIQUE(service_id, day_of_week),
        FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY(service_id) REFERENCES booking_services(id) ON DELETE CASCADE
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS booking_holidays (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        holiday_date TEXT NOT NULL,
        reason TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(store_id, holiday_date),
        FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS booking_appointments (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        service_id TEXT NOT NULL,
        staff_name TEXT NOT NULL,
        branch_name TEXT NOT NULL,
        timezone TEXT NOT NULL DEFAULT 'Africa/Cairo',
        slot_date TEXT NOT NULL,
        start_time_local TEXT NOT NULL,
        end_time_local TEXT NOT NULL,
        start_utc_ms INTEGER NOT NULL,
        end_utc_ms INTEGER NOT NULL,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'cancelled', 'attended', 'no_show')),
        manage_token_hash TEXT UNIQUE,
        manage_token_expires_at INTEGER,
        crm_linked_contact_id TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY(service_id) REFERENCES booking_services(id) ON DELETE CASCADE
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS booking_slot_locks (
        store_id TEXT NOT NULL,
        resource_key TEXT NOT NULL,
        bucket_15m INTEGER NOT NULL,
        appointment_id TEXT NOT NULL,
        PRIMARY KEY(store_id, resource_key, bucket_15m),
        FOREIGN KEY(appointment_id) REFERENCES booking_appointments(id) ON DELETE CASCADE
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS booking_reminders (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        appointment_id TEXT NOT NULL,
        remind_at_utc_ms INTEGER NOT NULL,
        channel TEXT NOT NULL DEFAULT 'internal',
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'sent', 'cancelled')),
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY(appointment_id) REFERENCES booking_appointments(id) ON DELETE CASCADE
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS booking_audit_logs (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        appointment_id TEXT NOT NULL,
        action TEXT NOT NULL,
        from_status TEXT NOT NULL DEFAULT '',
        to_status TEXT NOT NULL DEFAULT '',
        actor_type TEXT NOT NULL,
        actor_id TEXT NOT NULL DEFAULT '',
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY(appointment_id) REFERENCES booking_appointments(id) ON DELETE CASCADE
      )
    `)
    .run();

  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

function cleanText(raw: unknown, maxLen = 200): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<\/?[a-zA-Z!][^>]*>/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function parseHHMM(hhmm: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function formatHHMM(totalMinutes: number): string {
  const clamped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * DST-safe local wall-clock (YYYY-MM-DD + HH:MM in IANA timeZone) -> exact UTC epoch ms.
 * Handles Egypt (Africa/Cairo) spring-forward and fall-back transitions without hardcoded offsets.
 */
export function localDateTimeToUtcMs(dateStr: string, timeStr: string, timeZone: string): number | null {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const mins = parseHHMM(timeStr);
  if (!dm || mins === null) return null;
  const year = Number(dm[1]);
  const month = Number(dm[2]);
  const day = Number(dm[3]);
  const hour = Math.floor(mins / 60);
  const minute = mins % 60;

  const targetAsUtc = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const dtf = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const zonedAsUtc = (ms: number) => {
    const parts = dtf.formatToParts(new Date(ms));
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0);
    const hVal = get('hour') === 24 ? 0 : get('hour');
    return Date.UTC(get('year'), get('month') - 1, get('day'), hVal, get('minute'), get('second'), 0);
  };

  // Two-pass convergence handles DST boundary shifts accurately
  let guess = targetAsUtc;
  for (let i = 0; i < 2; i++) {
    const diff = zonedAsUtc(guess) - targetAsUtc;
    guess -= diff;
  }
  return guess;
}

export function getDayOfWeekForDate(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
}

export function resourceKeyForService(branchName: string, staffName: string): string {
  return `${branchName.trim().toLocaleLowerCase()}::${staffName.trim().toLocaleLowerCase()}`;
}

export function computeLockBuckets(startUtcMs: number, endUtcMs: number, bufferMinutes: number): number[] {
  const lockedEnd = endUtcMs + Math.max(0, bufferMinutes) * 60 * 1000;
  const firstBucket = Math.floor(startUtcMs / BUCKET_MS);
  const lastBucket = Math.floor((lockedEnd - 1) / BUCKET_MS);
  const out: number[] = [];
  for (let b = firstBucket; b <= lastBucket; b++) out.push(b);
  return out;
}

function isUniqueConstraintError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /UNIQUE constraint failed|PRIMARY KEY constraint failed/i.test(msg);
}

function genId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function canManageBooking(actor: Actor | null | undefined, storeId: string): boolean {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  return (actor.role === 'merchant' || actor.role === 'store_staff') && actor.store_id === storeId;
}

async function getAvailabilityWindow(db: DB, storeId: string, serviceId: string, dateStr: string) {
  const holiday = await db
    .prepare('SELECT id, reason FROM booking_holidays WHERE store_id = ? AND holiday_date = ?')
    .bind(storeId, dateStr)
    .first();
  if (holiday) return { closed: true, reason: (holiday as any).reason || 'إجازة رسمية', startMin: 0, endMin: 0 };

  const dow = getDayOfWeekForDate(dateStr);
  const rule = (await db
    .prepare('SELECT start_time, end_time, is_closed FROM booking_availability_rules WHERE service_id = ? AND day_of_week = ?')
    .bind(serviceId, dow)
    .first()) as { start_time?: string; end_time?: string; is_closed?: number } | null;

  if (rule) {
    if (Number(rule.is_closed) === 1) return { closed: true, reason: 'يوم إجازة أسبوعية', startMin: 0, endMin: 0 };
    const s = parseHHMM(rule.start_time || '10:00') ?? 600;
    const e = parseHHMM(rule.end_time || '18:00') ?? 1080;
    return { closed: s >= e, reason: '', startMin: s, endMin: e };
  }

  // Default working hours 10:00 - 18:00 when custom rules haven't been customized yet
  return { closed: false, reason: '', startMin: 600, endMin: 1080 };
}

export async function dBookingRoutes(
  request: Request,
  db: DB,
  actor: Actor | null | undefined,
  path: string,
  headers: Record<string, string>
): Promise<Response | null> {
  const method = request.method;
  const url = new URL(request.url);
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...headers, 'Cache-Control': 'no-store' },
    });

  // =========================================================================
  // 1. PUBLIC AVAILABILITY (Zero PII leaked — never exposes other customers!)
  //    GET public/stores/:storeId/booking/availability?service_id=...&date=YYYY-MM-DD
  // =========================================================================
  const pubAvailMatch = path.match(/^public\/stores\/([^/]+)\/booking\/availability$/);
  if (pubAvailMatch && method === 'GET') {
    const storeId = decodeURIComponent(pubAvailMatch[1]);
    await ensureBookingSchema(db);
    const serviceId = (url.searchParams.get('service_id') || '').trim();
    const dateStr = (url.searchParams.get('date') || '').trim();
    if (!serviceId || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return json({ success: false, error: 'حدد الخدمة والتاريخ بصيغة YYYY-MM-DD' }, 400);
    }

    const service = (await db
      .prepare('SELECT id, store_id, title, description, duration_minutes, buffer_minutes, price, staff_name, branch_name, timezone FROM booking_services WHERE id = ? AND store_id = ? AND is_active = 1')
      .bind(serviceId, storeId)
      .first()) as any;
    if (!service) return json({ success: false, error: 'الخدمة غير متاحة حاليًا' }, 404);

    const win = await getAvailabilityWindow(db, storeId, serviceId, dateStr);
    if (win.closed) {
      return json({
        success: true,
        service,
        date: dateStr,
        timezone: service.timezone,
        closed: true,
        closed_reason: win.reason,
        slots: [],
      });
    }

    const resourceKey = resourceKeyForService(service.branch_name, service.staff_name);
    const dayStartUtc = localDateTimeToUtcMs(dateStr, formatHHMM(win.startMin), service.timezone)!;
    const dayEndUtc = localDateTimeToUtcMs(dateStr, formatHHMM(win.endMin), service.timezone)!;
    const minBucket = Math.floor(dayStartUtc / BUCKET_MS) - 4;
    const maxBucket = Math.floor((dayEndUtc + service.buffer_minutes * 60000) / BUCKET_MS) + 4;

    const lockedRes = (await db
      .prepare('SELECT bucket_15m FROM booking_slot_locks WHERE store_id = ? AND resource_key = ? AND bucket_15m >= ? AND bucket_15m <= ?')
      .bind(storeId, resourceKey, minBucket, maxBucket)
      .all()) as { results?: Array<{ bucket_15m: number }> };
    const lockedSet = new Set<number>((lockedRes.results || []).map((r) => Number(r.bucket_15m)));

    const step = 15;
    const slots: Array<{ start_time: string; end_time: string; start_utc_ms: number; end_utc_ms: number; available: boolean }> = [];
    for (let m = win.startMin; m + service.duration_minutes <= win.endMin; m += step) {
      const startTime = formatHHMM(m);
      const endTime = formatHHMM(m + service.duration_minutes);
      const startUtc = localDateTimeToUtcMs(dateStr, startTime, service.timezone);
      if (startUtc === null) continue;
      const endUtc = startUtc + service.duration_minutes * 60000;
      const needed = computeLockBuckets(startUtc, endUtc, service.buffer_minutes);
      const available = needed.every((b) => !lockedSet.has(b));
      slots.push({
        start_time: startTime,
        end_time: endTime,
        start_utc_ms: startUtc,
        end_utc_ms: endUtc,
        available,
      });
    }

    return json({
      success: true,
      service,
      date: dateStr,
      timezone: service.timezone,
      closed: false,
      slots,
    });
  }

  // =========================================================================
  // 2. PUBLIC BOOKING CREATION (Atomic slot lock, zero upfront payment, returns time-limited manage token)
  //    POST public/stores/:storeId/booking/appointments
  // =========================================================================
  const pubCreateMatch = path.match(/^public\/stores\/([^/]+)\/booking\/appointments$/);
  if (pubCreateMatch && method === 'POST') {
    const storeId = decodeURIComponent(pubCreateMatch[1]);
    await ensureBookingSchema(db);
    const body = (await request.json().catch(() => null)) as any;
    if (!body || typeof body !== 'object') return json({ success: false, error: 'بيانات الحجز غير صالحة' }, 400);

    const serviceId = typeof body.service_id === 'string' ? body.service_id.trim() : '';
    const dateStr = typeof body.date === 'string' ? body.date.trim() : '';
    const startTime = typeof body.start_time === 'string' ? body.start_time.trim() : '';
    const customerName = cleanText(body.customer_name, 120);
    const customerPhone = cleanText(body.customer_phone, 30);
    const notes = cleanText(body.notes, 500);
    const remindBeforeMinutes = Math.max(0, Math.min(1440, Number(body.remind_before_minutes ?? 60) || 0));

    if (!serviceId || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || parseHHMM(startTime) === null) {
      return json({ success: false, error: 'حدد الخدمة والتاريخ والوقت بصيغة صحيحة' }, 400);
    }
    if (!customerName || customerPhone.replace(/[^\d]/g, '').length < 7) {
      return json({ success: false, error: 'أدخل الاسم ورقم الهاتف لتأكيد الحجز' }, 400);
    }

    const service = (await db
      .prepare('SELECT * FROM booking_services WHERE id = ? AND store_id = ? AND is_active = 1')
      .bind(serviceId, storeId)
      .first()) as any;
    if (!service) return json({ success: false, error: 'الخدمة غير موجودة أو متوقفة' }, 404);

    const win = await getAvailabilityWindow(db, storeId, serviceId, dateStr);
    const startMin = parseHHMM(startTime)!;
    const endMin = startMin + Number(service.duration_minutes);
    if (win.closed || startMin < win.startMin || endMin > win.endMin) {
      return json({ success: false, error: 'الموعد المختار خارج ساعات العمل أو في يوم إجازة' }, 409);
    }

    const startUtc = localDateTimeToUtcMs(dateStr, startTime, service.timezone);
    if (startUtc === null) return json({ success: false, error: 'تعذر تحويل الوقت للمنطقة الزمنية' }, 400);
    const endUtc = startUtc + Number(service.duration_minutes) * 60000;
    const endTime = formatHHMM(endMin);
    const resourceKey = resourceKeyForService(service.branch_name, service.staff_name);
    const buckets = computeLockBuckets(startUtc, endUtc, Number(service.buffer_minutes));

    const appointmentId = genId('appt');
    const rawManageToken = `${crypto.randomUUID().replace(/-/g, '')}${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const tokenHash = await digest(rawManageToken);
    const tokenExpiresAt = Math.max(Date.now() + MANAGE_TOKEN_TTL_MS, endUtc + 24 * 60 * 60 * 1000);

    const stmts: any[] = [
      db
        .prepare(
          `INSERT INTO booking_appointments (
            id, store_id, service_id, staff_name, branch_name, timezone,
            slot_date, start_time_local, end_time_local, start_utc_ms, end_utc_ms,
            customer_name, customer_phone, notes, status, manage_token_hash, manage_token_expires_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
        )
        .bind(
          appointmentId,
          storeId,
          service.id,
          service.staff_name,
          service.branch_name,
          service.timezone,
          dateStr,
          startTime,
          endTime,
          startUtc,
          endUtc,
          customerName,
          customerPhone,
          notes,
          tokenHash,
          tokenExpiresAt
        ),
    ];

    for (const bucket of buckets) {
      stmts.push(
        db
          .prepare('INSERT INTO booking_slot_locks (store_id, resource_key, bucket_15m, appointment_id) VALUES (?, ?, ?, ?)')
          .bind(storeId, resourceKey, bucket, appointmentId)
      );
    }

    if (remindBeforeMinutes > 0) {
      stmts.push(
        db
          .prepare(
            `INSERT INTO booking_reminders (id, store_id, appointment_id, remind_at_utc_ms, channel, status)
             VALUES (?, ?, ?, ?, 'internal', 'pending')`
          )
          .bind(genId('brem'), storeId, appointmentId, startUtc - remindBeforeMinutes * 60000)
      );
    }

    stmts.push(
      db
        .prepare(
          `INSERT INTO booking_audit_logs (id, store_id, appointment_id, action, from_status, to_status, actor_type, actor_id, note)
           VALUES (?, ?, ?, 'created', '', 'pending', 'customer', '', 'حجز جديد من الصفحة العامة')`
        )
        .bind(genId('blog'), storeId, appointmentId)
    );

    try {
      await db.batch(stmts);
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return json(
          {
            success: false,
            code: 'SLOT_CONFLICT',
            error: 'عذرًا، تم حجز هذا الموعد أو جزء منه للتو. اختر موعدًا آخر متاحًا.',
          },
          409
        );
      }
      throw err;
    }

    const created = await db.prepare('SELECT id, store_id, service_id, staff_name, branch_name, timezone, slot_date, start_time_local, end_time_local, start_utc_ms, end_utc_ms, status FROM booking_appointments WHERE id = ?').bind(appointmentId).first();
    return json(
      {
        success: true,
        appointment: created,
        manage_token: rawManageToken,
        manage_token_expires_at: tokenExpiresAt,
      },
      201
    );
  }

  // =========================================================================
  // 3. PUBLIC TIME-LIMITED MANAGE LINK (View / Atomic Reschedule / Cancel)
  //    GET public/booking/manage/:token
  //    POST public/booking/manage/:token/reschedule
  //    POST public/booking/manage/:token/cancel
  // =========================================================================
  const pubManageMatch = path.match(/^public\/booking\/manage\/([^/]+)(?:\/(reschedule|cancel))?$/);
  if (pubManageMatch) {
    const rawToken = decodeURIComponent(pubManageMatch[1]);
    const action = pubManageMatch[2] as 'reschedule' | 'cancel' | undefined;
    await ensureBookingSchema(db);
    const tokenHash = await digest(rawToken);
    const appt = (await db
      .prepare('SELECT * FROM booking_appointments WHERE manage_token_hash = ?')
      .bind(tokenHash)
      .first()) as any;

    if (!appt) return json({ success: false, error: 'رابط إدارة الحجز غير صالح' }, 404);
    if (Number(appt.manage_token_expires_at || 0) <= Date.now()) {
      return json({ success: false, code: 'TOKEN_EXPIRED', error: 'انتهت صلاحية رابط إدارة الحجز' }, 410);
    }

    if (!action && method === 'GET') {
      return json({
        success: true,
        appointment: {
          id: appt.id,
          store_id: appt.store_id,
          service_id: appt.service_id,
          staff_name: appt.staff_name,
          branch_name: appt.branch_name,
          timezone: appt.timezone,
          slot_date: appt.slot_date,
          start_time_local: appt.start_time_local,
          end_time_local: appt.end_time_local,
          start_utc_ms: appt.start_utc_ms,
          end_utc_ms: appt.end_utc_ms,
          status: appt.status,
        },
      });
    }

    if (action === 'cancel' && method === 'POST') {
      if (appt.status === 'cancelled') {
        return json({ success: true, status: 'cancelled', already_cancelled: true });
      }
      await db.batch([
        db
          .prepare("UPDATE booking_appointments SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?")
          .bind(appt.id),
        db.prepare('DELETE FROM booking_slot_locks WHERE appointment_id = ?').bind(appt.id),
        db
          .prepare("UPDATE booking_reminders SET status = 'cancelled', updated_at = datetime('now') WHERE appointment_id = ? AND status = 'pending'")
          .bind(appt.id),
        db
          .prepare(
            `INSERT INTO booking_audit_logs (id, store_id, appointment_id, action, from_status, to_status, actor_type, actor_id, note)
             VALUES (?, ?, ?, 'cancelled', ?, 'cancelled', 'customer', '', 'إلغاء عبر رابط إدارة الحجز')`
          )
          .bind(genId('blog'), appt.store_id, appt.id, appt.status),
      ]);
      return json({ success: true, status: 'cancelled', reminders_cancelled: true, slot_released: true });
    }

    if (action === 'reschedule' && method === 'POST') {
      if (appt.status === 'cancelled' || appt.status === 'attended') {
        return json({ success: false, error: 'لا يمكن إعادة جدولة موعد ملغي أو مكتمل' }, 409);
      }
      const body = (await request.json().catch(() => null)) as any;
      const newDate = typeof body?.date === 'string' ? body.date.trim() : '';
      const newStart = typeof body?.start_time === 'string' ? body.start_time.trim() : '';
      const res = await atomicRescheduleAppointment(db, appt, newDate, newStart, 'customer', '');
      return json(res.body, res.status);
    }
  }

  // =========================================================================
  // 4. MERCHANT / STAFF MANAGEMENT ROUTES (Auth + Tenant Isolation)
  // =========================================================================
  const servicesMatch = path.match(/^stores\/([^/]+)\/booking\/services$/);
  if (servicesMatch) {
    const storeId = decodeURIComponent(servicesMatch[1]);
    if (!actor) return json({ success: false, error: 'يرجى تسجيل الدخول' }, 401);
    if (!canManageBooking(actor, storeId)) return json({ success: false, error: 'غير مصرح' }, 403);
    await ensureBookingSchema(db);

    if (method === 'GET') {
      const [svcRes, holRes] = await Promise.all([
        db.prepare('SELECT * FROM booking_services WHERE store_id = ? ORDER BY created_at DESC').bind(storeId).all() as Promise<{ results?: any[] }>,
        db.prepare('SELECT * FROM booking_holidays WHERE store_id = ? ORDER BY holiday_date ASC').bind(storeId).all() as Promise<{ results?: any[] }>,
      ]);
      return json({ success: true, services: svcRes.results || [], holidays: holRes.results || [] });
    }

    if (method === 'POST') {
      const body = (await request.json().catch(() => null)) as any;
      const title = cleanText(body?.title, 140);
      const description = cleanText(body?.description, 500);
      const duration = Number(body?.duration_minutes ?? 30);
      const buffer = Number(body?.buffer_minutes ?? 0);
      const price = Math.max(0, Number(body?.price ?? 0) || 0);
      const staffName = cleanText(body?.staff_name || 'الفريق الأساسي', 80);
      const branchName = cleanText(body?.branch_name || 'الفرع الرئيسي', 80);
      const timezone = typeof body?.timezone === 'string' && isValidTimeZone(body.timezone.trim()) ? body.timezone.trim() : 'Africa/Cairo';

      if (!title || !Number.isInteger(duration) || duration < 15 || duration > 480 || duration % 15 !== 0) {
        return json({ success: false, error: 'أدخل عنوان الخدمة ومدة من مضاعفات 15 دقيقة (15–480)' }, 400);
      }
      if (!Number.isInteger(buffer) || buffer < 0 || buffer > 120 || buffer % 15 !== 0) {
        return json({ success: false, error: 'فاصل المواعيد يجب أن يكون من مضاعفات 15 دقيقة (0–120)' }, 400);
      }

      const id = genId('bsvc');
      await db
        .prepare(
          `INSERT INTO booking_services (id, store_id, title, description, duration_minutes, buffer_minutes, price, staff_name, branch_name, timezone)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(id, storeId, title, description, duration, buffer, price, staffName, branchName, timezone)
        .run();

      const created = await db.prepare('SELECT * FROM booking_services WHERE id = ?').bind(id).first();
      return json({ success: true, service: created }, 201);
    }
  }

  // Availability rules & holidays: PUT stores/:storeId/booking/services/:serviceId/availability
  const availCfgMatch = path.match(/^stores\/([^/]+)\/booking\/services\/([^/]+)\/availability$/);
  if (availCfgMatch && method === 'PUT') {
    const storeId = decodeURIComponent(availCfgMatch[1]);
    const serviceId = decodeURIComponent(availCfgMatch[2]);
    if (!actor) return json({ success: false, error: 'يرجى تسجيل الدخول' }, 401);
    if (!canManageBooking(actor, storeId)) return json({ success: false, error: 'غير مصرح' }, 403);
    await ensureBookingSchema(db);

    const svc = await db.prepare('SELECT id FROM booking_services WHERE id = ? AND store_id = ?').bind(serviceId, storeId).first();
    if (!svc) return json({ success: false, error: 'الخدمة غير موجودة' }, 404);

    const body = (await request.json().catch(() => null)) as any;
    const stmts: any[] = [];

    if (Array.isArray(body?.rules)) {
      for (const r of body.rules) {
        const dow = Number(r.day_of_week);
        if (!Number.isInteger(dow) || dow < 0 || dow > 6) continue;
        const start = parseHHMM(String(r.start_time || '10:00')) !== null ? String(r.start_time).trim() : '10:00';
        const end = parseHHMM(String(r.end_time || '18:00')) !== null ? String(r.end_time).trim() : '18:00';
        const closed = r.is_closed ? 1 : 0;
        stmts.push(
          db
            .prepare(
              `INSERT INTO booking_availability_rules (id, store_id, service_id, day_of_week, start_time, end_time, is_closed)
               VALUES (?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT(service_id, day_of_week) DO UPDATE SET start_time = excluded.start_time, end_time = excluded.end_time, is_closed = excluded.is_closed`
            )
            .bind(genId('brul'), storeId, serviceId, dow, start, end, closed)
        );
      }
    }

    if (Array.isArray(body?.holidays)) {
      for (const h of body.holidays) {
        const d = typeof h?.holiday_date === 'string' ? h.holiday_date.trim() : '';
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
        stmts.push(
          db
            .prepare(
              `INSERT INTO booking_holidays (id, store_id, holiday_date, reason)
               VALUES (?, ?, ?, ?)
               ON CONFLICT(store_id, holiday_date) DO UPDATE SET reason = excluded.reason`
            )
            .bind(genId('bhol'), storeId, d, cleanText(h.reason, 120))
        );
      }
    }

    if (stmts.length) await db.batch(stmts);
    return json({ success: true });
  }

  // List appointments: GET stores/:storeId/booking/appointments
  const apptsListMatch = path.match(/^stores\/([^/]+)\/booking\/appointments$/);
  if (apptsListMatch && method === 'GET') {
    const storeId = decodeURIComponent(apptsListMatch[1]);
    if (!actor) return json({ success: false, error: 'يرجى تسجيل الدخول' }, 401);
    if (!canManageBooking(actor, storeId)) return json({ success: false, error: 'غير مصرح' }, 403);
    await ensureBookingSchema(db);

    const rows = (await db
      .prepare(
        `SELECT a.id, a.store_id, a.service_id, s.title as service_title, a.staff_name, a.branch_name, a.timezone,
                a.slot_date, a.start_time_local, a.end_time_local, a.start_utc_ms, a.end_utc_ms,
                a.customer_name, a.customer_phone, a.notes, a.status, a.crm_linked_contact_id, a.created_at
         FROM booking_appointments a
         JOIN booking_services s ON s.id = a.service_id
         WHERE a.store_id = ?
         ORDER BY a.start_utc_ms DESC
         LIMIT 200`
      )
      .bind(storeId)
      .all()) as { results?: any[] };
    return json({ success: true, appointments: rows.results || [] });
  }

  // Update appointment lifecycle / atomic reschedule: PUT stores/:storeId/booking/appointments/:appointmentId
  const apptItemMatch = path.match(/^stores\/([^/]+)\/booking\/appointments\/([^/]+)$/);
  if (apptItemMatch && method === 'PUT') {
    const storeId = decodeURIComponent(apptItemMatch[1]);
    const appointmentId = decodeURIComponent(apptItemMatch[2]);
    if (!actor) return json({ success: false, error: 'يرجى تسجيل الدخول' }, 401);
    if (!canManageBooking(actor, storeId)) return json({ success: false, error: 'غير مصرح' }, 403);
    await ensureBookingSchema(db);

    const appt = (await db
      .prepare('SELECT * FROM booking_appointments WHERE id = ? AND store_id = ?')
      .bind(appointmentId, storeId)
      .first()) as any;
    if (!appt) return json({ success: false, error: 'الحجز غير موجود' }, 404);

    const body = (await request.json().catch(() => null)) as any;
    if (!body || typeof body !== 'object') return json({ success: false, error: 'بيانات التحديث غير صالحة' }, 400);

    // Atomic reschedule if date + start_time provided
    if (body.date && body.start_time) {
      const res = await atomicRescheduleAppointment(
        db,
        appt,
        String(body.date).trim(),
        String(body.start_time).trim(),
        actor.role,
        actor.id
      );
      return json(res.body, res.status);
    }

    const nextStatus =
      body.status !== undefined
        ? (BOOKING_STATUSES as readonly string[]).includes(body.status)
          ? (body.status as BookingStatus)
          : null
        : (appt.status as BookingStatus);
    if (!nextStatus) return json({ success: false, error: 'حالة الحجز غير صالحة' }, 400);

    const crmContactId =
      body.crm_linked_contact_id !== undefined
        ? cleanText(body.crm_linked_contact_id, 80) || null
        : appt.crm_linked_contact_id;
    const note = cleanText(body.note, 200);

    const stmts: any[] = [
      db
        .prepare(
          `UPDATE booking_appointments
           SET status = ?, crm_linked_contact_id = ?, updated_at = datetime('now')
           WHERE id = ? AND store_id = ?`
        )
        .bind(nextStatus, crmContactId, appointmentId, storeId),
    ];

    // Cancelling or marking no_show stops pending reminders; cancelling also releases slot locks!
    if (nextStatus === 'cancelled') {
      stmts.push(db.prepare('DELETE FROM booking_slot_locks WHERE appointment_id = ?').bind(appointmentId));
      stmts.push(
        db
          .prepare("UPDATE booking_reminders SET status = 'cancelled', updated_at = datetime('now') WHERE appointment_id = ? AND status = 'pending'")
          .bind(appointmentId)
      );
    } else if (nextStatus === 'attended' || nextStatus === 'no_show') {
      stmts.push(
        db
          .prepare("UPDATE booking_reminders SET status = 'cancelled', updated_at = datetime('now') WHERE appointment_id = ? AND status = 'pending'")
          .bind(appointmentId)
      );
    }

    stmts.push(
      db
        .prepare(
          `INSERT INTO booking_audit_logs (id, store_id, appointment_id, action, from_status, to_status, actor_type, actor_id, note)
           VALUES (?, ?, ?, 'status_change', ?, ?, ?, ?, ?)`
        )
        .bind(genId('blog'), storeId, appointmentId, appt.status, nextStatus, actor.role, actor.id, note)
    );

    await db.batch(stmts);
    const updated = await db.prepare('SELECT * FROM booking_appointments WHERE id = ?').bind(appointmentId).first();
    return json({ success: true, appointment: updated });
  }

  // Audit logs & reminders inspection: GET stores/:storeId/booking/appointments/:appointmentId/logs
  const apptLogsMatch = path.match(/^stores\/([^/]+)\/booking\/appointments\/([^/]+)\/logs$/);
  if (apptLogsMatch && method === 'GET') {
    const storeId = decodeURIComponent(apptLogsMatch[1]);
    const appointmentId = decodeURIComponent(apptLogsMatch[2]);
    if (!actor) return json({ success: false, error: 'يرجى تسجيل الدخول' }, 401);
    if (!canManageBooking(actor, storeId)) return json({ success: false, error: 'غير مصرح' }, 403);
    await ensureBookingSchema(db);

    const [logsRes, remRes] = await Promise.all([
      db.prepare('SELECT * FROM booking_audit_logs WHERE appointment_id = ? AND store_id = ? ORDER BY created_at DESC').bind(appointmentId, storeId).all() as Promise<{ results?: any[] }>,
      db.prepare('SELECT * FROM booking_reminders WHERE appointment_id = ? AND store_id = ? ORDER BY created_at DESC').bind(appointmentId, storeId).all() as Promise<{ results?: any[] }>,
    ]);
    return json({ success: true, logs: logsRes.results || [], reminders: remRes.results || [] });
  }

  return null;
}

/**
 * Atomic reschedule: deletes old slot locks + claims new slot locks inside ONE db.batch transaction.
 * If the target slot conflicts with another booking, SQLite/D1 rolls back the entire batch,
 * preserving the original appointment time and original slot locks intact!
 */
async function atomicRescheduleAppointment(
  db: DB,
  appt: any,
  newDate: string,
  newStartTime: string,
  actorType: string,
  actorId: string
): Promise<{ status: number; body: Record<string, unknown> }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) || parseHHMM(newStartTime) === null) {
    return { status: 400, body: { success: false, error: 'حدد التاريخ والوقت الجديد بصيغة صحيحة' } };
  }
  const service = (await db
    .prepare('SELECT * FROM booking_services WHERE id = ? AND store_id = ?')
    .bind(appt.service_id, appt.store_id)
    .first()) as any;
  if (!service) return { status: 404, body: { success: false, error: 'الخدمة غير موجودة' } };

  const win = await getAvailabilityWindow(db, appt.store_id, service.id, newDate);
  const startMin = parseHHMM(newStartTime)!;
  const endMin = startMin + Number(service.duration_minutes);
  if (win.closed || startMin < win.startMin || endMin > win.endMin) {
    return { status: 409, body: { success: false, code: 'OUTSIDE_HOURS', error: 'الوقت الجديد خارج ساعات العمل أو في إجازة' } };
  }

  const newStartUtc = localDateTimeToUtcMs(newDate, newStartTime, service.timezone);
  if (newStartUtc === null) return { status: 400, body: { success: false, error: 'تعذر تحويل الوقت' } };
  const newEndUtc = newStartUtc + Number(service.duration_minutes) * 60000;
  const newEndTime = formatHHMM(endMin);
  const resourceKey = resourceKeyForService(service.branch_name, service.staff_name);
  const newBuckets = computeLockBuckets(newStartUtc, newEndUtc, Number(service.buffer_minutes));

  const stmts: any[] = [
    db.prepare('DELETE FROM booking_slot_locks WHERE appointment_id = ?').bind(appt.id),
  ];
  for (const b of newBuckets) {
    stmts.push(
      db
        .prepare('INSERT INTO booking_slot_locks (store_id, resource_key, bucket_15m, appointment_id) VALUES (?, ?, ?, ?)')
        .bind(appt.store_id, resourceKey, b, appt.id)
    );
  }
  stmts.push(
    db
      .prepare(
        `UPDATE booking_appointments
         SET slot_date = ?, start_time_local = ?, end_time_local = ?, start_utc_ms = ?, end_utc_ms = ?, updated_at = datetime('now')
         WHERE id = ? AND store_id = ?`
      )
      .bind(newDate, newStartTime, newEndTime, newStartUtc, newEndUtc, appt.id, appt.store_id)
  );
  stmts.push(
    db
      .prepare("UPDATE booking_reminders SET status = 'cancelled', updated_at = datetime('now') WHERE appointment_id = ? AND status = 'pending'")
      .bind(appt.id)
  );
  stmts.push(
    db
      .prepare(
        `INSERT INTO booking_reminders (id, store_id, appointment_id, remind_at_utc_ms, channel, status)
         VALUES (?, ?, ?, ?, 'internal', 'pending')`
      )
      .bind(genId('brem'), appt.store_id, appt.id, newStartUtc - 60 * 60000)
  );
  stmts.push(
    db
      .prepare(
        `INSERT INTO booking_audit_logs (id, store_id, appointment_id, action, from_status, to_status, actor_type, actor_id, note)
         VALUES (?, ?, ?, 'rescheduled', ?, ?, ?, ?, ?)`
      )
      .bind(
        genId('blog'),
        appt.store_id,
        appt.id,
        appt.status,
        appt.status,
        actorType,
        actorId,
        `${appt.slot_date} ${appt.start_time_local} → ${newDate} ${newStartTime}`
      )
  );

  try {
    await db.batch(stmts);
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return {
        status: 409,
        body: {
          success: false,
          code: 'RESCHEDULE_CONFLICT',
          preserved_original: true,
          error: 'الموعد الجديد محجوز بالفعل — تم الإبقاء على موعدك الأصلي دون تغيير.',
        },
      };
    }
    throw err;
  }

  const updated = await db.prepare('SELECT * FROM booking_appointments WHERE id = ?').bind(appt.id).first();
  return { status: 200, body: { success: true, appointment: updated } };
}
