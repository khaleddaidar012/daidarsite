import {attachVariants,productBranch,saveCatalog,selectedVariant} from '../../lib/flow-products';
import { storeFunnelAnalytics } from '../../lib/funnel-analytics';
import { currentActor, publicUser, newSession, passwordHash, passwordMatches, digest, token, cookie, rateLimit, type Actor } from '../../lib/auth';
import { CRO_PREVIEW_ORIGIN } from '../../../shared/cro-preview';
import { metaLandingEvent, sendMetaGrowth, sendMetaGrowthOnce, type MetaGrowthEnv } from '../../../shared/growth-meta';
import { growthReport } from '../../lib/growth-report';
import {
  getAdvancedMarketingReport,
  recordTechError,
  recordVisitorBehavior,
  saveAccountClassification,
  saveCampaignManualEntry,
} from '../../lib/marketing-analytics';
import { sanitizeUtmValue } from '../../../shared/utm';
import { growthContextFromCookies } from '../../../shared/growth-context';
import { saveGrowthContext } from '../../../shared/growth-server';
import { ecoLogout, type EcoEnv, type EcoDB } from '../../../shared/ecosystem';
import { syncStoreResource } from '../../lib/ecosystem';
import {
  SOFT_DELETE_RETENTION_DAYS,
  TRIAL_DURATION_DAYS,
  addCalendarMonths,
  computePaidStartFromCurrent,
  displayStorePlan,
  effectiveStoreStatus,
  hasActivePaidSubscription,
  isPaidStoreSubscription,
  isTrialStoreSubscription,
  needsStoreUpgrade,
  parseSubscriptionNotes,
  parseSubscriptionTimestamp,
  serializeStoreSubscription,
  storeIsAvailable,
  trialStorePlanName,
} from '../../lib/store-status';
import { domainRoutes, type DomainEnv } from '../../lib/domains';
import {
  DEFAULT_MAX_PRODUCT_IMAGES,
  parseProductImagesInput,
  resolveProductImages,
} from '../../../shared/product-images';
import {shortLinkRoutes} from '../../lib/short-links';
import { productReviewRoutes } from '../../lib/product-reviews';
import { merchantBrandingRoutes } from '../../lib/merchant-branding';
import { merchantSeoRoutes } from '../../lib/merchant-seo';
import {
  ensurePromotionsSchema,
  evaluateCoupon,
  normalizeCouponCode,
  promotionRoutes,
  redeemCouponAtomically,
  type StoreCouponRow,
} from '../../lib/promotions';
import { merchantApiRoutes } from '../../lib/merchant-api';
import { abandonedCartRoutes, markAbandonedCartRecoveredOnOrder } from '../../lib/abandoned-carts';
import { merchantCrmRoutes } from '../../lib/merchant-crm';
import { getActiveStaffPermissions, storeStaffRoutes } from '../../lib/store-staff';
import { productCsvImportRoutes } from '../../lib/product-csv-import';
import { salesReportAndExportRoutes } from '../../lib/sales-reports';
import { dAnalyticsRoutes } from '../../lib/d-analytics';
import { storePixelsRoutes } from '../../lib/store-pixels';
import { dBookingRoutes } from '../../lib/d-booking';
import {getStorePlan, isStorePlanId, storePlanName, STORE_PLANS} from '../../lib/subscription-plans';
import { DEFAULT_STORE_THEME, isValidStoreThemeId, resolveStoreThemeId, type StoreThemeId } from '../../../shared/store-themes';
import { cairoTodayDate, parseProductBadgeInput, resolveEffectiveProductBadge } from '../../../shared/product-badges';
import {
  adminListStoreReferrals,
  adminReviewStoreReferral,
  attributeStoreReferral,
  getStoreReferralSummary,
  normalizeReferralCode,
  qualifyStoreReferralIfEligible,
} from '../../lib/referrals';
import { getDemoProducts, getDemoStore, isDemoStoreId } from '../../../shared/demo-store';
import { validateStoreSlug } from '../../../shared/store-draft';
import { normalizeWhatsAppPhone } from '../../../shared/whatsapp';
import {
  FUNNEL_STAGE_ORDER,
  isClientAllowedEvent,
  isServerAuthoritativeEvent,
  sanitizeDedupeKey,
  sanitizeEventMeta,
  sanitizeEventUtm,
  type ConversionEventName,
} from '../../../shared/conversion-events';
import {
  createKashierPaymentSession,
  fetchKashierSessionStatus,
  getKashierConfig,
  KashierGatewayUnavailableError,
  parseKashierWebhookEvent,
  verifyKashierWebhookSignature,
  type KashierEnv,
} from '../../lib/kashier';
// Cloudflare Pages Function with Cloudflare D1 Binding
export interface Env extends EcoEnv, DomainEnv, KashierEnv, MetaGrowthEnv {
  DB: EcoDB;
  READ_ONLY_PREVIEW?: string;
  KASHIER_FETCH?: typeof fetch;
  REFERRAL_IP_SECRET?: string;
}

function readCookieValue(request: Request, name: string): string {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return '';
}

let productBadgeColumnsEnsured = false;
async function ensureProductBadgeColumns(db: EcoDB) {
  if (productBadgeColumnsEnsured) return;
  try {
    const info = await db.prepare('PRAGMA table_info(products)').all() as { results?: Array<{ name: string }> };
    const cols = new Set((info.results || []).map((c: { name: string }) => c.name));
    if (!cols.has('badge')) {
      await db.prepare('ALTER TABLE products ADD COLUMN badge TEXT').run().catch(() => {});
    }
    if (!cols.has('badge_date')) {
      await db.prepare('ALTER TABLE products ADD COLUMN badge_date TEXT').run().catch(() => {});
    }
    if (!cols.has('images_json')) {
      await db.prepare('ALTER TABLE products ADD COLUMN images_json TEXT').run().catch(() => {});
    }
    await db.prepare('CREATE INDEX IF NOT EXISTS idx_products_store_badge ON products(store_id, badge)').run().catch(() => {});
    productBadgeColumnsEnsured = true;
  } catch {
    // Non-fatal fallback; table_info retries on next call
  }
}

function serializeProductRow(row: any, isOwnerOrAdmin: boolean, todayCairo = cairoTodayDate()) {
  if (!row) return row;
  const effectiveBadge = resolveEffectiveProductBadge(row.badge, row.badge_date, todayCairo);
  const images = resolveProductImages(row);
  return {
    ...row,
    image_data: images[0] || '',
    images,
    badge: isOwnerOrAdmin ? (row.badge || null) : effectiveBadge,
    badge_date: row.badge_date || null,
    effective_badge: effectiveBadge,
  };
}

export const onRequest = ({request,env}:{request:Request;env:Env}) => handleStoreRequest(request,env);

// Kept only to read and display historical subscription requests/records. New
// purchases are defined exclusively by STORE_PLANS below.
const legacySubscriptionFeatureCatalog = {
  main_store: { label: 'المتجر الرئيسي', monthly: 200, annual: 0 },
  protection_bundle: { label: 'الحماية والمتابعة — نسخ احتياطي وإشعارات', monthly: 100, annual: 0 },
  custom_domain: { label: 'دومين للمتجر', monthly: 0, annual: 600 },
  backups: { label: 'نسخ احتياطي', monthly: 50, annual: 0 },
  whatsapp_management: { label: 'إدارة المتجر عن طريق واتساب', monthly: 75, annual: 0 },
  phone_notifications: { label: 'إشعارات تلقائية على هاتفك', monthly: 75, annual: 0 },
} as const;
type LegacySubscriptionFeature = keyof typeof legacySubscriptionFeatureCatalog;

function requestsRetiredProtection(body: any): boolean {
  const features = body?.features;
  return (
    (Array.isArray(features) && features.includes('protection_bundle')) ||
    body?.protection_bundle === true ||
    body?.protection_bundle === 1 ||
    body?.protection_fee > 0
  );
}

function decodePaymentProof(value: unknown): { mime: string; base64: string } | null {
  if (typeof value !== 'string' || value.length > 1_400_000) return null;
  const match = value.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match || match[2].length % 4 !== 0) return null;
  try {
    const bytes = Uint8Array.from(atob(match[2]), char => char.charCodeAt(0));
    if (!bytes.length || bytes.length > 1_048_576) return null;
    const png = match[1] === 'image/png' && bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n);
    const jpeg = match[1] === 'image/jpeg' && bytes.length >= 3 && bytes[0]===255 && bytes[1]===216 && bytes[2]===255;
    const webp = match[1] === 'image/webp' && bytes.length >= 12 && String.fromCharCode(...bytes.slice(0,4))==='RIFF' && String.fromCharCode(...bytes.slice(8,12))==='WEBP';
    return png || jpeg || webp ? { mime: match[1], base64: match[2] } : null;
  } catch {
    return null;
  }
}

async function getStorePlanForLimits(db: any, storeId: string) {
  const row = await db.prepare('SELECT notes,status,price FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(storeId).first() as {notes?: string|null;status?:string;price?:number|string}|null;
  let planId: unknown;
  try {
    const notes=JSON.parse(row?.notes||'{}') as {plan_id?:unknown;features?:unknown[]};
    planId=notes.plan_id ?? notes.features?.find((feature): feature is string => typeof feature==='string'&&feature.startsWith('store_plan:'))?.slice('store_plan:'.length);
  } catch {
    planId=undefined;
  }
  const explicitPlan = getStorePlan(planId);
  if (explicitPlan) return explicitPlan;

  // Do not silently downgrade a paid legacy subscription to today's Basic
  // quota. Its original entitlement is unknown until the read-only audit is
  // reviewed and a deliberate mapping is approved.
  if (row?.status === 'active' && Number(row.price) > 0) return null;
  return STORE_PLANS.basic;
}

function validateStoreLogo(value: unknown): string | null {
  if (value === '') return '';
  if (typeof value !== 'string' || value.length > 700_000) return null;
  const decoded = decodePaymentProof(value);
  return decoded ? `data:${decoded.mime};base64,${decoded.base64}` : null;
}

// Server-only delegation. The public HTTP entry point never accepts an actor.
export async function handleStoreRequest(request:Request, env:Env, delegatedActor?:Actor) {
  const url = new URL(request.url);
  
  // Clean path
  let path = url.pathname;
  if (path.includes('/api/')) {
    path = path.substring(path.indexOf('/api/') + 5).replace(/\/$/, '');
  } else {
    path = path.replace(/^\//, '').replace(/\/$/, '');
  }

  const method = request.method;

  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (method === 'OPTIONS') {
    return new Response(null, { headers });
  }

  // Public preview has no authenticated management API yet. Only catalog reads
  // are enabled, so demo visitors cannot read customer records or mutate data.
  if (env.READ_ONLY_PREVIEW === 'true' &&
      (method !== 'GET' || !['stores', 'store', 'products'].includes(path))) {
    return new Response(JSON.stringify({ success: false, error: 'هذه نسخة معاينة للعرض فقط. التسجيل وإدارة المتاجر غير متاحين حالياً.' }), { status: 403, headers });
  }

  try {
    const db = env.DB;
    const fail = (message: string, status = 403) => new Response(JSON.stringify({ success: false, error: message }), { status, headers });
    // Server-to-server Kashier webhook (authenticated strictly by x-kashier-signature HMAC-SHA256, not browser Origin/cookies).
    if (path === 'payments/kashier/webhook' && method === 'POST') {
      if (!request.headers.get('Content-Type')?.startsWith('application/json')) return fail('يلزم إرسال JSON', 415);
      if (Number(request.headers.get('Content-Length') || 0) > 524288) return fail('حجم البيانات كبير جداً', 413);
      const kashierConfig = getKashierConfig(env);
      if (!kashierConfig.configured) return fail('بوابة الدفع غير مفعّلة في هذه البيئة', 503);
      const payload = await request.json().catch(() => null) as any;
      if (!payload || typeof payload !== 'object') return fail('بيانات الإشعار غير صالحة', 400);
      const sigHeader = request.headers.get('x-kashier-signature') || request.headers.get('X-Kashier-Signature');
      const sigValid = await verifyKashierWebhookSignature(kashierConfig.apiKey, sigHeader, payload);
      if (!sigValid) return fail('توقيع إشعار الدفع غير صالح', 401);
      await ensureKashierTables(db);
      const parsed = parseKashierWebhookEvent(payload);
      if (!parsed.orderId && !parsed.kashierSessionId) return fail('معرف الطلب غير موجود', 400);
      const sessionRow = parsed.orderId
        ? await db.prepare('SELECT * FROM kashier_payment_sessions WHERE id=?').bind(parsed.orderId).first() as any
        : await db.prepare('SELECT * FROM kashier_payment_sessions WHERE kashier_session_id=?').bind(parsed.kashierSessionId).first() as any;
      if (!sessionRow) return new Response(JSON.stringify({ success: true, ignored: true }), { headers });
      if (parsed.paid) {
        if (parsed.currency && parsed.currency !== String(sessionRow.currency || 'EGP').toUpperCase()) {
          return fail('عملة الدفع غير مطابقة', 409);
        }
        if (parsed.amount !== null && parsed.amount + 0.01 < Number(sessionRow.amount)) {
          return fail('المبلغ المدفوع أقل من قيمة الاشتراك المطلوبة', 409);
        }
        const activation = await activateKashierPaidSession(db, env, sessionRow, parsed);
        return new Response(JSON.stringify({ success: true, ...activation }), { headers });
      }
      const nextStatus = /EXPIRE/i.test(parsed.rawStatus) ? 'expired' : /CANCEL/i.test(parsed.rawStatus) ? 'cancelled' : 'failed';
      await db.prepare("UPDATE kashier_payment_sessions SET status=?,raw_status=?,updated_at=datetime('now') WHERE id=? AND activated_subscription_id IS NULL").bind(nextStatus, parsed.rawStatus || nextStatus, sessionRow.id).run();
      return new Response(JSON.stringify({ success: true, status: nextStatus }), { headers });
    }
    if (!['GET', 'OPTIONS'].includes(method)) {
      if (request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) return fail('الطلب غير مسموح');
      if (request.headers.get('Sec-Fetch-Site') === 'cross-site') return fail('الطلب غير مسموح');
      if (method !== 'DELETE' && !request.headers.get('Content-Type')?.startsWith('application/json')) return fail('يلزم إرسال JSON', 415);
      if (Number(request.headers.get('Content-Length') || 0) > 2097152) return fail('حجم البيانات كبير جداً', 413);
    }
    const actor = delegatedActor || await currentActor(db, request, env);
    const shortResponse=await shortLinkRoutes(request,db,actor,path);
    if(shortResponse)return shortResponse;
    const reviewResponse = await productReviewRoutes(request, db, actor, path, headers);
    if (reviewResponse) return reviewResponse;
    const brandingResponse = await merchantBrandingRoutes(request, db, actor, path, headers);
    if (brandingResponse) return brandingResponse;
    const seoResponse = await merchantSeoRoutes(request, db, actor, path, headers);
    if (seoResponse) return seoResponse;
    const promoResponse = await promotionRoutes(request, db, actor, path, headers);
    if (promoResponse) return promoResponse;
    const merchantApiResponse = await merchantApiRoutes(request, db, actor, path, headers);
    if (merchantApiResponse) return merchantApiResponse;
    const abandonedResponse = await abandonedCartRoutes(request, db, actor, path, headers);
    if (abandonedResponse) return abandonedResponse;
    const crmResponse = await merchantCrmRoutes(request, db, actor, path, headers);
    if (crmResponse) return crmResponse;
    const staffResponse = await storeStaffRoutes(request, db, actor, path, headers);
    if (staffResponse) return staffResponse;
    const csvImportResponse = await productCsvImportRoutes(request, db, actor, path, headers);
    if (csvImportResponse) return csvImportResponse;
    const salesExportResponse = await salesReportAndExportRoutes(request, db, actor, path, headers);
    if (salesExportResponse) return salesExportResponse;
    const analyticsResponse = await dAnalyticsRoutes(request, db, actor, path, headers);
    if (analyticsResponse) return analyticsResponse;
    const pixelsResponse = await storePixelsRoutes(request, db, actor, path, headers);
    if (pixelsResponse) return pixelsResponse;
    const bookingResponse = await dBookingRoutes(request, db, actor, path, headers);
    if (bookingResponse) return bookingResponse;
    if(path==='domain-store'&&method==='GET')return new Response(JSON.stringify({store_id:null}),{headers});
function escapeXml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function storeLogoVersion(storeRow: { logo_data?: string | null; updated_at?: string | null; name?: string | null }): string {
  const logo = typeof storeRow.logo_data === 'string' ? storeRow.logo_data : '';
  const stamp = String(storeRow.updated_at || '');
  const sig = `${logo.length}:${logo.slice(-24)}:${stamp}:${String(storeRow.name || '').slice(0, 16)}`;
  let hash = 2166136261;
  for (let i = 0; i < sig.length; i++) {
    hash ^= sig.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function renderGenericStoreIconSvg(storeName: string, accentColor: string, bgColor: string): string {
  const safeAccent = /^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : '#0f766e';
  const safeBg = /^#[0-9a-fA-F]{6}$/.test(bgColor) ? bgColor : '#f8fafc';
  const cleanName = (storeName || '').trim();
  const initial = escapeXml(cleanName ? Array.from(cleanName)[0] : 'S');
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">',
    `<rect width="512" height="512" rx="112" fill="${safeAccent}"/>`,
    `<rect x="44" y="44" width="424" height="424" rx="84" fill="${safeBg}" fill-opacity="0.12"/>`,
    '<path d="M132 196h248l-22 184a28 28 0 0 1-28 24H182a28 28 0 0 1-28-24l-22-184Z" fill="#ffffff"/>',
    `<path d="M192 196v-24a64 64 0 0 1 128 0v24" fill="none" stroke="#ffffff" stroke-width="26" stroke-linecap="round"/>`,
    `<text x="256" y="330" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-size="126" font-weight="800" fill="${safeAccent}">${initial}</text>`,
    '</svg>',
  ].join('');
}

    if(path==='manifest'&&method==='GET'){
      const mode=(url.searchParams.get('mode')||'').trim();
      const lang=url.searchParams.get('lang')==='en'?'en':'ar';
      const isAr=lang==='ar';
      const reqStoreId=(url.searchParams.get('store_id')||'').trim();
      const isCustomDomain=url.searchParams.get('custom_domain')==='1';
      const themeColors:Record<string,{theme:string;bg:string}>={
        classic:{theme:'#0084d6',bg:'#f4f9fe'},
        minimal:{theme:'#18181b',bg:'#fafaf8'},
        boutique:{theme:'#8c2f13',bg:'#fbf5ee'},
        tech:{theme:'#070b14',bg:'#070b14'},
        catalog:{theme:'#059669',bg:'#f1f5f9'},
      };
      if(mode!=='admin'&&reqStoreId){
        const storeRow:any=await db.prepare('SELECT id, name, activity_type, logo_data, is_active, updated_at FROM stores WHERE id=? LIMIT 1').bind(reqStoreId).first();
        const deletedRow=storeRow?await getSoftDeleteRecord(db,reqStoreId):null;
        const subRow:any=storeRow?await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(reqStoreId).first():null;
        const ownerRow:any=storeRow?await db.prepare("SELECT is_active FROM users WHERE store_id=? AND role='merchant' LIMIT 1").bind(reqStoreId).first():null;
        const allowedPublic=!!storeRow&&!deletedRow&&(storeIsAvailable(effectiveStoreStatus(ownerRow?.is_active??1,storeRow.is_active,subRow))||actor?.role==='super_admin'||(actor?.role==='merchant'&&actor.store_id===storeRow.id));
        if(allowedPublic&&storeRow){
          const shortRow:any=await db.prepare('SELECT slug FROM store_short_links WHERE store_id=? LIMIT 1').bind(storeRow.id).first().catch(()=>null);
          const themeRow:any=await db.prepare('SELECT theme_id FROM store_themes WHERE store_id=? LIMIT 1').bind(storeRow.id).first().catch(()=>null);
          const palette=themeColors[resolveStoreThemeId(themeRow?.theme_id)]||themeColors.classic;
          const startUrl=isCustomDomain
            ?'/?source=pwa'
            :shortRow?.slug
              ?`/s/${encodeURIComponent(shortRow.slug)}?source=pwa`
              :`/${lang}/hub/stores/?view=storefront&store_id=${encodeURIComponent(storeRow.id)}&source=pwa`;
          const manifestId=isCustomDomain
            ?'/'
            :shortRow?.slug
              ?`/s/${encodeURIComponent(shortRow.slug)}`
              :`/?matjari_store=${encodeURIComponent(storeRow.id)}`;
          const decodedLogo=typeof storeRow.logo_data==='string'&&storeRow.logo_data.startsWith('data:image/')?decodePaymentProof(storeRow.logo_data):null;
          const hasLogo=!!decodedLogo;
          const ver=storeLogoVersion(storeRow);
          const iconSrc=`/api/store/icon?store_id=${encodeURIComponent(storeRow.id)}&v=${encodeURIComponent(ver)}`;
          const iconMime=hasLogo?decodedLogo.mime:'image/svg+xml';
          // Task 82: Store-branded icons ONLY — never mix Daidar/Matjari platform icons into merchant store manifests.
          const manifest={
            id:manifestId,
            name:String(storeRow.name||(isAr?'متجر إلكتروني':'Online Store')).slice(0,60),
            short_name:String(storeRow.name||(isAr?'المتجر':'Store')).slice(0,22),
            description:storeRow.activity_type?String(storeRow.activity_type):(isAr?'تسوّق مباشرة واطلب بسهولة':'Shop online effortlessly'),
            lang,
            dir:isAr?'rtl':'ltr',
            start_url:startUrl,
            scope:'/',
            display:'standalone',
            display_override:['standalone','minimal-ui'],
            background_color:palette.bg,
            theme_color:palette.theme,
            icons:[
              {src:iconSrc,sizes:'192x192',type:iconMime,purpose:'any'},
              {src:iconSrc,sizes:'512x512',type:iconMime,purpose:'any'},
              {src:iconSrc,sizes:'192x192',type:iconMime,purpose:'maskable'},
              {src:iconSrc,sizes:'512x512',type:iconMime,purpose:'maskable'},
              {src:iconSrc,sizes:'any',type:iconMime,purpose:'any'},
            ],
          };
          return new Response(JSON.stringify(manifest),{status:200,headers:{'Content-Type':'application/manifest+json; charset=utf-8','Cache-Control':'no-store','Vary':'Host','X-Content-Type-Options':'nosniff'}});
        }
      }
      const adminManifest={
        id:`/${lang}/hub/stores/?view=store_owner`,
        name:isAr?'دعيدر | منصة متجري':'Daidar | Matjari Platform',
        short_name:isAr?'متجري':'Matjari',
        description:isAr?'لوحة إدارة متجرك الإلكتروني ومنتجاتك وطلباتك عبر منصة متجري من دعيدر':'Manage your store, products, and orders with Daidar Matjari',
        lang,
        dir:isAr?'rtl':'ltr',
        start_url:`/${lang}/hub/stores/?view=store_owner`,
        scope:'/',
        display:'standalone',
        display_override:['standalone','minimal-ui'],
        background_color:'#f7fafe',
        theme_color:'#0084d6',
        icons:[
          {src:'/matjari/icons/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
          {src:'/matjari/icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
          {src:'/matjari/icons/icon-maskable-192.png',sizes:'192x192',type:'image/png',purpose:'maskable'},
          {src:'/matjari/icons/icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
        ],
      };
      return new Response(JSON.stringify(adminManifest),{status:200,headers:{'Content-Type':'application/manifest+json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
    }
    if(path==='icon'&&method==='GET'){
      const reqStoreId=(url.searchParams.get('store_id')||'').trim();
      const themeColors:Record<string,{theme:string;bg:string}>={
        classic:{theme:'#0084d6',bg:'#f4f9fe'},
        minimal:{theme:'#18181b',bg:'#fafaf8'},
        boutique:{theme:'#8c2f13',bg:'#fbf5ee'},
        tech:{theme:'#0e7490',bg:'#070b14'},
        catalog:{theme:'#059669',bg:'#f1f5f9'},
      };
      if(reqStoreId){
        const storeRow:any=await db.prepare('SELECT id, name, logo_data, is_active FROM stores WHERE id=? LIMIT 1').bind(reqStoreId).first();
        const decoded=storeRow?.logo_data?decodePaymentProof(storeRow.logo_data):null;
        if(decoded){
          const bytes=Uint8Array.from(atob(decoded.base64),c=>c.charCodeAt(0));
          return new Response(bytes,{status:200,headers:{'Content-Type':decoded.mime,'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
        }
        // Task 82: Neutral store-branded icon fallback (never leak Daidar/Matjari platform branding as the merchant's logo)
        const themeRow:any=storeRow?await db.prepare('SELECT theme_id FROM store_themes WHERE store_id=? LIMIT 1').bind(storeRow.id).first().catch(()=>null):null;
        const palette=themeColors[resolveStoreThemeId(themeRow?.theme_id)]||themeColors.classic;
        const svg=renderGenericStoreIconSvg(String(storeRow?.name||''),palette.theme,palette.bg);
        return new Response(svg,{status:200,headers:{'Content-Type':'image/svg+xml; charset=utf-8','Cache-Control':'public, max-age=1800','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
      }
      return Response.redirect(new URL('/matjari/icons/icon-192.png',url.origin).toString(),302);
    }
    const domainResponse = await domainRoutes(request, env, actor, path, decodePaymentProof);
    if (domainResponse) return domainResponse;
    if(path==='theme'&&method==='PUT'){
      if(!actor)return fail('يرجى تسجيل الدخول',401);
      if(actor.role!=='merchant'||!actor.store_id)return fail('تغيير ثيم المتجر متاح لصاحب المتجر فقط',403);
      const b=await request.json() as any;
      if(!isValidStoreThemeId(b?.theme_id))return fail('ثيم المتجر المختار غير صالح',400);
      const store=await db.prepare('SELECT id FROM stores WHERE id=?').bind(actor.store_id).first();
      if(!store)return fail('المتجر غير موجود',404);
      await saveStoreThemeId(db,actor.store_id,b.theme_id);
      await recordConversionEvent(db,{event_name:'theme_selected',dedupe_key:`theme_selected:${actor.store_id}`,source:'server',store_id:actor.store_id,actor_id:actor.id,actor_type:'merchant',meta:{theme_id:b.theme_id}});
      return new Response(JSON.stringify({success:true,theme_id:b.theme_id}),{headers});
    }
    if(path==='logo'&&method==='PUT'){
      if(!actor)return fail('يرجى تسجيل الدخول',401);
      if(actor.role!=='merchant'||!actor.store_id)return fail('رفع شعار المتجر متاح لصاحب المتجر فقط',403);
      const b=await request.json() as any;
      const validLogo=validateStoreLogo(b?.logo_data);
      if(validLogo===null)return fail('ارفع شعارًا صحيحًا بصيغة PNG أو JPG أو WebP وبحجم مناسب',400);
      const store=await db.prepare('SELECT id FROM stores WHERE id=?').bind(actor.store_id).first();
      if(!store)return fail('المتجر غير موجود',404);
      await db.prepare("UPDATE stores SET logo_data=?,updated_at=datetime('now') WHERE id=?").bind(validLogo,actor.store_id).run();
      return new Response(JSON.stringify({success:true,logo_data:validLogo}),{headers});
    }
    if(path==='auth/create-store'&&method==='POST'){
      if(!actor)return fail('سجل الدخول أولاً',401);
      if(actor.role!=='merchant')return fail('إنشاء المتجر متاح لحسابات التجار فقط',403);
      const b=await request.json() as any;
      const whatsappNumber=b.whatsapp_number??'';
      if(typeof b.name!=='string'||!b.name.trim()||b.name.length>160||typeof whatsappNumber!=='string'||(whatsappNumber!==''&&!/^\+?[0-9]{8,15}$/.test(whatsappNumber)))return fail('أدخل اسم المتجر ورقم واتساب صحيح إذا توفر',400);
      if(b.theme_id!==undefined&&!isValidStoreThemeId(b.theme_id))return fail('ثيم المتجر المختار غير صالح',400);
      const hasLogo=b.logo_data!==undefined&&b.logo_data!=='';
      const validatedLogo=hasLogo?validateStoreLogo(b.logo_data):'';
      if(hasLogo&&validatedLogo===null)return fail('ارفع شعارًا صحيحًا بصيغة PNG أو JPG أو WebP وبحجم مناسب',400);
      let desiredSlug:string|null=null;
      if(typeof b.slug==='string'&&b.slug.trim()){
        const slugCheck=validateStoreSlug(b.slug);
        if(!slugCheck.valid)return fail(slugCheck.errorAr||'اسم الرابط غير صالح',400);
        desiredSlug=slugCheck.slug;
      }
      if(actor.store_id){
        if(typeof b.client_request_id==='string'&&b.client_request_id.trim()){
          const existingStore=await db.prepare('SELECT id,name FROM stores WHERE id=?').bind(actor.store_id).first() as any;
          if(existingStore&&existingStore.name===b.name.trim()){
            const existingTheme=await getStoreThemeId(db,existingStore.id);
            return new Response(JSON.stringify({success:true,already_exists:true,store_id:existingStore.id,theme_id:existingTheme}),{headers});
          }
        }
        return fail('الحساب لديه متجر بالفعل',409);
      }
      let hasShortLinksTable=false;
      try{
        const tbl=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='store_short_links'").first();
        hasShortLinksTable=Boolean(tbl);
      }catch{hasShortLinksTable=false;}
      if(desiredSlug){
        const taken=hasShortLinksTable
          ? await db.prepare('SELECT store_id FROM store_short_links WHERE slug=? UNION ALL SELECT id AS store_id FROM stores WHERE id=? LIMIT 1').bind(desiredSlug,desiredSlug).first()
          : await db.prepare('SELECT id AS store_id FROM stores WHERE id=? LIMIT 1').bind(desiredSlug).first();
        if(taken)return new Response(JSON.stringify({success:false,code:'SLUG_TAKEN',error:'هذا الرابط مستخدم لمتجر آخر؛ اختر رابطًا آخر.'}),{status:409,headers});
      }
      const themeId:StoreThemeId=b.theme_id?b.theme_id:DEFAULT_STORE_THEME;
      const id='store-'+crypto.randomUUID();
      await ensureStoreThemeTable(db);
      await ensureTrialAndSoftDeleteTables(db);
      const claimKeys=await buildTrialClaimKeys(db,env,actor.id,id);
      const autoStartTrial=!(await hasClaimedTrial(db,claimKeys,id));
      const nowMs=Date.now();
      const trialStartIso=new Date(nowMs).toISOString();
      const trialEndIso=new Date(nowMs+TRIAL_DURATION_DAYS*86400000).toISOString();
      const trialNotes=JSON.stringify({is_trial:true,trial_source:'auto_signup',started_by:actor.id,started_at:trialStartIso});
      const subId=crypto.randomUUID();
      const statements:any[]=[
        db.prepare("INSERT INTO stores(id,name,activity_type,whatsapp_number,logo_data,is_active) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND store_id IS NULL)").bind(id,b.name.trim(),String(b.activity_type||'عام').trim().slice(0,100)||'عام',whatsappNumber,validatedLogo||'',autoStartTrial?1:0,actor.id),
        db.prepare('UPDATE users SET store_id=? WHERE id=? AND store_id IS NULL').bind(id,actor.id),
        autoStartTrial
          ? db.prepare("INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price,notes) SELECT ?,?,?,'trial',?,?,0,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND store_id=?)").bind(subId,id,trialStorePlanName(true),trialStartIso,trialEndIso,trialNotes,actor.id,id)
          : db.prepare("INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price) SELECT ?,?,'الباقة المجانية','awaiting_activation',date('now'),date('now'),0 WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND store_id=?)").bind(subId,id,actor.id,id),
        db.prepare("INSERT INTO store_themes(store_id,theme_id,updated_at) SELECT ?,?,datetime('now') WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND store_id=?)").bind(id,themeId,actor.id,id)
      ];
      if(autoStartTrial){
        for(const ck of claimKeys){
          statements.push(
            db.prepare("INSERT OR IGNORE INTO trial_claims(claim_key,store_id,user_id,source,actor_id,started_at,ends_at) SELECT ?,?,?,'auto_signup',?,?,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND store_id=?)").bind(ck,id,actor.id,actor.id,trialStartIso,trialEndIso,actor.id,id)
          );
        }
        statements.push(
          db.prepare("INSERT INTO trial_audit_logs(id,store_id,action,actor_id,reason,old_end_date,new_end_date) SELECT ?,?,'auto_signup_trial',?,'Auto-activated 14-day free trial on store creation',NULL,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND store_id=?)").bind(crypto.randomUUID(),id,actor.id,trialEndIso,actor.id,id)
        );
      }
      if(desiredSlug&&hasShortLinksTable){
        statements.push(
          db.prepare('UPDATE store_short_links SET is_primary=0 WHERE store_id=? AND EXISTS(SELECT 1 FROM users WHERE id=? AND store_id=?)').bind(id,actor.id,id),
          db.prepare('INSERT INTO store_short_links(slug,store_id,is_primary) SELECT ?,?,1 WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND store_id=?)').bind(desiredSlug,id,actor.id,id)
        );
      }
      try{
        await db.batch(statements);
      }catch(batchErr:any){
        if(/UNIQUE constraint/i.test(batchErr?.message||'')){
          return new Response(JSON.stringify({success:false,code:'SLUG_TAKEN',error:'هذا الرابط مستخدم لمتجر آخر؛ اختر رابطًا آخر.'}),{status:409,headers});
        }
        throw batchErr;
      }
      const ownerRow=await db.prepare('SELECT store_id FROM users WHERE id=?').bind(actor.id).first() as {store_id?:string|null}|null;
      if(!ownerRow?.store_id)return fail('تعذر إنشاء المتجر. حاول مرة أخرى.',500);
      if(ownerRow.store_id!==id){
        return new Response(JSON.stringify({success:true,already_exists:true,store_id:ownerRow.store_id,theme_id:themeId}),{headers});
      }
      await recordConversionEvent(db,{event_name:'store_created',dedupe_key:`store_created:${id}`,source:'server',actor_type:'merchant',store_id:id,actor_id:actor.id,utm:growthContextFromCookies(request.headers.get('Cookie')||'')?.last,meta:{theme_id:themeId,auto_trial:autoStartTrial}});
      await saveGrowthContext(db, request, `store_created:${id}`);
      if(autoStartTrial){
        await recordConversionEvent(db,{event_name:'store_published',dedupe_key:`store_published:${id}`,source:'server',store_id:id,actor_id:actor.id,actor_type:'merchant'});
        await recordConversionEvent(db,{event_name:'trial_published',dedupe_key:`trial_published:${id}`,source:'server',actor_type:'merchant',store_id:id,actor_id:actor.id,utm:growthContextFromCookies(request.headers.get('Cookie')||'')?.last,meta:{duration_days:TRIAL_DURATION_DAYS,end_date:trialEndIso,auto_started:true}});
      }
      if(autoStartTrial){
        const meta=metaLandingEvent(env,request,'trial_published',`trial_published:${id}`);
        if(meta)await sendMetaGrowth(env,request,meta);
      }
      if(normalizeWhatsAppPhone(b.whatsapp_number)){
        await recordConversionEvent(db,{event_name:'order_contact_ready',dedupe_key:`order_contact_ready:${id}`,source:'server',actor_type:'merchant',store_id:id,actor_id:actor.id,utm:b.utm});
      }
      const refCode=normalizeReferralCode(b.referral_code||readCookieValue(request,'matjari_ref'));
      if(refCode){
        await attributeStoreReferral(db,request,env.REFERRAL_IP_SECRET||env.KASHIER_API_KEY||'daidar-ref-hmac',{
          referredStoreId:id,
          referredUserId:actor.id,
          referredEmail:actor.email||null,
          referralCode:refCode,
        }).catch(()=>{});
      }
      return new Response(JSON.stringify({success:true,store_id:id,slug:desiredSlug||undefined,theme_id:themeId,trial_started:autoStartTrial,trial_ends_at:autoStartTrial?trialEndIso:undefined}),{headers});
    }
    if(path==='auth/activate-free'&&method==='POST'){
      if(!actor)return fail('سجل الدخول أولاً',401);
      if(actor.role!=='merchant'||!actor.store_id)return fail('هذا الإجراء متاح لصاحب المتجر فقط',403);
      const store=await db.prepare('SELECT * FROM stores WHERE id=?').bind(actor.store_id).first() as any;
      const subscription=await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(actor.store_id).first() as any;
      if(!store||!subscription)return fail('بيانات المتجر أو الاشتراك غير موجودة',404);
      if(store.is_active===1&&subscription.status==='active')return new Response(JSON.stringify({success:true,alreadyActive:true}),{headers});
      return fail('أرسل طلب اشتراك؛ يتم التفعيل بعد مراجعة الإدارة والموافقة عليه',403);
    }
    if(path==='trial/publish'&&method==='POST'){
      if(!actor)return fail('سجل الدخول أولاً',401);
      if(actor.role!=='merchant'||!actor.store_id)return fail('هذا الإجراء متاح لصاحب المتجر فقط',403);
      const body=await request.json().catch(()=>({})) as any;
      if(body?.consent!==true)return fail('يرجى تأكيد الموافقة على شروط الفترة التجريبية المجانية قبل النشر.',400);
      await ensureTrialAndSoftDeleteTables(db);
      const deletedRecord=await getSoftDeleteRecord(db,actor.store_id);
      if(deletedRecord)return fail('المتجر غير متاح حاليًا.',404);
      const store=await db.prepare('SELECT * FROM stores WHERE id=?').bind(actor.store_id).first() as any;
      if(!store)return fail('المتجر غير موجود',404);
      const existingSub=await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(actor.store_id).first() as any;
      const themeId=await getStoreThemeId(db,actor.store_id);
      if(hasActivePaidSubscription(1,store.is_active,existingSub)){
        return new Response(JSON.stringify({success:false,code:'ALREADY_PAID',error:'المتجر لديه اشتراك مدفوع نشط بالفعل.'}),{status:409,headers});
      }
      if(effectiveStoreStatus(1,store.is_active,existingSub)==='trial'){
        return new Response(JSON.stringify({
          success:true,
          already_active:true,
          store:withStoreStatus(store,1,existingSub,Date.now(),themeId,{trial_eligible:false}),
          subscription:serializeStoreSubscription(existingSub),
        }),{headers});
      }
      const pCount=await db.prepare('SELECT COUNT(*) AS n FROM products WHERE store_id=? AND is_available=1').bind(actor.store_id).first() as {n?:number}|null;
      if(!pCount||Number(pCount.n||0)<1){
        return new Response(JSON.stringify({success:false,code:'NO_PRODUCTS',error:'أضف منتجًا واحدًا على الأقل قبل نشر المتجر وبدء التجربة المجانية.'}),{status:400,headers});
      }
      if(!normalizeWhatsAppPhone(store.whatsapp_number)){
        return new Response(JSON.stringify({success:false,code:'INVALID_WHATSAPP',error:'أضف رقم واتساب صحيح في إعدادات المتجر قبل النشر.'}),{status:400,headers});
      }
      const claimKeys=await buildTrialClaimKeys(db,env,actor.id,actor.store_id);
      if(await hasClaimedTrial(db,claimKeys,actor.store_id)){
        return new Response(JSON.stringify({success:false,code:'TRIAL_ALREADY_USED',error:'لقد استخدمت الفترة التجريبية المجانية سابقًا. يمكنك الترقية إلى باقة مدفوعة لتفعيل المتجر.'}),{status:409,headers});
      }
      const nowMs=Date.now();
      const startIso=new Date(nowMs).toISOString();
      const endIso=new Date(nowMs+TRIAL_DURATION_DAYS*86400000).toISOString();
      const subId='sub-'+crypto.randomUUID();
      const notes=JSON.stringify({is_trial:true,trial_source:'self_publish',started_by:actor.id,consent_at:startIso});
      const stmts:any[]=[];
      for(const key of claimKeys){
        stmts.push(db.prepare('INSERT INTO trial_claims(claim_key,store_id,user_id,source,actor_id,started_at,ends_at) VALUES(?,?,?,?,?,?,?)').bind(key,actor.store_id,actor.id,'self_publish',actor.id,startIso,endIso));
      }
      stmts.push(
        db.prepare("INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price,notes,created_at,updated_at) VALUES(?,?,?,'trial',?,?,0,?,strftime('%Y-%m-%d %H:%M:%f','now'),datetime('now'))").bind(subId,actor.store_id,trialStorePlanName(true),startIso,endIso,notes),
        db.prepare("UPDATE stores SET is_active=1,updated_at=datetime('now') WHERE id=?").bind(actor.store_id),
        db.prepare("INSERT INTO trial_audit_logs(id,store_id,action,actor_id,reason,old_end_date,new_end_date) VALUES(?,?,'self_publish_trial',?,'Merchant self-published store for 14-day free trial',?,?)").bind('ta-'+crypto.randomUUID(),actor.store_id,actor.id,existingSub?.end_date||null,endIso),
      );
      try{
        await db.batch(stmts);
      }catch(err:any){
        if(/UNIQUE constraint/i.test(err?.message||'')){
          const latestSub=await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(actor.store_id).first() as any;
          const latestStore=await db.prepare('SELECT * FROM stores WHERE id=?').bind(actor.store_id).first() as any;
          if(latestStore&&effectiveStoreStatus(1,latestStore.is_active,latestSub)==='trial'){
            return new Response(JSON.stringify({
              success:true,
              already_active:true,
              store:withStoreStatus(latestStore,1,latestSub,Date.now(),themeId,{trial_eligible:false}),
              subscription:serializeStoreSubscription(latestSub),
            }),{headers});
          }
          return new Response(JSON.stringify({success:false,code:'TRIAL_ALREADY_USED',error:'لقد استخدمت الفترة التجريبية المجانية سابقًا.'}),{status:409,headers});
        }
        throw err;
      }
      await syncStoreResource(env,actor.store_id);
      await recordConversionEvent(db,{event_name:'store_published',dedupe_key:`store_published:${actor.store_id}`,source:'server',store_id:actor.store_id,actor_id:actor.id,actor_type:'merchant'});
      await recordConversionEvent(db,{event_name:'trial_published',dedupe_key:`trial_published:${actor.store_id}`,source:'server',actor_type:'merchant',store_id:actor.store_id,actor_id:actor.id,meta:{trial_source:'self_publish'}});
      const updatedStore=await db.prepare('SELECT * FROM stores WHERE id=?').bind(actor.store_id).first() as any;
      const updatedSub=await db.prepare('SELECT * FROM subscriptions WHERE id=?').bind(subId).first() as any;
      return new Response(JSON.stringify({
        success:true,
        store:withStoreStatus(updatedStore,1,updatedSub,Date.now(),themeId,{trial_eligible:false}),
        subscription:serializeStoreSubscription(updatedSub),
      }),{headers});
    }
    if(path==='subscription-requests'&&method==='POST'){
      if(!actor)return fail('يرجى تسجيل الدخول',401);
      if(actor.role!=='merchant'||!actor.store_id)return fail('طلب الاشتراك متاح لصاحب المتجر فقط');
      const body=await request.json() as any;
      if (requestsRetiredProtection(body)) return fail('إضافة الحماية والمتابعة لم تعد متاحة للشراء. احتفظنا بالاشتراكات المدفوعة السابقة كما هي.',400);
      if (body.features !== undefined && !Array.isArray(body.features)) return fail('بيانات الباقة غير صالحة',400);
      const planId: unknown=body.plan_id;
      if(body.theme_id!==undefined&&!isValidStoreThemeId(body.theme_id))return fail('ثيم المتجر المختار غير صالح',400);
      if(!isStorePlanId(planId))return fail('اختر باقة متاحة',400);
      const plan=getStorePlan(planId)!;
      const features=['main_store',`store_plan:${plan.id}`];
      const proof=decodePaymentProof(body.proof);
      if(!proof)return fail('ارفع صورة إيصال صحيحة بصيغة PNG أو JPG أو WEBP وبحجم لا يتجاوز 1 ميجابايت',400);
      const store=await db.prepare('SELECT id FROM stores WHERE id=?').bind(actor.store_id).first();
      if(!store)return fail('المتجر غير موجود',404);
      const monthlyTotal=plan.monthlyPrice;
      const annualTotal=0;
      const id='pay-'+crypto.randomUUID();
      await db.prepare(`INSERT INTO subscription_payment_requests(id,store_id,user_id,features_json,monthly_total,annual_total,due_now,proof_mime,proof_base64)
        VALUES(?,?,?,?,?,?,?,?,?)`).bind(id,actor.store_id,actor.id,JSON.stringify(features),monthlyTotal,annualTotal,monthlyTotal,proof.mime,proof.base64).run();
      if(body.theme_id)await saveStoreThemeId(db,actor.store_id,body.theme_id);
      await recordConversionEvent(db,{event_name:'payment_proof_submitted',dedupe_key:`payment_proof_submitted:${id}`,source:'server',actor_type:'merchant',store_id:actor.store_id,actor_id:actor.id,meta:{plan_tier:'paid'}});
      return new Response(JSON.stringify({success:true,request:{id,status:'pending',monthly_total:monthlyTotal,annual_total:annualTotal,due_now:monthlyTotal+annualTotal},theme_id:body.theme_id?body.theme_id:undefined}),{status:201,headers});
    }
    if (path === 'payments/kashier/config' && method === 'GET') {
      const kashierConfig = getKashierConfig(env);
      return new Response(JSON.stringify({
        success: true,
        enabled: kashierConfig.configured,
        mode: kashierConfig.mode,
        allowed_methods: kashierConfig.allowedMethods,
      }), { headers });
    }
    if (path === 'payments/kashier/session' && method === 'POST') {
      if (!actor) return fail('يرجى تسجيل الدخول', 401);
      if (actor.role !== 'merchant' || !actor.store_id) return fail('الدفع الإلكتروني للاشتراك متاح لصاحب المتجر فقط', 403);
      const latestPlan = await db.prepare('SELECT plan_name,status,end_date FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(actor.store_id).first() as any;
      if(latestPlan?.plan_name==='D_hub' && latestPlan.status==='active' && Date.parse(latestPlan.end_date)>Date.now())return fail('متجرك مشمول في اشتراك D_hub الحالي',409);
      await rateLimit(db, request, 'kashier_session', 15, 900000);
      const body = await request.json().catch(() => ({})) as any;
      if (requestsRetiredProtection(body)) return fail('إضافة الحماية والمتابعة لم تعد متاحة للشراء. احتفظنا بالاشتراكات المدفوعة السابقة كما هي.',400);
      if (body.features !== undefined && !Array.isArray(body.features)) return fail('بيانات الباقة غير صالحة',400);
      const kashierConfig = getKashierConfig(env);
      if (!kashierConfig.configured) return fail('بوابة الدفع الإلكتروني قيد التجهيز حاليًا؛ يمكنك استخدام التحويل اليدوي.', 503);
      const planId: unknown = body.plan_id;
      const months = Number(body.months ?? 1);
      const locale: 'ar' | 'en' = body.locale === 'en' ? 'en' : 'ar';
      if (![1, 3, 6, 12].includes(months)) return fail('اختر مدة اشتراك صحيحة (1 أو 3 أو 6 أو 12 شهرًا).', 400);
      if (body.theme_id !== undefined && !isValidStoreThemeId(body.theme_id)) return fail('ثيم المتجر المختار غير صالح', 400);
      if (!isStorePlanId(planId)) return fail('اختر باقة متاحة', 400);
      const plan=getStorePlan(planId)!;
      const features=['main_store',`store_plan:${plan.id}`];
      const store = await db.prepare('SELECT id, name FROM stores WHERE id=?').bind(actor.store_id).first() as any;
      if (!store || await getSoftDeleteRecord(db, actor.store_id)) return fail('المتجر غير متاح', 404);
      const monthlyTotal = plan.monthlyPrice;
      const totalAmount = monthlyTotal * months;
      if (!Number.isFinite(totalAmount) || totalAmount <= 0) return fail('قيمة الاشتراك غير صالحة', 400);
      if (body.theme_id) await saveStoreThemeId(db, actor.store_id, body.theme_id);

      await ensureKashierTables(db);
      const orderId = 'ksh-' + crypto.randomUUID().replace(/-/g, '').slice(0, 20);
      let redirectPath = env.ECOSYSTEM_DB ? `/${locale}/hub/stores/` : '/';
      const refererHeader = request.headers.get('Referer');
      if (refererHeader) {
        try {
          const refUrl = new URL(refererHeader);
          if (refUrl.origin === url.origin && (refUrl.pathname === '/' || /^\/(ar|en)\/hub\/stores\/?$/.test(refUrl.pathname))) {
            redirectPath = refUrl.pathname.endsWith('/') ? refUrl.pathname : `${refUrl.pathname}/`;
          }
        } catch {
          // keep default redirectPath
        }
      }
      const merchantRedirect = `${url.origin}${redirectPath}?view=store_owner&tab=subscription&kashier_order=${encodeURIComponent(orderId)}`;
      const cancelUrl = `${url.origin}${redirectPath}?view=store_owner&tab=subscription&kashier_order=${encodeURIComponent(orderId)}&kashier_cancelled=1`;
      const serverWebhook = `${url.origin}/api/store/payments/kashier/webhook`;
      const customerEmail = (actor.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(actor.email)) ? actor.email : `${actor.id}@matjari.daidarsoluations.com`;

      let created: { kashierSessionId: string; sessionUrl: string; status: string };
      try {
        created = await createKashierPaymentSession(
          kashierConfig,
          {
            orderId,
            amount: totalAmount,
            currency: 'EGP',
            merchantRedirect,
            cancelUrl,
            serverWebhook,
            customerEmail,
            customerReference: actor.store_id,
            display: locale,
            metaData: {
              storeId: actor.store_id,
              orderId,
              months: String(months),
            },
          },
          env.KASHIER_FETCH || fetch
        );
      } catch (err) {
        if (err instanceof KashierGatewayUnavailableError) {
          return fail(err.message, 503);
        }
        throw err;
      }

      await db.prepare(`
        INSERT INTO kashier_payment_sessions (id, kashier_session_id, store_id, user_id, features_json, months, amount, currency, mode, status, session_url, raw_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'EGP', ?, 'created', ?, ?)
      `).bind(
        orderId,
        created.kashierSessionId,
        actor.store_id,
        actor.id,
        JSON.stringify(features),
        months,
        totalAmount,
        kashierConfig.mode,
        created.sessionUrl,
        created.status
      ).run();

      const checkoutKey=`subscription_checkout_started:${orderId}`;
      await recordConversionEvent(db,{event_name:'subscription_checkout_started',dedupe_key:checkoutKey,source:'server',store_id:actor.store_id,actor_id:actor.id,actor_type:'merchant',is_test:kashierConfig.mode==='test'});
      await saveGrowthContext(db,request,checkoutKey);
      const meta=kashierConfig.mode==='test' ? null : metaLandingEvent(env,request,'subscription_checkout_started',checkoutKey);
      if(meta)await sendMetaGrowth(env,request,meta);
      return new Response(JSON.stringify({
        success: true,
        orderId,
        kashierSessionId: created.kashierSessionId,
        sessionUrl: created.sessionUrl,
        mode: kashierConfig.mode,
        amount: totalAmount,
        currency: 'EGP',
        months,
      }), { status: 201, headers });
    }
    if (path === 'payments/kashier/verify' && method === 'POST') {
      if (!actor) return fail('يرجى تسجيل الدخول', 401);
      if (actor.role !== 'merchant' || !actor.store_id) return fail('هذا الإجراء متاح لصاحب المتجر فقط', 403);
      await ensureKashierTables(db);
      const body = await request.json().catch(() => ({})) as any;
      const orderId = typeof body.order_id === 'string' ? body.order_id.trim() : '';
      if (!orderId) return fail('معرف عملية الدفع مطلوب', 400);
      const sessionRow = await db.prepare('SELECT * FROM kashier_payment_sessions WHERE id=? AND store_id=?').bind(orderId, actor.store_id).first() as any;
      if (!sessionRow) return fail('عملية الدفع غير موجودة', 404);
      if (sessionRow.activated_subscription_id) {
        await sendConfirmedGrowthPayment(db,env,request,sessionRow);
        return new Response(JSON.stringify({
          success: true,
          status: 'paid',
          activated: true,
          already_activated: true,
          subscription_id: sessionRow.activated_subscription_id,
          mode: sessionRow.mode,
        }), { headers });
      }
      const kashierConfig = getKashierConfig(env);
      if (!kashierConfig.configured || !sessionRow.kashier_session_id) {
        return new Response(JSON.stringify({ success: true, status: sessionRow.status || 'created', activated: false }), { headers });
      }
      const verified = await fetchKashierSessionStatus(kashierConfig, sessionRow.kashier_session_id, env.KASHIER_FETCH || fetch);
      if (verified.paid) {
        if (verified.currency && verified.currency !== String(sessionRow.currency || 'EGP').toUpperCase()) {
          return fail('عملة الدفع غير مطابقة', 409);
        }
        if (verified.amount !== null && verified.amount + 0.01 < Number(sessionRow.amount)) {
          return fail('المبلغ المدفوع أقل من قيمة الاشتراك المطلوبة', 409);
        }
        const activation = await activateKashierPaidSession(db, env, sessionRow, verified);
        if(activation.activated)await sendConfirmedGrowthPayment(db,env,request,sessionRow);
        return new Response(JSON.stringify({ success: true, status: 'paid', ...activation, mode: sessionRow.mode }), { headers });
      }
      const nextStatus = /EXPIRE/i.test(verified.rawStatus) ? 'expired' : /FAIL|DECLIN/i.test(verified.rawStatus) ? 'failed' : /CANCEL/i.test(verified.rawStatus) ? 'cancelled' : 'pending';
      await db.prepare("UPDATE kashier_payment_sessions SET status=?,raw_status=?,updated_at=datetime('now') WHERE id=? AND activated_subscription_id IS NULL").bind(nextStatus, verified.rawStatus, sessionRow.id).run();
      return new Response(JSON.stringify({ success: true, status: nextStatus, raw_status: verified.rawStatus, activated: false, mode: sessionRow.mode }), { headers });
    }
    if (path === 'behavior' && method === 'POST') {
      await rateLimit(db, request, 'behavior', 240, 3600000);
      const body = await request.json().catch(() => null) as Record<string, unknown> | null;
      if (!body) return fail('بيانات السلوك غير صالحة', 400);
      const ctx = growthContextFromCookies(request.headers.get('Cookie') || '');
      const isInternal = actor?.role === 'super_admin' || body.is_internal === true;
      const res = await recordVisitorBehavior(db, body, ctx, { isInternal, isTest: Boolean(body.is_test) });
      return new Response(JSON.stringify({ success: res.ok }), { headers });
    }
    if (path === 'tech-error' && method === 'POST') {
      await rateLimit(db, request, 'tech_error', 120, 3600000);
      const body = await request.json().catch(() => null) as Record<string, unknown> | null;
      if (!body) return fail('بيانات الخطأ غير صالحة', 400);
      const ctx = growthContextFromCookies(request.headers.get('Cookie') || '');
      const isInternal = actor?.role === 'super_admin' || body.is_internal === true;
      const res = await recordTechError(db, body, ctx, { isInternal, isTest: Boolean(body.is_test), storeId: actor?.store_id || null });
      return new Response(JSON.stringify({ success: res.ok, error: res.error }), { status: res.ok ? 200 : 400, headers });
    }
    if (path === 'events' && method === 'POST') {
      await rateLimit(db, request, 'events', 180, 3600000);
      const body = await request.json().catch(() => null) as any;
      const eventName = body?.event_name;
      if (isServerAuthoritativeEvent(eventName)) {
        return fail('لا يمكن تسجيل الأحداث الحرجة من الواجهة الأمامية مباشرة.', 403);
      }
      if (!isClientAllowedEvent(eventName)) {
        return fail('نوع الحدث غير مدعوم', 400);
      }
      const key = typeof body?.dedupe_key === 'string' ? body.dedupe_key : '';
      const generatedKey = /^[a-z_]+:(?:global|store-[a-z0-9-]+):[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(key) && key.startsWith(eventName + ':');
      const dedupeKey = generatedKey ? key : sanitizeDedupeKey(key) || `${eventName}:${crypto.randomUUID()}`;
      const storeId = actor?.store_id && actor.store_id === body?.store_id ? actor.store_id : null;
      const isInternal = actor?.role === 'super_admin' || body?.is_internal === true;
      const isDemo = eventName !== 'demo_opened' && Boolean(body?.is_demo || isDemoStoreId(storeId));
      const isTest = Boolean(body?.is_test);
      const recorded = await recordConversionEvent(db, {
        event_name: eventName,
        dedupe_key: dedupeKey,
        source: 'client',
        actor_type: actor?.role || 'visitor',
        is_internal: isInternal,
        is_demo: isDemo,
        is_test: isTest,
        store_id: storeId,
        actor_id: actor?.id || null,
        utm: growthContextFromCookies(request.headers.get('Cookie') || '')?.last,
        meta: body?.meta,
      });
      await saveGrowthContext(db, request, dedupeKey);
      const meta = !isInternal && !isDemo && !isTest
        ? metaLandingEvent(env, request, eventName, dedupeKey)
        : null;
      // A visitor can grant marketing consent after this visit was already counted locally.
      const metaAccepted = meta ? await sendMetaGrowthOnce(db, env, request, meta) : null;
      return new Response(JSON.stringify({
        success: true, recorded, deduplicated: !recorded,
        meta: metaAccepted !== null && url.origin !== CRO_PREVIEW_ORIGIN ? meta : null,
        meta_accepted: metaAccepted,
      }), { headers });
    }
    if (path === 'orders/track' && method === 'GET') {
      await ensureM14M15Tables(db);
      const orderId = (url.searchParams.get('id') || '').trim();
      const storeId = (url.searchParams.get('store_id') || '').trim();
      if (!orderId || !storeId) return fail('أدخل رقم الطلب ومعرّف المتجر', 400);
      if (orderId.startsWith('test-')) {
        const isOwnerOrAdmin = actor?.role === 'super_admin' || (actor?.role === 'merchant' && actor.store_id === storeId);
        if (!isOwnerOrAdmin) return fail('الطلب غير موجود', 404);
        const testRow = await db.prepare('SELECT id, store_id, status, total_price, items_json, created_at FROM test_orders WHERE id=? AND store_id=?').bind(orderId, storeId).first() as any;
        if (!testRow) return fail('الطلب غير موجود', 404);
        let itemCount = 0;
        try { itemCount = (JSON.parse(testRow.items_json || '[]') as any[]).reduce((s, it) => s + Number(it?.quantity || 0), 0); } catch { itemCount = 0; }
        return new Response(JSON.stringify({ success: true, order: { orderId: testRow.id, status: testRow.status, total_price: testRow.total_price, item_count: itemCount, created_at: testRow.created_at, is_test: true } }), { headers });
      }
      const deletedRecord = await getSoftDeleteRecord(db, storeId);
      if (deletedRecord && actor?.role !== 'super_admin') return fail('المتجر غير متاح', 404);
      const row = await db.prepare('SELECT id, store_id, status, total_price, items_json, created_at FROM orders WHERE id=? AND store_id=?').bind(orderId, storeId).first() as any;
      if (!row) return fail('الطلب غير موجود', 404);
      let itemCount = 0;
      try { itemCount = (JSON.parse(row.items_json || '[]') as any[]).reduce((s, it) => s + Number(it?.quantity || 0), 0); } catch { itemCount = 0; }
      return new Response(JSON.stringify({ success: true, order: { orderId: row.id, status: row.status === 'completed_via_whatsapp' ? 'new' : row.status, total_price: row.total_price, item_count: itemCount, created_at: row.created_at, is_test: false } }), { headers });
    }
    if (path === 'auth/session' && method === 'GET') {
      if (!actor) return fail('يرجى تسجيل الدخول', 401);
      const deletedRecord = actor.store_id ? await getSoftDeleteRecord(db, actor.store_id) : null;
      if (deletedRecord) {
        return new Response(JSON.stringify({
          success: true,
          user: publicUser(actor),
          store: null,
          subscription: null,
          deleted_store_notice: { deleted_at: deletedRecord.deleted_at, retention_until: deletedRecord.retention_until },
        }), { headers });
      }
      const store = actor.store_id ? await db.prepare('SELECT * FROM stores WHERE id=?').bind(actor.store_id).first() : null;
      const subscription = actor.store_id ? await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(actor.store_id).first() : null;
      const userActive = actor.store_id ? await db.prepare('SELECT is_active FROM users WHERE id=?').bind(actor.id).first() : null;
      const themeId = store ? await getStoreThemeId(db, (store as any).id) : DEFAULT_STORE_THEME;
      const trialEligible = store ? await computeTrialEligibility(db, env, actor.id, (store as any).id, userActive?.is_active ?? 1, (store as any).is_active, subscription) : false;
      return new Response(JSON.stringify({ success: true, user: publicUser(actor), store: store ? withStoreStatus(store, userActive?.is_active, subscription, Date.now(), themeId, { trial_eligible: trialEligible }) : null, subscription: serializeStoreSubscription(subscription) }), { headers });
    }
    if (path === 'auth/logout' && method === 'POST') {
      await db.prepare('DELETE FROM auth_sessions WHERE token_hash=?').bind(await digest(token(request))).run();
      const out = new Headers(headers);
      out.append('Set-Cookie', cookie('', 0));
      if (env.ECOSYSTEM_DB) {
        const ecoCleared = await ecoLogout(request, env).catch(() => null);
        if (ecoCleared) out.append('Set-Cookie', ecoCleared);
      }
      return new Response(JSON.stringify({ success: true }), { headers: out });
    }
    const adminPath = path.startsWith('admin/') || path === 'd1-status';
    const privatePath = adminPath || ['stats','reset-stats','simulate-visit','simulate-order','referrals/summary'].includes(path) ||
      (path === 'orders' && (method === 'GET' || method === 'PUT')) || (path === 'store' && method !== 'GET') ||
      (path.startsWith('products') && method !== 'GET');
    if (privatePath && !actor) return fail('يرجى تسجيل الدخول', 401);
    if (adminPath && actor?.role !== 'super_admin') return fail('هذه الصلاحية للإدارة فقط');
    if (path === 'referrals/summary' && method === 'GET') {
      if (!actor?.store_id) return fail('لا يوجد متجر مرتبط بهذا الحساب بعد', 404);
      const lang = url.searchParams.get('lang') === 'en' ? 'en' : 'ar';
      const summary = await getStoreReferralSummary(db, actor.store_id, actor.id, url.origin, lang);
      return new Response(JSON.stringify({ success: true, summary }), { headers });
    }
    if (path === 'admin/referrals' && method === 'GET') {
      const data = await adminListStoreReferrals(db);
      return new Response(JSON.stringify({ success: true, ...data }), { headers });
    }
    const adminReferralReview = path.match(/^admin\/referrals\/([^/]+)\/review$/);
    if (adminReferralReview && method === 'POST') {
      const body = await request.json() as any;
      if (body?.decision !== 'qualified' && body?.decision !== 'rejected') {
        return fail('قرار المراجعة غير صالح', 400);
      }
      const res = await adminReviewStoreReferral(db, adminReferralReview[1], body.decision, String(body.note || ''), actor!.id);
      if (!res.ok) return fail(res.error || 'تعذرت مراجعة الإحالة', res.status);
      return new Response(JSON.stringify({ success: true, ...res }), { headers });
    }
    if(path==='admin/subscription-requests'&&method==='GET'){
      const requests=await db.prepare(`SELECT r.id,r.store_id,r.user_id,r.features_json,r.monthly_total,r.annual_total,r.due_now,r.status,r.created_at,r.reviewed_at,s.name AS store_name,u.username
        FROM subscription_payment_requests r JOIN stores s ON s.id=r.store_id JOIN users u ON u.id=r.user_id ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END,r.created_at DESC LIMIT 100`).all();
      return new Response(JSON.stringify({success:true,requests:requests.results||[]}),{headers});
    }
    if(path==='admin/employee-renewal-requests'&&method==='GET'){
      const requests=await db.prepare(`SELECT r.id,r.store_id,r.employee_name,r.employee_email,r.months,r.proof_mime,r.source_payment_request_id,r.status,r.created_at,r.reviewed_at,s.name AS store_name,u.username,p.status AS source_payment_status,p.due_now AS source_payment_due_now
        FROM employee_store_renewal_requests r JOIN stores s ON s.id=r.store_id LEFT JOIN users u ON u.store_id=s.id LEFT JOIN subscription_payment_requests p ON p.id=r.source_payment_request_id
        WHERE u.id=(SELECT id FROM users WHERE store_id=s.id ORDER BY created_at LIMIT 1)
        ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END,r.created_at DESC LIMIT 100`).all();
      return new Response(JSON.stringify({success:true,requests:requests.results||[]}),{headers});
    }
    const employeeRenewalProof=path.match(/^admin\/employee-renewal-requests\/([^/]+)\/proof$/);
    if(employeeRenewalProof&&method==='GET'){
      const proof=await db.prepare('SELECT proof_mime,proof_base64 FROM employee_store_renewal_requests WHERE id=?').bind(employeeRenewalProof[1]).first() as any;
      if(!proof)return fail('إيصال التحويل غير موجود',404);
      const bytes=Uint8Array.from(atob(proof.proof_base64),char=>char.charCodeAt(0));
      const imageHeaders=new Headers(headers);imageHeaders.set('Content-Type',proof.proof_mime);imageHeaders.set('Content-Disposition','inline');
      return new Response(bytes,{headers:imageHeaders});
    }
    const employeeRenewalReview=path.match(/^admin\/employee-renewal-requests\/([^/]+)\/review$/);
    if(employeeRenewalReview&&method==='POST'){
      const body=await request.json() as any;
      if(!['approved','rejected'].includes(body.status))return fail('حالة المراجعة غير صالحة',400);
      const renewal=await db.prepare('SELECT * FROM employee_store_renewal_requests WHERE id=?').bind(employeeRenewalReview[1]).first() as any;
      if(!renewal)return fail('طلب التجديد غير موجود',404);
      if(renewal.status!=='pending')return fail('تمت مراجعة هذا الطلب بالفعل',409);
      const sourcePayment=renewal.source_payment_request_id?await db.prepare('SELECT * FROM subscription_payment_requests WHERE id=?').bind(renewal.source_payment_request_id).first() as any:null;
      if(body.status==='approved'&&sourcePayment&&sourcePayment.store_id!==renewal.store_id)return fail('إيصال التحويل لا يخص المتجر الموجود في طلب التجديد.',409);
      if(body.status==='approved'&&sourcePayment?.status==='approved')return fail('إيصال العميل معتمد بالفعل؛ لا توافق على طلب التجديد المكرر حتى لا يُمدد الاشتراك مرتين.',409);
      if(body.status==='approved'&&renewal.source_payment_request_id&&sourcePayment?.status!=='pending')return fail('طلب العميل المرتبط بالإيصال ليس قيد المراجعة، فلا يمكن تجديد الاشتراك بهذا الإيصال.',409);
      const reviewToken=crypto.randomUUID();
      if(body.status==='rejected'){
        await db.prepare("UPDATE employee_store_renewal_requests SET status='rejected',review_token=?,reviewed_by=?,reviewed_at=datetime('now') WHERE id=? AND status='pending'").bind(reviewToken,actor!.id,renewal.id).run();
        return new Response(JSON.stringify({success:true,status:'rejected'}),{headers});
      }
      const months=Number(renewal.months);
      if(!Number.isInteger(months)||months<1||months>12)return fail('مدة التجديد في الطلب غير صالحة',409);
      if(renewal.source_payment_request_id&&months!==1)return fail('إيصال طلب العميل الحالي يغطي شهرًا واحدًا فقط. ارفض الطلب واطلب إيصالًا مستقلًا للمدة الأطول.',409);
      if(renewal.source_payment_request_id&&sourcePayment){
        const features=(JSON.parse(sourcePayment.features_json||'[]') as unknown[]).filter((feature):feature is LegacySubscriptionFeature=>typeof feature==='string'&&feature in legacySubscriptionFeatureCatalog);
        if(!features.length)return fail('مزايا طلب العميل غير صالحة؛ راجع الطلب الأصلي.',409);
        const monthlyTotal=Number(sourcePayment.monthly_total)||0;
        const annualTotal=Number(sourcePayment.annual_total)||0;
        const planName=storePlanName(features);
        const currentSub=await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(renewal.store_id).first() as any;
        const paidStart=computePaidStartFromCurrent(currentSub);
        const paidEnd=addCalendarMonths(paidStart.baseMs,1);
        const preservedTrialEnd=isTrialStoreSubscription(currentSub)&&paidStart.baseMs>Date.now()?currentSub.end_date:null;
        const notes=JSON.stringify({features,annual_domain_fee:annualTotal,annual_domain_until:annualTotal?new Date(Date.now()+365*86400000).toISOString().slice(0,10):null,payment_request_id:sourcePayment.id,paid_starts_after_trial:preservedTrialEnd});
        const paymentReviewToken=crypto.randomUUID();
        await db.batch([
          db.prepare("UPDATE subscription_payment_requests SET status='approved',review_token=?,reviewed_by=?,reviewed_at=datetime('now') WHERE id=? AND status='pending'").bind(paymentReviewToken,actor!.id,sourcePayment.id),
          db.prepare("UPDATE employee_store_renewal_requests SET status='approved',review_token=?,reviewed_by=?,reviewed_at=datetime('now') WHERE id=? AND status='pending' AND EXISTS(SELECT 1 FROM subscription_payment_requests WHERE id=? AND status='approved' AND review_token=?)").bind(paymentReviewToken,actor!.id,renewal.id,sourcePayment.id,paymentReviewToken),
          db.prepare("INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price,notes,created_at,updated_at) SELECT ?,?,?,'active',?,?,?,?,strftime('%Y-%m-%d %H:%M:%f','now'),datetime('now') WHERE EXISTS(SELECT 1 FROM subscription_payment_requests WHERE id=? AND status='approved' AND review_token=?) AND EXISTS(SELECT 1 FROM employee_store_renewal_requests WHERE id=? AND status='approved' AND review_token=?)").bind('sub-'+crypto.randomUUID(),renewal.store_id,planName,paidStart.startDate,paidEnd,monthlyTotal+annualTotal,notes,sourcePayment.id,paymentReviewToken,renewal.id,paymentReviewToken),
          db.prepare("UPDATE stores SET is_active=1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND EXISTS(SELECT 1 FROM subscription_payment_requests WHERE id=? AND status='approved' AND review_token=?) AND EXISTS(SELECT 1 FROM employee_store_renewal_requests WHERE id=? AND status='approved' AND review_token=?)").bind(renewal.store_id,sourcePayment.id,paymentReviewToken,renewal.id,paymentReviewToken),
          db.prepare("UPDATE users SET is_active=1,updated_at=CURRENT_TIMESTAMP WHERE store_id=? AND role='merchant' AND EXISTS(SELECT 1 FROM subscription_payment_requests WHERE id=? AND status='approved' AND review_token=?) AND EXISTS(SELECT 1 FROM employee_store_renewal_requests WHERE id=? AND status='approved' AND review_token=?)").bind(renewal.store_id,sourcePayment.id,paymentReviewToken,renewal.id,paymentReviewToken),
        ]);
        const reviewed=await db.prepare('SELECT status,review_token FROM employee_store_renewal_requests WHERE id=?').bind(renewal.id).first() as any;
        if(reviewed?.status!=='approved'||reviewed?.review_token!==paymentReviewToken)return fail('تمت مراجعة الطلب من مسؤول آخر. حدّث القائمة.',409);
        await syncStoreResource(env,renewal.store_id);
        await recordConversionEvent(db,{event_name:isPaidStoreSubscription(currentSub)?'subscription_renewed':'paid_activated',dedupe_key:`paid_activated:${sourcePayment.id}`,source:'server',actor_type:'super_admin',store_id:renewal.store_id,actor_id:actor!.id,meta:{plan_tier:'paid',value_egp:monthlyTotal + annualTotal,months:1}});
        return new Response(JSON.stringify({success:true,status:'approved'}),{headers});
      }
      const existingSub=await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(renewal.store_id).first() as any;
      const paidStart=computePaidStartFromCurrent(existingSub);
      const paidEnd=addCalendarMonths(paidStart.baseMs,months);
      const assignBasicPlan=!existingSub||existingSub.status==='awaiting_activation'||existingSub.status==='trial'||Number(existingSub.price)<=0;
      const priorNotes=parseSubscriptionNotes(existingSub?.notes);
      const priorFeatures=Array.isArray(priorNotes.features)?priorNotes.features.filter((feature:unknown):feature is string=>typeof feature==='string'):[];
      const features=assignBasicPlan?['main_store','store_plan:basic']:priorFeatures;
      const planName=assignBasicPlan?storePlanName(features):existingSub.plan_name||storePlanName(features);
      const price=assignBasicPlan?200*months:Number(existingSub.price)||0;
      const entitlementNotes=assignBasicPlan?{}:{...priorNotes};
      for(const key of ['payment_request_id','kashier_order_id','kashier_session_id','kashier_transaction_id','kashier_payment_method','kashier_mode','payment_provider','employee_renewal_request_id','prior_subscription_id','months','paid_starts_after_trial','is_trial','trial_source','started_by'])delete entitlementNotes[key];
      const notes=JSON.stringify({
        ...entitlementNotes,
        features,
        ...(assignBasicPlan?{plan_id:'basic'}:(priorNotes.plan_id?{plan_id:priorNotes.plan_id}:{})),
        payment_provider:'employee_manual_transfer',
        employee_renewal_request_id:renewal.id,
        prior_subscription_id:existingSub?.id||null,
        renewal_months:months,
        paid_starts_after_trial:isTrialStoreSubscription(existingSub)&&paidStart.baseMs>Date.now()?existingSub.end_date:null,
      });
      const subId='sub-'+crypto.randomUUID();
      await db.batch([
        db.prepare("UPDATE employee_store_renewal_requests SET status='approved',review_token=?,reviewed_by=?,reviewed_at=datetime('now') WHERE id=? AND status='pending'").bind(reviewToken,actor!.id,renewal.id),
        db.prepare("INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price,notes,created_at,updated_at) SELECT ?,?,?,'active',?,?,?,?,strftime('%Y-%m-%d %H:%M:%f','now'),datetime('now') WHERE EXISTS(SELECT 1 FROM employee_store_renewal_requests WHERE id=? AND status='approved' AND review_token=?)").bind(subId,renewal.store_id,planName,paidStart.startDate,paidEnd,price,notes,renewal.id,reviewToken),
        db.prepare("UPDATE stores SET is_active=1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND EXISTS(SELECT 1 FROM employee_store_renewal_requests WHERE id=? AND status='approved' AND review_token=?)").bind(renewal.store_id,renewal.id,reviewToken),
        db.prepare("UPDATE users SET is_active=1,updated_at=CURRENT_TIMESTAMP WHERE store_id=? AND role='merchant' AND EXISTS(SELECT 1 FROM employee_store_renewal_requests WHERE id=? AND status='approved' AND review_token=?)").bind(renewal.store_id,renewal.id,reviewToken),
      ]);
      const reviewed=await db.prepare('SELECT status,review_token FROM employee_store_renewal_requests WHERE id=?').bind(renewal.id).first() as any;
      if(reviewed?.status!=='approved'||reviewed?.review_token!==reviewToken)return fail('تمت مراجعة الطلب من مسؤول آخر. حدّث القائمة.',409);
      await syncStoreResource(env,renewal.store_id);
      await recordConversionEvent(db,{event_name:isPaidStoreSubscription(existingSub)?'subscription_renewed':'paid_activated',dedupe_key:`paid_activated:${renewal.id}`,source:'server',actor_type:'super_admin',store_id:renewal.store_id,actor_id:actor!.id,meta:{plan_tier:'paid',months}});
      return new Response(JSON.stringify({success:true,status:'approved'}),{headers});
    }
    const proofMatch=path.match(/^admin\/subscription-requests\/([^/]+)\/proof$/);
    if(proofMatch&&method==='GET'){
      const proof=await db.prepare('SELECT proof_mime,proof_base64 FROM subscription_payment_requests WHERE id=?').bind(proofMatch[1]).first() as any;
      if(!proof)return fail('إيصال التحويل غير موجود',404);
      const bytes=Uint8Array.from(atob(proof.proof_base64),char=>char.charCodeAt(0));
      const imageHeaders=new Headers(headers);imageHeaders.set('Content-Type',proof.proof_mime);imageHeaders.set('Content-Disposition','inline');
      return new Response(bytes,{headers:imageHeaders});
    }
    const reviewMatch=path.match(/^admin\/subscription-requests\/([^/]+)\/review$/);
    if(reviewMatch&&method==='POST'){
      const body=await request.json() as any;
      if(!['approved','rejected'].includes(body.status))return fail('حالة المراجعة غير صالحة',400);
      const payRequest=await db.prepare('SELECT * FROM subscription_payment_requests WHERE id=?').bind(reviewMatch[1]).first() as any;
      if(!payRequest)return fail('طلب الاشتراك غير موجود',404);
      if(payRequest.status!=='pending')return fail('تمت مراجعة هذا الطلب بالفعل',409);
      if(body.status==='rejected'){
        await db.prepare("UPDATE subscription_payment_requests SET status='rejected',reviewed_by=?,reviewed_at=datetime('now') WHERE id=? AND status='pending'").bind(actor!.id,payRequest.id).run();
        return new Response(JSON.stringify({success:true,status:'rejected'}),{headers});
      }
      const features=JSON.parse(payRequest.features_json) as string[];
      if (Array.isArray(features) && features.includes('protection_bundle')) {
        return fail('هذا الطلب قديم ويتضمن إضافة لم تعد متاحة للشراء؛ لم يُعتمد أو يُحذف الاشتراك المدفوع السابق.',409);
      }
      const planFeature=features.find(feature=>feature.startsWith('store_plan:'));
      const planId=planFeature?.slice('store_plan:'.length);
      const plan=getStorePlan(planId);
      const isLegacyFeatures=features.includes('main_store')&&features.every(feature=>Object.prototype.hasOwnProperty.call(legacySubscriptionFeatureCatalog,feature));
      if(!Array.isArray(features)||!features.includes('main_store')||(!plan&&!isLegacyFeatures))return fail('خيارات الطلب غير صالحة',409);
      const monthlyTotal=plan?.monthlyPrice??features.reduce<number>((sum,feature)=>sum+legacySubscriptionFeatureCatalog[feature as LegacySubscriptionFeature].monthly,0);
      const annualTotal=plan?0:features.reduce<number>((sum,feature)=>sum+legacySubscriptionFeatureCatalog[feature as LegacySubscriptionFeature].annual,0);
      const planName=storePlanName(features);
      const currentSub=await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(payRequest.store_id).first() as any;
      const paidStart=computePaidStartFromCurrent(currentSub);
      const paidEnd=addCalendarMonths(paidStart.baseMs,1);
      const preservedTrialEnd=isTrialStoreSubscription(currentSub)&&paidStart.baseMs>Date.now()?currentSub.end_date:null;
      const notes=JSON.stringify({features,plan_id:plan?.id,annual_domain_fee:annualTotal,annual_domain_until:annualTotal?new Date(Date.now()+365*86400000).toISOString().slice(0,10):null,payment_request_id:payRequest.id,paid_starts_after_trial:preservedTrialEnd});
      const subId='sub-'+crypto.randomUUID();
      const reviewToken=crypto.randomUUID();
      await db.batch([
        db.prepare("UPDATE subscription_payment_requests SET status='approved',review_token=?,reviewed_by=?,reviewed_at=datetime('now') WHERE id=? AND status='pending'").bind(reviewToken,actor!.id,payRequest.id),
        db.prepare("INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price,notes,created_at,updated_at) SELECT ?,?,?,'active',?,?,?,?,strftime('%Y-%m-%d %H:%M:%f','now'),datetime('now') WHERE EXISTS(SELECT 1 FROM subscription_payment_requests WHERE id=? AND status='approved' AND review_token=?)").bind(subId,payRequest.store_id,planName,paidStart.startDate,paidEnd,monthlyTotal,notes,payRequest.id,reviewToken),
        db.prepare("UPDATE stores SET is_active=1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND EXISTS(SELECT 1 FROM subscription_payment_requests WHERE id=? AND status='approved' AND review_token=?)").bind(payRequest.store_id,payRequest.id,reviewToken),
        db.prepare("UPDATE users SET is_active=1,updated_at=CURRENT_TIMESTAMP WHERE store_id=? AND role='merchant' AND EXISTS(SELECT 1 FROM subscription_payment_requests WHERE id=? AND status='approved' AND review_token=?)").bind(payRequest.store_id,payRequest.id,reviewToken),
      ]);
      await syncStoreResource(env,payRequest.store_id);
      await recordConversionEvent(db,{event_name:isPaidStoreSubscription(currentSub)?'subscription_renewed':'paid_activated',dedupe_key:`paid_activated:${payRequest.id}`,source:'server',actor_type:'super_admin',store_id:payRequest.store_id,actor_id:actor!.id,meta:{plan_tier:'paid',value_egp:monthlyTotal + annualTotal,months:1}});
      return new Response(JSON.stringify({success:true,status:'approved'}),{headers});
    }
    if (['simulate-visit','simulate-order','reset-stats'].includes(path)) return fail('هذه العملية غير متاحة', 404);
    // Only the server session determines ownership. Body/localStorage roles are ignored.
    if (privatePath && actor?.role !== 'super_admin') {
      let storeId = url.searchParams.get('store_id');
      if (path === 'store') storeId = (await request.clone().json() as any).id;
      if (path === 'products' && method === 'POST') storeId = (await request.clone().json() as any).store_id;
      if (path.startsWith('products/')) {
        const product = await db.prepare('SELECT store_id FROM products WHERE id=?').bind(path.slice(9)).first() as any;
        if (!product) return fail('المنتج غير موجود', 404);
        storeId = product.store_id;
      }
      storeId ||= actor!.store_id;
      if (!storeId || storeId !== actor!.store_id) return fail('لا يمكنك الوصول إلى متجر آخر');
      // Server-side RBAC enforcement for non-owner store_staff accounts (Task 163)
      if (actor?.role === 'store_staff') {
        const staffPerms = await getActiveStaffPermissions(db, actor, storeId);
        if (!staffPerms) return fail('حساب الموظف غير نشط أو غير مصرح له بهذا المتجر', 403);
        if (path === 'store' || path === 'referrals/summary') {
          return fail('هذا الإجراء متاح لمالك المتجر فقط', 403);
        }
        if ((path === 'products' || path.startsWith('products/')) && method !== 'GET' && !staffPerms.includes('products:manage')) {
          return fail('ليس لديك صلاحية تعديل المنتجات', 403);
        }
        if (path === 'orders' && method === 'GET' && !staffPerms.includes('orders:view')) {
          return fail('ليس لديك صلاحية عرض الطلبات', 403);
        }
        if (path === 'orders' && method === 'PUT' && !staffPerms.includes('orders:manage')) {
          return fail('ليس لديك صلاحية تحديث حالات الطلبات', 403);
        }
        if (path === 'stats' && !staffPerms.includes('orders:view') && !staffPerms.includes('settings:view')) {
          return fail('ليس لديك صلاحية عرض الإحصائيات', 403);
        }
      }
      url.searchParams.set('store_id', storeId);
      const store = await db.prepare('SELECT is_active FROM stores WHERE id=?').bind(storeId).first() as any;
      const deletedRecord = await getSoftDeleteRecord(db, storeId);
      if (deletedRecord) return fail('المتجر غير متاح', 404);
      const sub = await db.prepare('SELECT status,start_date,end_date,price,notes FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(storeId).first() as any;
      const currentStatus = effectiveStoreStatus(1, store?.is_active, sub);
      // M09: allow preparing store details and products while in awaiting_activation draft state before publishing trial.
      const isDraftPrep = !store?.is_active && sub?.status === 'awaiting_activation';
      const draftPrepAllowed = isDraftPrep && (path === 'store' || path === 'products' || path.startsWith('products/'));
      if (!store?.is_active && !['orders', 'stats'].includes(path) && !draftPrepAllowed) return fail('متجرك بانتظار التفعيل من الإدارة');
      if (!['GET', 'HEAD'].includes(method) && !draftPrepAllowed) {
        if (!storeIsAvailable(currentStatus)) return fail('الاشتراك غير فعال. تواصل مع الدعم للتجديد.');
      }
    }
    if (path === 'store' && method === 'GET' && isDemoStoreId(url.searchParams.get('id'))) {
      return new Response(JSON.stringify({ success: true, store: getDemoStore(true) }), { headers });
    }
    if (path === 'products' && method === 'GET' && isDemoStoreId(url.searchParams.get('store_id'))) {
      return new Response(JSON.stringify({ success: true, products: getDemoProducts(true) }), { headers });
    }
    if (path === 'visit' && method === 'POST') {
      const peek = await request.clone().json().catch(() => null) as any;
      if (isDemoStoreId(peek?.store_id)) {
        return new Response(JSON.stringify({ success: true, demo: true, recorded: false }), { headers });
      }
    }
    if (path === 'orders' && method === 'POST') {
      const peek = await request.clone().json().catch(() => null) as any;
      if (isDemoStoreId(peek?.store_id)) {
        return new Response(
          JSON.stringify({
            success: false,
            demo: true,
            error: 'هذا متجر تجريبي للعرض فقط؛ لا يتم تسجيل طلبات حقيقية أو بدء دفع أو خصم مخزون.',
          }),
          { status: 403, headers }
        );
      }
    }
    if (!['GET', 'OPTIONS'].includes(method)) {
      const queryStoreId = url.searchParams.get('store_id') || url.searchParams.get('id');
      if (isDemoStoreId(queryStoreId)) {
        return fail('هذا متجر تجريبي للعرض فقط ولا يقبل تعديلات.', 403);
      }
      if (request.headers.get('Content-Type')?.startsWith('application/json')) {
        const peekBody = await request.clone().json().catch(() => null) as any;
        if (isDemoStoreId(peekBody?.store_id) || isDemoStoreId(peekBody?.id)) {
          return fail('هذا متجر تجريبي للعرض فقط ولا يقبل تعديلات.', 403);
        }
      }
    }

    if (path === 'store' && method === 'GET' && url.searchParams.get('id')) {
      const id = url.searchParams.get('id')!;
      const row = await db.prepare('SELECT is_active FROM stores WHERE id=?').bind(id).first() as any;
      const deletedRecord = await getSoftDeleteRecord(db, id);
      if (!row || (deletedRecord && actor?.role !== 'super_admin') || (!row.is_active && actor?.role !== 'super_admin' && actor?.store_id !== id)) return fail('المتجر غير متاح', 404);
    }
    if (path === 'stats' && method === 'GET') {
      const storeId = url.searchParams.get('store_id') || actor?.store_id;
      if (!storeId) return fail('حدد المتجر', 400);
      const summary = await db.prepare(`SELECT COUNT(*) AS totalVisits, COALESCE(SUM(date(visited_at)=date('now')),0) AS todayVisits FROM traffic_stats WHERE store_id=?`).bind(storeId).first();
      const devices = await db.prepare('SELECT device,COUNT(*) AS count FROM traffic_stats WHERE store_id=? GROUP BY device').bind(storeId).all();
      const recent = await db.prepare('SELECT * FROM traffic_stats WHERE store_id=? ORDER BY visited_at DESC LIMIT 8').bind(storeId).all();
      const daily = await db.prepare("SELECT date(visited_at) AS day,COUNT(*) AS count FROM traffic_stats WHERE store_id=? AND visited_at>=datetime('now','-30 days') GROUP BY date(visited_at) ORDER BY day").bind(storeId).all();
      return new Response(JSON.stringify({ success: true, stats: { ...summary as any, devices: devices.results, recent: recent.results, daily: daily.results } }), { headers });
    }
    if (path === 'visit' && method === 'POST') {
      await rateLimit(db,request,'visit',120,3600000);
      const b = await request.json() as any;
      const storeAccess = typeof b.store_id === 'string' ? await getStoreAccess(db,b.store_id) : null;
      if (!storeAccess || !storeIsAvailable(storeAccess.status)) return fail('المتجر غير متاح',404);
      await db.prepare('INSERT INTO traffic_stats(id,store_id,device,referrer) VALUES(?,?,?,?)').bind(crypto.randomUUID(),b.store_id,String(b.device||'موبايل').slice(0,80),String(b.referrer||'مباشر').slice(0,300)).run();
      return new Response(JSON.stringify({success:true}),{headers});
    }

    // 1. Auth: Login
    if (path === 'auth/login') {
      if (method === 'POST') {
        const body = await request.json() as any;
        const { username, password } = body;
        await rateLimit(db, request, 'login', 20, 900000);
        if (typeof username !== 'string' || typeof password !== 'string' || password.length > 256 || username.length > 254) return fail('بيانات الدخول غير صحيحة', 400);
        const loginId = (username || '').trim();

        const user = await db.prepare('SELECT * FROM users WHERE username=? OR (length(email)>0 AND email=?)').bind(loginId, loginId.toLowerCase()).first() as any;

        if (!user || !await passwordMatches(password, user.password)) {
          if (!user) await passwordHash(password);
          return new Response(JSON.stringify({ success: false, error: 'البريد الإلكتروني / اسم المستخدم أو كلمة المرور غير صحيحة' }), { status: 401, headers });
        }

        if ((user as any).is_active === 0) {
          return new Response(JSON.stringify({ success: false, error: 'حساب الأدمن موقوف حالياً.' }), { status: 403, headers });
        }

        let store: any = null;
        let subscription: any = null;
        let deletedStoreNotice: any = undefined;

        if ((user as any).store_id) {
          const deletedRecord = await getSoftDeleteRecord(db, (user as any).store_id);
          if (deletedRecord) {
            deletedStoreNotice = { deleted_at: deletedRecord.deleted_at, retention_until: deletedRecord.retention_until };
          } else {
            store = await db.prepare('SELECT * FROM stores WHERE id = ?').bind((user as any).store_id).first();
            subscription = await db.prepare('SELECT * FROM subscriptions WHERE store_id = ? ORDER BY created_at DESC LIMIT 1').bind((user as any).store_id).first();
          }
        }

        const themeId = store ? await getStoreThemeId(db, store.id) : DEFAULT_STORE_THEME;
        const trialEligible = store ? await computeTrialEligibility(db, env, user.id, store.id, user.is_active, store.is_active, subscription) : false;
        return new Response(JSON.stringify({
          success: true,
          user: publicUser(user),
          store: store ? withStoreStatus(store, user.is_active, subscription, Date.now(), themeId, { trial_eligible: trialEligible }) : null,
          subscription: serializeStoreSubscription(subscription),
          ...(deletedStoreNotice ? { deleted_store_notice: deletedStoreNotice } : {}),
        }), { headers: { ...headers, 'Set-Cookie': await newSession(db, user, env, request, body.link_identity===true) } });
      }
    }

    // 1.5. Auth: Register (New Merchant Self-Signup)
    if (path === 'auth/register') {
      if (method === 'POST') {
        await rateLimit(db, request, 'register', 5, 3600000);
        const body = await request.json() as any;
        const {
          store_name,
          activity_type = 'عام',
          whatsapp_number,
          currency = 'ج.م',
          email = '',
          username,
          password,
          theme_id,
        } = body;

        if (theme_id !== undefined && !isValidStoreThemeId(theme_id)) return fail('ثيم المتجر المختار غير صالح', 400);
        const resolvedTheme: StoreThemeId = theme_id ? theme_id : DEFAULT_STORE_THEME;

        const cleanEmail = (email || '').trim().toLowerCase();
        const cleanUsername = (username || cleanEmail.split('@')[0] || '').trim();
        if (typeof password !== 'string' || password.length < 8 || password.length > 256 || !cleanUsername || cleanUsername.length > 80 || String(store_name).length > 160 || String(whatsapp_number).length > 30 || cleanEmail.length > 254) return fail('أدخل بيانات صحيحة وكلمة مرور من ٨ إلى ٢٥٦ حرفاً', 400);
        const hashedPassword = await passwordHash(password);

        if (!store_name || !cleanEmail || !password || !whatsapp_number) {
          return new Response(JSON.stringify({ success: false, error: 'يرجى ملء جميع الحقول المطلوبة بما في ذلك بريد Google واسم المتجر' }), { status: 400, headers });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(cleanEmail)) {
          return new Response(JSON.stringify({ success: false, error: 'يرجى إدخال بريد إلكتروني حقيقي من Google (مثال: name@gmail.com)' }), { status: 400, headers });
        }

        const existingUser = await db.prepare('SELECT id FROM users WHERE username = ? OR (length(email)>0 AND email = ?)').bind(cleanUsername, cleanEmail).first();
        if (existingUser) {
          return new Response(JSON.stringify({ success: false, error: 'البريد الإلكتروني أو اسم المستخدم هذا مسجل مسبقاً، يرجى تسجيل الدخول' }), { status: 400, headers });
        }

        const storeId = 'store-' + crypto.randomUUID();
        const userId = 'usr-' + crypto.randomUUID();
        const subId = 'sub-' + crypto.randomUUID();

        await ensureStoreThemeTable(db);
        await ensureTrialAndSoftDeleteTables(db);
        const claimKeys = [`store:${storeId}`, `user:${userId}`, `email:${cleanEmail}`];
        const autoStartTrial = !(await hasClaimedTrial(db, claimKeys, storeId));
        const nowMs = Date.now();
        const trialStartIso = new Date(nowMs).toISOString();
        const trialEndIso = new Date(nowMs + TRIAL_DURATION_DAYS * 86400000).toISOString();
        const trialNotes = JSON.stringify({ is_trial: true, trial_source: 'auto_signup', started_by: userId, started_at: trialStartIso });

        const registerStatements: any[] = [
          db.prepare(`
            INSERT INTO stores (id, name, activity_type, whatsapp_number, currency, bio, is_active)
            VALUES (?, ?, ?, ?, ?, '', ?)
          `).bind(storeId, store_name.trim(), activity_type.trim(), whatsapp_number.trim(), currency, autoStartTrial ? 1 : 0),

          db.prepare(`
            INSERT INTO users (id, username, email, password, role, store_id, is_active)
            VALUES (?, ?, ?, ?, 'merchant', ?, 1)
          `).bind(userId, cleanUsername, cleanEmail, hashedPassword, storeId),

          autoStartTrial
            ? db.prepare(`
                INSERT INTO subscriptions (id, store_id, plan_name, status, start_date, end_date, price, notes)
                VALUES (?, ?, ?, 'trial', ?, ?, 0, ?)
              `).bind(subId, storeId, trialStorePlanName(true), trialStartIso, trialEndIso, trialNotes)
            : db.prepare(`
                INSERT INTO subscriptions (id, store_id, plan_name, status, start_date, end_date, price)
                VALUES (?, ?, 'الباقة المجانية', 'awaiting_activation', date('now'), date('now'), 0)
              `).bind(subId, storeId),

          db.prepare(`
            INSERT INTO store_themes (store_id, theme_id, updated_at)
            VALUES (?, ?, datetime('now'))
          `).bind(storeId, resolvedTheme),
        ];

        if (autoStartTrial) {
          for (const ck of claimKeys) {
            registerStatements.push(
              db.prepare('INSERT OR IGNORE INTO trial_claims(claim_key,store_id,user_id,source,actor_id,started_at,ends_at) VALUES(?,?,?,\'auto_signup\',?,?,?)')
                .bind(ck, storeId, userId, userId, trialStartIso, trialEndIso)
            );
          }
          registerStatements.push(
            db.prepare("INSERT INTO trial_audit_logs(id,store_id,action,actor_id,reason,old_end_date,new_end_date) VALUES(?,?,'auto_signup_trial',?,'Auto-activated 14-day free trial on merchant registration',NULL,?)")
              .bind(crypto.randomUUID(), storeId, userId, trialEndIso)
          );
        }

        await db.batch(registerStatements);

        const createdStore = await db.prepare('SELECT * FROM stores WHERE id = ?').bind(storeId).first();
        const createdUser = await db.prepare('SELECT id, username, email, role, store_id, is_active FROM users WHERE id = ?').bind(userId).first();
        const createdSub = await db.prepare('SELECT * FROM subscriptions WHERE id = ?').bind(subId).first();
        await recordConversionEvent(db, { event_name: 'store_created', dedupe_key: `store_created:${storeId}`, source: 'server', actor_type: 'merchant', store_id: storeId, actor_id: userId, utm: growthContextFromCookies(request.headers.get('Cookie') || '')?.last, meta: { theme_id: resolvedTheme, auto_trial: autoStartTrial } });
        await saveGrowthContext(db, request, `store_created:${storeId}`);
        if (autoStartTrial) {
          await recordConversionEvent(db, { event_name: 'trial_published', dedupe_key: `trial_published:${storeId}`, source: 'server', actor_type: 'merchant', store_id: storeId, actor_id: userId, utm: growthContextFromCookies(request.headers.get('Cookie') || '')?.last, meta: { duration_days: TRIAL_DURATION_DAYS, end_date: trialEndIso, auto_started: true } });
        }
        if (normalizeWhatsAppPhone(whatsapp_number)) {
          await recordConversionEvent(db, { event_name: 'order_contact_ready', dedupe_key: `order_contact_ready:${storeId}`, source: 'server', actor_type: 'merchant', store_id: storeId, actor_id: userId, utm: body.utm });
        }
        const regRefCode = normalizeReferralCode(body.referral_code || readCookieValue(request, 'matjari_ref'));
        if (regRefCode) {
          await attributeStoreReferral(db, request, env.REFERRAL_IP_SECRET || env.KASHIER_API_KEY || 'daidar-ref-hmac', {
            referredStoreId: storeId,
            referredUserId: userId,
            referredEmail: cleanEmail,
            referralCode: regRefCode,
          }).catch(() => {});
        }

        return new Response(JSON.stringify({
          success: true,
          user: createdUser,
          store: createdStore ? withStoreStatus(createdStore, (createdUser as any)?.is_active, createdSub, Date.now(), resolvedTheme, { trial_eligible: !autoStartTrial }) : null,
          subscription: serializeStoreSubscription(createdSub),
        }), { headers: { ...headers, 'Set-Cookie': await newSession(db, { ...createdUser as any, password: hashedPassword }, env, request) } });
      }
    }

    // 2. Super Admin: Merchants Directory
    if (path === 'admin/merchants') {
      if (method === 'GET') {
        await ensureTrialAndSoftDeleteTables(db);
        const onlyDeleted = url.searchParams.get('deleted') === '1';
        const includeDeleted = url.searchParams.get('include_deleted') === '1';
        const stores = await db.prepare('SELECT * FROM stores ORDER BY created_at DESC').all();
        const deletedRows = await db.prepare('SELECT store_id, deleted_at, deleted_by, reason, retention_until FROM deleted_stores WHERE restored_at IS NULL').all();
        const deletedMap = new Map<string, any>();
        for (const d of (deletedRows.results || []) as any[]) deletedMap.set(d.store_id, d);
        const results = [];
        for (const store of (stores.results || [])) {
          const storeId = (store as any).id;
          const del = deletedMap.get(storeId) || null;
          if (onlyDeleted && !del) continue;
          if (!onlyDeleted && !includeDeleted && del) continue;
          const user = await db.prepare('SELECT id, username, role, is_active FROM users WHERE store_id = ?').bind(storeId).first() as any;
          const sub = await db.prepare('SELECT * FROM subscriptions WHERE store_id = ? ORDER BY created_at DESC LIMIT 1').bind(storeId).first() as any;
          const pCount = await db.prepare('SELECT COUNT(*) as c FROM products WHERE store_id = ?').bind(storeId).first();
          const trialEligible = del ? false : await computeTrialEligibility(db, env, user?.id || null, storeId, user?.is_active ?? 1, (store as any).is_active, sub);
          results.push({
            store: withStoreStatus(store as any, user?.is_active, sub, Date.now(), DEFAULT_STORE_THEME, {
              trial_eligible: trialEligible,
              is_deleted: Boolean(del),
              deleted_at: del?.deleted_at || null,
              retention_until: del?.retention_until || null,
              delete_reason: del?.reason || null,
            }),
            user: user || { id: '', username: 'غير مرتبط', is_active: (store as any).is_active },
            subscription: sub ? serializeStoreSubscription(sub as any) : { status: 'unsubscribed', start_date: null, end_date: null, plan_name: displayStorePlan(null), is_paid: false, is_trial: false, plan_tier: 'free' },
            productCount: (pCount as any)?.c || 0,
            is_deleted: Boolean(del),
            deleted_at: del?.deleted_at || null,
            retention_until: del?.retention_until || null,
            delete_reason: del?.reason || null,
            trial_eligible: trialEligible,
          });
        }
        return new Response(JSON.stringify({ success: true, merchants: results }), { headers });
      }

      if (method === 'POST') {
        const body = await request.json() as any;
        const {
          store_name,
          activity_type,
          whatsapp_number,
          currency = 'ج.م',
          username,
          password,
          activate_trial,
        } = body;

        const cleanStoreName = typeof store_name === 'string' ? store_name.trim() : '';
        const cleanActivityType = typeof activity_type === 'string' && activity_type.trim() ? activity_type.trim() : 'تجارة عامة';
        const cleanWhatsapp = typeof whatsapp_number === 'string' ? whatsapp_number.trim() : '';
        const cleanUsername = typeof username === 'string' ? username.trim() : '';
        const shouldActivateTrial = activate_trial === true;

        if (!cleanStoreName || cleanStoreName.length > 160 || cleanActivityType.length > 100 || !cleanWhatsapp || cleanWhatsapp.length > 30 || !cleanUsername || cleanUsername.length > 80 || typeof password !== 'string' || password.length < 8 || password.length > 256) {
          return fail('راجع بيانات المتجر واسم المستخدم وكلمة المرور (٨ أحرف على الأقل)', 400);
        }
        const hashedPassword = await passwordHash(password);
        const existingUser = await db.prepare('SELECT id FROM users WHERE username = ?').bind(cleanUsername).first();
        if (existingUser) {
          return new Response(JSON.stringify({ success: false, error: 'اسم المستخدم محجوز بالفعل' }), { status: 400, headers });
        }

        const storeId = 'store-' + crypto.randomUUID();
        const userId = 'usr-' + crypto.randomUUID();
        const subId = 'sub-' + crypto.randomUUID();

        if (shouldActivateTrial) {
          await ensureTrialAndSoftDeleteTables(db);
          const nowMs = Date.now();
          const startIso = new Date(nowMs).toISOString();
          const endIso = new Date(nowMs + TRIAL_DURATION_DAYS * 86400000).toISOString();
          const notes = JSON.stringify({ is_trial: true, trial_source: 'admin_create', started_by: actor!.id });
          await db.batch([
            db.prepare(`
              INSERT INTO stores (id, name, activity_type, whatsapp_number, currency, bio, is_active)
              VALUES (?, ?, ?, ?, ?, '', 1)
            `).bind(storeId, cleanStoreName, cleanActivityType, cleanWhatsapp, currency),
            db.prepare(`
              INSERT INTO users (id, username, password, role, store_id, is_active)
              VALUES (?, ?, ?, 'merchant', ?, 1)
            `).bind(userId, cleanUsername, hashedPassword, storeId),
            db.prepare(`
              INSERT INTO subscriptions (id, store_id, plan_name, status, start_date, end_date, price, notes)
              VALUES (?, ?, ?, 'trial', ?, ?, 0, ?)
            `).bind(subId, storeId, trialStorePlanName(true), startIso, endIso, notes),
            db.prepare(`
              INSERT INTO trial_claims (claim_key, store_id, user_id, source, actor_id, started_at, ends_at)
              VALUES (?, ?, ?, 'admin_create', ?, ?, ?)
            `).bind(`store:${storeId}`, storeId, userId, actor!.id, startIso, endIso),
            db.prepare(`
              INSERT INTO trial_claims (claim_key, store_id, user_id, source, actor_id, started_at, ends_at)
              VALUES (?, ?, ?, 'admin_create', ?, ?, ?)
            `).bind(`user:${userId}`, storeId, userId, actor!.id, startIso, endIso),
            db.prepare(`
              INSERT INTO trial_audit_logs (id, store_id, action, actor_id, reason, old_end_date, new_end_date)
              VALUES (?, ?, 'admin_create_trial', ?, 'Admin enabled 14-day trial on store creation', NULL, ?)
            `).bind('ta-' + crypto.randomUUID(), storeId, actor!.id, endIso),
          ]);
        } else {
          await db.batch([db.prepare(`
            INSERT INTO stores (id, name, activity_type, whatsapp_number, currency, bio, is_active)
            VALUES (?, ?, ?, ?, ?, '', 0)
          `).bind(storeId, cleanStoreName, cleanActivityType, cleanWhatsapp, currency),

          db.prepare(`
            INSERT INTO users (id, username, password, role, store_id, is_active)
            VALUES (?, ?, ?, 'merchant', ?, 1)
          `).bind(userId, cleanUsername, hashedPassword, storeId),

          db.prepare(`
            INSERT INTO subscriptions (id, store_id, plan_name, status, start_date, end_date, price)
            VALUES (?, ?, 'الباقة المجانية', 'awaiting_activation', date('now'), date('now'), 0)
          `).bind(subId, storeId)]);
        }

        await syncStoreResource(env, storeId);
        await recordConversionEvent(db, { event_name: 'store_created', dedupe_key: `store_created:${storeId}`, source: 'server', actor_type: 'super_admin', is_internal: true, store_id: storeId, actor_id: actor!.id });
        if (shouldActivateTrial) {
          await recordConversionEvent(db, { event_name: 'trial_published', dedupe_key: `trial_published:${storeId}`, source: 'server', actor_type: 'super_admin', is_internal: true, store_id: storeId, actor_id: actor!.id, meta: { trial_source: 'admin_create' } });
        }
        const createdStore = await db.prepare('SELECT * FROM stores WHERE id = ?').bind(storeId).first();
        const createdUser = await db.prepare('SELECT id, username, role, is_active FROM users WHERE id = ?').bind(userId).first();
        const createdSub = await db.prepare('SELECT * FROM subscriptions WHERE id = ?').bind(subId).first();

        return new Response(JSON.stringify({
          success: true,
          merchant: {
            store: createdStore ? withStoreStatus(createdStore, (createdUser as any)?.is_active, createdSub, Date.now(), DEFAULT_STORE_THEME, { trial_eligible: !shouldActivateTrial }) : null,
            user: createdUser,
            subscription: serializeStoreSubscription(createdSub),
            productCount: 0,
            trial_eligible: !shouldActivateTrial,
          }
        }), { headers });
      }
    }

    // 3. Super Admin: Block Permanent Hard Delete + Soft-Delete / Restore / Trial Admin Actions
    if (/^admin\/merchants\/[^/]+$/.test(path) && method === 'DELETE') {
      return fail('الحذف الدائم غير متاح؛ استخدم الحذف القابل للاستعادة للحفاظ على السجلات.', 405);
    }

    const activateTrialMatch = path.match(/^admin\/merchants\/([a-zA-Z0-9-]+)\/activate-trial$/);
    if (activateTrialMatch && method === 'POST') {
      const storeId = activateTrialMatch[1];
      await ensureTrialAndSoftDeleteTables(db);
      const store = await db.prepare('SELECT * FROM stores WHERE id=?').bind(storeId).first() as any;
      if (!store) return fail('المتجر غير موجود', 404);
      if (await getSoftDeleteRecord(db, storeId)) return fail('المتجر محذوف حاليًا؛ استعده أولًا قبل تفعيل التجربة.', 409);
      const owner = await db.prepare('SELECT id, is_active FROM users WHERE store_id=? ORDER BY created_at LIMIT 1').bind(storeId).first() as any;
      const existingSub = await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(storeId).first() as any;
      if (hasActivePaidSubscription(owner?.is_active ?? 1, store.is_active, existingSub)) {
        return fail('المتجر لديه اشتراك مدفوع نشط بالفعل ولا يمكن استبداله بتجربة مجانية.', 409);
      }
      if (effectiveStoreStatus(owner?.is_active ?? 1, store.is_active, existingSub) === 'trial') {
        return fail('التجربة المجانية مفعلة بالفعل لهذا المتجر.', 409);
      }
      const claimKeys = await buildTrialClaimKeys(db, env, owner?.id || null, storeId);
      if (await hasClaimedTrial(db, claimKeys, storeId)) {
        return fail('هذا المتجر أو الحساب استخدم الفترة التجريبية المجانية سابقًا.', 409);
      }
      const nowMs = Date.now();
      const startIso = new Date(nowMs).toISOString();
      const endIso = new Date(nowMs + TRIAL_DURATION_DAYS * 86400000).toISOString();
      const subId = 'sub-' + crypto.randomUUID();
      const notes = JSON.stringify({ is_trial: true, trial_source: 'admin_grant', started_by: actor!.id });
      const stmts: any[] = [];
      for (const key of claimKeys) {
        stmts.push(db.prepare('INSERT INTO trial_claims(claim_key,store_id,user_id,source,actor_id,started_at,ends_at) VALUES(?,?,?,?,?,?,?)').bind(key, storeId, owner?.id || null, 'admin_grant', actor!.id, startIso, endIso));
      }
      stmts.push(
        db.prepare("INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price,notes,created_at,updated_at) VALUES(?,?,?,'trial',?,?,0,?,strftime('%Y-%m-%d %H:%M:%f','now'),datetime('now'))").bind(subId, storeId, trialStorePlanName(true), startIso, endIso, notes),
        db.prepare("UPDATE stores SET is_active=1,updated_at=datetime('now') WHERE id=?").bind(storeId),
        db.prepare("UPDATE users SET is_active=1,updated_at=datetime('now') WHERE store_id=? AND role='merchant'").bind(storeId),
        db.prepare("INSERT INTO trial_audit_logs(id,store_id,action,actor_id,reason,old_end_date,new_end_date) VALUES(?,?,'admin_activate_trial',?,'Admin activated 14-day free trial',?,?)").bind('ta-' + crypto.randomUUID(), storeId, actor!.id, existingSub?.end_date || null, endIso),
      );
      await db.batch(stmts);
      await syncStoreResource(env, storeId);
      await recordConversionEvent(db, { event_name: 'trial_published', dedupe_key: `trial_published:${storeId}`, source: 'server', actor_type: 'super_admin', is_internal: true, store_id: storeId, actor_id: actor!.id, meta: { trial_source: 'admin_grant' } });
      const updatedStore = await db.prepare('SELECT * FROM stores WHERE id=?').bind(storeId).first() as any;
      const updatedSub = await db.prepare('SELECT * FROM subscriptions WHERE id=?').bind(subId).first() as any;
      return new Response(JSON.stringify({
        success: true,
        store: withStoreStatus(updatedStore, 1, updatedSub, Date.now(), DEFAULT_STORE_THEME, { trial_eligible: false }),
        subscription: serializeStoreSubscription(updatedSub),
      }), { headers });
    }

    const extendTrialMatch = path.match(/^admin\/merchants\/([a-zA-Z0-9-]+)\/extend-trial$/);
    if (extendTrialMatch && method === 'POST') {
      const storeId = extendTrialMatch[1];
      await ensureTrialAndSoftDeleteTables(db);
      const body = await request.json().catch(() => ({})) as any;
      const days = Number(body?.days);
      const reason = typeof body?.reason === 'string' ? body.reason.trim() : '';
      if (!Number.isInteger(days) || days < 1 || days > 30) return fail('أدخل عدد أيام تمديد صحيح (من 1 إلى 30 يومًا).', 400);
      if (reason.length < 3 || reason.length > 300) return fail('يجب كتابة سبب واضح للتمديد الاستثنائي (3 أحرف على الأقل).', 400);
      const store = await db.prepare('SELECT * FROM stores WHERE id=?').bind(storeId).first() as any;
      if (!store) return fail('المتجر غير موجود', 404);
      if (await getSoftDeleteRecord(db, storeId)) return fail('المتجر محذوف حاليًا؛ استعده أولًا.', 409);
      const existingSub = await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(storeId).first() as any;
      if (!existingSub || isPaidStoreSubscription(existingSub) || !isTrialStoreSubscription(existingSub)) {
        return fail('التمديد الاستثنائي متاح فقط للمتاجر التي تستخدم الفترة التجريبية وليس الاشتراك المدفوع.', 409);
      }
      const existingEndMs = parseSubscriptionTimestamp(existingSub.end_date);
      const baseMs = Number.isFinite(existingEndMs) && existingEndMs > Date.now() ? existingEndMs : Date.now();
      const newEndIso = new Date(baseMs + days * 86400000).toISOString();
      let notesObj: Record<string, any> = {};
      try { notesObj = existingSub.notes ? JSON.parse(existingSub.notes) : {}; } catch { notesObj = {}; }
      notesObj = { ...notesObj, is_trial: true, extended_by: actor!.id, last_extend_reason: reason, last_extended_at: new Date().toISOString() };
      await db.batch([
        db.prepare("UPDATE subscriptions SET status='trial',end_date=?,notes=?,updated_at=datetime('now') WHERE id=?").bind(newEndIso, JSON.stringify(notesObj), existingSub.id),
        db.prepare("UPDATE stores SET is_active=1,updated_at=datetime('now') WHERE id=?").bind(storeId),
        db.prepare("UPDATE users SET is_active=1,updated_at=datetime('now') WHERE store_id=? AND role='merchant'").bind(storeId),
        db.prepare("INSERT INTO trial_audit_logs(id,store_id,action,actor_id,reason,old_end_date,new_end_date) VALUES(?,?,'admin_extend_trial',?,?,?,?)").bind('ta-' + crypto.randomUUID(), storeId, actor!.id, reason, existingSub.end_date || null, newEndIso),
      ]);
      await syncStoreResource(env, storeId);
      const updatedSub = await db.prepare('SELECT * FROM subscriptions WHERE id=?').bind(existingSub.id).first() as any;
      return new Response(JSON.stringify({ success: true, subscription: serializeStoreSubscription(updatedSub) }), { headers });
    }

    const softDeleteMatch = path.match(/^admin\/merchants\/([a-zA-Z0-9-]+)\/soft-delete$/);
    if (softDeleteMatch && method === 'POST') {
      const storeId = softDeleteMatch[1];
      await ensureTrialAndSoftDeleteTables(db);
      const store = await db.prepare('SELECT * FROM stores WHERE id=?').bind(storeId).first() as any;
      if (!store) return fail('المتجر غير موجود', 404);
      const existingDeleted = await getSoftDeleteRecord(db, storeId);
      if (existingDeleted) {
        return new Response(JSON.stringify({
          success: true,
          already_deleted: true,
          store_id: storeId,
          deleted_at: existingDeleted.deleted_at,
          retention_until: existingDeleted.retention_until,
        }), { headers });
      }
      const body = await request.json().catch(() => ({})) as any;
      const confirmName = typeof body?.confirm_name === 'string' ? body.confirm_name.trim() : '';
      const reason = typeof body?.reason === 'string' ? body.reason.trim().slice(0, 300) : '';
      if (!confirmName || confirmName !== String(store.name || '').trim()) {
        return fail('يرجى كتابة اسم المتجر بدقة لتأكيد الحذف.', 400);
      }
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const retentionIso = new Date(nowMs + SOFT_DELETE_RETENTION_DAYS * 86400000).toISOString();
      await db.batch([
        db.prepare(`
          INSERT INTO deleted_stores(store_id,deleted_at,deleted_by,reason,retention_until,previous_is_active,restored_at,restored_by)
          VALUES(?,?,?,?,?,?,NULL,NULL)
          ON CONFLICT(store_id) DO UPDATE SET
            deleted_at=excluded.deleted_at,
            deleted_by=excluded.deleted_by,
            reason=excluded.reason,
            retention_until=excluded.retention_until,
            previous_is_active=excluded.previous_is_active,
            restored_at=NULL,
            restored_by=NULL
        `).bind(storeId, nowIso, actor!.id, reason || 'حذف قابل للاستعادة من لوحة الإدارة', retentionIso, store.is_active ? 1 : 0),
        db.prepare("UPDATE stores SET is_active=0,updated_at=datetime('now') WHERE id=?").bind(storeId),
        db.prepare("INSERT INTO trial_audit_logs(id,store_id,action,actor_id,reason,old_end_date,new_end_date) VALUES(?,?,'admin_soft_delete',?,?,NULL,?)").bind('ta-' + crypto.randomUUID(), storeId, actor!.id, reason || 'Soft delete by admin', retentionIso),
      ]);
      await syncStoreResource(env, storeId);
      return new Response(JSON.stringify({
        success: true,
        store_id: storeId,
        deleted_at: nowIso,
        retention_until: retentionIso,
        retention_days: SOFT_DELETE_RETENTION_DAYS,
      }), { headers });
    }

    const restoreStoreMatch = path.match(/^admin\/merchants\/([a-zA-Z0-9-]+)\/restore$/);
    if (restoreStoreMatch && method === 'POST') {
      const storeId = restoreStoreMatch[1];
      await ensureTrialAndSoftDeleteTables(db);
      const store = await db.prepare('SELECT * FROM stores WHERE id=?').bind(storeId).first() as any;
      if (!store) return fail('المتجر غير موجود', 404);
      const deletedRecord = await getSoftDeleteRecord(db, storeId);
      if (!deletedRecord) return fail('هذا المتجر ليس ضمن المتاجر المحذوفة.', 409);
      const owner = await db.prepare('SELECT id, is_active FROM users WHERE store_id=? ORDER BY created_at LIMIT 1').bind(storeId).first() as any;
      const sub = await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(storeId).first() as any;
      // Restore reflects REAL current subscription state only — never grants new trial or extends expired subscription.
      const shouldBeActive = storeIsAvailable(effectiveStoreStatus(owner?.is_active ?? 1, 1, sub)) ? 1 : 0;
      await db.batch([
        db.prepare("UPDATE deleted_stores SET restored_at=datetime('now'),restored_by=? WHERE store_id=? AND restored_at IS NULL").bind(actor!.id, storeId),
        db.prepare("UPDATE stores SET is_active=?,updated_at=datetime('now') WHERE id=?").bind(shouldBeActive, storeId),
        db.prepare("INSERT INTO trial_audit_logs(id,store_id,action,actor_id,reason,old_end_date,new_end_date) VALUES(?,?,'admin_restore_store',?,'Admin restored soft-deleted store',?,?)").bind('ta-' + crypto.randomUUID(), storeId, actor!.id, sub?.end_date || null, sub?.end_date || null),
      ]);
      await syncStoreResource(env, storeId);
      return new Response(JSON.stringify({
        success: true,
        store_id: storeId,
        is_active: shouldBeActive,
        effective_status: effectiveStoreStatus(owner?.is_active ?? 1, shouldBeActive, sub),
      }), { headers });
    }
    if (path === 'd1-status' && method === 'GET') {
      const counts: Record<string,number>={};
      for (const table of ['stores','products','users']) {
        counts[table]=((await db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first()) as any).n;
      }
      return new Response(JSON.stringify({success:true,engine:'Cloudflare D1',tables:counts}),{headers});
    }
    if (path.startsWith('admin/merchants/') && path.endsWith('/toggle-status')) {
      if (method === 'PUT') {
        const storeId = path.replace('admin/merchants/', '').replace('/toggle-status', '');
        const store = await db.prepare('SELECT * FROM stores WHERE id = ?').bind(storeId).first();
        
        if (!store) {
          return new Response(JSON.stringify({ success: false, error: 'المتجر غير موجود' }), { status: 404, headers });
        }
        if (await getSoftDeleteRecord(db, storeId)) {
          return fail('المتجر محذوف حاليًا؛ استعده أولًا قبل تعديل حالته.', 409);
        }

        const nextState = (store as any).is_active === 1 ? 0 : 1;
        if (nextState) {
          const subscription = await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(storeId).first() as any;
          if (subscription?.status === 'awaiting_activation' && Number(subscription.price) === 0) {
            await db.prepare("UPDATE subscriptions SET status='active',plan_name='الباقة المجانية',start_date=date('now'),end_date=date('now','+1 year'),updated_at=datetime('now') WHERE id=?").bind(subscription.id).run();
          } else if (!storeIsAvailable(effectiveStoreStatus(1, 1, subscription))) {
            return new Response(JSON.stringify({ success: false, error: 'لا يمكن تفعيل المتجر قبل تفعيل أو تجديد اشتراكه.' }), { status: 409, headers });
          }
        }
        await db.prepare('UPDATE stores SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').bind(nextState, storeId).run();
        await db.prepare('UPDATE users SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE store_id = ?').bind(nextState, storeId).run();
        if (!nextState) await db.prepare('DELETE FROM auth_sessions WHERE user_id IN (SELECT id FROM users WHERE store_id=?)').bind(storeId).run();
        await syncStoreResource(env,storeId);

        return new Response(JSON.stringify({ success: true, is_active: nextState }), { headers });
      }
    }

    const cancelSubscriptionMatch=path.match(/^admin\/merchants\/([a-zA-Z0-9-]+)\/cancel-subscription$/);
    if(cancelSubscriptionMatch&&method==='POST'){
      const storeId=cancelSubscriptionMatch[1];
      if(!await db.prepare('SELECT id FROM stores WHERE id=?').bind(storeId).first())return fail('المتجر غير موجود',404);
      const sub=await db.prepare('SELECT id FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(storeId).first() as any;
      if(sub)await db.prepare("UPDATE subscriptions SET status='cancelled',updated_at=datetime('now') WHERE id=? AND status!='cancelled'").bind(sub.id).run();
      await syncStoreResource(env,storeId);
      return new Response(JSON.stringify({success:true}),{headers});
    }

    // 4. Super Admin: Renew / Adjust Subscription (Add or Subtract Months)
    if (path.startsWith('admin/merchants/') && path.endsWith('/renew-subscription')) {
      if (method === 'POST') {
        const storeId = path.replace('admin/merchants/', '').replace('/renew-subscription', '');
        const body = await request.json() as any;
        const monthsDelta = Number(body.months);
        const validDelta = isNaN(monthsDelta) || monthsDelta === 0 ? 12 : monthsDelta;
        const modifier = validDelta >= 0 ? `+${validDelta} month` : `${validDelta} month`;

        const existingSub = await db.prepare('SELECT * FROM subscriptions WHERE store_id = ? ORDER BY created_at DESC LIMIT 1').bind(storeId).first() as any;

        if (existingSub) {
          const upgradingFromFree = validDelta > 0 && !isPaidStoreSubscription(existingSub);
          if (upgradingFromFree) {
            const paidStart = computePaidStartFromCurrent(existingSub);
            const paidEnd = addCalendarMonths(paidStart.baseMs, validDelta);
            const preservedTrialEnd = isTrialStoreSubscription(existingSub) && paidStart.baseMs > Date.now() ? existingSub.end_date : null;
            const upgradeNotes = preservedTrialEnd ? JSON.stringify({ features: ['main_store'], paid_starts_after_trial: preservedTrialEnd }) : existingSub.notes || null;
            await db.prepare(`
              UPDATE subscriptions 
              SET plan_name = 'الباقة الأساسية',
                  price = ?,
                  start_date = ?,
                  end_date = ?,
                  status = 'active',
                  notes = COALESCE(?, notes),
                  updated_at = datetime('now')
              WHERE id = ?
            `).bind(200 * validDelta, paidStart.startDate, paidEnd, upgradeNotes, existingSub.id).run();
          } else {
            const baseDateExpr = validDelta >= 0
              ? "CASE WHEN end_date > date('now') THEN end_date ELSE date('now') END"
              : "end_date";

            await db.prepare(`
              UPDATE subscriptions 
              SET end_date = date(${baseDateExpr}, ?),
                  status = CASE WHEN date(${baseDateExpr}, ?) >= date('now') THEN 'active' ELSE 'expired' END,
                  updated_at = datetime('now')
              WHERE id = ?
            `).bind(modifier, modifier, existingSub.id).run();
          }
        } else {
          const subId = 'sub-' + Date.now();
          await db.prepare(`
            INSERT INTO subscriptions (id, store_id, plan_name, status, start_date, end_date, price)
            VALUES (?, ?, 'الباقة الأساسية', 'active', date('now'), date('now', ?), ?)
          `).bind(subId, storeId, modifier, 200 * Math.max(1, validDelta)).run();
        }

        const updatedSub = await db.prepare('SELECT * FROM subscriptions WHERE store_id = ? ORDER BY created_at DESC LIMIT 1').bind(storeId).first() as any;
        if (validDelta > 0 && storeIsAvailable(effectiveStoreStatus(1, 1, updatedSub))) {
          await db.batch([
            db.prepare('UPDATE stores SET is_active=1,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(storeId),
            db.prepare('UPDATE users SET is_active=1,updated_at=CURRENT_TIMESTAMP WHERE store_id=?').bind(storeId),
          ]);
        }
        await syncStoreResource(env,storeId);
        return new Response(JSON.stringify({ success: true, subscription: serializeStoreSubscription(updatedSub) }), { headers });
      }
    }

    // 5. Stores & Store Info
    if (path === 'admin/analytics' && method === 'GET') {
      const orders = await db.prepare('SELECT COUNT(*) AS n FROM orders').first() as any;
      const products = await db.prepare('SELECT COUNT(*) AS n FROM products').first() as any;
      const months = await db.prepare("SELECT strftime('%Y-%m',created_at) AS month,COUNT(*) AS amount FROM orders GROUP BY month").all();
      return new Response(JSON.stringify({success:true,analytics:{totalOrders:orders.n,totalProducts:products.n,monthMap:Object.fromEntries((months.results||[]).map((r:any)=>[r.month,r.amount]))}}),{headers});
    }
    if (path === 'admin/funnel/spend' && method === 'POST') {
      const input = await request.json().catch(() => ({})) as any;
      const source = sanitizeUtmValue(input.source);
      const campaign = sanitizeUtmValue(input.campaign) || (/^\d{4,22}$/.test(String(input.campaign)) ? String(input.campaign) : null);
      const day = typeof input.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.day) ? input.day : '';
      const spend = Number(input.spend_piasters);
      if(!source||!campaign||!day||!Number.isSafeInteger(spend)||spend<0||spend>10000000000)return fail('أدخل بيانات تكلفة صحيحة',400);
      await db.prepare('INSERT INTO growth_campaign_spend(source,campaign,day,spend_piasters) VALUES(?,?,?,?) ON CONFLICT(source,campaign,day) DO UPDATE SET spend_piasters=excluded.spend_piasters').bind(source,campaign,day,spend).run();
      return Response.json({success:true},{headers});
    }
    if (path === 'admin/funnel' && method === 'GET') {
      await ensureM14M15Tables(db);
      const funnel = await storeFunnelAnalytics(db, url);
      let growth = null;
      try {
        await ensureTrialAndSoftDeleteTables(db);
        growth = await growthReport(db, `'${funnel.window.from}'`, funnel.include_test);
      } catch {
        // The existing timeline remains available before the additive tracking migration.
      }
      return new Response(JSON.stringify({ success: true, funnel: { ...funnel, growth } }), { headers });
    }
    if (path === 'admin/marketing-analytics' && method === 'GET') {
      await ensureM14M15Tables(db);
      await ensureTrialAndSoftDeleteTables(db);
      const report = await getAdvancedMarketingReport(db, url);
      return new Response(JSON.stringify({ success: true, report }), { headers });
    }
    if (path === 'admin/marketing-analytics/classify' && method === 'POST') {
      const input = await request.json().catch(() => ({})) as any;
      const res = await saveAccountClassification(db, {
        userId: String(input.user_id || ''),
        classification: input.classification,
        note: typeof input.note === 'string' ? input.note : '',
        adminId: actor?.id || 'super_admin',
      });
      if (!res.ok) return fail(res.error || 'تعذر حفظ التصنيف', 400);
      return Response.json({ success: true }, { headers });
    }
    if (path === 'admin/marketing-analytics/campaign' && method === 'POST') {
      const input = await request.json().catch(() => ({})) as any;
      const res = await saveCampaignManualEntry(db, {
        source: String(input.source || ''),
        campaign: String(input.campaign || ''),
        day: String(input.day || ''),
        spend_piasters: Number(input.spend_piasters),
        impressions: input.impressions !== undefined && input.impressions !== '' ? Number(input.impressions) : null,
        clicks: input.clicks !== undefined && input.clicks !== '' ? Number(input.clicks) : null,
        meta_leads: input.meta_leads !== undefined && input.meta_leads !== '' ? Number(input.meta_leads) : null,
        notes: typeof input.notes === 'string' ? input.notes : '',
      });
      if (!res.ok) return fail(res.error || 'تعذر حفظ بيانات الحملة', 400);
      return Response.json({ success: true }, { headers });
    }
    if (path === 'stores') {
      if (method === 'GET') {
        await ensureTrialAndSoftDeleteTables(db);
        const allStores = await db.prepare(`SELECT s.* FROM stores s WHERE s.is_active=1 AND NOT EXISTS(SELECT 1 FROM deleted_stores d WHERE d.store_id=s.id AND d.restored_at IS NULL) AND NOT EXISTS(SELECT 1 FROM users u WHERE u.store_id=s.id AND u.role='merchant' AND u.is_active=0) AND EXISTS(SELECT 1 FROM subscriptions b WHERE b.id=(SELECT x.id FROM subscriptions x WHERE x.store_id=s.id ORDER BY x.created_at DESC LIMIT 1) AND b.status IN ('active','trial') AND datetime(b.start_date)<=datetime('now') AND datetime(b.end_date)>datetime('now')) ORDER BY s.created_at DESC`).all();
        return new Response(JSON.stringify({ success: true, stores: (allStores.results || []).map((s: any) => withPublicStorePayload(s, DEFAULT_STORE_THEME)) }), { headers });
      }
    }

    if (path === 'store') {
      if (method === 'GET') {
        await ensureTrialAndSoftDeleteTables(db);
        const requestedId = url.searchParams.get('id');
        let record = requestedId ? await getStoreAccess(db, requestedId) : null;
        if (!requestedId) {
          const fallback = await db.prepare(`SELECT s.id FROM stores s WHERE s.is_active=1 AND NOT EXISTS(SELECT 1 FROM deleted_stores d WHERE d.store_id=s.id AND d.restored_at IS NULL) AND NOT EXISTS(SELECT 1 FROM users u WHERE u.store_id=s.id AND u.role='merchant' AND u.is_active=0) AND EXISTS(SELECT 1 FROM subscriptions b WHERE b.id=(SELECT x.id FROM subscriptions x WHERE x.store_id=s.id ORDER BY x.created_at DESC LIMIT 1) AND b.status IN ('active','trial') AND datetime(b.start_date)<=datetime('now') AND datetime(b.end_date)>datetime('now')) LIMIT 1`).first() as { id?: string } | null;
          if (fallback?.id) record = await getStoreAccess(db, fallback.id);
        }
        const isOwnerOrAdmin = Boolean(record?.store && (actor?.role === 'super_admin' || (actor?.role === 'merchant' && actor.store_id === record.store.id)));
        if (record?.deletedRecord && actor?.role !== 'super_admin') return fail('المتجر غير متاح حاليًا', 404);
        if (requestedId && record && !storeIsAvailable(record.status) && !isOwnerOrAdmin) return fail('المتجر غير متاح حاليًا', 404);
        const themeId = record?.store ? await getStoreThemeId(db, record.store.id) : DEFAULT_STORE_THEME;
        if (!record?.store) {
          return new Response(JSON.stringify({ success: true, store: null }), { headers });
        }
        if (isOwnerOrAdmin) {
          const trialEligible = await computeTrialEligibility(db, env, actor?.role === 'merchant' ? actor.id : (record.user?.id || null), record.store.id, record.user?.is_active ?? 1, record.store.is_active, record.subscription);
          return new Response(JSON.stringify({
            success: true,
            store: withStoreStatus(record.store, record.user?.is_active ?? 1, record.subscription, Date.now(), themeId, {
              trial_eligible: trialEligible,
              is_deleted: Boolean(record.deletedRecord),
            }),
          }), { headers });
        }
        // Strict buyer privacy (M11): public storefront payload NEVER leaks subscription, trial, upgrade, or plan fields.
        return new Response(JSON.stringify({ success: true, store: withPublicStorePayload(record.store, themeId) }), { headers });
      }

      if (method === 'POST' || method === 'PUT') {
        const body = await request.json() as any;
        const id = body.id || 'store-' + Date.now();
        const { name, activity_type, whatsapp_number = '201061532875', currency = 'ج.م', bio = '', theme_id } = body;
        if (theme_id !== undefined && !isValidStoreThemeId(theme_id)) return fail('ثيم المتجر المختار غير صالح', 400);
        const hasLogoUpdate = body.logo_data !== undefined;
        const validatedLogo = hasLogoUpdate ? validateStoreLogo(body.logo_data) : '';
        if (hasLogoUpdate && validatedLogo === null) {
          return fail('ارفع شعارًا صحيحًا بصيغة PNG أو JPG أو WebP وبحجم مناسب', 400);
        }

        const existing = await db.prepare('SELECT id, logo_data FROM stores WHERE id = ?').bind(id).first() as { id: string; logo_data?: string } | null;
        const finalLogo = hasLogoUpdate ? validatedLogo! : (existing?.logo_data || '');
        let heroUpdate;
        const hasHeroSettings = ['hero_enabled', 'hero_title', 'hero_product_id'].some((key) => key in body);
        if (hasHeroSettings) {
          const { hero_enabled, hero_title, hero_product_id } = body;
          if (!existing) return fail('احفظ المتجر أولًا قبل ضبط البانر', 400);
          if ((hero_enabled !== 0 && hero_enabled !== 1) || typeof hero_title !== 'string' || hero_title.trim().length > 100 ||
              (hero_product_id !== null && (typeof hero_product_id !== 'string' || !hero_product_id || hero_product_id.length > 200))) {
            return fail('راجع إعدادات بانر المتجر', 400);
          }
          if (hero_product_id !== null) {
            const heroProduct = await db.prepare("SELECT id FROM products WHERE id=? AND store_id=? AND is_available=1 AND image_data<>''")
              .bind(hero_product_id, id).first();
            if (!heroProduct) return fail('اختر منتجًا متاحًا وله صورة من متجرك', 400);
          }
          heroUpdate = db.prepare('UPDATE stores SET hero_enabled=?, hero_title=?, hero_product_id=? WHERE id=?')
            .bind(hero_enabled, hero_title.trim(), hero_product_id, id);
        }
        if (existing) {
          const profileUpdate = db.prepare(`
            UPDATE stores
            SET name = ?, activity_type = ?, whatsapp_number = ?, currency = ?, bio = ?, logo_data = ?, updated_at = datetime('now')
            WHERE id = ?
          `).bind(name, activity_type, whatsapp_number, currency, bio, finalLogo, id);
          if (heroUpdate) await db.batch([profileUpdate, heroUpdate]);
          else await profileUpdate.run();
        } else {
          await db.prepare(`
            INSERT INTO stores (id, name, activity_type, whatsapp_number, currency, bio, logo_data, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1)
          `).bind(id, name, activity_type, whatsapp_number, currency, bio, finalLogo).run();
        }
        if (theme_id) await saveStoreThemeId(db, id, theme_id);
        if (normalizeWhatsAppPhone(whatsapp_number)) {
          await recordConversionEvent(db, { event_name: 'order_contact_ready', dedupe_key: `order_contact_ready:${id}`, source: 'server', actor_type: actor?.role || 'merchant', store_id: id, actor_id: actor?.id || null });
        }

        const saved = await db.prepare('SELECT * FROM stores WHERE id = ?').bind(id).first();
        const savedTheme = await getStoreThemeId(db, id);
        return new Response(JSON.stringify({ success: true, store: saved ? { ...saved, theme_id: savedTheme } : null }), { headers });
      }
    }

    // 6. Products
    if (path === 'products' || path.startsWith('products/')) {
      await ensureProductBadgeColumns(db);
      const todayCairo = cairoTodayDate();
      if (method === 'GET') {
        await ensureTrialAndSoftDeleteTables(db);
        const storeId = url.searchParams.get('store_id');
        if (storeId) {
          const access = await getStoreAccess(db,storeId);
          if (!access || (access.deletedRecord && actor?.role !== 'super_admin') || (!storeIsAvailable(access.status) && actor?.role !== 'super_admin' && actor?.store_id !== storeId)) return fail('المتجر غير متاح حاليًا',404);
        }
        const isOwnerOrAdmin = actor?.role === 'super_admin' || Boolean(storeId && actor?.store_id === storeId);
        const products = storeId
          ? await db.prepare(`SELECT * FROM products WHERE store_id = ? ${isOwnerOrAdmin ? '' : 'AND is_available=1'} ORDER BY created_at DESC`).bind(storeId).all()
          : await db.prepare(`SELECT p.* FROM products p JOIN stores s ON s.id=p.store_id JOIN subscriptions b ON b.id=(SELECT x.id FROM subscriptions x WHERE x.store_id=s.id ORDER BY x.created_at DESC LIMIT 1) WHERE s.is_active=1 AND NOT EXISTS(SELECT 1 FROM deleted_stores d WHERE d.store_id=s.id AND d.restored_at IS NULL) AND p.is_available=1 AND b.status IN ('active','trial') AND datetime(b.start_date)<=datetime('now') AND datetime(b.end_date)>datetime('now') AND NOT EXISTS(SELECT 1 FROM users u WHERE u.store_id=s.id AND u.role='merchant' AND u.is_active=0) ORDER BY p.created_at DESC`).all();
        const serialized = (products.results || []).map((row: any) => serializeProductRow(row, isOwnerOrAdmin, todayCairo));
        const link = url.searchParams.get('flow');
        const branch = storeId && link ? await productBranch(env,actor,storeId,link) : null;
        if (link && !branch) return fail('flow_access',403);
        const catalog = storeId ? await attachVariants(db,storeId,serialized,branch) : serialized;
        return new Response(JSON.stringify({ success: true, products: catalog }), { headers });
      }

      if (method === 'POST') {
        const body = await request.json() as any;
        const id = 'prod-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
        const requestedStoreId = typeof body.store_id === 'string' && body.store_id.trim() ? body.store_id.trim() : actor?.store_id || '';
        const store_id = actor?.role === 'super_admin' ? requestedStoreId : (actor?.store_id || '');
        if (!store_id) return fail('لا يمكن تحديد المتجر لإضافة المنتج', 403);
        if (actor?.role !== 'super_admin' && requestedStoreId && requestedStoreId !== actor?.store_id) {
          return fail('غير مصرح بإضافة منتجات لمتجر آخر', 403);
        }
        const { name, description = '', price, category = 'عام', is_available = 1, dedupe = false } = body;
        if (!name || String(name).length > 200 || !Number.isFinite(Number(price)) || Number(price) < 0) return fail('راجع اسم المنتج والسعر والصورة (حتى ١ ميجابايت)',400);
        const plan = await getStorePlanForLimits(db, store_id);
        const maxImages = plan?.imagesPerProduct ?? DEFAULT_MAX_PRODUCT_IMAGES;
        const parsedImages = parseProductImagesInput(body, maxImages, { isCreate: true });
        if (!parsedImages.ok) return fail(parsedImages.error, parsedImages.status);
        const parsedBadge = parseProductBadgeInput(body.badge);
        if (!parsedBadge.valid) return fail('شارة المنتج المختارة غير صالحة', 400);
        const badgeDate = parsedBadge.badge === 'available_today' ? todayCairo : null;

        if (dedupe && !body.flow) {
          const recentDup = await db.prepare("SELECT * FROM products WHERE store_id = ? AND name = ? AND price = ? AND created_at >= datetime('now', '-15 seconds') ORDER BY created_at DESC LIMIT 1").bind(store_id, String(name).trim(), Number(price)).first();
          if (recentDup) {
            return new Response(JSON.stringify({ success: true, deduplicated: true, product: serializeProductRow(recentDup, true, todayCairo) }), { headers });
          }
        }

        const active = is_available ? 1 : 0;
        const activeProductLimit = plan?.activeProductLimit ?? null;
        const statement = db.prepare(`
          INSERT INTO products (id, store_id, name, description, price, category, image_data, images_json, is_available, badge, badge_date)
          SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
          WHERE ?=0 OR ? IS NULL OR (SELECT COUNT(*) FROM products WHERE store_id=? AND is_available=1) < ?
        `).bind(id, store_id, String(name).trim(), description, Number(price), category, parsedImages.primaryImage, parsedImages.imagesJson, active, parsedBadge.badge, badgeDate, active, activeProductLimit, store_id, activeProductLimit);
        const sync = body.flow ? await saveCatalog(env,actor,store_id,id,true,body,statement,activeProductLimit) : null;
        if (sync?.error) return fail(sync.error,sync.status);
        const insert = sync ? sync.result : await statement.run();
        if (!Number(insert.meta?.changes ?? insert.changes ?? 0)) return fail(`وصلت إلى حد الباقة (${activeProductLimit} منتج نشط).`, 409);

        const created = await db.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
        await recordConversionEvent(db, { event_name: 'first_product_added', dedupe_key: `first_product_added:${store_id}`, source: 'server', actor_type: actor?.role || 'merchant', store_id, actor_id: actor?.id || null });
        if (active === 1) {
          await qualifyStoreReferralIfEligible(db, store_id, 'store_created_and_first_product').catch(() => {});
        }
        return new Response(JSON.stringify({ success: true, product: serializeProductRow(created, true, todayCairo) }), { headers });
      }

      if (method === 'PUT') {
        const id = path.replace('products/', '');
        const body = await request.json() as any;
        const { name, description = '', price, category = 'عام', is_available = 1 } = body;
        if (!name || String(name).length > 200 || !Number.isFinite(Number(price)) || Number(price) < 0) return fail('راجع بيانات المنتج',400);
        const current = await db.prepare('SELECT store_id,is_available,badge,badge_date,image_data,images_json FROM products WHERE id=?').bind(id).first() as {store_id:string;is_available:number;badge:string|null;badge_date:string|null;image_data:string;images_json:string|null}|null;
        if (!current) return fail('المنتج غير موجود',404);
        if (actor?.role !== 'super_admin' && actor?.store_id !== current.store_id) {
          return fail('غير مصرح بتعديل منتج يخص متجرًا آخر', 403);
        }
        const plan = await getStorePlanForLimits(db, current.store_id);
        const maxImages = plan?.imagesPerProduct ?? DEFAULT_MAX_PRODUCT_IMAGES;
        const parsedImages = parseProductImagesInput(body, maxImages, { isCreate: false });
        if (!parsedImages.ok) return fail(parsedImages.error, parsedImages.status);

        let nextBadge = current.badge ?? null;
        let nextBadgeDate = current.badge_date ?? null;
        if (body.badge !== undefined) {
          const parsedBadge = parseProductBadgeInput(body.badge);
          if (!parsedBadge.valid) return fail('شارة المنتج المختارة غير صالحة', 400);
          nextBadge = parsedBadge.badge;
          nextBadgeDate = parsedBadge.badge === 'available_today' ? todayCairo : null;
        }
        const active = is_available ? 1 : 0;
        const activeProductLimit = plan?.activeProductLimit ?? null;
        const nextImageData = parsedImages.provided ? parsedImages.primaryImage : current.image_data;
        const nextImagesJson = parsedImages.provided ? parsedImages.imagesJson : current.images_json;
        const statement = db.prepare(`
          UPDATE products
          SET name=?,description=?,price=?,category=?,image_data=?,images_json=?,is_available=?,badge=?,badge_date=?,updated_at=datetime('now')
          WHERE id=? AND (?=0 OR is_available=1 OR ? IS NULL OR (SELECT COUNT(*) FROM products WHERE store_id=? AND is_available=1) < ?)
        `).bind(name, description, Number(price), category, nextImageData, nextImagesJson, active, nextBadge, nextBadgeDate, id, active, activeProductLimit, current.store_id, activeProductLimit);
        const sync = body.flow ? await saveCatalog(env,actor,current.store_id,id,false,body,statement,activeProductLimit) : null;
        if (sync?.error) return fail(sync.error,sync.status);
        const update = sync ? sync.result : await statement.run();
        if (!Number(update.meta?.changes ?? update.changes ?? 0)) return fail(`وصلت إلى حد الباقة (${activeProductLimit} منتج نشط).`, 409);

        const updated = await db.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
        return new Response(JSON.stringify({ success: true, product: serializeProductRow(updated, true, todayCairo) }), { headers });
      }

      if (method === 'DELETE') {
        const id = path.replace('products/', '');
        const current = await db.prepare('SELECT store_id FROM products WHERE id=?').bind(id).first() as { store_id: string } | null;
        if (!current) return fail('المنتج غير موجود', 404);
        if (actor?.role !== 'super_admin' && actor?.store_id !== current.store_id) {
          return fail('غير مصرح بحذف منتج يخص متجرًا آخر', 403);
        }
        await db.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
        return new Response(JSON.stringify({ success: true, deletedId: id }), { headers });
      }
    }

    // 7. Orders
    if (path === 'orders') {
      if (method === 'GET') {
        const storeId = url.searchParams.get('store_id');
        const orders = storeId 
          ? await db.prepare('SELECT * FROM orders WHERE store_id = ? ORDER BY created_at DESC').bind(storeId).all()
          : await db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
        return new Response(JSON.stringify({ success: true, orders: orders.results || [] }), { headers });
      }

      if (method === 'PUT') {
        const body = await request.json() as any;
        const id = url.searchParams.get('id');
        const storeId = url.searchParams.get('store_id') || actor?.store_id;
        const allowedStatuses = ['new','contacted','preparing','shipped','delivered','cancelled'];
        if (!id || !storeId || !allowedStatuses.includes(body.status)) return fail('حالة الطلب غير صحيحة',400);
        const order = await db.prepare('SELECT id FROM orders WHERE id=? AND store_id=?').bind(id,storeId).first();
        if (!order) return fail('الطلب غير موجود',404);
        if (actor?.role !== 'super_admin' && actor?.store_id !== storeId) return fail('غير مصرح',403);
        try {
          await db.prepare('UPDATE orders SET status=? WHERE id=? AND store_id=?').bind(body.status,id,storeId).run();
        } catch (err:any) {
          if (/flow_stock_final/.test(err.message)) return fail('لا يمكن إعادة فتح طلب مخزون مكتمل أو ملغي',409);
          if (/flow_stock_unavailable/.test(err.message)) return fail('تعذر تسوية رصيد الطلب',409);
          throw err;
        }
        return new Response(JSON.stringify({success:true,orderId:id,status:body.status}),{headers});
      }

      if (method === 'POST') {
        await rateLimit(db,request,'orders',30,60000);
        await ensureM14M15Tables(db);
        const body = await request.json() as any;
        const { store_id, customer_name, customer_phone, customer_address = '', notes = '', items, is_test = false, client_request_id, idempotency_key } = body;
        if(typeof store_id!=='string'||!store_id.trim())return fail('تعذر تحديد المتجر المطلوب',400);
        const isTestOrder = is_test === true;
        const isOwnerOrAdmin = actor?.role === 'super_admin' || (actor?.role === 'merchant' && actor.store_id === store_id);
        if (isTestOrder && !isOwnerOrAdmin) {
          return fail('طلبات الاختبار المعزولة متاحة لصاحب المتجر أو الإدارة فقط.', 403);
        }
        const storeAccess=await getStoreAccess(db,store_id);
        if(!storeAccess || storeAccess.deletedRecord)return fail('المتجر غير متاح',404);
        if(!isTestOrder && !storeIsAvailable(storeAccess.status))return fail('المتجر غير متاح لاستقبال طلبات جديدة حاليًا',403);
        if (typeof customer_name !== 'string' || !customer_name.trim() || customer_name.length>160 || typeof customer_phone !== 'string' || !customer_phone || customer_phone.length>30 || typeof customer_address !== 'string' || customer_address.length>1000 || typeof notes !== 'string' || notes.length>2000 || !Array.isArray(items) || !items.length || items.length>50) return fail('راجع بيانات الطلب',400);

        // Analytics rejects long digit runs even in random checkout identifiers.
        // Preserve legacy keys and store only a digest for rejected opaque keys.
        const suppliedKey = client_request_id || idempotency_key;
        let rawIdemKey: string | null = null;
        if (suppliedKey != null && suppliedKey !== '') {
          if (typeof suppliedKey !== 'string' || !/^[A-Za-z0-9:_-]{4,120}$/.test(suppliedKey.trim())) {
            return fail('معرّف الطلب غير صالح',400);
          }
          rawIdemKey = sanitizeDedupeKey(suppliedKey);
          if (!rawIdemKey) {
            const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(suppliedKey.trim()));
            rawIdemKey = 'digest.' + Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
          }
        }
        const scopedIdemKey = rawIdemKey ? `${store_id}:${isTestOrder ? 'test' : 'real'}:${rawIdemKey}` : null;
        if (scopedIdemKey) {
          const existingIdem = await db.prepare('SELECT order_id, total_price, is_test FROM order_idempotency WHERE idempotency_key=? AND store_id=?').bind(scopedIdemKey, store_id).first() as any;
          if (existingIdem) {
            return new Response(JSON.stringify({
              success: true,
              orderId: existingIdem.order_id,
              total_price: Number(existingIdem.total_price || 0),
              status: existingIdem.is_test ? 'test' : 'new',
              is_test: Boolean(existingIdem.is_test),
              deduplicated: true,
            }), { headers });
          }
        }

        let calculatedTotal = 0;
        const verifiedItems = [];
        for (const item of items) {
          if (!Number.isInteger(item.quantity) || item.quantity<1 || item.quantity>999) return fail('كمية غير صحيحة',400);
          const product = await db.prepare(`SELECT * FROM products WHERE id=? AND store_id=? ${isTestOrder ? '' : 'AND is_available=1'}`).bind(item.product?.id||'',store_id).first() as any;
          if (!product) return fail('أحد المنتجات غير متاح',400);
          const variantId = item.product.variant_id ?? null;
          if (variantId !== null) {
            if (typeof variantId !== 'string' || !variantId) return fail('اختيار غير صالح',400);
            const variant = await selectedVariant(db,store_id,product.id,variantId);
            if (!variant) return fail('اختيار غير متاح',409);
            if (variant.sale_price_minor !== null) product.price = variant.sale_price_minor/100;
            if (variant.name) product.name += ' · ' + variant.name;
            if (item.product.price != null && Number(item.product.price)!==Number(product.price)) return fail('تغيّر السعر. حدّث السلة ثم أعد المحاولة',409);
          }
          calculatedTotal += Math.round(Number(product.price)*100)*item.quantity;
          verifiedItems.push({product:{id:product.id,variant_id:variantId,name:product.name,price:product.price,category:product.category},quantity:item.quantity});
        }

        const subtotalTotal = calculatedTotal / 100;
        let finalTotal = subtotalTotal;
        let appliedCoupon: { id: string; code: string; discount_amount: number } | null = null;
        const rawCouponCode = typeof body.coupon_code === 'string' ? normalizeCouponCode(body.coupon_code) : '';
        if (Array.isArray(body.coupon_codes) && body.coupon_codes.length > 1) {
          return fail('لا يُسمح باستخدام أكثر من كوبون واحد في نفس الطلب', 400);
        }
        if (rawCouponCode) {
          await ensurePromotionsSchema(db);
          const couponRow = await db
            .prepare('SELECT * FROM store_coupons WHERE store_id = ? AND code = ?')
            .bind(store_id, rawCouponCode)
            .first() as StoreCouponRow | null;
          const evalRes = evaluateCoupon(
            couponRow,
            verifiedItems.map((it) => ({ product_id: it.product.id, price: Number(it.product.price), quantity: it.quantity }))
          );
          if (!evalRes.valid || !evalRes.coupon_id || !evalRes.code) {
            return fail(evalRes.error || 'كود الخصم غير صالح', 400);
          }
          finalTotal = evalRes.final_total;
          appliedCoupon = {
            id: evalRes.coupon_id,
            code: evalRes.code,
            discount_amount: evalRes.discount_amount,
          };
        }

        const id = (isTestOrder ? 'test-' : 'ord-') + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
        const orderNotes = appliedCoupon
          ? `${notes.trim() ? `${notes.trim()}\n` : ''}[كوبون ${appliedCoupon.code}: خصم ${appliedCoupon.discount_amount} من ${subtotalTotal}]`
          : notes.trim();
        if (appliedCoupon && !isTestOrder) {
          const redeemRes = await redeemCouponAtomically(db, {
            couponId: appliedCoupon.id,
            storeId: store_id,
            orderId: id,
            couponCode: appliedCoupon.code,
            subtotal: subtotalTotal,
            discount: appliedCoupon.discount_amount,
            finalTotal,
          });
          if (!redeemRes.redeemed) {
            return fail(redeemRes.error || 'تم استنفاد الحد الأقصى لاستخدام هذا الكوبون', 409);
          }
        }
        const stmts: any[] = [];
        if (scopedIdemKey) {
          stmts.push(db.prepare('INSERT INTO order_idempotency(idempotency_key, store_id, order_id, total_price, is_test) VALUES(?,?,?,?,?)').bind(scopedIdemKey, store_id, id, finalTotal, isTestOrder ? 1 : 0));
        }
        if (isTestOrder) {
          stmts.push(
            db.prepare(`
              INSERT INTO test_orders (id, store_id, actor_id, customer_name, customer_phone, customer_address, items_json, total_price, status, notes)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'test', ?)
            `).bind(id, store_id, actor!.id, customer_name.trim(), customer_phone.trim(), customer_address.trim(), JSON.stringify(verifiedItems), finalTotal, orderNotes)
          );
        } else {
          stmts.push(
            db.prepare(`
              INSERT INTO orders (id, store_id, customer_name, customer_phone, customer_address, items_json, total_price, status, notes)
              VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?)
            `).bind(id, store_id, customer_name.trim(), customer_phone.trim(), customer_address.trim(), JSON.stringify(verifiedItems), finalTotal, orderNotes)
          );
        }
        try {
          await db.batch(stmts);
        } catch (err: any) {
          if (/flow_stock_unavailable/.test(err?.message || '')) return fail('الكمية المطلوبة غير متاحة. راجع السلة.',409);
          if (scopedIdemKey && /UNIQUE constraint/i.test(err?.message || '')) {
            const raceRow = await db.prepare('SELECT order_id, total_price, is_test FROM order_idempotency WHERE idempotency_key=? AND store_id=?').bind(scopedIdemKey, store_id).first() as any;
            if (raceRow) {
              return new Response(JSON.stringify({
                success: true,
                orderId: raceRow.order_id,
                total_price: Number(raceRow.total_price || 0),
                status: raceRow.is_test ? 'test' : 'new',
                is_test: Boolean(raceRow.is_test),
                deduplicated: true,
              }), { headers });
            }
          }
          throw err;
        }

        if (!isTestOrder) {
          await markAbandonedCartRecoveredOnOrder(db, {
            storeId: store_id,
            orderId: id,
            customerPhone: customer_phone.trim(),
            recoveryToken: typeof body.recovery_token === 'string' ? body.recovery_token : undefined,
          }).catch(() => {});
          await recordConversionEvent(db, {
            event_name: 'first_real_order',
            dedupe_key: `first_real_order:${store_id}`,
            source: 'server',
            actor_type: 'buyer',
            store_id,
            utm: body.utm,
          });
        }

        return new Response(JSON.stringify({ success: true, orderId: id, total_price: finalTotal, status: isTestOrder ? 'test' : 'new', is_test: isTestOrder }), { headers });
      }
    }

    return new Response(JSON.stringify({ error: 'Endpoint not found: ' + path }), { status: 404, headers });
  } catch (error: any) {
    const status = error.status || (error instanceof SyntaxError || error instanceof TypeError ? 400 : /UNIQUE constraint/.test(error.message || '') ? 409 : 500);
    if (status === 500) console.error('Matjari request failed', error);
    const missingRenewalTable=error instanceof Error&&/no such table:\s*employee_store_renewal_requests/i.test(error.message);
    const message=missingRenewalTable?'نفّذ تحديث قاعدة المتاجر 0004_employee_store_renewal_requests.sql لتفعيل طلبات التجديد.':status===429?error.message:status===409?'البيانات مسجلة بالفعل':status===400?'راجع البيانات المرسلة':'تعذر تنفيذ الطلب. حاول مرة أخرى.';
    return new Response(JSON.stringify({ success: false, error: message }), { status: missingRenewalTable?503:status, headers });
  }
};

async function ensureStoreThemeTable(db: any) {
  await db.prepare("CREATE TABLE IF NOT EXISTS store_themes (store_id TEXT PRIMARY KEY, theme_id TEXT NOT NULL DEFAULT 'classic', updated_at TEXT NOT NULL DEFAULT (datetime('now')), FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE)").run();
}

async function getStoreThemeId(db: any, storeId: string): Promise<StoreThemeId> {
  try {
    const row = await db.prepare('SELECT theme_id FROM store_themes WHERE store_id=?').bind(storeId).first() as { theme_id?: string } | null;
    return resolveStoreThemeId(row?.theme_id);
  } catch {
    return DEFAULT_STORE_THEME;
  }
}

async function saveStoreThemeId(db: any, storeId: string, themeId: StoreThemeId) {
  await ensureStoreThemeTable(db);
  await db.prepare("INSERT INTO store_themes(store_id,theme_id,updated_at) VALUES(?,?,datetime('now')) ON CONFLICT(store_id) DO UPDATE SET theme_id=excluded.theme_id,updated_at=datetime('now')").bind(storeId, themeId).run();
}

function withPublicStorePayload(store: any, themeId: StoreThemeId = DEFAULT_STORE_THEME) {
  return {
    id: store.id,
    name: store.name,
    activity_type: store.activity_type,
    whatsapp_number: store.whatsapp_number,
    currency: store.currency,
    bio: store.bio,
    logo_data: store.logo_data || '',
    hero_enabled: store.hero_enabled === 0 ? 0 : 1,
    hero_title: store.hero_title || '',
    hero_product_id: store.hero_product_id || null,
    is_active: store.is_active,
    theme_id: resolveStoreThemeId(themeId),
    created_at: store.created_at,
    updated_at: store.updated_at,
  };
}

function withStoreStatus(
  store: any,
  userActive: number | boolean | null | undefined,
  subscription: any,
  now = Date.now(),
  themeId: StoreThemeId = DEFAULT_STORE_THEME,
  extra?: Record<string, any>
) {
  const effective_status = effectiveStoreStatus(userActive, store.is_active, subscription, now);
  return {
    ...store,
    effective_status,
    is_paid_subscription: hasActivePaidSubscription(userActive, store.is_active, subscription, now),
    needs_upgrade: needsStoreUpgrade(userActive, store.is_active, subscription, now),
    plan_name: displayStorePlan(subscription),
    theme_id: resolveStoreThemeId(themeId),
    ...(extra || {}),
  };
}

async function ensureTrialAndSoftDeleteTables(db: any) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS trial_claims (claim_key TEXT PRIMARY KEY, store_id TEXT NOT NULL, user_id TEXT, source TEXT NOT NULL, actor_id TEXT, started_at TEXT NOT NULL, ends_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS trial_audit_logs (id TEXT PRIMARY KEY, store_id TEXT NOT NULL, action TEXT NOT NULL, actor_id TEXT, reason TEXT, old_end_date TEXT, new_end_date TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS deleted_stores (store_id TEXT PRIMARY KEY, deleted_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_by TEXT, reason TEXT, retention_until TEXT NOT NULL, previous_is_active INTEGER NOT NULL DEFAULT 0, restored_at TEXT, restored_by TEXT)`),
  ]);
}

async function getSoftDeleteRecord(db: any, storeId: string): Promise<any | null> {
  try {
    return await db.prepare('SELECT store_id, deleted_at, deleted_by, reason, retention_until, previous_is_active FROM deleted_stores WHERE store_id=? AND restored_at IS NULL').bind(storeId).first();
  } catch {
    return null;
  }
}

async function buildTrialClaimKeys(db: any, env: Env, userId: string | null, storeId: string): Promise<string[]> {
  const keys = new Set<string>();
  keys.add(`store:${storeId}`);
  if (userId) {
    keys.add(`user:${userId}`);
    try {
      const userRow = await db.prepare('SELECT email FROM users WHERE id=?').bind(userId).first() as { email?: string } | null;
      const email = typeof userRow?.email === 'string' ? userRow.email.trim().toLowerCase() : '';
      if (email) keys.add(`email:${email}`);
    } catch {
      // ignore
    }
    if (env.ECOSYSTEM_DB) {
      try {
        const link = await env.ECOSYSTEM_DB.prepare("SELECT user_id FROM ec_links WHERE system='matjari' AND local_id=?").bind(userId).first() as { user_id?: string } | null;
        if (link?.user_id) keys.add(`eco:${link.user_id}`);
      } catch {
        // ignore
      }
    }
  }
  return [...keys];
}

async function hasClaimedTrial(db: any, claimKeys: string[], storeId: string): Promise<boolean> {
  try {
    if (claimKeys.length) {
      const placeholders = claimKeys.map(() => '?').join(',');
      const row = await db.prepare(`SELECT claim_key FROM trial_claims WHERE store_id=? OR claim_key IN (${placeholders}) LIMIT 1`).bind(storeId, ...claimKeys).first();
      if (row) return true;
    }
    const existingTrialSub = await db.prepare("SELECT id FROM subscriptions WHERE store_id=? AND (status='trial' OR notes LIKE '%\"is_trial\":true%') LIMIT 1").bind(storeId).first();
    return Boolean(existingTrialSub);
  } catch {
    return false;
  }
}

async function computeTrialEligibility(
  db: any,
  env: Env,
  userId: string | null,
  storeId: string,
  userActive: number | boolean | null | undefined,
  storeActive: number | boolean | null | undefined,
  subscription: any
): Promise<boolean> {
  if (hasActivePaidSubscription(userActive, storeActive, subscription)) return false;
  const st = effectiveStoreStatus(userActive, storeActive, subscription);
  if (st === 'trial' || st === 'suspended') return false;
  const keys = await buildTrialClaimKeys(db, env, userId, storeId);
  return !(await hasClaimedTrial(db, keys, storeId));
}

async function ensureKashierTables(db: any) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS kashier_payment_sessions (id TEXT PRIMARY KEY, kashier_session_id TEXT, store_id TEXT NOT NULL, user_id TEXT NOT NULL, features_json TEXT NOT NULL, months INTEGER NOT NULL DEFAULT 1, amount REAL NOT NULL, currency TEXT NOT NULL DEFAULT 'EGP', mode TEXT NOT NULL DEFAULT 'test', status TEXT NOT NULL DEFAULT 'created', session_url TEXT, transaction_id TEXT, payment_method TEXT, raw_status TEXT, activated_subscription_id TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), paid_at TEXT, updated_at TEXT NOT NULL DEFAULT (datetime('now')))`),
  ]);
}

async function activateKashierPaidSession(
  db: any,
  env: Env,
  sessionRow: any,
  txInfo: { transactionId?: string | null; paymentMethod?: string | null; rawStatus?: string | null }
): Promise<{ activated: boolean; already_activated: boolean; subscription_id: string }> {
  if (sessionRow.activated_subscription_id) {
    return { activated: true, already_activated: true, subscription_id: sessionRow.activated_subscription_id };
  }
  const rawFeatures = JSON.parse(sessionRow.features_json || '["main_store"]') as unknown[];
  const planFeature = rawFeatures.find((feature): feature is string => typeof feature === 'string' && feature.startsWith('store_plan:'));
  const planId = planFeature?.slice('store_plan:'.length);
  const plan = getStorePlan(planId);
  const features = rawFeatures.filter((f): f is LegacySubscriptionFeature => typeof f === 'string' && f in legacySubscriptionFeatureCatalog);
  const safeFeatures: string[] = plan ? ['main_store', `store_plan:${plan.id}`] : features.length ? features : ['main_store'];
  const months = Math.max(1, Math.min(12, Number(sessionRow.months) || 1));
  const planName = storePlanName(safeFeatures);
  const currentSub = await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(sessionRow.store_id).first() as any;
  const paidStart = computePaidStartFromCurrent(currentSub);
  const paidEnd = addCalendarMonths(paidStart.baseMs, months);
  const preservedTrialEnd = isTrialStoreSubscription(currentSub) && paidStart.baseMs > Date.now() ? currentSub.end_date : null;
  const subId = 'sub-' + crypto.randomUUID();
  const notes = JSON.stringify({
    features: safeFeatures,
    plan_id: plan?.id,
    payment_provider: 'kashier',
    kashier_order_id: sessionRow.id,
    kashier_session_id: sessionRow.kashier_session_id || null,
    kashier_transaction_id: txInfo.transactionId || null,
    kashier_payment_method: txInfo.paymentMethod || null,
    kashier_mode: sessionRow.mode || 'test',
    months,
    paid_starts_after_trial: preservedTrialEnd,
  });

  await db.batch([
    db.prepare(`
      UPDATE kashier_payment_sessions
      SET status='paid',
          transaction_id=COALESCE(?, transaction_id),
          payment_method=COALESCE(?, payment_method),
          raw_status=COALESCE(?, 'PAID'),
          activated_subscription_id=?,
          paid_at=COALESCE(paid_at, datetime('now')),
          updated_at=datetime('now')
      WHERE id=? AND activated_subscription_id IS NULL
    `).bind(txInfo.transactionId || null, txInfo.paymentMethod || null, txInfo.rawStatus || 'PAID', subId, sessionRow.id),
    db.prepare(`
      INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price,notes,created_at,updated_at)
      SELECT ?,?,?,'active',?,?,?,?,strftime('%Y-%m-%d %H:%M:%f','now'),datetime('now')
      WHERE EXISTS(SELECT 1 FROM kashier_payment_sessions WHERE id=? AND activated_subscription_id=?)
    `).bind(subId, sessionRow.store_id, planName, paidStart.startDate, paidEnd, Number(sessionRow.amount), notes, sessionRow.id, subId),
    db.prepare(`
      UPDATE stores SET is_active=1,updated_at=CURRENT_TIMESTAMP
      WHERE id=? AND EXISTS(SELECT 1 FROM kashier_payment_sessions WHERE id=? AND activated_subscription_id=?)
    `).bind(sessionRow.store_id, sessionRow.id, subId),
    db.prepare(`
      UPDATE users SET is_active=1,updated_at=CURRENT_TIMESTAMP
      WHERE store_id=? AND EXISTS(SELECT 1 FROM kashier_payment_sessions WHERE id=? AND activated_subscription_id=?)
    `).bind(sessionRow.store_id, sessionRow.id, subId),
  ]);

  const after = await db.prepare('SELECT activated_subscription_id FROM kashier_payment_sessions WHERE id=?').bind(sessionRow.id).first() as { activated_subscription_id?: string | null } | null;
  const finalSubId = after?.activated_subscription_id || subId;
  const wonRace = finalSubId === subId;
  if (wonRace) {
    await syncStoreResource(env, sessionRow.store_id);
    await recordConversionEvent(db, {
      event_name: isPaidStoreSubscription(currentSub) ? 'subscription_renewed' : 'paid_activated',
      dedupe_key: `paid_activated:${sessionRow.id}`,
      source: 'server',
      actor_type: 'merchant',
      is_test: sessionRow.mode === 'test',
      store_id: sessionRow.store_id,
      actor_id: sessionRow.user_id,
      meta: { plan_tier: 'paid', months, channel: 'kashier', value_egp: Number(sessionRow.amount) },
    });
  }
  return { activated: true, already_activated: !wonRace, subscription_id: finalSubId };
}

async function sendConfirmedGrowthPayment(db: any, env: MetaGrowthEnv, request: Request, session: { id: string; mode: string; amount: number; currency: string }) {
  if (session.mode !== 'live' || session.currency !== 'EGP' || !Number.isFinite(Number(session.amount)) || Number(session.amount) <= 0 || !env.MATJARI_META_CAPI_TOKEN) return;
  await Promise.all(['subscription_activated', 'paid_purchase'].map(async (name) => {
    const event = metaLandingEvent(env,request,name,name + ':' + session.id);
    if (event) await sendMetaGrowthOnce(db,env,request,{...event,value:Number(session.amount)});
  }));
}

async function ensureM14M15Tables(db: any) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS order_idempotency (idempotency_key TEXT PRIMARY KEY, store_id TEXT NOT NULL, order_id TEXT NOT NULL, total_price REAL NOT NULL DEFAULT 0, is_test INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS test_orders (id TEXT PRIMARY KEY, store_id TEXT NOT NULL, actor_id TEXT NOT NULL, customer_name TEXT NOT NULL, customer_phone TEXT NOT NULL, customer_address TEXT DEFAULT '', items_json TEXT NOT NULL, total_price REAL NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'test', notes TEXT DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS conversion_events (id TEXT PRIMARY KEY, dedupe_key TEXT UNIQUE, event_name TEXT NOT NULL, source TEXT NOT NULL, actor_type TEXT NOT NULL DEFAULT 'visitor', is_internal INTEGER NOT NULL DEFAULT 0, is_demo INTEGER NOT NULL DEFAULT 0, is_test INTEGER NOT NULL DEFAULT 0, store_id TEXT, actor_id TEXT, utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, utm_content TEXT, utm_term TEXT, meta_json TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')))`),
  ]);
}

async function recordConversionEvent(
  db: any,
  opts: {
    event_name: ConversionEventName;
    dedupe_key: string;
    source: 'client' | 'server';
    actor_type?: string;
    is_internal?: boolean;
    is_demo?: boolean;
    is_test?: boolean;
    store_id?: string | null;
    actor_id?: string | null;
    utm?: unknown;
    meta?: unknown;
  }
): Promise<boolean> {
  try {
    await ensureM14M15Tables(db);
    const utm = sanitizeEventUtm(opts.utm);
    const meta = sanitizeEventMeta(opts.meta);
    // Server keys contain trusted record IDs. A numeric UUID segment is not client-supplied PII.
    const suppliedKey = /^[A-Za-z0-9:_-]{4,120}$/.test(opts.dedupe_key) ? opts.dedupe_key : null;
    const dedupe = suppliedKey || `${opts.event_name}:${crypto.randomUUID()}`;
    const res = await db.prepare(`
      INSERT OR IGNORE INTO conversion_events (
        id, dedupe_key, event_name, source, actor_type, is_internal, is_demo, is_test,
        store_id, actor_id, utm_source, utm_medium, utm_campaign, utm_content, utm_term, meta_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      'ev-' + crypto.randomUUID(),
      dedupe,
      opts.event_name,
      opts.source,
      opts.actor_type || 'visitor',
      opts.is_internal ? 1 : 0,
      opts.is_demo ? 1 : 0,
      opts.is_test ? 1 : 0,
      opts.store_id || null,
      opts.actor_id || null,
      utm.utm_source || null,
      utm.utm_medium || null,
      utm.utm_campaign || null,
      utm.utm_content || null,
      utm.utm_term || null,
      Object.keys(meta).length ? JSON.stringify(meta) : null
    ).run() as { meta?: { changes?: number }; changes?: number };
    return (res?.meta?.changes ?? res?.changes ?? 0) > 0;
  } catch {
    return false;
  }
}

async function getStoreAccess(db:any,storeId:string,now=Date.now()){
  const store=await db.prepare('SELECT * FROM stores WHERE id=?').bind(storeId).first() as any;
  if(!store)return null;
  const [user,subscription,deletedRecord]=await Promise.all([
    db.prepare('SELECT id, is_active FROM users WHERE store_id=? ORDER BY created_at LIMIT 1').bind(storeId).first() as Promise<any>,
    db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(storeId).first() as Promise<any>,
    getSoftDeleteRecord(db,storeId),
  ]);
  const status = deletedRecord ? 'deleted' : effectiveStoreStatus(user?.is_active ?? 1, store.is_active, subscription, now);
  return {store,subscription,user,deletedRecord,status};
}
