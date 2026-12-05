import { digest, type Actor } from '../auth';
import { effectiveStoreStatus, storeIsAvailable } from '../store-status';

export type InventoryDB = { prepare(sql: string): any; batch(statements: any[]): Promise<unknown> };
export type InventoryContext = { storeId: string; actor: Actor };
export class InventoryError extends Error {
  constructor(public code: string, public status: number, message: string) { super(message); }
}
export function inventoryFail(code: string, status: number, message: string): never {
  throw new InventoryError(code, status, message);
}
export function validId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{1,120}$/.test(value);
}
export function objectBody(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) inventoryFail('invalid_body', 400, 'راجع البيانات المرسلة');
  return value as Record<string, unknown>;
}

// The actor must come from currentActor or trusted server delegation, never JSON.
export async function inventoryContext(db: InventoryDB, request: Request, actor: Actor | null): Promise<InventoryContext> {
  if (!actor || actor.is_active !== 1) inventoryFail('authentication_required', 401, 'يرجى تسجيل الدخول');
  if (!['merchant', 'super_admin'].includes(actor.role)) inventoryFail('permission_denied', 403, 'ليست لديك صلاحية المخزون');
  const url = new URL(request.url);
  const stores = url.searchParams.getAll('store_id');
  if (stores.length > 1) inventoryFail('invalid_store', 400, 'حدد متجرًا واحدًا');
  const storeId = stores[0] || actor.store_id;
  if (!validId(storeId)) inventoryFail('invalid_store', 400, 'تعذر تحديد المتجر');
  if (actor.role !== 'super_admin' && actor.store_id !== storeId) inventoryFail('permission_denied', 403, 'لا يمكنك الوصول إلى متجر آخر');
  const store = await db.prepare('SELECT is_active FROM stores WHERE id=?').bind(storeId).first();
  if (!store) inventoryFail('store_not_found', 404, 'المتجر غير موجود');
  const subscription = await db.prepare('SELECT status,start_date,end_date FROM subscriptions WHERE store_id=? ORDER BY created_at DESC,id DESC LIMIT 1').bind(storeId).first();
  if (!storeIsAvailable(effectiveStoreStatus(actor.is_active, store.is_active, subscription))) {
    inventoryFail('store_inactive', 403, 'المتجر أو الاشتراك غير فعال');
  }
  return { storeId, actor };
}

function canonical(value: unknown): string {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number' && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonical((value as Record<string, unknown>)[k])).join(',') + '}';
  }
  return inventoryFail('invalid_payload', 400, 'البيانات غير صالحة');
}

export async function inventoryOperationIdentity(context: InventoryContext, id: unknown, kind: string, payload: unknown) {
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    inventoryFail('invalid_operation_id', 400, 'معرف العملية غير صالح؛ أعد المحاولة');
  }
  return { id, hash: await digest(canonical({ kind, actor_id: context.actor.id, payload })) };
}

export async function previousInventoryOperation(db: InventoryDB, context: InventoryContext, identity: {id: string; hash: string}) {
  const existing = await db.prepare('SELECT payload_hash,result_json FROM inventory_operations WHERE store_id=? AND id=?').bind(context.storeId, identity.id).first();
  if (!existing) return null;
  if (existing.payload_hash !== identity.hash) inventoryFail('operation_conflict', 409, 'معرف العملية مستخدم لبيانات أخرى');
  return JSON.parse(existing.result_json);
}

// All effects and the audit receipt commit together. Builders must include SQL
// assertions for conditional updates; a zero-row update alone is not an assertion.
export async function commitInventoryOperation(
  db: InventoryDB, context: InventoryContext, identity: {id: string; hash: string},
  kind: string, statements: any[], result: Record<string, unknown>, reference = ''
) {
  const previous = await previousInventoryOperation(db, context, identity);
  if (previous) return previous;
  try {
    await db.batch([
      db.prepare(`INSERT INTO inventory_operations(store_id,id,kind,payload_hash,actor_id,actor_name,reference,result_json)
        VALUES(?,?,?,?,?,?,?,?)`).bind(context.storeId, identity.id, kind, identity.hash, context.actor.id, context.actor.username, reference, JSON.stringify(result)),
      ...statements,
    ]);
    return result;
  } catch (error) {
    // Another identical request may have committed between the read and batch.
    const committed = await previousInventoryOperation(db, context, identity);
    if (committed) return committed;
    throw error;
  }
}
