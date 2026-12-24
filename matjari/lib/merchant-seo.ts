import type { EcoDB } from '../../shared/ecosystem';
import type { Actor } from './auth';

export interface StoreSeoSettingsRow {
  store_id: string;
  seo_title_ar: string;
  seo_description_ar: string;
  seo_title_en: string;
  seo_description_en: string;
  og_image_url: string;
  allow_indexing: number;
  gsc_verification_token: string;
  updated_at?: string;
}

export interface StoreMetaPayload {
  lang: 'ar' | 'en';
  title: string;
  description: string;
  canonical: string;
  robots: 'index, follow' | 'noindex, nofollow';
  hreflang: {
    ar: string;
    en: string;
    'x-default': string;
  };
  og: {
    title: string;
    description: string;
    type: 'website' | 'product';
    url: string;
    image: string;
    site_name: string;
  };
  gsc_verification_token: string;
  json_ld: Record<string, unknown>;
}

const ensuredDbs = new WeakSet<object>();

export async function ensureMerchantSeoSchema(db: EcoDB): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_seo_settings (
        store_id TEXT PRIMARY KEY,
        seo_title_ar TEXT NOT NULL DEFAULT '',
        seo_description_ar TEXT NOT NULL DEFAULT '',
        seo_title_en TEXT NOT NULL DEFAULT '',
        seo_description_en TEXT NOT NULL DEFAULT '',
        og_image_url TEXT NOT NULL DEFAULT '',
        allow_indexing INTEGER NOT NULL DEFAULT 1,
        gsc_verification_token TEXT NOT NULL DEFAULT '',
        updated_by TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_product_seo (
        product_id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        slug TEXT NOT NULL DEFAULT '',
        seo_title TEXT NOT NULL DEFAULT '',
        seo_description TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_seo_redirects (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        from_slug TEXT NOT NULL,
        to_slug TEXT NOT NULL,
        status_code INTEGER NOT NULL DEFAULT 301,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(store_id, from_slug)
      )
    `)
    .run();

  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

/**
 * Strips all HTML tags, script/style payloads, attribute-breaking quotes, and control chars.
 */
export function sanitizeSeoPlainText(input: unknown, maxLength = 165): string {
  if (typeof input !== 'string') return '';
  let text = input
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/?[a-zA-Z!][^>]*>/g, ' ')
    .replace(/javascript\s*:/gi, '')
    .replace(/on[a-z]+\s*=/gi, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length > maxLength) text = text.slice(0, maxLength).trim();
  return text;
}

export function sanitizeSeoSlug(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function sanitizeHttpsUrl(input: unknown): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    return parsed.toString().slice(0, 500);
  } catch {
    return '';
  }
}

export function sanitizeGscToken(input: unknown): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (!trimmed) return '';
  return /^[A-Za-z0-9_-]{8,128}$/.test(trimmed) ? trimmed : '';
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function normalizeCurrencyCode(raw: unknown): string {
  const s = String(raw || '').trim().toUpperCase();
  if (s === 'SAR' || s.includes('ريال')) return 'SAR';
  if (s === 'AED' || s.includes('درهم')) return 'AED';
  if (s === 'JOD' || s.includes('دينار')) return 'JOD';
  if (s === 'USD' || s === '$') return 'USD';
  return 'EGP';
}

export function resolveStoreCanonicalBase(
  storeId: string,
  customDomain: string | null | undefined,
  shortSlug: string | null | undefined
): string {
  if (customDomain && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(customDomain.trim())) {
    return `https://${customDomain.trim().toLowerCase()}`;
  }
  const slug = (shortSlug || storeId).trim();
  return `https://daidarsoluations.com/s/${encodeURIComponent(slug)}`;
}

export function buildStoreMetaPayload(args: {
  store: { id: string; name: string; activity_type?: string; bio?: string; currency?: string };
  seo: Partial<StoreSeoSettingsRow> | null;
  baseUrl: string;
  lang: 'ar' | 'en';
  product?: { id: string; name: string; description?: string; price: number; is_available?: number; updated_at?: string } | null;
  productSeo?: { slug?: string; seo_title?: string; seo_description?: string } | null;
}): StoreMetaPayload {
  const { store, seo, baseUrl, lang, product, productSeo } = args;
  const allowIndex = seo?.allow_indexing === undefined ? true : Number(seo.allow_indexing) === 1;
  const robots: 'index, follow' | 'noindex, nofollow' = allowIndex ? 'index, follow' : 'noindex, nofollow';

  const defaultStoreTitle =
    lang === 'ar'
      ? `${store.name}${store.activity_type ? ` | ${store.activity_type}` : ''}`
      : `${store.name}${store.activity_type ? ` | ${store.activity_type}` : ' Online Store'}`;

  const defaultStoreDesc =
    lang === 'ar'
      ? sanitizeSeoPlainText(store.bio || `تسوّق منتجات ${store.name} مباشرة واطلب بسهولة.`, 165)
      : sanitizeSeoPlainText(store.bio || `Shop products from ${store.name} online and order effortlessly.`, 165);

  const storeTitle =
    lang === 'ar'
      ? sanitizeSeoPlainText(seo?.seo_title_ar, 70) || sanitizeSeoPlainText(defaultStoreTitle, 70)
      : sanitizeSeoPlainText(seo?.seo_title_en, 70) || sanitizeSeoPlainText(defaultStoreTitle, 70);

  const storeDesc =
    lang === 'ar'
      ? sanitizeSeoPlainText(seo?.seo_description_ar, 165) || defaultStoreDesc
      : sanitizeSeoPlainText(seo?.seo_description_en, 165) || defaultStoreDesc;

  const ogImage = sanitizeHttpsUrl(seo?.og_image_url);
  const gscToken = sanitizeGscToken(seo?.gsc_verification_token);

  if (product) {
    const prodSlug = sanitizeSeoSlug(productSeo?.slug) || encodeURIComponent(product.id);
    const canonical = `${baseUrl}/p/${prodSlug}`;
    const prodTitle =
      sanitizeSeoPlainText(productSeo?.seo_title, 70) ||
      sanitizeSeoPlainText(`${product.name} | ${store.name}`, 70);
    const prodDesc =
      sanitizeSeoPlainText(productSeo?.seo_description, 165) ||
      sanitizeSeoPlainText(product.description || storeDesc, 165);

    const jsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: sanitizeSeoPlainText(product.name, 120),
      description: prodDesc,
      url: canonical,
      brand: {
        '@type': 'Brand',
        name: sanitizeSeoPlainText(store.name, 80),
      },
      offers: {
        '@type': 'Offer',
        price: Number(product.price) || 0,
        priceCurrency: normalizeCurrencyCode(store.currency),
        availability:
          product.is_available === 0
            ? 'https://schema.org/OutOfStock'
            : 'https://schema.org/InStock',
        url: canonical,
      },
    };
    if (ogImage) jsonLd.image = ogImage;

    return {
      lang,
      title: prodTitle,
      description: prodDesc,
      canonical,
      robots,
      hreflang: {
        ar: `${canonical}?lang=ar`,
        en: `${canonical}?lang=en`,
        'x-default': canonical,
      },
      og: {
        title: prodTitle,
        description: prodDesc,
        type: 'product',
        url: canonical,
        image: ogImage,
        site_name: sanitizeSeoPlainText(store.name, 80),
      },
      gsc_verification_token: gscToken,
      json_ld: jsonLd,
    };
  }

  const canonical = baseUrl;
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: sanitizeSeoPlainText(store.name, 80),
    description: storeDesc,
    url: canonical,
  };
  if (ogImage) jsonLd.image = ogImage;

  return {
    lang,
    title: storeTitle,
    description: storeDesc,
    canonical,
    robots,
    hreflang: {
      ar: `${canonical}?lang=ar`,
      en: `${canonical}?lang=en`,
      'x-default': canonical,
    },
    og: {
      title: storeTitle,
      description: storeDesc,
      type: 'website',
      url: canonical,
      image: ogImage,
      site_name: sanitizeSeoPlainText(store.name, 80),
    },
    gsc_verification_token: gscToken,
    json_ld: jsonLd,
  };
}

/**
 * Generates safe store robots.txt. Strictly disallows cart, checkout, account,
 * and admin views so private/transactional routes are never indexed.
 */
export function buildStoreRobotsTxt(baseUrl: string, allowIndexing: boolean): string {
  if (!allowIndexing) {
    return ['User-agent: *', 'Disallow: /'].join('\n');
  }
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /cart',
    'Disallow: /checkout',
    'Disallow: /account',
    'Disallow: /api/',
    'Disallow: /*?view=store_owner',
    'Disallow: /*?view=admin',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
  ].join('\n');
}

/**
 * Generates valid XML sitemap strictly scoped to one store's public homepage
 * and available products. Never leaks other stores or private routes.
 */
export function buildStoreSitemapXml(
  baseUrl: string,
  storeUpdatedAt: string | null | undefined,
  products: Array<{ id: string; slug?: string; updated_at?: string }>
): string {
  const toIsoDate = (val?: string | null) => {
    if (!val) return new Date().toISOString().slice(0, 10);
    return String(val).slice(0, 10);
  };

  const urls: string[] = [];
  const homeLoc = escapeXml(baseUrl);
  urls.push(
    [
      '  <url>',
      `    <loc>${homeLoc}</loc>`,
      `    <lastmod>${escapeXml(toIsoDate(storeUpdatedAt))}</lastmod>`,
      `    <xhtml:link rel="alternate" hreflang="ar" href="${escapeXml(`${baseUrl}?lang=ar`)}" />`,
      `    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(`${baseUrl}?lang=en`)}" />`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${homeLoc}" />`,
      '  </url>',
    ].join('\n')
  );

  for (const prod of products) {
    const slug = sanitizeSeoSlug(prod.slug) || encodeURIComponent(prod.id);
    const prodUrl = `${baseUrl}/p/${slug}`;
    const loc = escapeXml(prodUrl);
    urls.push(
      [
        '  <url>',
        `    <loc>${loc}</loc>`,
        `    <lastmod>${escapeXml(toIsoDate(prod.updated_at))}</lastmod>`,
        `    <xhtml:link rel="alternate" hreflang="ar" href="${escapeXml(`${prodUrl}?lang=ar`)}" />`,
        `    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(`${prodUrl}?lang=en`)}" />`,
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${loc}" />`,
        '  </url>',
      ].join('\n')
    );
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
  ].join('\n');
}

function canManageStore(actor: Actor | null | undefined, storeId: string): boolean {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  return actor.role === 'merchant' && actor.store_id === storeId;
}

function generateId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${rand}`;
}

async function resolveStoreContext(db: EcoDB, storeId: string) {
  const store = (await db
    .prepare('SELECT id, name, activity_type, bio, currency, updated_at FROM stores WHERE id = ?')
    .bind(storeId)
    .first()) as any;
  if (!store) return null;

  const shortRow = (await db
    .prepare('SELECT slug FROM store_short_links WHERE store_id = ? LIMIT 1')
    .bind(storeId)
    .first()
    .catch(() => null)) as { slug?: string } | null;

  const domainRow = (await db
    .prepare("SELECT domain FROM store_domain_links WHERE store_id = ? AND status = 'active' LIMIT 1")
    .bind(storeId)
    .first()
    .catch(() => null)) as { domain?: string } | null;

  const baseUrl = resolveStoreCanonicalBase(storeId, domainRow?.domain, shortRow?.slug);
  return { store, baseUrl };
}

export async function merchantSeoRoutes(
  request: Request,
  db: EcoDB,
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

  // 1. GET / PUT stores/:storeId/seo
  const storeSeoMatch = path.match(/^stores\/([^/]+)\/seo$/);
  if (storeSeoMatch) {
    const storeId = decodeURIComponent(storeSeoMatch[1]);
    await ensureMerchantSeoSchema(db);
    const ctx = await resolveStoreContext(db, storeId);
    if (!ctx) return json({ success: false, error: 'المتجر غير موجود' }, 404);

    if (method === 'GET') {
      const seoRow = (await db
        .prepare('SELECT * FROM store_seo_settings WHERE store_id = ?')
        .bind(storeId)
        .first()) as StoreSeoSettingsRow | null;

      const redirectsRow = (await db
        .prepare('SELECT COUNT(*) as cnt FROM store_seo_redirects WHERE store_id = ?')
        .bind(storeId)
        .first()) as { cnt?: number } | null;

      const seo: StoreSeoSettingsRow = {
        store_id: storeId,
        seo_title_ar: seoRow?.seo_title_ar || '',
        seo_description_ar: seoRow?.seo_description_ar || '',
        seo_title_en: seoRow?.seo_title_en || '',
        seo_description_en: seoRow?.seo_description_en || '',
        og_image_url: seoRow?.og_image_url || '',
        allow_indexing: seoRow?.allow_indexing === undefined ? 1 : Number(seoRow.allow_indexing),
        gsc_verification_token: seoRow?.gsc_verification_token || '',
        updated_at: seoRow?.updated_at,
      };

      const meta_ar = buildStoreMetaPayload({ store: ctx.store, seo, baseUrl: ctx.baseUrl, lang: 'ar' });
      const meta_en = buildStoreMetaPayload({ store: ctx.store, seo, baseUrl: ctx.baseUrl, lang: 'en' });

      return json({
        success: true,
        base_url: ctx.baseUrl,
        seo,
        meta_ar,
        meta_en,
        redirects_count: Number(redirectsRow?.cnt || 0),
      });
    }

    if (method === 'PUT') {
      if (!canManageStore(actor, storeId)) {
        return json({ success: false, error: 'غير مصرح لك بتعديل إعدادات SEO لهذا المتجر' }, 403);
      }
      const body = (await request.json().catch(() => null)) as any;
      if (!body || typeof body !== 'object') {
        return json({ success: false, error: 'بيانات SEO غير صالحة' }, 400);
      }

      const rawOg = typeof body.og_image_url === 'string' ? body.og_image_url.trim() : '';
      const ogImageUrl = sanitizeHttpsUrl(rawOg);
      if (rawOg && !ogImageUrl) {
        return json({ success: false, error: 'رابط صورة المشاركة (OG Image) يجب أن يبدأ بـ https://' }, 400);
      }

      const rawGsc = typeof body.gsc_verification_token === 'string' ? body.gsc_verification_token.trim() : '';
      const gscToken = sanitizeGscToken(rawGsc);
      if (rawGsc && !gscToken) {
        return json({ success: false, error: 'رمز تحقق Google Search Console غير صالح' }, 400);
      }

      const seoTitleAr = sanitizeSeoPlainText(body.seo_title_ar ?? '', 70);
      const seoDescAr = sanitizeSeoPlainText(body.seo_description_ar ?? '', 165);
      const seoTitleEn = sanitizeSeoPlainText(body.seo_title_en ?? '', 70);
      const seoDescEn = sanitizeSeoPlainText(body.seo_description_en ?? '', 165);
      const allowIndexing = body.allow_indexing === false || body.allow_indexing === 0 ? 0 : 1;

      await db
        .prepare(
          `INSERT INTO store_seo_settings (
            store_id, seo_title_ar, seo_description_ar, seo_title_en, seo_description_en,
            og_image_url, allow_indexing, gsc_verification_token, updated_by, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(store_id) DO UPDATE SET
            seo_title_ar = excluded.seo_title_ar,
            seo_description_ar = excluded.seo_description_ar,
            seo_title_en = excluded.seo_title_en,
            seo_description_en = excluded.seo_description_en,
            og_image_url = excluded.og_image_url,
            allow_indexing = excluded.allow_indexing,
            gsc_verification_token = excluded.gsc_verification_token,
            updated_by = excluded.updated_by,
            updated_at = datetime('now')`
        )
        .bind(
          storeId,
          seoTitleAr,
          seoDescAr,
          seoTitleEn,
          seoDescEn,
          ogImageUrl,
          allowIndexing,
          gscToken,
          actor!.id
        )
        .run();

      const updated: StoreSeoSettingsRow = {
        store_id: storeId,
        seo_title_ar: seoTitleAr,
        seo_description_ar: seoDescAr,
        seo_title_en: seoTitleEn,
        seo_description_en: seoDescEn,
        og_image_url: ogImageUrl,
        allow_indexing: allowIndexing,
        gsc_verification_token: gscToken,
      };

      return json({
        success: true,
        base_url: ctx.baseUrl,
        seo: updated,
        meta_ar: buildStoreMetaPayload({ store: ctx.store, seo: updated, baseUrl: ctx.baseUrl, lang: 'ar' }),
        meta_en: buildStoreMetaPayload({ store: ctx.store, seo: updated, baseUrl: ctx.baseUrl, lang: 'en' }),
      });
    }
  }

  // 2. PUT stores/:storeId/products/:productId/seo (with automatic loop-free 301 redirect on slug change)
  const productSeoMatch = path.match(/^stores\/([^/]+)\/products\/([^/]+)\/seo$/);
  if (productSeoMatch && method === 'PUT') {
    const storeId = decodeURIComponent(productSeoMatch[1]);
    const productId = decodeURIComponent(productSeoMatch[2]);
    if (!canManageStore(actor, storeId)) {
      return json({ success: false, error: 'غير مصرح لك بتعديل SEO لمنتجات هذا المتجر' }, 403);
    }

    await ensureMerchantSeoSchema(db);
    const ctx = await resolveStoreContext(db, storeId);
    if (!ctx) return json({ success: false, error: 'المتجر غير موجود' }, 404);

    const product = (await db
      .prepare('SELECT id, name, description, price, is_available, updated_at FROM products WHERE id = ? AND store_id = ?')
      .bind(productId, storeId)
      .first()) as any;
    if (!product) return json({ success: false, error: 'المنتج غير موجود في هذا المتجر' }, 404);

    const body = (await request.json().catch(() => null)) as any;
    if (!body || typeof body !== 'object') {
      return json({ success: false, error: 'بيانات SEO للمنتج غير صالحة' }, 400);
    }

    const newSlug = sanitizeSeoSlug(body.slug ?? '');
    if (body.slug && !newSlug) {
      return json({ success: false, error: 'صيغة رابط المنتج (slug) غير صالحة؛ استخدم أحرفًا إنجليزية وأرقامًا وشرطة فقط' }, 400);
    }

    if (newSlug) {
      const collision = (await db
        .prepare('SELECT product_id FROM store_product_seo WHERE store_id = ? AND slug = ? AND product_id != ?')
        .bind(storeId, newSlug, productId)
        .first()) as any;
      if (collision) {
        return json({ success: false, error: 'هذا الرابط (slug) مستخدم لمنتج آخر في نفس المتجر' }, 409);
      }
    }

    const existing = (await db
      .prepare('SELECT slug FROM store_product_seo WHERE product_id = ? AND store_id = ?')
      .bind(productId, storeId)
      .first()) as { slug?: string } | null;

    const seoTitle = sanitizeSeoPlainText(body.seo_title ?? '', 70);
    const seoDesc = sanitizeSeoPlainText(body.seo_description ?? '', 165);

    await db
      .prepare(
        `INSERT INTO store_product_seo (product_id, store_id, slug, seo_title, seo_description, updated_at)
         VALUES (?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(product_id) DO UPDATE SET
           slug = excluded.slug,
           seo_title = excluded.seo_title,
           seo_description = excluded.seo_description,
           updated_at = datetime('now')`
      )
      .bind(productId, storeId, newSlug, seoTitle, seoDesc)
      .run();

    let redirectCreated = false;
    const oldSlug = existing?.slug || '';
    if (oldSlug && newSlug && oldSlug !== newSlug) {
      // Prevent loops: remove any reverse redirect newSlug -> *
      await db
        .prepare('DELETE FROM store_seo_redirects WHERE store_id = ? AND from_slug = ?')
        .bind(storeId, newSlug)
        .run();

      // Flatten existing redirect chains: any * -> oldSlug now points directly to newSlug
      await db
        .prepare('UPDATE store_seo_redirects SET to_slug = ? WHERE store_id = ? AND to_slug = ? AND from_slug != ?')
        .bind(newSlug, storeId, oldSlug, newSlug)
        .run();

      // Record 301 oldSlug -> newSlug
      await db
        .prepare(
          `INSERT INTO store_seo_redirects (id, store_id, from_slug, to_slug, status_code)
           VALUES (?, ?, ?, ?, 301)
           ON CONFLICT(store_id, from_slug) DO UPDATE SET to_slug = excluded.to_slug`
        )
        .bind(generateId('red'), storeId, oldSlug, newSlug)
        .run();
      redirectCreated = true;
    }

    const storeSeo = (await db
      .prepare('SELECT * FROM store_seo_settings WHERE store_id = ?')
      .bind(storeId)
      .first()) as StoreSeoSettingsRow | null;

    const productMeta = buildStoreMetaPayload({
      store: ctx.store,
      seo: storeSeo,
      baseUrl: ctx.baseUrl,
      lang: 'ar',
      product,
      productSeo: { slug: newSlug, seo_title: seoTitle, seo_description: seoDesc },
    });

    return json({
      success: true,
      product_seo: { product_id: productId, slug: newSlug, seo_title: seoTitle, seo_description: seoDesc },
      redirect_created: redirectCreated,
      meta: productMeta,
    });
  }

  // 3. GET stores/:storeId/seo/resolve-redirect?slug=...
  const resolveRedirectMatch = path.match(/^stores\/([^/]+)\/seo\/resolve-redirect$/);
  if (resolveRedirectMatch && method === 'GET') {
    const storeId = decodeURIComponent(resolveRedirectMatch[1]);
    const url = new URL(request.url);
    const slug = sanitizeSeoSlug(url.searchParams.get('slug') || '');
    if (!slug) return json({ success: true, redirected: false });

    await ensureMerchantSeoSchema(db);
    const row = (await db
      .prepare('SELECT to_slug, status_code FROM store_seo_redirects WHERE store_id = ? AND from_slug = ?')
      .bind(storeId, slug)
      .first()) as { to_slug?: string; status_code?: number } | null;

    if (!row || !row.to_slug || row.to_slug === slug) {
      return json({ success: true, redirected: false });
    }
    return json({
      success: true,
      redirected: true,
      status_code: Number(row.status_code || 301),
      to_slug: row.to_slug,
    });
  }

  // 4. GET stores/:storeId/seo/robots.txt
  const robotsMatch = path.match(/^stores\/([^/]+)\/seo\/robots\.txt$/);
  if (robotsMatch && method === 'GET') {
    const storeId = decodeURIComponent(robotsMatch[1]);
    await ensureMerchantSeoSchema(db);
    const ctx = await resolveStoreContext(db, storeId);
    if (!ctx) return new Response('Not found', { status: 404 });

    const seoRow = (await db
      .prepare('SELECT allow_indexing FROM store_seo_settings WHERE store_id = ?')
      .bind(storeId)
      .first()) as { allow_indexing?: number } | null;
    const allowIndex = seoRow?.allow_indexing === undefined ? true : Number(seoRow.allow_indexing) === 1;
    const txt = buildStoreRobotsTxt(ctx.baseUrl, allowIndex);
    return new Response(txt, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  // 5. GET stores/:storeId/seo/sitemap.xml
  const sitemapMatch = path.match(/^stores\/([^/]+)\/seo\/sitemap\.xml$/);
  if (sitemapMatch && method === 'GET') {
    const storeId = decodeURIComponent(sitemapMatch[1]);
    await ensureMerchantSeoSchema(db);
    const ctx = await resolveStoreContext(db, storeId);
    if (!ctx) return new Response('Not found', { status: 404 });

    const seoRow = (await db
      .prepare('SELECT allow_indexing FROM store_seo_settings WHERE store_id = ?')
      .bind(storeId)
      .first()) as { allow_indexing?: number } | null;
    const allowIndex = seoRow?.allow_indexing === undefined ? true : Number(seoRow.allow_indexing) === 1;

    if (!allowIndex) {
      const emptyXml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>';
      return new Response(emptyXml, {
        status: 200,
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }

    const productsRes = (await db
      .prepare(
        `SELECT p.id, p.updated_at, COALESCE(s.slug, '') as slug
         FROM products p
         LEFT JOIN store_product_seo s ON s.product_id = p.id AND s.store_id = p.store_id
         WHERE p.store_id = ? AND p.is_available = 1
         ORDER BY p.updated_at DESC
         LIMIT 500`
      )
      .bind(storeId)
      .all()) as { results?: Array<{ id: string; slug?: string; updated_at?: string }> };

    const xml = buildStoreSitemapXml(ctx.baseUrl, ctx.store.updated_at, productsRes.results || []);
    return new Response(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  return null;
}
