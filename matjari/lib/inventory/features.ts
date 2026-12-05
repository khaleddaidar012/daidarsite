import { commitInventoryOperation, inventoryFail, inventoryOperationIdentity, objectBody, type InventoryContext, type InventoryDB } from './security';
export type InventoryEnv = { INVENTORY_BASIC_ENABLED?: string; INVENTORY_ADVANCED_ENABLED?: string };
export type InventoryFeature = 'basic' | 'advanced';
export async function inventoryAccess(db: InventoryDB, context: InventoryContext, env: InventoryEnv) {
  if (env.INVENTORY_BASIC_ENABLED !== 'true') return { basic: false, advanced: false };
  try {
    const rows = (await db.prepare(`SELECT feature FROM inventory_entitlements WHERE store_id=? AND enabled=1
      AND (expires_at IS NULL OR expires_at>strftime('%Y-%m-%dT%H:%M:%fZ','now'))`).bind(context.storeId).all()).results || [];
    const basic = rows.some((r: any) => r.feature === 'basic');
    return { basic, advanced: basic && env.INVENTORY_ADVANCED_ENABLED === 'true' && rows.some((r: any) => r.feature === 'advanced') };
  } catch (error: any) {
    if (/no such table: inventory_entitlements/.test(error.message || '')) return { basic: false, advanced: false };
    throw error;
  }
}
export async function requireInventoryFeature(db: InventoryDB, context: InventoryContext, env: InventoryEnv, feature: InventoryFeature = 'basic') {
  const access = await inventoryAccess(db, context, env);
  if (!access[feature]) inventoryFail('feature_unavailable', 403, 'ميزة المخزون غير مفعلة لهذا المتجر');
  return access;
}
// Recheck inside each mutation batch to catch a grant revoked after authorization.
export function inventoryGrantAssertion(db: InventoryDB, context: InventoryContext, feature: InventoryFeature = 'basic') {
  return db.prepare(`INSERT INTO inventory_write_guards(ok) SELECT CASE WHEN
    (SELECT count(*) FROM inventory_entitlements WHERE store_id=? AND enabled=1
      AND feature IN ('basic',?) AND (expires_at IS NULL OR expires_at>strftime('%Y-%m-%dT%H:%M:%fZ','now')))=?
    THEN 1 ELSE 0 END`).bind(context.storeId, feature, feature === 'advanced' ? 2 : 1);
}
export async function setInventoryEntitlement(db: InventoryDB, context: InventoryContext, input: unknown) {
  if (context.actor.role !== 'super_admin') inventoryFail('permission_denied', 403, 'تعديل صلاحيات المزايا للإدارة فقط');
  const body = objectBody(input);
  if (Object.keys(body).some(k => !['operation_id','feature','enabled','expires_at','reason'].includes(k))) inventoryFail('invalid_field', 400, 'حقول غير مدعومة');
  if (!['basic','advanced'].includes(String(body.feature)) || typeof body.enabled !== 'boolean') inventoryFail('invalid_grant', 400, 'راجع بيانات الميزة');
  const expires = body.expires_at ?? null;
  if (expires !== null && (typeof expires !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(expires) || !Number.isFinite(Date.parse(expires)) || new Date(expires).toISOString() !== expires)) inventoryFail('invalid_expiry', 400, 'تاريخ انتهاء الميزة غير صالح');
  if (typeof body.reason !== 'string' || !body.reason.trim() || body.reason.length > 500) inventoryFail('reason_required', 400, 'اكتب سبب تعديل الصلاحية');
  const payload = {feature:body.feature,enabled:body.enabled,expires_at:expires,reason:body.reason.trim()};
  const identity = await inventoryOperationIdentity(context, body.operation_id, 'entitlement', payload);
  return commitInventoryOperation(db, context, identity, 'entitlement', [
    db.prepare(`INSERT INTO inventory_entitlements(store_id,feature,enabled,expires_at,granted_by) VALUES(?,?,?,?,?)
      ON CONFLICT(store_id,feature) DO UPDATE SET enabled=excluded.enabled,expires_at=excluded.expires_at,granted_by=excluded.granted_by,updated_at=datetime('now')`)
      .bind(context.storeId, body.feature, body.enabled ? 1 : 0, expires, context.actor.id),
  ], {success:true,...payload});
}
