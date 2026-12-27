import {ownedImage,socialImage} from './social-images'
// Task 285 (+ internal calendar foundation from 287):
// D Social Backend Engine — Unified Post Composer, Per-Channel Preview,
// Drafts, Timezone-Safe Content Calendar & Store Product Import/Drift Guard.
// Strictly tenant-isolated by owner_id. NEVER fakes external publish success.

import { json, type Env } from './store';
import {
  SOCIAL_CHANNELS,
  SOCIAL_CHANNEL_SPECS,
  checkImportedProductDrift,
  evaluateSocialChannel,
  validatePublishLinkUrl,
  type ChannelEvaluation,
  type ProductDriftResult,
  type SocialChannelId,
  type SocialPostStatus,
} from '../../shared/social-channels';

type SocialDb = NonNullable<Env['DB']>;

export interface SocialActor {
  id: string;
  displayName: string;
  isAdmin: boolean;
}

export interface LiveStoreProduct {
  id: string;
  store_id: string;
  store_name: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  image_url: string;
  link_url: string;
  active: number;
}

export interface SocialHandlerOptions {
  /** Optional product resolver for live drift checks & unit testing */
  resolveStoreProducts?: (ownerId: string, env: Env) => Promise<LiveStoreProduct[]>;
  nowMs?: () => number;
}

const VALID_CHANNELS = new Set<string>(SOCIAL_CHANNELS);
const ensuredDbs = new WeakSet<object>();

export function sanitizeSocialText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, maxLen);
}

export async function ensureSocialSchema(db: SocialDb): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS social_posts (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        workspace_type TEXT NOT NULL DEFAULT 'standalone' CHECK (workspace_type IN ('standalone', 'store')),
        store_id TEXT,
        source_product_id TEXT,
        source_product_name TEXT,
        source_product_price REAL,
        source_product_currency TEXT DEFAULT 'EGP',
        base_caption TEXT NOT NULL DEFAULT '',
        link_url TEXT NOT NULL DEFAULT '',
        media_url TEXT NOT NULL DEFAULT '',
        media_mime TEXT NOT NULL DEFAULT '',
        media_width INTEGER,
        media_height INTEGER,
        status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled_pending_integration', 'cancelled')),
        review_confirmed INTEGER NOT NULL DEFAULT 0,
        scheduled_at_utc TEXT,
        scheduled_timezone TEXT NOT NULL DEFAULT 'Africa/Cairo',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS social_post_targets (
        id TEXT PRIMARY KEY,
        post_id TEXT NOT NULL,
        owner_id TEXT NOT NULL,
        channel TEXT NOT NULL CHECK (channel IN ('facebook_page', 'instagram_business', 'tiktok_business')),
        custom_caption TEXT,
        eligible INTEGER NOT NULL DEFAULT 1,
        ineligible_reason TEXT NOT NULL DEFAULT '',
        delivery_status TEXT NOT NULL DEFAULT 'draft' CHECK (delivery_status IN ('draft', 'pending_integration', 'cancelled')),
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        UNIQUE(post_id, channel),
        FOREIGN KEY (post_id) REFERENCES social_posts(id) ON DELETE CASCADE
      )
    `)
    .run();

  await db.prepare(`CREATE TABLE IF NOT EXISTS social_images(
    owner_id TEXT NOT NULL,url TEXT NOT NULL,width INTEGER NOT NULL,height INTEGER NOT NULL,
    content BLOB NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(owner_id,url))`).run()
  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

async function defaultResolveStoreProducts(ownerId: string, env: Env): Promise<LiveStoreProduct[]> {
  if (!env.ECOSYSTEM_STORE_DB || !env.ECOSYSTEM_DB) return [];
  try {
    // Strictly resolve stores belonging to this owner via ecosystem entitlements or store user links
    const storeIds = new Set<string>();
    const entRes = await env.ECOSYSTEM_DB.prepare(
      `SELECT DISTINCT resource_id FROM ec_entitlements WHERE user_id = ? AND system = 'store' AND resource_id IS NOT NULL`
    )
      .bind(ownerId)
      .all<{ resource_id: string }>();
    for (const r of entRes.results || []) {
      if (r.resource_id) storeIds.add(String(r.resource_id));
    }

    const linkRow = await env.ECOSYSTEM_DB.prepare(
      `SELECT local_id FROM ec_links WHERE user_id = ? AND system = 'store' LIMIT 1`
    )
      .bind(ownerId)
      .first<{ local_id: string }>();
    if (linkRow?.local_id) {
      const uRow = await env.ECOSYSTEM_STORE_DB.prepare(
        `SELECT store_id FROM users WHERE id = ? AND store_id IS NOT NULL`
      )
        .bind(linkRow.local_id)
        .first<{ store_id: string }>();
      if (uRow?.store_id) storeIds.add(String(uRow.store_id));
    }

    if (storeIds.size === 0) return [];
    const storeOrigin = (env.ECOSYSTEM_STORE_ORIGIN || 'https://daidarsoluations.com').replace(/\/$/, '');
    const out: LiveStoreProduct[] = [];

    for (const sid of Array.from(storeIds).slice(0, 5)) {
      const storeRow = await env.ECOSYSTEM_STORE_DB.prepare(
        `SELECT id, name, currency, is_active FROM stores WHERE id = ?`
      )
        .bind(sid)
        .first<{ id: string; name: string; currency: string; is_active: number }>();
      if (!storeRow) continue;

      const prodRes = await env.ECOSYSTEM_STORE_DB.prepare(
        `SELECT id, store_id, name, description, price, image_data, is_available
         FROM products
         WHERE store_id = ?
         ORDER BY updated_at DESC
         LIMIT 50`
      )
        .bind(sid)
        .all<{
          id: string;
          store_id: string;
          name: string;
          description: string;
          price: number;
          image_data: string;
          is_available: number;
        }>();

      for (const p of prodRes.results || []) {
        const rawImg = String(p.image_data || '').trim();
        const safeImg =
          rawImg.startsWith('https://') || (rawImg.startsWith('/') && !rawImg.startsWith('//'))
            ? rawImg
            : '';
        out.push({
          id: String(p.id),
          store_id: String(p.store_id),
          store_name: String(storeRow.name || ''),
          name: String(p.name || ''),
          description: String(p.description || ''),
          price: Number(p.price || 0),
          currency: String(storeRow.currency || 'ج.م'),
          image_url: safeImg,
          link_url: `${storeOrigin}/ar/hub/stores/?store=${encodeURIComponent(storeRow.id)}&product=${encodeURIComponent(p.id)}`,
          active: Number(storeRow.is_active) === 1 && Number(p.is_available) === 1 ? 1 : 0,
        });
      }
    }
    return out;
  } catch {
    return [];
  }
}

interface StoredPostRow {
  id: string;
  owner_id: string;
  workspace_type: 'standalone' | 'store';
  store_id: string | null;
  source_product_id: string | null;
  source_product_name: string | null;
  source_product_price: number | null;
  source_product_currency: string | null;
  base_caption: string;
  link_url: string;
  media_url: string;
  media_mime: string;
  media_width: number | null;
  media_height: number | null;
  status: SocialPostStatus;
  review_confirmed: number;
  scheduled_at_utc: string | null;
  scheduled_timezone: string;
  created_at: number;
  updated_at: number;
}

interface StoredTargetRow {
  id: string;
  post_id: string;
  owner_id: string;
  channel: SocialChannelId;
  custom_caption: string | null;
  eligible: number;
  ineligible_reason: string;
  delivery_status: 'draft' | 'pending_integration' | 'cancelled';
  created_at: number;
  updated_at: number;
}

function evaluateAllChannels(input: {
  selectedChannels: SocialChannelId[];
  overrides: Record<string, string | null | undefined>;
  baseCaption: string;
  linkUrl: string;
  mediaUrl: string;
  mediaMime: string;
  mediaWidth: number | null;
  mediaHeight: number | null;
}): ChannelEvaluation[] {
  const selectedSet = new Set(input.selectedChannels);
  return SOCIAL_CHANNELS.map((ch) =>
    evaluateSocialChannel({
      channel: ch,
      selected: selectedSet.has(ch),
      baseCaption: input.baseCaption,
      customCaption: input.overrides[ch] ?? null,
      linkUrl: input.linkUrl,
      mediaUrl: input.mediaUrl,
      mediaMime: input.mediaMime,
      mediaWidth: input.mediaWidth,
      mediaHeight: input.mediaHeight,
    })
  );
}

function normalizeIsoUtc(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const parsed = Date.parse(raw.trim());
  if (!Number.isFinite(parsed)) return null;
  return new Date(parsed).toISOString();
}

function normalizeTimezone(raw: unknown): string {
  const tz = typeof raw === 'string' && raw.trim() ? raw.trim().slice(0, 64) : 'Africa/Cairo';
  try {
    Intl.DateTimeFormat('en-US', { timeZone: tz });
    return tz;
  } catch {
    return 'Africa/Cairo';
  }
}

async function hydratePost(
  db: SocialDb,
  row: StoredPostRow,
  liveProductsMap: Map<string, LiveStoreProduct>
) {
  const targetRes = await db
    .prepare(`SELECT * FROM social_post_targets WHERE post_id = ? AND owner_id = ? ORDER BY channel ASC`)
    .bind(row.id, row.owner_id)
    .all<StoredTargetRow>();
  const targets = targetRes.results || [];

  const overrides: Record<string, string | null> = {};
  const selectedChannels: SocialChannelId[] = [];
  for (const t of targets) {
    selectedChannels.push(t.channel);
    overrides[t.channel] = t.custom_caption;
  }

  const evaluations = evaluateAllChannels({
    selectedChannels,
    overrides,
    baseCaption: row.base_caption,
    linkUrl: row.link_url,
    mediaUrl: row.media_url,
    mediaMime: row.media_mime,
    mediaWidth: row.media_width,
    mediaHeight: row.media_height,
  });

  const liveProduct = row.source_product_id ? liveProductsMap.get(row.source_product_id) ?? null : null;
  const productDrift: ProductDriftResult = checkImportedProductDrift({
    sourceProductId: row.source_product_id,
    snapshotPrice: row.source_product_price,
    snapshotCurrency: row.source_product_currency,
    liveProduct,
  });

  return {
    ...row,
    review_confirmed: Boolean(row.review_confirmed),
    targets: targets.map((t) => ({
      ...t,
      eligible: Boolean(t.eligible),
    })),
    evaluations,
    product_drift: productDrift,
    external_publish_note_ar:
      row.status === 'scheduled_pending_integration'
        ? 'تمت جدولة المنشور داخل تقويم دعيدر هب بانتظار اعتماد ربط API الرسمي للمنصة (284/286) — لم يُنشر خارجيًا بعد.'
        : 'مسودة محفوظة داخليًا ولم تُنشر على أي منصة خارجية.',
    external_publish_note_en:
      row.status === 'scheduled_pending_integration'
        ? 'Scheduled in Daidar Hub calendar awaiting official platform API approval (284/286) — NOT published externally yet.'
        : 'Saved internally as a draft — NOT published to any external platform.',
  };
}

export async function handleSocialRequest(
  request: Request,
  env: Env,
  actor: SocialActor | null,
  options: SocialHandlerOptions = {}
): Promise<Response> {
  const db = env.DB;
  if (!db) {
    return json({ error: 'قاعدة البيانات غير متاحة حاليًا.' }, 503);
  }
  await ensureSocialSchema(db);

  const url = new URL(request.url);
  const subPath = url.pathname.replace(/^\/api\/social\/?/, '').replace(/\/+$/, '');
  const method = request.method.toUpperCase();
  const now = options.nowMs ? options.nowMs() : Date.now();
  const resolveProducts = options.resolveStoreProducts || defaultResolveStoreProducts;

  // 1. Public Channel Capabilities Spec (Zero Private Data): GET /api/social/channels
  if (subPath === 'channels' && method === 'GET') {
    return json({
      success: true,
      channels: SOCIAL_CHANNELS.map((id) => SOCIAL_CHANNEL_SPECS[id]),
      integration_status: 'pending_oauth_review',
    });
  }

  // ALL remaining endpoints require authenticated Hub/Ecosystem session (CLOSED 401 for guests!)
  if (!actor) {
    return json({ error: 'يرجى تسجيل الدخول للوصول إلى مساحة النشر المتزامن D Social.' }, 401);
  }

  if(subPath==='images'||subPath.startsWith('images/'))return socialImage(request,db,actor.id)

  // 2. Importable Store Products for this authenticated user: GET /api/social/products
  if (subPath === 'products' && method === 'GET') {
    const products = await resolveProducts(actor.id, env);
    return json({
      success: true,
      has_store: products.length > 0,
      products,
    });
  }

  // 3. List User's Drafts & Calendar Posts: GET /api/social/posts
  if ((subPath === '' || subPath === 'posts') && method === 'GET') {
    const statusFilter = url.searchParams.get('status') || '';
    const channelFilter = url.searchParams.get('channel') || '';
    const monthFilter = url.searchParams.get('month') || ''; // YYYY-MM

    const conditions: string[] = ['owner_id = ?'];
    const binds: unknown[] = [actor.id];

    if (
      statusFilter === 'draft' ||
      statusFilter === 'scheduled_pending_integration' ||
      statusFilter === 'cancelled'
    ) {
      conditions.push('status = ?');
      binds.push(statusFilter);
    }
    if (/^\d{4}-\d{2}$/.test(monthFilter)) {
      conditions.push(`scheduled_at_utc LIKE ?`);
      binds.push(`${monthFilter}%`);
    }

    const rowsRes = await db
      .prepare(
        `SELECT * FROM social_posts WHERE ${conditions.join(' AND ')} ORDER BY updated_at DESC LIMIT 100`
      )
      .bind(...binds)
      .all<StoredPostRow>();

    const liveProducts = await resolveProducts(actor.id, env);
    const liveMap = new Map(liveProducts.map((p) => [p.id, p]));

    const hydrated = [];
    for (const row of rowsRes.results || []) {
      const item = await hydratePost(db, row, liveMap);
      if (channelFilter && VALID_CHANNELS.has(channelFilter)) {
        const hasTarget = item.targets.some((t) => t.channel === channelFilter);
        if (!hasTarget) continue;
      }
      hydrated.push(item);
    }

    return json({
      success: true,
      posts: hydrated,
      summary: {
        total: hydrated.length,
        drafts: hydrated.filter((p) => p.status === 'draft').length,
        scheduled: hydrated.filter((p) => p.status === 'scheduled_pending_integration').length,
        cancelled: hydrated.filter((p) => p.status === 'cancelled').length,
      },
    });
  }

  // 4. Create Draft or Scheduled Post: POST /api/social/posts
  if ((subPath === '' || subPath === 'posts') && method === 'POST') {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ error: 'صيغة البيانات غير صحيحة.' }, 400);
    }

    const workspaceType = body.workspace_type === 'store' ? 'store' : 'standalone';
    const storeId = typeof body.store_id === 'string' && body.store_id.trim() ? body.store_id.trim().slice(0, 80) : null;
    const sourceProductId =
      typeof body.source_product_id === 'string' && body.source_product_id.trim()
        ? body.source_product_id.trim().slice(0, 80)
        : null;
    const sourceProductName = sourceProductId ? sanitizeSocialText(body.source_product_name, 160) : null;
    const sourceProductPrice =
      sourceProductId && body.source_product_price != null && Number.isFinite(Number(body.source_product_price))
        ? Number(body.source_product_price)
        : null;
    const sourceProductCurrency =
      sourceProductId && typeof body.source_product_currency === 'string' && body.source_product_currency.trim()
        ? body.source_product_currency.trim().slice(0, 12)
        : 'EGP';

    const baseCaption = sanitizeSocialText(body.base_caption, 65000);
    const linkCheck = validatePublishLinkUrl(typeof body.link_url === 'string' ? body.link_url : '');
    if (!linkCheck.valid) {
      return json({ error: linkCheck.reasonAr, code: 'INVALID_LINK_URL' }, 400);
    }

    const mediaUrl = typeof body.media_url === 'string' ? body.media_url.trim().slice(0, 1000) : '';
    let mediaMime = typeof body.media_mime === 'string' ? body.media_mime.trim().slice(0, 64) : '';
    let mediaWidth = body.media_width != null && Number(body.media_width) > 0 ? Math.round(Number(body.media_width)) : null;
    let mediaHeight = body.media_height != null && Number(body.media_height) > 0 ? Math.round(Number(body.media_height)) : null;

    const rawTargets = Array.isArray(body.targets) ? body.targets : [];
    const selectedChannels: SocialChannelId[] = [];
    const overrides: Record<string, string | null> = {};

    for (const item of rawTargets) {
      const ch = typeof item === 'string' ? item : (item as any)?.channel;
      if (typeof ch === 'string' && VALID_CHANNELS.has(ch) && !selectedChannels.includes(ch as SocialChannelId)) {
        selectedChannels.push(ch as SocialChannelId);
        const rawOverride = typeof item === 'object' && item ? (item as any).custom_caption : null;
        overrides[ch] = typeof rawOverride === 'string' ? sanitizeSocialText(rawOverride, 65000) : null;
      }
    }

    const desiredStatus: SocialPostStatus =
      body.status === 'scheduled_pending_integration' ? 'scheduled_pending_integration' : 'draft';
    const image=await ownedImage(db,actor.id,mediaUrl)
    if(image===false)return json({error:'الصورة غير متاحة'},422)
    if(image){
      if(desiredStatus!=='draft')return json({error:'الصورة تحتاج مراجعة قبل الجدولة'},422)
      mediaWidth=image.width;mediaHeight=image.height;mediaMime='image/jpeg'
    }
    const reviewConfirmed = !image && Boolean(body.review_confirmed);
    const scheduledAtUtc = normalizeIsoUtc(body.scheduled_at_utc);
    const scheduledTimezone = normalizeTimezone(body.scheduled_timezone);

    const evaluations = evaluateAllChannels({
      selectedChannels,
      overrides,
      baseCaption,
      linkUrl: linkCheck.normalized,
      mediaUrl,
      mediaMime,
      mediaWidth,
      mediaHeight,
    });

    const liveProducts = await resolveProducts(actor.id, env);
    const liveMap = new Map(liveProducts.map((p) => [p.id, p]));
    const liveProduct = sourceProductId ? liveMap.get(sourceProductId) ?? null : null;
    const productDrift = checkImportedProductDrift({
      sourceProductId,
      snapshotPrice: sourceProductPrice,
      snapshotCurrency: sourceProductCurrency,
      liveProduct,
    });

    // Strict Gate: Scheduling/Confirming requires:
    // 1. Explicit review confirmation
    // 2. >= 1 selected ELIGIBLE destination
    // 3. Valid future UTC schedule timestamp
    // 4. Zero unresolved deleted/price-changed imported product drift!
    if (desiredStatus === 'scheduled_pending_integration') {
      if (!reviewConfirmed) {
        return json(
          {
            error: 'يجب تأكيد مراجعة المحتوى والسعر والوجهات قبل الجدولة أو الاعتماد.',
            code: 'REVIEW_CONFIRMATION_REQUIRED',
            evaluations,
            product_drift: productDrift,
          },
          400
        );
      }

      const eligibleSelected = evaluations.filter((e) => e.selected && e.eligible);
      if (eligibleSelected.length === 0) {
        return json(
          {
            error: 'اختر وجهة مؤهلة واحدة على الأقل وتأكد من توافق النص والوسائط قبل التأكيد.',
            code: 'NO_ELIGIBLE_DESTINATIONS',
            evaluations,
          },
          400
        );
      }

      if (!scheduledAtUtc || Date.parse(scheduledAtUtc) <= now - 60_000) {
        return json(
          {
            error: 'يرجى تحديد تاريخ ووقت مستقبلي صالح للجدولة.',
            code: 'INVALID_SCHEDULE_TIME',
          },
          400
        );
      }

      if (productDrift.status === 'deleted') {
        return json(
          {
            error: productDrift.messageAr,
            code: 'PRODUCT_DELETED',
            product_drift: productDrift,
          },
          409
        );
      }

      if (productDrift.status === 'price_changed') {
        return json(
          {
            error: productDrift.messageAr,
            code: 'PRODUCT_PRICE_CHANGED',
            product_drift: productDrift,
          },
          409
        );
      }
    }

    const postId = `soc_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    await db
      .prepare(`
        INSERT INTO social_posts (
          id, owner_id, workspace_type, store_id, source_product_id, source_product_name,
          source_product_price, source_product_currency, base_caption, link_url,
          media_url, media_mime, media_width, media_height, status, review_confirmed,
          scheduled_at_utc, scheduled_timezone, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        postId,
        actor.id,
        workspaceType,
        storeId,
        sourceProductId,
        sourceProductName,
        sourceProductPrice,
        sourceProductCurrency,
        baseCaption,
        linkCheck.normalized,
        mediaUrl,
        mediaMime,
        mediaWidth,
        mediaHeight,
        desiredStatus,
        reviewConfirmed ? 1 : 0,
        scheduledAtUtc,
        scheduledTimezone,
        now,
        now
      )
      .run();

    for (const ch of selectedChannels) {
      const ev = evaluations.find((x) => x.channel === ch)!;
      const deliveryStatus =
        desiredStatus === 'scheduled_pending_integration' && ev.eligible
          ? 'pending_integration'
          : 'draft';
      await db
        .prepare(`
          INSERT INTO social_post_targets (
            id, post_id, owner_id, channel, custom_caption, eligible, ineligible_reason,
            delivery_status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(
          `tgt_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
          postId,
          actor.id,
          ch,
          overrides[ch] || null,
          ev.eligible ? 1 : 0,
          ev.ineligibleReasonAr || '',
          deliveryStatus,
          now,
          now
        )
        .run();
    }

    const created = await db
      .prepare(`SELECT * FROM social_posts WHERE id = ? AND owner_id = ?`)
      .bind(postId, actor.id)
      .first<StoredPostRow>();

    return json(
      {
        success: true,
        post: await hydratePost(db, created!, liveMap),
      },
      201
    );
  }

  // Match /api/social/posts/:id(/validate)?
  const singleMatch = subPath.match(/^posts\/([a-zA-Z0-9_-]+)(?:\/(validate))?$/);
  if (singleMatch) {
    const postId = singleMatch[1];
    const action = singleMatch[2] || '';

    // Strict tenant isolation lookup
    const existing = await db
      .prepare(`SELECT * FROM social_posts WHERE id = ?`)
      .bind(postId)
      .first<StoredPostRow>();
    if (!existing) {
      return json({ error: 'المنشور غير موجود.' }, 404);
    }
    if (existing.owner_id !== actor.id) {
      return json({ error: 'غير مصرح لك بالوصول إلى منشورات نشاط آخر.' }, 403);
    }

    const liveProducts = await resolveProducts(actor.id, env);
    const liveMap = new Map(liveProducts.map((p) => [p.id, p]));

    // 5. Server Pre-flight Validation: POST /api/social/posts/:id/validate
    if (action === 'validate' && method === 'POST') {
      const hydrated = await hydratePost(db, existing, liveMap);
      const eligibleSelected = hydrated.evaluations.filter((e) => e.selected && e.eligible);
      const blockers: string[] = [];
      if (eligibleSelected.length === 0) blockers.push('NO_ELIGIBLE_DESTINATIONS');
      if (hydrated.product_drift.status === 'deleted') blockers.push('PRODUCT_DELETED');
      if (hydrated.product_drift.status === 'price_changed') blockers.push('PRODUCT_PRICE_CHANGED');
      return json({
        success: true,
        ready_for_schedule: blockers.length === 0,
        blockers,
        evaluations: hydrated.evaluations,
        product_drift: hydrated.product_drift,
      });
    }

    // 6. Get single post: GET /api/social/posts/:id
    if (!action && method === 'GET') {
      return json({
        success: true,
        post: await hydratePost(db, existing, liveMap),
      });
    }

    // 7. Update / Reschedule / Cancel / Sync Product Price: PATCH /api/social/posts/:id
    if (!action && method === 'PATCH') {
      let body: Record<string, unknown>;
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return json({ error: 'صيغة البيانات غير صحيحة.' }, 400);
      }

      const nextBaseCaption =
        body.base_caption !== undefined ? sanitizeSocialText(body.base_caption, 65000) : existing.base_caption;

      const rawLink = body.link_url !== undefined ? String(body.link_url || '') : existing.link_url;
      const linkCheck = validatePublishLinkUrl(rawLink);
      if (!linkCheck.valid) {
        return json({ error: linkCheck.reasonAr, code: 'INVALID_LINK_URL' }, 400);
      }

      const nextMediaUrl =
        body.media_url !== undefined ? String(body.media_url || '').trim().slice(0, 1000) : existing.media_url;
      let nextMediaMime =
        body.media_mime !== undefined ? String(body.media_mime || '').trim().slice(0, 64) : existing.media_mime;
      let nextMediaWidth =
        body.media_width !== undefined
          ? body.media_width && Number(body.media_width) > 0
            ? Math.round(Number(body.media_width))
            : null
          : existing.media_width;
      let nextMediaHeight =
        body.media_height !== undefined
          ? body.media_height && Number(body.media_height) > 0
            ? Math.round(Number(body.media_height))
            : null
          : existing.media_height;

      let nextSourceProductId =
        body.detach_product === true
          ? null
          : body.source_product_id !== undefined
            ? typeof body.source_product_id === 'string' && body.source_product_id.trim()
              ? body.source_product_id.trim().slice(0, 80)
              : null
            : existing.source_product_id;

      let nextSourceProductPrice =
        body.detach_product === true
          ? null
          : body.source_product_price !== undefined
            ? body.source_product_price != null && Number.isFinite(Number(body.source_product_price))
              ? Number(body.source_product_price)
              : null
            : existing.source_product_price;

      let nextSourceProductName = body.detach_product === true ? null : existing.source_product_name;
      let nextSourceProductCurrency = body.detach_product === true ? 'EGP' : existing.source_product_currency || 'EGP';

      // Optional explicit price sync from live product
      if (body.sync_product_price === true && nextSourceProductId) {
        const liveP = liveMap.get(nextSourceProductId);
        if (liveP && liveP.active === 1) {
          nextSourceProductPrice = liveP.price;
          nextSourceProductName = liveP.name;
          nextSourceProductCurrency = liveP.currency;
        }
      }

      const nextStatus: SocialPostStatus =
        body.status === 'cancelled' ||
        body.status === 'draft' ||
        body.status === 'scheduled_pending_integration'
          ? (body.status as SocialPostStatus)
          : existing.status;

      const image=await ownedImage(db,actor.id,nextMediaUrl)
      if(image===false)return json({error:'الصورة غير متاحة'},422)
      if(image){
        if(nextStatus==='scheduled_pending_integration')return json({error:'الصورة تحتاج مراجعة قبل الجدولة'},422)
        nextMediaWidth=image.width;nextMediaHeight=image.height;nextMediaMime='image/jpeg'
      }
      const nextReviewConfirmed = image ? false :
        body.review_confirmed !== undefined ? Boolean(body.review_confirmed) : Boolean(existing.review_confirmed);
      const nextScheduledAtUtc =
        body.scheduled_at_utc !== undefined ? normalizeIsoUtc(body.scheduled_at_utc) : existing.scheduled_at_utc;
      const nextScheduledTimezone =
        body.scheduled_timezone !== undefined
          ? normalizeTimezone(body.scheduled_timezone)
          : existing.scheduled_timezone;

      // Resolve targets
      const existingTargetsRes = await db
        .prepare(`SELECT * FROM social_post_targets WHERE post_id = ? AND owner_id = ?`)
        .bind(postId, actor.id)
        .all<StoredTargetRow>();

      const selectedChannels: SocialChannelId[] = [];
      const overrides: Record<string, string | null> = {};
      if (Array.isArray(body.targets)) {
        for (const item of body.targets) {
          const ch = typeof item === 'string' ? item : (item as any)?.channel;
          if (typeof ch === 'string' && VALID_CHANNELS.has(ch) && !selectedChannels.includes(ch as SocialChannelId)) {
            selectedChannels.push(ch as SocialChannelId);
            const rawOverride = typeof item === 'object' && item ? (item as any).custom_caption : null;
            overrides[ch] = typeof rawOverride === 'string' ? sanitizeSocialText(rawOverride, 65000) : null;
          }
        }
      } else {
        for (const t of existingTargetsRes.results || []) {
          selectedChannels.push(t.channel);
          overrides[t.channel] = t.custom_caption;
        }
      }

      const evaluations = evaluateAllChannels({
        selectedChannels,
        overrides,
        baseCaption: nextBaseCaption,
        linkUrl: linkCheck.normalized,
        mediaUrl: nextMediaUrl,
        mediaMime: nextMediaMime,
        mediaWidth: nextMediaWidth,
        mediaHeight: nextMediaHeight,
      });

      const liveProduct = nextSourceProductId ? liveMap.get(nextSourceProductId) ?? null : null;
      const productDrift = checkImportedProductDrift({
        sourceProductId: nextSourceProductId,
        snapshotPrice: nextSourceProductPrice,
        snapshotCurrency: nextSourceProductCurrency,
        liveProduct,
      });

      if (nextStatus === 'scheduled_pending_integration') {
        if (!nextReviewConfirmed) {
          return json(
            {
              error: 'يجب تأكيد مراجعة المحتوى والسعر والوجهات قبل الجدولة.',
              code: 'REVIEW_CONFIRMATION_REQUIRED',
            },
            400
          );
        }
        if (evaluations.filter((e) => e.selected && e.eligible).length === 0) {
          return json(
            {
              error: 'اختر وجهة مؤهلة واحدة على الأقل قبل الجدولة.',
              code: 'NO_ELIGIBLE_DESTINATIONS',
              evaluations,
            },
            400
          );
        }
        if (!nextScheduledAtUtc || Date.parse(nextScheduledAtUtc) <= now - 60_000) {
          return json(
            {
              error: 'يرجى تحديد وقت مستقبلي صالح للجدولة.',
              code: 'INVALID_SCHEDULE_TIME',
            },
            400
          );
        }
        if (productDrift.status === 'deleted') {
          return json({ error: productDrift.messageAr, code: 'PRODUCT_DELETED', product_drift: productDrift }, 409);
        }
        if (productDrift.status === 'price_changed') {
          return json(
            { error: productDrift.messageAr, code: 'PRODUCT_PRICE_CHANGED', product_drift: productDrift },
            409
          );
        }
      }

      await db
        .prepare(`
          UPDATE social_posts
          SET source_product_id = ?, source_product_name = ?, source_product_price = ?,
              source_product_currency = ?, base_caption = ?, link_url = ?, media_url = ?,
              media_mime = ?, media_width = ?, media_height = ?, status = ?,
              review_confirmed = ?, scheduled_at_utc = ?, scheduled_timezone = ?, updated_at = ?
          WHERE id = ? AND owner_id = ?
        `)
        .bind(
          nextSourceProductId,
          nextSourceProductName,
          nextSourceProductPrice,
          nextSourceProductCurrency,
          nextBaseCaption,
          linkCheck.normalized,
          nextMediaUrl,
          nextMediaMime,
          nextMediaWidth,
          nextMediaHeight,
          nextStatus,
          nextReviewConfirmed ? 1 : 0,
          nextScheduledAtUtc,
          nextScheduledTimezone,
          now,
          postId,
          actor.id
        )
        .run();

      await db
        .prepare(`DELETE FROM social_post_targets WHERE post_id = ? AND owner_id = ?`)
        .bind(postId, actor.id)
        .run();

      for (const ch of selectedChannels) {
        const ev = evaluations.find((x) => x.channel === ch)!;
        const deliveryStatus =
          nextStatus === 'cancelled'
            ? 'cancelled'
            : nextStatus === 'scheduled_pending_integration' && ev.eligible
              ? 'pending_integration'
              : 'draft';
        await db
          .prepare(`
            INSERT INTO social_post_targets (
              id, post_id, owner_id, channel, custom_caption, eligible, ineligible_reason,
              delivery_status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `)
          .bind(
            `tgt_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
            postId,
            actor.id,
            ch,
            overrides[ch] || null,
            ev.eligible ? 1 : 0,
            ev.ineligibleReasonAr || '',
            deliveryStatus,
            now,
            now
          )
          .run();
      }

      const updated = await db
        .prepare(`SELECT * FROM social_posts WHERE id = ? AND owner_id = ?`)
        .bind(postId, actor.id)
        .first<StoredPostRow>();

      return json({
        success: true,
        post: await hydratePost(db, updated!, liveMap),
      });
    }

    // 8. Delete draft: DELETE /api/social/posts/:id
    if (!action && method === 'DELETE') {
      await db
        .prepare(`DELETE FROM social_post_targets WHERE post_id = ? AND owner_id = ?`)
        .bind(postId, actor.id)
        .run();
      await db
        .prepare(`DELETE FROM social_posts WHERE id = ? AND owner_id = ?`)
        .bind(postId, actor.id)
        .run();
      return json({ success: true, deleted_id: postId });
    }
  }

  return json({ error: 'مسار غير معروف في D Social.' }, 404);
}
