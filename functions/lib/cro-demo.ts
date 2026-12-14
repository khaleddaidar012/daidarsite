import { CRO_PREVIEW_ORIGIN } from '../../shared/cro-preview';

const STORE = 'store-55c04c47-a228-4e26-96cd-d6b1f616998e';
type DemoDatabase = {
  prepare(sql: string): { bind(key: string): { first(): Promise<{ payload: string } | null> } };
};

function pick(row: Record<string, unknown>, fields: readonly string[]) {
  return Object.fromEntries(fields.map(field => [field, row[field]]));
}
export async function croDemoResponse(request: Request, db?: DemoDatabase): Promise<Response | null> {
  if (request.method !== 'GET') return null;
  const url = new URL(request.url);
  if (url.origin !== CRO_PREVIEW_ORIGIN) return null;
  const products = url.pathname === '/api/store/products' && url.searchParams.get('store_id') === STORE;
  const overview = url.pathname === '/api/store/store' && url.searchParams.get('id') === STORE;
  if (!products && !overview) return null;
  try {
    const row = await db?.prepare('SELECT payload FROM cro_preview_demo_snapshot WHERE resource=?')
      .bind(products ? 'products' : 'store').first();
    if (!row) throw new Error('Preview catalog unavailable');
    const data = JSON.parse(row.payload) as { store?: Record<string, unknown>; products?: Record<string, unknown>[] };
    const headers = { 'Cache-Control': 'public, max-age=120' };
    if (products && Array.isArray(data.products)) {
      return Response.json({ success: true, products: data.products.filter(row => row.store_id === STORE).map(row =>
        pick(row, ['id','store_id','name','description','category','price','is_available','stock','image_data','created_at','updated_at'])) }, { headers });
    }
    if (overview && data.store?.id === STORE) {
      return Response.json({ success: true, store: { ...pick(data.store, [
        'id','name','activity_type','bio','logo_data','currency','theme_id','hero_enabled','hero_title','hero_product_id','is_active',
      ]), is_demo: true, whatsapp_number: '' } }, { headers });
    }
  } catch {
    // A missing or invalid fixture does not change the production catalog.
  }
  return Response.json({ error: 'كتالوج سِمت غير متاح حاليًا' }, { status: 502 });
}
