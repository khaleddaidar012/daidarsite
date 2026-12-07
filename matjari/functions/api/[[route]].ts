import { currentActor, publicUser, newSession, passwordHash, passwordMatches, digest, token, cookie, rateLimit, type Actor } from '../../lib/auth';
import { type EcoEnv, type EcoDB } from '../../../shared/ecosystem';
import { syncStoreResource } from '../../lib/ecosystem';
import { displayStorePlan, effectiveStoreStatus, hasActivePaidSubscription, isPaidStoreSubscription, needsStoreUpgrade, serializeStoreSubscription, storeIsAvailable } from '../../lib/store-status';
import { domainRoutes, type DomainEnv } from '../../lib/domains';
import {shortLinkRoutes} from '../../lib/short-links';
import {storePlanName} from '../../lib/subscription-plans';
import { DEFAULT_STORE_THEME, isValidStoreThemeId, resolveStoreThemeId, type StoreThemeId } from '../../../shared/store-themes';
import { getDemoProducts, getDemoStore, isDemoStoreId } from '../../../shared/demo-store';
import { validateStoreSlug } from '../../../shared/store-draft';
// Cloudflare Pages Function with Cloudflare D1 Binding
export interface Env extends EcoEnv, DomainEnv {
  DB: EcoDB;
  READ_ONLY_PREVIEW?: string;
}

export const onRequest = ({request,env}:{request:Request;env:Env}) => handleStoreRequest(request,env);

const subscriptionFeatureCatalog = {
  main_store: { label: 'المتجر الرئيسي', monthly: 200, annual: 0 },
  protection_bundle: { label: 'الحماية والمتابعة — نسخ احتياطي وإشعارات', monthly: 100, annual: 0 },
  custom_domain: { label: 'دومين للمتجر', monthly: 0, annual: 600 },
  backups: { label: 'نسخ احتياطي', monthly: 50, annual: 0 },
  whatsapp_management: { label: 'إدارة المتجر عن طريق واتساب', monthly: 75, annual: 0 },
  phone_notifications: { label: 'إشعارات تلقائية على هاتفك', monthly: 75, annual: 0 },
} as const;
type SubscriptionFeature = keyof typeof subscriptionFeatureCatalog;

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
    if (!['GET', 'OPTIONS'].includes(method)) {
      if (request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) return fail('الطلب غير مسموح');
      if (request.headers.get('Sec-Fetch-Site') === 'cross-site') return fail('الطلب غير مسموح');
      if (method !== 'DELETE' && !request.headers.get('Content-Type')?.startsWith('application/json')) return fail('يلزم إرسال JSON', 415);
      if (Number(request.headers.get('Content-Length') || 0) > 2097152) return fail('حجم البيانات كبير جداً', 413);
    }
    const actor = delegatedActor || await currentActor(db, request, env);
    const shortResponse=await shortLinkRoutes(request,db,actor,path);
    if(shortResponse)return shortResponse;
    if(path==='domain-store'&&method==='GET')return new Response(JSON.stringify({store_id:null}),{headers});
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
        const storeRow:any=await db.prepare('SELECT id, name, activity_type, logo_data, is_active FROM stores WHERE id=? LIMIT 1').bind(reqStoreId).first();
        const subRow:any=storeRow?await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(reqStoreId).first():null;
        const ownerRow:any=storeRow?await db.prepare("SELECT is_active FROM users WHERE store_id=? AND role='merchant' LIMIT 1").bind(reqStoreId).first():null;
        const allowedPublic=!!storeRow&&(storeIsAvailable(effectiveStoreStatus(ownerRow?.is_active??1,storeRow.is_active,subRow))||actor?.role==='super_admin'||(actor?.role==='merchant'&&actor.store_id===storeRow.id));
        if(allowedPublic&&storeRow){
          const shortRow:any=await db.prepare('SELECT slug FROM store_short_links WHERE store_id=? LIMIT 1').bind(storeRow.id).first().catch(()=>null);
          const themeRow:any=await db.prepare('SELECT theme_id FROM store_themes WHERE store_id=? LIMIT 1').bind(storeRow.id).first().catch(()=>null);
          const palette=themeColors[resolveStoreThemeId(themeRow?.theme_id)]||themeColors.classic;
          const startUrl=isCustomDomain
            ?'/'
            :shortRow?.slug
              ?`/s/${encodeURIComponent(shortRow.slug)}`
              :`/${lang}/hub/stores/?view=storefront&store_id=${encodeURIComponent(storeRow.id)}`;
          const decodedLogo=typeof storeRow.logo_data==='string'&&storeRow.logo_data.startsWith('data:image/')?decodePaymentProof(storeRow.logo_data):null;
          const hasLogo=!!decodedLogo;
          const iconSrc=hasLogo?`/api/store/icon?store_id=${encodeURIComponent(storeRow.id)}`:'/matjari/icons/icon-192.png';
          const manifest={
            id:isCustomDomain?'/':`/?matjari_store=${encodeURIComponent(storeRow.id)}`,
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
            icons:hasLogo
              ?[
                  {src:iconSrc,sizes:'any',type:decodedLogo.mime,purpose:'any'},
                  {src:'/matjari/icons/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
                  {src:'/matjari/icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
                  {src:'/matjari/icons/icon-maskable-192.png',sizes:'192x192',type:'image/png',purpose:'maskable'},
                  {src:'/matjari/icons/icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
                ]
              :[
                  {src:'/matjari/icons/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
                  {src:'/matjari/icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
                  {src:'/matjari/icons/icon-maskable-192.png',sizes:'192x192',type:'image/png',purpose:'maskable'},
                  {src:'/matjari/icons/icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
                ],
          };
          return new Response(JSON.stringify(manifest),{status:200,headers:{'Content-Type':'application/manifest+json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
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
      if(reqStoreId){
        const storeRow:any=await db.prepare('SELECT id, logo_data, is_active FROM stores WHERE id=? LIMIT 1').bind(reqStoreId).first();
        const decoded=storeRow?.logo_data?decodePaymentProof(storeRow.logo_data):null;
        if(decoded){
          const bytes=Uint8Array.from(atob(decoded.base64),c=>c.charCodeAt(0));
          return new Response(bytes,{status:200,headers:{'Content-Type':decoded.mime,'Cache-Control':'public, max-age=1800','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
        }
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
      if(typeof b.name!=='string'||!b.name.trim()||b.name.length>160||typeof b.whatsapp_number!=='string'||!/^\+?[0-9]{8,15}$/.test(b.whatsapp_number))return fail('أدخل اسم المتجر ورقم واتساب صحيح',400);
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
      const statements:any[]=[
        db.prepare("INSERT INTO stores(id,name,activity_type,whatsapp_number,logo_data,is_active) SELECT ?,?,?,?,?,0 WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND store_id IS NULL)").bind(id,b.name.trim(),String(b.activity_type||'عام').trim().slice(0,100)||'عام',b.whatsapp_number,validatedLogo||'',actor.id),
        db.prepare('UPDATE users SET store_id=? WHERE id=? AND store_id IS NULL').bind(id,actor.id),
        db.prepare("INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price) SELECT ?,?,'الباقة المجانية','awaiting_activation',date('now'),date('now'),0 WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND store_id=?)").bind(crypto.randomUUID(),id,actor.id,id),
        db.prepare("INSERT INTO store_themes(store_id,theme_id,updated_at) SELECT ?,?,datetime('now') WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND store_id=?)").bind(id,themeId,actor.id,id)
      ];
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
      return new Response(JSON.stringify({success:true,store_id:id,slug:desiredSlug||undefined,theme_id:themeId}),{headers});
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
    if(path==='subscription-requests'&&method==='POST'){
      if(!actor)return fail('يرجى تسجيل الدخول',401);
      if(actor.role!=='merchant'||!actor.store_id)return fail('طلب الاشتراك متاح لصاحب المتجر فقط');
      const body=await request.json() as any;
      const features: unknown=body.features;
      if(body.theme_id!==undefined&&!isValidStoreThemeId(body.theme_id))return fail('ثيم المتجر المختار غير صالح',400);
      if(Array.isArray(features)&&features.some(f=>!['main_store','protection_bundle'].includes(String(f))))return fail('اختيار غير متاح حاليًا؛ حدّث الصفحة وراجع الباقات',400);
      if(Array.isArray(features)&&features.includes('custom_domain'))return fail('طلب الدومين متاح الآن من قسم دومين المتجر بسعره الفعلي',400);
      if(!Array.isArray(features)||features.length>Object.keys(subscriptionFeatureCatalog).length||!features.includes('main_store')||features.some((feature:unknown)=>typeof feature!=='string'||!Object.prototype.hasOwnProperty.call(subscriptionFeatureCatalog,feature)))return fail('راجع اختيارات الاشتراك',400);
      const uniqueFeatures=[...new Set(features as SubscriptionFeature[])];
      const proof=decodePaymentProof(body.proof);
      if(!proof)return fail('ارفع صورة إيصال صحيحة بصيغة PNG أو JPG أو WEBP وبحجم لا يتجاوز 1 ميجابايت',400);
      const store=await db.prepare('SELECT id FROM stores WHERE id=?').bind(actor.store_id).first();
      if(!store)return fail('المتجر غير موجود',404);
      const monthlyTotal=uniqueFeatures.reduce((sum,feature)=>sum+subscriptionFeatureCatalog[feature].monthly,0);
      const annualTotal=uniqueFeatures.reduce((sum,feature)=>sum+subscriptionFeatureCatalog[feature].annual,0);
      const id='pay-'+crypto.randomUUID();
      await db.prepare(`INSERT INTO subscription_payment_requests(id,store_id,user_id,features_json,monthly_total,annual_total,due_now,proof_mime,proof_base64)
        VALUES(?,?,?,?,?,?,?,?,?)`).bind(id,actor.store_id,actor.id,JSON.stringify(uniqueFeatures),monthlyTotal,annualTotal,monthlyTotal+annualTotal,proof.mime,proof.base64).run();
      if(body.theme_id)await saveStoreThemeId(db,actor.store_id,body.theme_id);
      return new Response(JSON.stringify({success:true,request:{id,status:'pending',monthly_total:monthlyTotal,annual_total:annualTotal,due_now:monthlyTotal+annualTotal},theme_id:body.theme_id?body.theme_id:undefined}),{status:201,headers});
    }
    if (path === 'auth/session' && method === 'GET') {
      if (!actor) return fail('يرجى تسجيل الدخول', 401);
      const store = actor.store_id ? await db.prepare('SELECT * FROM stores WHERE id=?').bind(actor.store_id).first() : null;
      const subscription = actor.store_id ? await db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(actor.store_id).first() : null;
      const userActive = actor.store_id ? await db.prepare('SELECT is_active FROM users WHERE id=?').bind(actor.id).first() : null;
      const themeId = store ? await getStoreThemeId(db, (store as any).id) : DEFAULT_STORE_THEME;
      return new Response(JSON.stringify({ success: true, user: publicUser(actor), store: store ? withStoreStatus(store, userActive?.is_active, subscription, Date.now(), themeId) : null, subscription: serializeStoreSubscription(subscription) }), { headers });
    }
    if (path === 'auth/logout' && method === 'POST') {
      await db.prepare('DELETE FROM auth_sessions WHERE token_hash=?').bind(await digest(token(request))).run();
      const out=new Headers(headers);out.append('Set-Cookie',cookie('',0));
      return new Response(JSON.stringify({ success: true }), { headers:out });
    }
    const adminPath = path.startsWith('admin/') || path === 'd1-status';
    const privatePath = adminPath || ['stats','reset-stats','simulate-visit','simulate-order'].includes(path) ||
      (path === 'orders' && (method === 'GET' || method === 'PUT')) || (path === 'store' && method !== 'GET') ||
      (path.startsWith('products') && method !== 'GET');
    if (privatePath && !actor) return fail('يرجى تسجيل الدخول', 401);
    if (adminPath && actor?.role !== 'super_admin') return fail('هذه الصلاحية للإدارة فقط');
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
        const features=(JSON.parse(sourcePayment.features_json||'[]') as unknown[]).filter((feature):feature is keyof typeof subscriptionFeatureCatalog=>typeof feature==='string'&&feature in subscriptionFeatureCatalog);
        if(!features.length)return fail('مزايا طلب العميل غير صالحة؛ راجع الطلب الأصلي.',409);
        const monthlyTotal=Number(sourcePayment.monthly_total)||0;
        const annualTotal=Number(sourcePayment.annual_total)||0;
        const planName=storePlanName(features);
        const notes=JSON.stringify({features,annual_domain_fee:annualTotal,annual_domain_until:annualTotal?new Date(Date.now()+365*86400000).toISOString().slice(0,10):null,payment_request_id:sourcePayment.id});
        const paymentReviewToken=crypto.randomUUID();
        await db.batch([
          db.prepare("UPDATE subscription_payment_requests SET status='approved',review_token=?,reviewed_by=?,reviewed_at=datetime('now') WHERE id=? AND status='pending'").bind(paymentReviewToken,actor!.id,sourcePayment.id),
          db.prepare("UPDATE employee_store_renewal_requests SET status='approved',review_token=?,reviewed_by=?,reviewed_at=datetime('now') WHERE id=? AND status='pending' AND EXISTS(SELECT 1 FROM subscription_payment_requests WHERE id=? AND status='approved' AND review_token=?)").bind(paymentReviewToken,actor!.id,renewal.id,sourcePayment.id,paymentReviewToken),
          db.prepare("INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price,notes,created_at,updated_at) SELECT ?,?,?,'active',date('now'),date('now','+1 month'),?,?,strftime('%Y-%m-%d %H:%M:%f','now'),datetime('now') WHERE EXISTS(SELECT 1 FROM subscription_payment_requests WHERE id=? AND status='approved' AND review_token=?) AND EXISTS(SELECT 1 FROM employee_store_renewal_requests WHERE id=? AND status='approved' AND review_token=?)").bind('sub-'+crypto.randomUUID(),renewal.store_id,planName,monthlyTotal+annualTotal,notes,sourcePayment.id,paymentReviewToken,renewal.id,paymentReviewToken),
          db.prepare("UPDATE stores SET is_active=1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND EXISTS(SELECT 1 FROM subscription_payment_requests WHERE id=? AND status='approved' AND review_token=?) AND EXISTS(SELECT 1 FROM employee_store_renewal_requests WHERE id=? AND status='approved' AND review_token=?)").bind(renewal.store_id,sourcePayment.id,paymentReviewToken,renewal.id,paymentReviewToken),
          db.prepare("UPDATE users SET is_active=1,updated_at=CURRENT_TIMESTAMP WHERE store_id=? AND EXISTS(SELECT 1 FROM subscription_payment_requests WHERE id=? AND status='approved' AND review_token=?) AND EXISTS(SELECT 1 FROM employee_store_renewal_requests WHERE id=? AND status='approved' AND review_token=?)").bind(renewal.store_id,sourcePayment.id,paymentReviewToken,renewal.id,paymentReviewToken),
        ]);
        const reviewed=await db.prepare('SELECT status,review_token FROM employee_store_renewal_requests WHERE id=?').bind(renewal.id).first() as any;
        if(reviewed?.status!=='approved'||reviewed?.review_token!==paymentReviewToken)return fail('تمت مراجعة الطلب من مسؤول آخر. حدّث القائمة.',409);
        await syncStoreResource(env,renewal.store_id);
        return new Response(JSON.stringify({success:true,status:'approved'}),{headers});
      }
      const existingSub=await db.prepare('SELECT id FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(renewal.store_id).first() as {id:string}|null;
      const subId=existingSub?.id||'sub-'+crypto.randomUUID();
      await db.batch([
        db.prepare("UPDATE employee_store_renewal_requests SET status='approved',review_token=?,reviewed_by=?,reviewed_at=datetime('now') WHERE id=? AND status='pending'").bind(reviewToken,actor!.id,renewal.id),
        db.prepare("UPDATE subscriptions SET start_date=CASE WHEN status='awaiting_activation' OR COALESCE(price,0)<=0 THEN date('now') ELSE start_date END,plan_name=CASE WHEN status='awaiting_activation' OR COALESCE(price,0)<=0 THEN 'الباقة الأساسية' ELSE plan_name END,price=CASE WHEN status='awaiting_activation' OR COALESCE(price,0)<=0 THEN 200*? ELSE price END,end_date=date(CASE WHEN status='active' AND COALESCE(price,0)>0 AND end_date>date('now') THEN end_date ELSE date('now') END,'+'||?||' month'),status='active',updated_at=datetime('now') WHERE id=? AND EXISTS(SELECT 1 FROM employee_store_renewal_requests WHERE id=? AND status='approved' AND review_token=?)").bind(months,months,subId,renewal.id,reviewToken),
        db.prepare("INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price,created_at,updated_at) SELECT ?,?,'الباقة الأساسية','active',date('now'),date('now','+'||?||' month'),200*?,datetime('now'),datetime('now') WHERE NOT EXISTS(SELECT 1 FROM subscriptions WHERE store_id=?) AND EXISTS(SELECT 1 FROM employee_store_renewal_requests WHERE id=? AND status='approved' AND review_token=?)").bind(subId,renewal.store_id,months,months,renewal.store_id,renewal.id,reviewToken),
        db.prepare("UPDATE stores SET is_active=1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND EXISTS(SELECT 1 FROM employee_store_renewal_requests WHERE id=? AND status='approved' AND review_token=?)").bind(renewal.store_id,renewal.id,reviewToken),
        db.prepare("UPDATE users SET is_active=1,updated_at=CURRENT_TIMESTAMP WHERE store_id=? AND EXISTS(SELECT 1 FROM employee_store_renewal_requests WHERE id=? AND status='approved' AND review_token=?)").bind(renewal.store_id,renewal.id,reviewToken),
      ]);
      const reviewed=await db.prepare('SELECT status,review_token FROM employee_store_renewal_requests WHERE id=?').bind(renewal.id).first() as any;
      if(reviewed?.status!=='approved'||reviewed?.review_token!==reviewToken)return fail('تمت مراجعة الطلب من مسؤول آخر. حدّث القائمة.',409);
      await syncStoreResource(env,renewal.store_id);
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
      const features=JSON.parse(payRequest.features_json) as SubscriptionFeature[];
      if(!Array.isArray(features)||!features.includes('main_store')||features.some(feature=>!Object.prototype.hasOwnProperty.call(subscriptionFeatureCatalog,feature)))return fail('خيارات الطلب غير صالحة',409);
      const monthlyTotal=features.reduce((sum,feature)=>sum+subscriptionFeatureCatalog[feature].monthly,0);
      const annualTotal=features.reduce((sum,feature)=>sum+subscriptionFeatureCatalog[feature].annual,0);
      const planName=storePlanName(features);
      const notes=JSON.stringify({features,annual_domain_fee:annualTotal,annual_domain_until:annualTotal?new Date(Date.now()+365*86400000).toISOString().slice(0,10):null,payment_request_id:payRequest.id});
      const subId='sub-'+crypto.randomUUID();
      const reviewToken=crypto.randomUUID();
      await db.batch([
        db.prepare("UPDATE subscription_payment_requests SET status='approved',review_token=?,reviewed_by=?,reviewed_at=datetime('now') WHERE id=? AND status='pending'").bind(reviewToken,actor!.id,payRequest.id),
        db.prepare("INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price,notes,created_at,updated_at) SELECT ?,?,?,'active',date('now'),date('now','+1 month'),?,?,strftime('%Y-%m-%d %H:%M:%f','now'),datetime('now') WHERE EXISTS(SELECT 1 FROM subscription_payment_requests WHERE id=? AND status='approved' AND review_token=?)").bind(subId,payRequest.store_id,planName,monthlyTotal,notes,payRequest.id,reviewToken),
        db.prepare("UPDATE stores SET is_active=1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND EXISTS(SELECT 1 FROM subscription_payment_requests WHERE id=? AND status='approved' AND review_token=?)").bind(payRequest.store_id,payRequest.id,reviewToken),
        db.prepare("UPDATE users SET is_active=1,updated_at=CURRENT_TIMESTAMP WHERE store_id=? AND EXISTS(SELECT 1 FROM subscription_payment_requests WHERE id=? AND status='approved' AND review_token=?)").bind(payRequest.store_id,payRequest.id,reviewToken),
      ]);
      await syncStoreResource(env,payRequest.store_id);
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
      url.searchParams.set('store_id', storeId);
      const store = await db.prepare('SELECT is_active FROM stores WHERE id=?').bind(storeId).first() as any;
      if (!store?.is_active && !['orders','stats'].includes(path)) return fail('متجرك بانتظار التفعيل من الإدارة');
      if(!['GET','HEAD'].includes(method)){
        const sub=await db.prepare('SELECT status,start_date,end_date FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(storeId).first() as any;
        if(!storeIsAvailable(effectiveStoreStatus(1,store?.is_active,sub)))return fail('الاشتراك غير فعال. تواصل مع الدعم للتجديد.');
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
      const id = url.searchParams.get('id');
      const row = await db.prepare('SELECT is_active FROM stores WHERE id=?').bind(id).first() as any;
      if (!row || (!row.is_active && actor?.role !== 'super_admin' && actor?.store_id !== id)) return fail('المتجر غير متاح', 404);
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

        if ((user as any).store_id) {
          store = await db.prepare('SELECT * FROM stores WHERE id = ?').bind((user as any).store_id).first();
          subscription = await db.prepare('SELECT * FROM subscriptions WHERE store_id = ? ORDER BY created_at DESC LIMIT 1').bind((user as any).store_id).first();
        }

        const themeId = store ? await getStoreThemeId(db, store.id) : DEFAULT_STORE_THEME;
        return new Response(JSON.stringify({
          success: true,
          user: publicUser(user),
          store: store ? withStoreStatus(store, user.is_active, subscription, Date.now(), themeId) : null,
          subscription: serializeStoreSubscription(subscription),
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
        await db.batch([db.prepare(`
          INSERT INTO stores (id, name, activity_type, whatsapp_number, currency, bio, is_active)
          VALUES (?, ?, ?, ?, ?, '', 0)
        `).bind(storeId, store_name.trim(), activity_type.trim(), whatsapp_number.trim(), currency),

        db.prepare(`
          INSERT INTO users (id, username, email, password, role, store_id, is_active)
          VALUES (?, ?, ?, ?, 'merchant', ?, 1)
        `).bind(userId, cleanUsername, cleanEmail, hashedPassword, storeId),

        db.prepare(`
          INSERT INTO subscriptions (id, store_id, plan_name, status, start_date, end_date, price)
          VALUES (?, ?, 'الباقة المجانية', 'awaiting_activation', date('now'), date('now'), 0)
        `).bind(subId, storeId),

        db.prepare(`
          INSERT INTO store_themes (store_id, theme_id, updated_at)
          VALUES (?, ?, datetime('now'))
        `).bind(storeId, resolvedTheme)]);

        const createdStore = await db.prepare('SELECT * FROM stores WHERE id = ?').bind(storeId).first();
        const createdUser = await db.prepare('SELECT id, username, email, role, store_id, is_active FROM users WHERE id = ?').bind(userId).first();
        const createdSub = await db.prepare('SELECT * FROM subscriptions WHERE id = ?').bind(subId).first();

        return new Response(JSON.stringify({
          success: true,
          user: createdUser,
          store: createdStore ? withStoreStatus(createdStore, (createdUser as any)?.is_active, createdSub, Date.now(), resolvedTheme) : null,
          subscription: serializeStoreSubscription(createdSub),
        }), { headers: { ...headers, 'Set-Cookie': await newSession(db, { ...createdUser as any, password: hashedPassword }, env, request) } });
      }
    }

    // 2. Super Admin: Merchants Directory
    if (path === 'admin/merchants') {
      if (method === 'GET') {
        const stores = await db.prepare('SELECT * FROM stores ORDER BY created_at DESC').all();
        const results = [];
        for (const store of (stores.results || [])) {
          const user = await db.prepare('SELECT id, username, role, is_active FROM users WHERE store_id = ?').bind((store as any).id).first();
          const sub = await db.prepare('SELECT * FROM subscriptions WHERE store_id = ? ORDER BY created_at DESC LIMIT 1').bind((store as any).id).first();
          const pCount = await db.prepare('SELECT COUNT(*) as c FROM products WHERE store_id = ?').bind((store as any).id).first();
          results.push({
            store: withStoreStatus(store as any, user?.is_active, sub),
            user: user || { id: '', username: 'غير مرتبط', is_active: (store as any).is_active },
            subscription: sub ? serializeStoreSubscription(sub as any) : { status: 'unsubscribed', start_date: null, end_date: null, plan_name: displayStorePlan(null), is_paid: false, plan_tier: 'free' },
            productCount: (pCount as any)?.c || 0,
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
        } = body;

        const cleanStoreName = typeof store_name === 'string' ? store_name.trim() : '';
        const cleanActivityType = typeof activity_type === 'string' && activity_type.trim() ? activity_type.trim() : 'تجارة عامة';
        const cleanWhatsapp = typeof whatsapp_number === 'string' ? whatsapp_number.trim() : '';
        const cleanUsername = typeof username === 'string' ? username.trim() : '';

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

        const createdStore = await db.prepare('SELECT * FROM stores WHERE id = ?').bind(storeId).first();
        const createdUser = await db.prepare('SELECT id, username, role, is_active FROM users WHERE id = ?').bind(userId).first();
        const createdSub = await db.prepare('SELECT * FROM subscriptions WHERE id = ?').bind(subId).first();

        return new Response(JSON.stringify({
          success: true,
          merchant: {
            store: createdStore ? withStoreStatus(createdStore, (createdUser as any)?.is_active, createdSub) : null,
            user: createdUser,
            subscription: serializeStoreSubscription(createdSub),
            productCount: 0,
          }
        }), { headers });
      }
    }

    // 3. Super Admin: Toggle Store & User Status
    if (/^admin\/merchants\/[^/]+$/.test(path) && method === 'DELETE') {
      const id=path.split('/')[2];
      await db.batch([
        db.prepare('DELETE FROM users WHERE store_id=?').bind(id),
        db.prepare('DELETE FROM stores WHERE id=?').bind(id)
      ]);
      return new Response(JSON.stringify({success:true}),{headers});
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
            await db.prepare(`
              UPDATE subscriptions 
              SET plan_name = 'الباقة الأساسية',
                  price = ?,
                  start_date = date('now'),
                  end_date = date('now', ?),
                  status = 'active',
                  updated_at = datetime('now')
              WHERE id = ?
            `).bind(200 * validDelta, modifier, existingSub.id).run();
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
    if (path === 'stores') {
      if (method === 'GET') {
        const allStores = await db.prepare(`SELECT s.* FROM stores s WHERE s.is_active=1 AND NOT EXISTS(SELECT 1 FROM users u WHERE u.store_id=s.id AND u.is_active=0) AND EXISTS(SELECT 1 FROM subscriptions b WHERE b.id=(SELECT x.id FROM subscriptions x WHERE x.store_id=s.id ORDER BY x.created_at DESC LIMIT 1) AND b.status IN ('active','trial') AND b.start_date<=date('now') AND b.end_date>=date('now')) ORDER BY s.created_at DESC`).all();
        return new Response(JSON.stringify({ success: true, stores: allStores.results || [] }), { headers });
      }
    }

    if (path === 'store') {
      if (method === 'GET') {
        const requestedId = url.searchParams.get('id');
        let record = requestedId ? await getStoreAccess(db, requestedId) : null;
        if (!requestedId) {
          const fallback = await db.prepare(`SELECT s.id FROM stores s WHERE s.is_active=1 AND NOT EXISTS(SELECT 1 FROM users u WHERE u.store_id=s.id AND u.is_active=0) AND EXISTS(SELECT 1 FROM subscriptions b WHERE b.id=(SELECT x.id FROM subscriptions x WHERE x.store_id=s.id ORDER BY x.created_at DESC LIMIT 1) AND b.status IN ('active','trial') AND b.start_date<=date('now') AND b.end_date>=date('now')) LIMIT 1`).first() as { id?: string } | null;
          if (fallback?.id) record = await getStoreAccess(db, fallback.id);
        }
        if (requestedId && record && !storeIsAvailable(record.status) && actor?.role !== 'super_admin' && actor?.store_id !== requestedId) return fail('المتجر غير متاح حاليًا',404);
        const themeId = record?.store ? await getStoreThemeId(db, record.store.id) : DEFAULT_STORE_THEME;
        return new Response(JSON.stringify({ success: true, store: record?.store ? withStoreStatus(record.store, record.user?.is_active ?? 1, record.subscription, Date.now(), themeId) : null }), { headers });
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
        if (existing) {
          await db.prepare(`
            UPDATE stores 
            SET name = ?, activity_type = ?, whatsapp_number = ?, currency = ?, bio = ?, logo_data = ?, updated_at = datetime('now')
            WHERE id = ?
          `).bind(name, activity_type, whatsapp_number, currency, bio, finalLogo, id).run();
        } else {
          await db.prepare(`
            INSERT INTO stores (id, name, activity_type, whatsapp_number, currency, bio, logo_data, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1)
          `).bind(id, name, activity_type, whatsapp_number, currency, bio, finalLogo).run();
        }
        if (theme_id) await saveStoreThemeId(db, id, theme_id);

        const saved = await db.prepare('SELECT * FROM stores WHERE id = ?').bind(id).first();
        const savedTheme = await getStoreThemeId(db, id);
        return new Response(JSON.stringify({ success: true, store: saved ? { ...saved, theme_id: savedTheme } : null }), { headers });
      }
    }

    // 6. Products
    if (path === 'products' || path.startsWith('products/')) {
      if (method === 'GET') {
        const storeId = url.searchParams.get('store_id');
        if (storeId) {
          const access = await getStoreAccess(db,storeId);
          if (!access || (!storeIsAvailable(access.status) && actor?.role !== 'super_admin' && actor?.store_id !== storeId)) return fail('المتجر غير متاح حاليًا',404);
        }
        const products = storeId
          ? await db.prepare(`SELECT * FROM products WHERE store_id = ? ${actor?.role === 'super_admin' || actor?.store_id === storeId ? '' : 'AND is_available=1'} ORDER BY created_at DESC`).bind(storeId).all()
          : await db.prepare(`SELECT p.* FROM products p JOIN stores s ON s.id=p.store_id JOIN subscriptions b ON b.id=(SELECT x.id FROM subscriptions x WHERE x.store_id=s.id ORDER BY x.created_at DESC LIMIT 1) WHERE s.is_active=1 AND p.is_available=1 AND b.status IN ('active','trial') AND b.start_date<=date('now') AND b.end_date>=date('now') AND NOT EXISTS(SELECT 1 FROM users u WHERE u.store_id=s.id AND u.is_active=0) ORDER BY p.created_at DESC`).all();
        return new Response(JSON.stringify({ success: true, products: products.results || [] }), { headers });
      }

      if (method === 'POST') {
        const body = await request.json() as any;
        const id = 'prod-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
        const { store_id = 'store-elegance', name, description = '', price, category = 'عام', image_data, is_available = 1, dedupe = false } = body;
        if (!name || String(name).length > 200 || !Number.isFinite(Number(price)) || Number(price) < 0 || typeof image_data !== 'string' || image_data.length > 1000000 || !/^(data:image\/(png|jpeg|webp|gif);base64,|https:\/\/)/.test(image_data)) return fail('راجع اسم المنتج والسعر والصورة (حتى ١ ميجابايت)',400);

        if (dedupe) {
          const recentDup = await db.prepare("SELECT * FROM products WHERE store_id = ? AND name = ? AND price = ? AND created_at >= datetime('now', '-15 seconds') ORDER BY created_at DESC LIMIT 1").bind(store_id, String(name).trim(), Number(price)).first();
          if (recentDup) {
            return new Response(JSON.stringify({ success: true, deduplicated: true, product: recentDup }), { headers });
          }
        }

        await db.prepare(`
          INSERT INTO products (id, store_id, name, description, price, category, image_data, is_available)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(id, store_id, String(name).trim(), description, Number(price), category, image_data, is_available ? 1 : 0).run();

        const created = await db.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
        return new Response(JSON.stringify({ success: true, product: created }), { headers });
      }

      if (method === 'PUT') {
        const id = path.replace('products/', '');
        const body = await request.json() as any;
        const { name, description = '', price, category = 'عام', image_data, is_available = 1 } = body;
        if (!name || String(name).length > 200 || !Number.isFinite(Number(price)) || Number(price) < 0 || (image_data && (typeof image_data !== 'string' || image_data.length > 1000000 || !/^(data:image\/(png|jpeg|webp|gif);base64,|https:\/\/)/.test(image_data)))) return fail('راجع بيانات المنتج',400);

        if (image_data) {
          await db.prepare(`
            UPDATE products 
            SET name = ?, description = ?, price = ?, category = ?, image_data = ?, is_available = ?, updated_at = datetime('now')
            WHERE id = ?
          `).bind(name, description, Number(price), category, image_data, is_available ? 1 : 0, id).run();
        } else {
          await db.prepare(`
            UPDATE products 
            SET name = ?, description = ?, price = ?, category = ?, is_available = ?, updated_at = datetime('now')
            WHERE id = ?
          `).bind(name, description, Number(price), category, is_available ? 1 : 0, id).run();
        }

        const updated = await db.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
        return new Response(JSON.stringify({ success: true, product: updated }), { headers });
      }

      if (method === 'DELETE') {
        const id = path.replace('products/', '');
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
        await db.prepare('UPDATE orders SET status=? WHERE id=? AND store_id=?').bind(body.status,id,storeId).run();
        return new Response(JSON.stringify({success:true,orderId:id,status:body.status}),{headers});
      }

      if (method === 'POST') {
        await rateLimit(db,request,'orders',30,60000);
        const body = await request.json() as any;
        const id = 'ord-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
        const { store_id, customer_name, customer_phone, customer_address = '', notes = '', items, total_price } = body;
        if(typeof store_id!=='string'||!store_id.trim())return fail('تعذر تحديد المتجر المطلوب',400);
        const storeAccess=await getStoreAccess(db,store_id);
        if(!storeAccess)return fail('المتجر غير متاح',404);
        if(!storeIsAvailable(storeAccess.status))return fail('المتجر لا يستقبل طلبات حاليًا',403);
        if (typeof customer_name !== 'string' || !customer_name.trim() || customer_name.length>160 || typeof customer_phone !== 'string' || !customer_phone || customer_phone.length>30 || typeof customer_address !== 'string' || customer_address.length>1000 || typeof notes !== 'string' || notes.length>2000 || !Array.isArray(items) || !items.length || items.length>50) return fail('راجع بيانات الطلب',400);
        let calculatedTotal = 0;
        const verifiedItems = [];
        for (const item of items) {
          if (!Number.isInteger(item.quantity) || item.quantity<1 || item.quantity>999) return fail('كمية غير صحيحة',400);
          const product = await db.prepare('SELECT * FROM products WHERE id=? AND store_id=? AND is_available=1').bind(item.product?.id||'',store_id).first() as any;
          if (!product) return fail('أحد المنتجات غير متاح',400);
          calculatedTotal += Math.round(Number(product.price)*100)*item.quantity;
          verifiedItems.push({product:{id:product.id,name:product.name,price:product.price,category:product.category},quantity:item.quantity});
        }

        await db.prepare(`
          INSERT INTO orders (id, store_id, customer_name, customer_phone, customer_address, items_json, total_price, status, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?)
        `).bind(id, store_id, customer_name, customer_phone, customer_address, JSON.stringify(verifiedItems), calculatedTotal/100, notes.trim()).run();

        return new Response(JSON.stringify({ success: true, orderId: id }), { headers });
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

function withStoreStatus(store: any, userActive: number | boolean | null | undefined, subscription: any, now = Date.now(), themeId: StoreThemeId = DEFAULT_STORE_THEME) {
  const effective_status = effectiveStoreStatus(userActive, store.is_active, subscription, now);
  return {
    ...store,
    effective_status,
    is_paid_subscription: hasActivePaidSubscription(userActive, store.is_active, subscription, now),
    needs_upgrade: needsStoreUpgrade(userActive, store.is_active, subscription, now),
    plan_name: displayStorePlan(subscription),
    theme_id: resolveStoreThemeId(themeId),
  };
}

async function getStoreAccess(db:any,storeId:string,now=Date.now()){
  const store=await db.prepare('SELECT * FROM stores WHERE id=?').bind(storeId).first() as any;
  if(!store)return null;
  const [user,subscription]=await Promise.all([
    db.prepare('SELECT is_active FROM users WHERE store_id=? ORDER BY created_at LIMIT 1').bind(storeId).first() as Promise<any>,
    db.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').bind(storeId).first() as Promise<any>,
  ]);
  return {store,subscription,user,status:effectiveStoreStatus(user?.is_active ?? 1,store.is_active,subscription,now)};
}
