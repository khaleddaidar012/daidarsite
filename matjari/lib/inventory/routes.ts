import type { Actor } from '../auth';
import { inventoryContext, InventoryError, type InventoryDB } from './security';
import { inventoryAccess, setInventoryEntitlement, type InventoryEnv } from './features';

export async function inventoryRoutes(path: string, request: Request, db: InventoryDB, actor: Actor | null, env: InventoryEnv = {}): Promise<Response | null> {
  if (path !== 'inventory' && !path.startsWith('inventory/')) return null;
  const headers = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' };
  try {
    const context = await inventoryContext(db, request, actor);
    if (path === 'inventory/access' && request.method === 'GET') {
      return Response.json({ success: true, store_id: context.storeId, ...await inventoryAccess(db, context, env) }, { headers });
    }
    if (path === 'inventory/entitlements' && request.method === 'PUT') return Response.json(await setInventoryEntitlement(db, context, await request.json()), {headers});
    return Response.json({ success: false, error: 'العملية غير متاحة', code: 'not_found' }, { status: 404, headers });
  } catch (error) {
    if (error instanceof InventoryError) return Response.json({ success: false, error: error.message, code: error.code }, { status: error.status, headers });
    throw error;
  }
}
