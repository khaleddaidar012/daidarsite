// Serve only the mapped public storefront on customer domains. Management stays
// on the configured first-party origin; never accept hostnames from query input.

const STORE_THEME_COLORS: Record<string, string> = {
 classic: '#0084d6',
 minimal: '#18181b',
 boutique: '#8c2f13',
 tech: '#070b14',
 catalog: '#059669',
};

function computeMetaVersion(logoData?: string, updatedAt?: string, name?: string): string {
 const sig = `${(logoData || '').length}:${(logoData || '').slice(-24)}:${updatedAt || ''}:${(name || '').slice(0, 16)}`;
 let hash = 2166136261;
 for (let i = 0; i < sig.length; i++) {
  hash ^= sig.charCodeAt(i);
  hash = Math.imul(hash, 16777619);
 }
 return (hash >>> 0).toString(36);
}

async function rewriteStorefrontMeta(response: Response, db: any, storeId: string, pageUrl: URL, isCustomDomain = false): Promise<Response> {
 if (!db || !storeId) return response;
 const contentType = response.headers.get('content-type') || '';
 if (!contentType.includes('text/html')) return response;
 let store: { name?: string; activity_type?: string; bio?: string; logo_data?: string; updated_at?: string } | null = null;
 let themeId = 'classic';
 try {
  store = await db.prepare('SELECT name, activity_type, bio, logo_data, updated_at FROM stores WHERE id = ? LIMIT 1').bind(storeId).first();
  const themeRow = await db.prepare('SELECT theme_id FROM store_themes WHERE store_id = ? LIMIT 1').bind(storeId).first().catch(() => null);
  if (themeRow?.theme_id) themeId = String(themeRow.theme_id);
 } catch {
  return response;
 }
 if (!store?.name) return response;
 const title = String(store.name).trim();
 const bio = String(store.bio || '').trim();
 const activity = String(store.activity_type || '').trim();
 const description = bio || (activity ? `تصفّح منتجات ${title} (${activity}) واطلب مباشرة أونلاين.` : `تصفّح منتجات ${title} واطلب مباشرة أونلاين.`);
 const hasLogo = Boolean(store.logo_data && String(store.logo_data).trim());
 const ver = computeMetaVersion(store.logo_data, store.updated_at, title);
 const iconPath = `/api/store/icon?store_id=${encodeURIComponent(storeId)}&v=${encodeURIComponent(ver)}`;
 const imageUrl = hasLogo ? `${pageUrl.origin}${iconPath}` : '';
 const lang = pageUrl.pathname.startsWith('/en/') ? 'en' : 'ar';
 const manifestHref = `/api/store/manifest?store_id=${encodeURIComponent(storeId)}&lang=${lang}${isCustomDomain ? '&custom_domain=1' : ''}&v=${encodeURIComponent(ver)}`;
 const themeColor = STORE_THEME_COLORS[themeId] || STORE_THEME_COLORS.classic;
 const canonicalUrl = `${pageUrl.origin}${pageUrl.pathname}`;

 const HTMLRewriterCtor = (globalThis as any).HTMLRewriter;
 if (typeof HTMLRewriterCtor !== 'function') return response;

 const rewriter = new HTMLRewriterCtor()
  .on('title', {
   element(el: any) { el.setInnerContent(title); },
  })
  .on('meta', {
   element(el: any) {
    const name = (el.getAttribute('name') || '').toLowerCase();
    const prop = (el.getAttribute('property') || '').toLowerCase();
    if (name === 'description' || prop === 'og:description' || name === 'twitter:description') {
     el.setAttribute('content', description);
    } else if (prop === 'og:title' || name === 'twitter:title' || prop === 'og:site_name' || name === 'apple-mobile-web-app-title') {
     el.setAttribute('content', title);
    } else if (name === 'theme-color') {
     el.setAttribute('content', themeColor);
    } else if (prop === 'og:url') {
     el.setAttribute('content', canonicalUrl);
    } else if (prop === 'og:image' || name === 'twitter:image') {
     if (imageUrl) el.setAttribute('content', imageUrl);
     else el.remove();
    } else if (prop === 'og:image:alt' || name === 'twitter:image:alt') {
     if (imageUrl) el.setAttribute('content', title);
     else el.remove();
    }
   },
  })
  .on('link', {
   element(el: any) {
    const rel = (el.getAttribute('rel') || '').toLowerCase();
    if (rel === 'canonical') {
     el.setAttribute('href', canonicalUrl);
    } else if (rel === 'manifest') {
     el.setAttribute('href', manifestHref);
    } else if (rel === 'apple-touch-icon' || rel === 'icon' || rel === 'shortcut icon') {
     el.setAttribute('href', iconPath);
    }
   },
  });

 const rewritten = rewriter.transform(response);
 const headers = new Headers(rewritten.headers);
 headers.set('Cache-Control', 'public, max-age=60, must-revalidate');
 return new Response(rewritten.body, { status: rewritten.status, statusText: rewritten.statusText, headers });
}

export async function onRequest(context:any) {
 const {env,request}=context;
 const shortUrl=new URL(request.url);
 const isPrimaryHost=['daidarsoluations.com','www.daidarsoluations.com','daidarsite2.pages.dev'].includes(shortUrl.hostname)||shortUrl.hostname.endsWith('.daidarsite2.pages.dev')||shortUrl.hostname==='localhost'||shortUrl.hostname==='127.0.0.1';
 const articleMatch=isPrimaryHost?shortUrl.pathname.match(/^\/(ar|en)\/articles\/([a-z0-9-]+)\/?$/):null;
 if(articleMatch&&!['read','ecommerce-guides','software-guides','store-growth-retention'].includes(articleMatch[2])){
  shortUrl.pathname=`/${articleMatch[1]}/articles/read`;shortUrl.search=`?slug=${encodeURIComponent(articleMatch[2])}`;
  return context.next(new Request(shortUrl,request));
 }
 const portfolioMatch=isPrimaryHost?shortUrl.pathname.match(/^\/(ar|en)\/portfolio\/([a-z0-9-]+)\/?$/):null;
 if(portfolioMatch&&portfolioMatch[2]!=='item'){
  const staticRes=await context.next();
  if(staticRes.status!==404)return staticRes;
  shortUrl.pathname=`/${portfolioMatch[1]}/portfolio/item`;shortUrl.search=`?slug=${encodeURIComponent(portfolioMatch[2])}`;
  return context.next(new Request(shortUrl,request));
 }
 if((['daidarsoluations.com','www.daidarsoluations.com','daidarsite2.pages.dev'].includes(shortUrl.hostname)||shortUrl.hostname.endsWith('.daidarsite2.pages.dev'))&&/^\/s\/[a-z0-9-]+\/?$/.test(shortUrl.pathname)){
  const slug=shortUrl.pathname.split('/')[2],db=env.ECOSYSTEM_STORE_DB;
  if(/^shop-\d+$/.test(slug))return new Response('Store not found',{status:404});
  const row=db?await db.prepare('SELECT store_id FROM store_short_links WHERE slug=? UNION ALL SELECT id AS store_id FROM stores WHERE id=? LIMIT 1').bind(slug,slug).first():null;
  if(!row)return new Response('Store not found',{status:404});
  const originalUrl=new URL(request.url);
  shortUrl.pathname='/ar/hub/stores';shortUrl.search='';
  const res=await context.next(new Request(shortUrl,request));
  return rewriteStorefrontMeta(res,db,row.store_id,originalUrl);
 }
 if(isPrimaryHost&&/^\/(ar|en)\/hub\/stores\/?$/.test(shortUrl.pathname)&&shortUrl.searchParams.get('view')==='storefront'&&shortUrl.searchParams.get('store_id')){
  const res=await context.next();
  return rewriteStorefrontMeta(res,env.ECOSYSTEM_STORE_DB,shortUrl.searchParams.get('store_id')!,shortUrl);
 }
 if(env.DOMAIN_ROUTING_ENABLED!=='1')return context.next();
 const url=new URL(request.url);
 const primary=new Set(['daidarsoluations.com','www.daidarsoluations.com','daidarsite2.pages.dev']);
 if(env.ECOSYSTEM_HUB_ORIGIN)primary.add(new URL(env.ECOSYSTEM_HUB_ORIGIN).hostname);
 if(primary.has(url.hostname)||url.hostname.endsWith('.daidarsite2.pages.dev'))return context.next();
 const db=env.ECOSYSTEM_STORE_DB;
 if(!db)return new Response('Store unavailable',{status:503});
 let mapping:any;
 try{mapping=await db.prepare("SELECT store_id FROM store_domain_links WHERE domain=? AND status IN ('linking','active') UNION ALL SELECT store_id FROM domain_requests WHERE domain=? AND status IN ('linking','active') LIMIT 1").bind(url.hostname,url.hostname).first()}catch{return new Response('Store unavailable',{status:503})}
 if(!mapping)return new Response('Domain not connected',{status:404});
 if(url.pathname==='/api/store/domain-store')return Response.json({store_id:mapping.store_id},{headers:{'Cache-Control':'no-store'}});
 if(url.pathname.startsWith('/api/')) {
  const action=url.pathname.replace(/^\/api\/store\//,'');
  if(['store','products','manifest','icon'].includes(action)&&request.method==='GET'){
   url.searchParams.set('store_id',mapping.store_id);url.searchParams.set('id',mapping.store_id);url.searchParams.delete('preview');url.searchParams.delete('mode');
   if(action==='manifest')url.searchParams.set('custom_domain','1');
   const headers=new Headers(request.headers);headers.delete('Cookie');headers.delete('Authorization');
   return context.next(new Request(url,{method:'GET',headers}));
  }
  if(['orders','visit'].includes(action)&&request.method==='POST'){
   if(request.headers.get('Origin')&&request.headers.get('Origin')!==url.origin)return new Response('Forbidden',{status:403});
   if(Number(request.headers.get('Content-Length')||0)>2097152)return new Response('Too large',{status:413});
   let body:any;try{body=await request.json()}catch{return new Response('Invalid JSON',{status:400})}
   body.store_id=mapping.store_id;
   const headers=new Headers(request.headers);headers.delete('Cookie');headers.delete('Authorization');headers.set('Content-Type','application/json');headers.delete('Content-Length');
   return context.next(new Request(url,{method:'POST',headers,body:JSON.stringify(body)}));
  }
  return new Response('Not found',{status:404});
 }
 if(url.pathname.startsWith('/.well-known/')||url.pathname.startsWith('/matjari/')||url.pathname.startsWith('/_next/')||url.pathname==='/favicon.ico'||url.pathname==='/matjari-sw.js'||url.pathname==='/matjari.webmanifest'||url.pathname==='/offline-matjari.html')return context.next();
 if(url.pathname==='/'||/^\/(ar|en)\/hub\/stores\/?$/.test(url.pathname)){
  const originalUrl=new URL(request.url);
  url.pathname='/ar/hub/stores';url.search='';url.searchParams.set('view','storefront');url.searchParams.set('store_id',mapping.store_id);
  const res=await context.next(new Request(url,request));
  return rewriteStorefrontMeta(res,db,mapping.store_id,originalUrl,true);
 }
 return new Response('Not found',{status:404});
}
