import { passwordHash, type Actor } from './auth';
import { getStorePlan, STORE_PLANS, type StorePlanId } from './subscription-plans';
import { hasActivePaidSubscription, parseSubscriptionNotes } from './store-status';

type DB = { prepare(sql: string): any; batch(statements: any[]): Promise<unknown> };

export const STORE_STAFF_PERMISSIONS = [
  'orders:view',
  'orders:manage',
  'products:view',
  'products:manage',
  'crm:view',
  'crm:export',
  'settings:view',
] as const;

export type StoreStaffPermission = (typeof STORE_STAFF_PERMISSIONS)[number];

const ensuredDbs = new WeakSet<object>();

export async function ensureStoreStaffSchema(db: DB): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_staff_members (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        user_id TEXT NOT NULL UNIQUE,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL,
        permissions_json TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'disabled', 'removed')),
        seat_slot INTEGER CHECK(seat_slot IS NULL OR seat_slot >= 1),
        created_by TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_store_staff_active_slot
        ON store_staff_members(store_id, seat_slot)
        WHERE status = 'active' AND seat_slot IS NOT NULL
    `)
    .run();

  await db
    .prepare(`
      CREATE INDEX IF NOT EXISTS idx_store_staff_store_status
        ON store_staff_members(store_id, status)
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_staff_audit_logs (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        staff_id TEXT NOT NULL,
        action TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        details_json TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
      )
    `)
    .run();

  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

function cleanText(raw: unknown, maxLen = 120): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<\/?[a-zA-Z!][^>]*>/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeStaffPermissions(raw: unknown): StoreStaffPermission[] {
  if (!Array.isArray(raw)) return ['orders:view'];
  const set = new Set<StoreStaffPermission>();
  for (const item of raw) {
    if (typeof item === 'string' && (STORE_STAFF_PERMISSIONS as readonly string[]).includes(item)) {
      set.add(item as StoreStaffPermission);
    }
  }
  // Implied view permissions when manage is granted
  if (set.has('orders:manage')) set.add('orders:view');
  if (set.has('products:manage')) set.add('products:view');
  if (set.has('crm:export')) set.add('crm:view');
  return set.size ? Array.from(set) : ['orders:view'];
}

export function parseStoredPermissions(jsonStr: unknown): StoreStaffPermission[] {
  if (typeof jsonStr !== 'string' || !jsonStr.trim()) return [];
  try {
    const parsed = JSON.parse(jsonStr);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((p): p is StoreStaffPermission =>
      typeof p === 'string' && (STORE_STAFF_PERMISSIONS as readonly string[]).includes(p)
    );
  } catch {
    return [];
  }
}

export interface StoreStaffEntitlement {
  plan_id: StorePlanId | 'trial' | 'free';
  plan_name_ar: string;
  plan_name_en: string;
  seat_limit: number;
  is_paid_active: boolean;
}

/**
 * Server-authoritative non-owner staff seat entitlement.
 * Basic / Trial / Free / Expired => 0 seats.
 * Silver (active paid) => 1 non-owner staff seat.
 * Gold (active paid) => 3 non-owner staff seats.
 * Store owner is NEVER counted toward nonOwnerStaffLimit.
 */
export async function getStoreStaffEntitlement(
  db: DB,
  storeId: string,
  nowMs = Date.now()
): Promise<StoreStaffEntitlement> {
  const [storeRow, ownerRow, subRow] = (await Promise.all([
    db.prepare('SELECT is_active FROM stores WHERE id = ?').bind(storeId).first(),
    db.prepare("SELECT is_active FROM users WHERE store_id = ? AND role = 'merchant' ORDER BY created_at LIMIT 1").bind(storeId).first(),
    db.prepare('SELECT status, start_date, end_date, price, notes, plan_name FROM subscriptions WHERE store_id = ? ORDER BY created_at DESC LIMIT 1').bind(storeId).first(),
  ])) as [any, any, any];

  const paidActive = hasActivePaidSubscription(
    ownerRow?.is_active ?? 1,
    storeRow?.is_active ?? 0,
    subRow,
    nowMs
  );

  if (!paidActive) {
    return {
      plan_id: subRow?.status === 'trial' ? 'trial' : 'free',
      plan_name_ar: subRow?.status === 'trial' ? 'الفترة التجريبية' : 'الباقة المجانية / غير مفعّلة',
      plan_name_en: subRow?.status === 'trial' ? 'Free Trial' : 'Free / Inactive Plan',
      seat_limit: 0,
      is_paid_active: false,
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
    plan_id: plan.id,
    plan_name_ar: plan.nameAr,
    plan_name_en: plan.nameEn,
    seat_limit: plan.nonOwnerStaffLimit,
    is_paid_active: true,
  };
}

/**
 * Returns verified active permissions for a store_staff actor on their own store.
 * Returns null if staff is disabled/removed or store_id mismatches.
 */
export async function getActiveStaffPermissions(
  db: DB,
  actor: Actor | null | undefined,
  storeId: string
): Promise<StoreStaffPermission[] | null> {
  if (!actor || actor.role !== 'store_staff' || actor.store_id !== storeId) return null;
  await ensureStoreStaffSchema(db);
  const row = (await db
    .prepare("SELECT permissions_json, status FROM store_staff_members WHERE user_id = ? AND store_id = ? LIMIT 1")
    .bind(actor.id, storeId)
    .first()) as { permissions_json?: string; status?: string } | null;
  if (!row || row.status !== 'active') return null;
  return parseStoredPermissions(row.permissions_json);
}

function canManageStoreStaff(actor: Actor | null | undefined, storeId: string): boolean {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  // Strictly merchant owner of THIS store — never another store and never a store_staff user!
  return actor.role === 'merchant' && actor.store_id === storeId;
}

function isUniqueConstraintError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /UNIQUE constraint failed/i.test(msg);
}

function genId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

async function logStaffAction(
  db: DB,
  storeId: string,
  staffId: string,
  action: string,
  actorId: string,
  details: Record<string, unknown> = {}
) {
  await db
    .prepare(
      `INSERT INTO store_staff_audit_logs (id, store_id, staff_id, action, actor_id, details_json)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(genId('stlog'), storeId, staffId, action, actorId, JSON.stringify(details))
    .run();
}

function serializeStaffRow(row: any) {
  return {
    id: row.id,
    store_id: row.store_id,
    user_id: row.user_id,
    full_name: row.full_name,
    email: row.email,
    permissions: parseStoredPermissions(row.permissions_json),
    status: row.status as 'active' | 'disabled' | 'removed',
    seat_slot: row.seat_slot ?? null,
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function storeStaffRoutes(
  request: Request,
  db: DB,
  actor: Actor | null | undefined,
  path: string,
  headers: Record<string, string>
): Promise<Response | null> {
  const method = request.method;
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...headers, 'Cache-Control': 'no-store' },
    });

  // 1. Self-inspection for authenticated merchant or active store_staff:
  //    GET stores/:storeId/staff/me
  const meMatch = path.match(/^stores\/([^/]+)\/staff\/me$/);
  if (meMatch && method === 'GET') {
    const storeId = decodeURIComponent(meMatch[1]);
    if (!actor) return json({ success: false, error: 'يرجى تسجيل الدخول' }, 401);
    if (actor.role === 'super_admin' || (actor.role === 'merchant' && actor.store_id === storeId)) {
      return json({
        success: true,
        role: actor.role,
        store_id: storeId,
        is_owner: actor.role === 'merchant',
        permissions: [...STORE_STAFF_PERMISSIONS],
      });
    }
    const perms = await getActiveStaffPermissions(db, actor, storeId);
    if (!perms) {
      return json({ success: false, error: 'غير مصرح لك بالوصول إلى هذا المتجر' }, 403);
    }
    return json({
      success: true,
      role: 'store_staff',
      store_id: storeId,
      is_owner: false,
      permissions: perms,
    });
  }

  // 2. LIST & CREATE STAFF: GET / POST stores/:storeId/staff
  const staffListMatch = path.match(/^stores\/([^/]+)\/staff$/);
  if (staffListMatch) {
    const storeId = decodeURIComponent(staffListMatch[1]);
    if (!actor) return json({ success: false, error: 'يرجى تسجيل الدخول' }, 401);
    if (!canManageStoreStaff(actor, storeId)) {
      return json({ success: false, error: 'إدارة موظفي المتجر متاحة لمالك المتجر فقط' }, 403);
    }
    await ensureStoreStaffSchema(db);

    if (method === 'GET') {
      const [entitlement, rowsRes, logsRes] = await Promise.all([
        getStoreStaffEntitlement(db, storeId),
        db
          .prepare("SELECT * FROM store_staff_members WHERE store_id = ? AND status != 'removed' ORDER BY created_at DESC")
          .bind(storeId)
          .all() as Promise<{ results?: any[] }>,
        db
          .prepare('SELECT * FROM store_staff_audit_logs WHERE store_id = ? ORDER BY created_at DESC LIMIT 30')
          .bind(storeId)
          .all() as Promise<{ results?: any[] }>,
      ]);

      const staff = (rowsRes.results || []).map(serializeStaffRow);
      const activeSeats = staff.filter((s) => s.status === 'active').length;

      return json({
        success: true,
        entitlement: {
          ...entitlement,
          active_seats: activeSeats,
          remaining_seats: Math.max(0, entitlement.seat_limit - activeSeats),
          owner_excluded_from_seats: true,
        },
        staff,
        audit_logs: (logsRes.results || []).map((l: any) => ({
          id: l.id,
          staff_id: l.staff_id,
          action: l.action,
          actor_id: l.actor_id,
          details: (() => {
            try {
              return JSON.parse(l.details_json || '{}');
            } catch {
              return {};
            }
          })(),
          created_at: l.created_at,
        })),
      });
    }

    if (method === 'POST') {
      const body = (await request.json().catch(() => null)) as any;
      if (!body || typeof body !== 'object') {
        return json({ success: false, error: 'بيانات الموظف غير صالحة' }, 400);
      }

      const fullName = cleanText(body.full_name, 120);
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 180) : '';
      const password = typeof body.password === 'string' ? body.password : '';
      if (!fullName || fullName.length < 2) {
        return json({ success: false, error: 'يرجى إدخال اسم الموظف' }, 400);
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ success: false, error: 'يرجى إدخال بريد إلكتروني صحيح للموظف' }, 400);
      }
      if (password.length < 8 || password.length > 128) {
        return json({ success: false, error: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل' }, 400);
      }

      const entitlement = await getStoreStaffEntitlement(db, storeId);
      if (entitlement.seat_limit <= 0) {
        return json(
          {
            success: false,
            code: 'PLAN_UPGRADE_REQUIRED',
            seat_limit: 0,
            plan_id: entitlement.plan_id,
            error: 'باقتك الحالية لا تتضمن مقاعد لموظفي المتجر. قم بالترقية إلى الباقة الفضية (موظف واحد) أو الذهبية (3 موظفين).',
          },
          403
        );
      }

      // Verify email/username is not already used
      const existingUser = await db
        .prepare('SELECT id FROM users WHERE username = ? OR (length(email) > 0 AND email = ?)')
        .bind(email, email)
        .first();
      if (existingUser) {
        return json({ success: false, code: 'EMAIL_ALREADY_EXISTS', error: 'البريد الإلكتروني مسجل مسبقًا لحساب آخر' }, 409);
      }

      const permissions = sanitizeStaffPermissions(body.permissions);
      const hashed = await passwordHash(password);
      const userId = genId('staffu');
      const staffId = genId('staff');

      // Atomic seat slot claim: attempt slots 1..seat_limit via batch(INSERT user + INSERT staff with seat_slot).
      // Partial unique index idx_store_staff_active_slot physically prevents concurrent over-allocation!
      let claimedSlot: number | null = null;
      for (let slot = 1; slot <= entitlement.seat_limit; slot++) {
        try {
          await db.batch([
            db
              .prepare(
                `INSERT INTO users (id, username, email, password, role, store_id, is_active)
                 VALUES (?, ?, ?, ?, 'store_staff', ?, 1)`
              )
              .bind(userId, email, email, hashed, storeId),
            db
              .prepare(
                `INSERT INTO store_staff_members (
                  id, store_id, user_id, full_name, email, permissions_json, status, seat_slot, created_by
                ) VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?)`
              )
              .bind(staffId, storeId, userId, fullName, email, JSON.stringify(permissions), slot, actor.id),
          ]);
          claimedSlot = slot;
          break;
        } catch (err) {
          if (isUniqueConstraintError(err)) {
            const msg = err instanceof Error ? err.message : String(err);
            // If email/username raced concurrently, return 409 immediately
            if (/users\.username/i.test(msg)) {
              return json({ success: false, code: 'EMAIL_ALREADY_EXISTS', error: 'البريد الإلكتروني مسجل مسبقًا' }, 409);
            }
            // Otherwise seat_slot was taken concurrently — try next slot up to seat_limit
            continue;
          }
          throw err;
        }
      }

      if (claimedSlot === null) {
        return json(
          {
            success: false,
            code: 'SEAT_LIMIT_REACHED',
            seat_limit: entitlement.seat_limit,
            plan_id: entitlement.plan_id,
            error: `وصلت إلى الحد الأقصى لموظفي باقتك (${entitlement.seat_limit} مقعد نشط غير المالك). عطّل موظفًا أو قم بالترقية لإضافة المزيد.`,
          },
          403
        );
      }

      await logStaffAction(db, storeId, staffId, 'created', actor.id, {
        email,
        permissions,
        seat_slot: claimedSlot,
      });

      const created = await db.prepare('SELECT * FROM store_staff_members WHERE id = ?').bind(staffId).first();
      return json(
        {
          success: true,
          staff: serializeStaffRow(created),
          seat_limit: entitlement.seat_limit,
        },
        201
      );
    }
  }

  // 3. UPDATE / TOGGLE / REMOVE STAFF: PUT / DELETE stores/:storeId/staff/:staffId
  const staffItemMatch = path.match(/^stores\/([^/]+)\/staff\/([^/]+)$/);
  if (staffItemMatch) {
    const storeId = decodeURIComponent(staffItemMatch[1]);
    const staffId = decodeURIComponent(staffItemMatch[2]);
    if (!actor) return json({ success: false, error: 'يرجى تسجيل الدخول' }, 401);
    if (!canManageStoreStaff(actor, storeId)) {
      return json({ success: false, error: 'إدارة موظفي المتجر متاحة لمالك المتجر فقط' }, 403);
    }
    await ensureStoreStaffSchema(db);

    const existing = (await db
      .prepare('SELECT * FROM store_staff_members WHERE id = ? AND store_id = ?')
      .bind(staffId, storeId)
      .first()) as any;
    if (!existing || existing.status === 'removed') {
      return json({ success: false, error: 'الموظف غير موجود في هذا المتجر' }, 404);
    }

    if (method === 'PUT') {
      const body = (await request.json().catch(() => null)) as any;
      if (!body || typeof body !== 'object') {
        return json({ success: false, error: 'بيانات التحديث غير صالحة' }, 400);
      }

      const nextName = body.full_name !== undefined ? cleanText(body.full_name, 120) : existing.full_name;
      if (!nextName || nextName.length < 2) {
        return json({ success: false, error: 'يرجى إدخال اسم صحيح للموظف' }, 400);
      }
      const nextPermissions =
        body.permissions !== undefined
          ? sanitizeStaffPermissions(body.permissions)
          : parseStoredPermissions(existing.permissions_json);
      const nextStatus: 'active' | 'disabled' =
        body.status === 'disabled' ? 'disabled' : body.status === 'active' ? 'active' : existing.status;

      // Case A: Deactivating an active staff member -> immediately frees seat_slot & revokes sessions
      if (nextStatus === 'disabled') {
        await db.batch([
          db
            .prepare(
              `UPDATE store_staff_members
               SET full_name = ?, permissions_json = ?, status = 'disabled', seat_slot = NULL, updated_at = datetime('now')
               WHERE id = ? AND store_id = ?`
            )
            .bind(nextName, JSON.stringify(nextPermissions), staffId, storeId),
          db.prepare("UPDATE users SET is_active = 0, updated_at = datetime('now') WHERE id = ? AND role = 'store_staff'").bind(existing.user_id),
          db.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(existing.user_id),
        ]);

        await logStaffAction(
          db,
          storeId,
          staffId,
          existing.status === 'active' ? 'deactivated' : 'permissions_updated',
          actor.id,
          { permissions: nextPermissions }
        );

        const updated = await db.prepare('SELECT * FROM store_staff_members WHERE id = ?').bind(staffId).first();
        return json({ success: true, staff: serializeStaffRow(updated) });
      }

      // Case B: Reactivating a disabled staff member -> MUST atomically claim a seat slot <= live plan seat_limit!
      if (existing.status !== 'active' && nextStatus === 'active') {
        const entitlement = await getStoreStaffEntitlement(db, storeId);
        if (entitlement.seat_limit <= 0) {
          return json(
            {
              success: false,
              code: 'PLAN_UPGRADE_REQUIRED',
              seat_limit: 0,
              error: 'لا يمكن إعادة تفعيل الموظف لأن الباقة الحالية لا تتضمن مقاعد موظفين.',
            },
            403
          );
        }

        let claimedSlot: number | null = null;
        for (let slot = 1; slot <= entitlement.seat_limit; slot++) {
          try {
            await db.batch([
              db
                .prepare(
                  `UPDATE store_staff_members
                   SET full_name = ?, permissions_json = ?, status = 'active', seat_slot = ?, updated_at = datetime('now')
                   WHERE id = ? AND store_id = ? AND status = 'disabled'`
                )
                .bind(nextName, JSON.stringify(nextPermissions), slot, staffId, storeId),
              db.prepare("UPDATE users SET is_active = 1, updated_at = datetime('now') WHERE id = ? AND role = 'store_staff'").bind(existing.user_id),
            ]);
            claimedSlot = slot;
            break;
          } catch (err) {
            if (isUniqueConstraintError(err)) continue;
            throw err;
          }
        }

        if (claimedSlot === null) {
          return json(
            {
              success: false,
              code: 'SEAT_LIMIT_REACHED',
              seat_limit: entitlement.seat_limit,
              error: `لا توجد مقاعد متاحة لإعادة التفعيل (الحد الأقصى ${entitlement.seat_limit} مقعد نشط غير المالك).`,
            },
            403
          );
        }

        await logStaffAction(db, storeId, staffId, 'reactivated', actor.id, {
          permissions: nextPermissions,
          seat_slot: claimedSlot,
        });

        const updated = await db.prepare('SELECT * FROM store_staff_members WHERE id = ?').bind(staffId).first();
        return json({ success: true, staff: serializeStaffRow(updated) });
      }

      // Case C: Already active -> update name/permissions in place (keeps existing seat_slot)
      await db
        .prepare(
          `UPDATE store_staff_members
           SET full_name = ?, permissions_json = ?, updated_at = datetime('now')
           WHERE id = ? AND store_id = ?`
        )
        .bind(nextName, JSON.stringify(nextPermissions), staffId, storeId)
        .run();

      await logStaffAction(db, storeId, staffId, 'permissions_updated', actor.id, {
        permissions: nextPermissions,
      });

      const updated = await db.prepare('SELECT * FROM store_staff_members WHERE id = ?').bind(staffId).first();
      return json({ success: true, staff: serializeStaffRow(updated) });
    }

    if (method === 'DELETE') {
      await db.batch([
        db
          .prepare(
            `UPDATE store_staff_members
             SET status = 'removed', seat_slot = NULL, updated_at = datetime('now')
             WHERE id = ? AND store_id = ?`
          )
          .bind(staffId, storeId),
        db.prepare("UPDATE users SET is_active = 0, updated_at = datetime('now') WHERE id = ? AND role = 'store_staff'").bind(existing.user_id),
        db.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(existing.user_id),
      ]);

      await logStaffAction(db, storeId, staffId, 'removed', actor.id, { email: existing.email });
      return json({ success: true, removed_id: staffId, seat_released: true });
    }
  }

  return null;
}
