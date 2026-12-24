// Task 289: D Ads Campaign Drafts & Financial Safety Engine
// Supports BOTH standalone businesses (no store) and store product import.
// Strictly tenant-isolated by owner_id. NEVER launches active campaigns or charges money.

import { json, type Env } from './store';
import {
  ADS_COUNTRIES,
  ADS_CURRENCIES,
  ADS_MIN_DAILY_BUDGET,
  ADS_OBJECTIVES,
  ADS_OBJECTIVE_SPECS,
  ADS_PROVIDERS,
  ADS_PROVIDER_SPECS,
  evaluateAdsCampaign,
  type AdsCurrency,
  type AdsObjectiveId,
  type AdsProviderId,
} from '../../shared/ads-campaign-rules';
import { sanitizeSocialText, type LiveStoreProduct } from './social';

type AdsDb = NonNullable<Env['DB']>;

export interface AdsActor {
  id: string;
  displayName: string;
  isAdmin: boolean;
}

export interface AdsHandlerOptions {
  resolveStoreProducts?: (ownerId: string, env: Env) => Promise<LiveStoreProduct[]>;
  /** Optional URL reachability verifier for broken-link detection (injectable in tests) */
  checkUrlReachable?: (url: string) => Promise<boolean>;
  nowMs?: () => number;
}

const ensuredDbs = new WeakSet<object>();

export async function ensureAdsSchema(db: AdsDb): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS ads_campaigns (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        idempotency_key TEXT,
        provider TEXT NOT NULL DEFAULT 'meta_ads' CHECK (provider IN ('meta_ads', 'google_ads', 'tiktok_ads')),
        workspace_type TEXT NOT NULL DEFAULT 'standalone' CHECK (workspace_type IN ('standalone', 'store')),
        store_id TEXT,
        source_product_id TEXT,
        source_product_name TEXT,
        campaign_name TEXT NOT NULL DEFAULT '',
        ad_account_ref TEXT NOT NULL DEFAULT '',
        ad_account_currency TEXT NOT NULL DEFAULT 'EGP',
        ad_account_has_payment_method INTEGER NOT NULL DEFAULT 0,
        page_ref TEXT NOT NULL DEFAULT '',
        objective TEXT NOT NULL DEFAULT 'traffic' CHECK (objective IN ('traffic', 'messages', 'sales', 'awareness')),
        target_country TEXT NOT NULL DEFAULT 'EG',
        audience_summary TEXT NOT NULL DEFAULT '',
        age_min INTEGER NOT NULL DEFAULT 18,
        age_max INTEGER NOT NULL DEFAULT 55,
        gender TEXT NOT NULL DEFAULT 'all' CHECK (gender IN ('all', 'male', 'female')),
        headline TEXT NOT NULL DEFAULT '',
        primary_text TEXT NOT NULL DEFAULT '',
        creative_url TEXT NOT NULL DEFAULT '',
        destination_url TEXT NOT NULL DEFAULT '',
        tracking_pixel_id TEXT NOT NULL DEFAULT '',
        currency TEXT NOT NULL DEFAULT 'EGP',
        daily_budget REAL NOT NULL DEFAULT 0,
        duration_days INTEGER NOT NULL DEFAULT 7,
        total_budget REAL NOT NULL DEFAULT 0,
        spend_cap REAL NOT NULL DEFAULT 0,
        daidar_platform_fee REAL NOT NULL DEFAULT 0,
        start_date TEXT,
        end_date TEXT,
        status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ready_pending_oauth', 'cancelled')),
        external_execution_status TEXT NOT NULL DEFAULT 'not_submitted' CHECK (external_execution_status IN ('not_submitted', 'pending_meta_oauth')),
        spend_confirmed INTEGER NOT NULL DEFAULT 0,
        approved_by_user_id TEXT,
        approved_by_name TEXT,
        approved_at INTEGER,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_ads_campaigns_owner_idempotency
        ON ads_campaigns(owner_id, idempotency_key)
        WHERE idempotency_key IS NOT NULL
    `)
    .run();

  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

async function defaultResolveAdsStoreProducts(ownerId: string, env: Env): Promise<LiveStoreProduct[]> {
  if (!env.ECOSYSTEM_STORE_DB || !env.ECOSYSTEM_DB) return [];
  try {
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
        `SELECT id, store_id, name, description, price, image_data, is_available FROM products WHERE store_id = ? AND is_available = 1 ORDER BY updated_at DESC LIMIT 50`
      )
        .bind(sid)
        .all<any>();
      for (const p of prodRes.results || []) {
        const rawImg = String(p.image_data || '').trim();
        const safeImg = rawImg.startsWith('https://') || (rawImg.startsWith('/') && !rawImg.startsWith('//')) ? rawImg : '';
        out.push({
          id: String(p.id),
          store_id: String(p.store_id),
          store_name: String(storeRow.name || ''),
          name: String(p.name || ''),
          description: String(p.description || ''),
          price: Number(p.price || 0),
          currency: String(storeRow.currency || 'EGP'),
          image_url: safeImg,
          link_url: `${storeOrigin}/ar/hub/stores/?store=${encodeURIComponent(storeRow.id)}&product=${encodeURIComponent(p.id)}`,
          active: Number(storeRow.is_active) === 1 ? 1 : 0,
        });
      }
    }
    return out;
  } catch {
    return [];
  }
}

interface StoredCampaignRow {
  id: string;
  owner_id: string;
  idempotency_key: string | null;
  provider: AdsProviderId;
  workspace_type: 'standalone' | 'store';
  store_id: string | null;
  source_product_id: string | null;
  source_product_name: string | null;
  campaign_name: string;
  ad_account_ref: string;
  ad_account_currency: string;
  ad_account_has_payment_method: number;
  page_ref: string;
  objective: AdsObjectiveId;
  target_country: string;
  audience_summary: string;
  age_min: number;
  age_max: number;
  gender: 'all' | 'male' | 'female';
  headline: string;
  primary_text: string;
  creative_url: string;
  destination_url: string;
  tracking_pixel_id: string;
  currency: AdsCurrency;
  daily_budget: number;
  duration_days: number;
  total_budget: number;
  spend_cap: number;
  daidar_platform_fee: number;
  start_date: string | null;
  end_date: string | null;
  status: 'draft' | 'ready_pending_oauth' | 'cancelled';
  external_execution_status: 'not_submitted' | 'pending_meta_oauth';
  spend_confirmed: number;
  approved_by_user_id: string | null;
  approved_by_name: string | null;
  approved_at: number | null;
  created_at: number;
  updated_at: number;
}

function hydrateCampaign(row: StoredCampaignRow, destinationReachable: boolean | null = null) {
  const preflight = evaluateAdsCampaign({
    provider: row.provider,
    adAccountRef: row.ad_account_ref,
    adAccountCurrency: row.ad_account_currency,
    adAccountHasPaymentMethod: Boolean(row.ad_account_has_payment_method),
    pageRef: row.page_ref,
    objective: row.objective,
    currency: row.currency,
    dailyBudget: row.daily_budget,
    durationDays: row.duration_days,
    spendCap: row.spend_cap,
    headline: row.headline,
    primaryText: row.primary_text,
    creativeUrl: row.creative_url,
    destinationUrl: row.destination_url,
    destinationReachable,
    trackingPixelId: row.tracking_pixel_id,
  });

  return {
    ...row,
    ad_account_has_payment_method: Boolean(row.ad_account_has_payment_method),
    spend_confirmed: Boolean(row.spend_confirmed),
    actual_spent: 0,
    charged_by_daidar: 0,
    preflight,
    billing_separation_note_ar:
      'ميزانية الإعلان تُدفع مباشرة من حسابك الإعلاني على Meta (الإنفاق الفعلي الآن = 0)، ورسوم منصة دعيدر الإضافية على الحملة = 0.',
    billing_separation_note_en:
      'Ad spend is billed directly by Meta to your own ad account (actual spend right now = 0); Daidar campaign surcharge = 0.',
  };
}

function sanitizeDateKey(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

function computeEndDate(startDate: string | null, durationDays: number): string | null {
  if (!startDate || durationDays < 1) return null;
  const ms = Date.parse(`${startDate}T00:00:00Z`);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms + (durationDays - 1) * 86400000).toISOString().slice(0, 10);
}

export async function handleAdsRequest(
  request: Request,
  env: Env,
  actor: AdsActor | null,
  options: AdsHandlerOptions = {}
): Promise<Response> {
  const db = env.DB;
  if (!db) return json({ error: 'قاعدة البيانات غير متاحة حاليًا.' }, 503);
  await ensureAdsSchema(db);

  const url = new URL(request.url);
  const subPath = url.pathname.replace(/^\/api\/ads\/?/, '').replace(/\/+$/, '');
  const method = request.method.toUpperCase();
  const now = options.nowMs ? options.nowMs() : Date.now();
  const resolveProducts = options.resolveStoreProducts || defaultResolveAdsStoreProducts;

  // 1. Public metadata (Zero Private Data): GET /api/ads/meta
  if (subPath === 'meta' && method === 'GET') {
    return json({
      success: true,
      providers: ADS_PROVIDERS.map((id) => ADS_PROVIDER_SPECS[id]),
      objectives: ADS_OBJECTIVES.map((id) => ADS_OBJECTIVE_SPECS[id]),
      countries: ADS_COUNTRIES,
      currencies: ADS_CURRENCIES,
      min_daily_budget: ADS_MIN_DAILY_BUDGET,
      integration_status: 'pending_meta_oauth',
    });
  }

  // CLOSED 401 for guests on all campaign & product routes
  if (!actor) {
    return json({ error: 'يرجى تسجيل الدخول للوصول إلى معالج ومسودات إعلانات D Ads.' }, 401);
  }

  // 2. Importable Store Products: GET /api/ads/products
  if (subPath === 'products' && method === 'GET') {
    const products = await resolveProducts(actor.id, env);
    return json({ success: true, has_store: products.length > 0, products });
  }

  // 3. List Authenticated Owner's Campaign Drafts: GET /api/ads/campaigns
  if ((subPath === '' || subPath === 'campaigns') && method === 'GET') {
    const statusFilter = url.searchParams.get('status') || '';
    const conditions = ['owner_id = ?'];
    const binds: unknown[] = [actor.id];
    if (statusFilter === 'draft' || statusFilter === 'ready_pending_oauth' || statusFilter === 'cancelled') {
      conditions.push('status = ?');
      binds.push(statusFilter);
    }

    const res = await db
      .prepare(`SELECT * FROM ads_campaigns WHERE ${conditions.join(' AND ')} ORDER BY updated_at DESC LIMIT 100`)
      .bind(...binds)
      .all<StoredCampaignRow>();
    const campaigns = (res.results || []).map((row) => hydrateCampaign(row));

    return json({
      success: true,
      campaigns,
      summary: {
        total: campaigns.length,
        drafts: campaigns.filter((c) => c.status === 'draft').length,
        ready_pending_oauth: campaigns.filter((c) => c.status === 'ready_pending_oauth').length,
        cancelled: campaigns.filter((c) => c.status === 'cancelled').length,
        actual_spent: 0,
        daidar_platform_fee: 0,
      },
    });
  }

  // 4. Create Campaign Draft (or Pre-Flight Confirmed Draft — NEVER Active/Spending!): POST /api/ads/campaigns
  if ((subPath === '' || subPath === 'campaigns') && method === 'POST') {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ error: 'صيغة البيانات غير صحيحة.' }, 400);
    }

    // Idempotency guard (Screen 100 — prevents duplicate campaign creation on slow network / double click)
    const idemKey =
      typeof body.idempotency_key === 'string' && body.idempotency_key.trim()
        ? body.idempotency_key.trim().slice(0, 80)
        : null;
    if (idemKey) {
      const existingIdem = await db
        .prepare(`SELECT * FROM ads_campaigns WHERE owner_id = ? AND idempotency_key = ?`)
        .bind(actor.id, idemKey)
        .first<StoredCampaignRow>();
      if (existingIdem) {
        return json({
          success: true,
          idempotent_replay: true,
          campaign: hydrateCampaign(existingIdem),
        });
      }
    }

    const provider: AdsProviderId = (ADS_PROVIDERS as readonly string[]).includes(String(body.provider || ''))
      ? (body.provider as AdsProviderId)
      : 'meta_ads';
    const workspaceType = body.workspace_type === 'store' ? 'store' : 'standalone';
    const storeId = typeof body.store_id === 'string' && body.store_id.trim() ? body.store_id.trim().slice(0, 80) : null;
    const sourceProductId =
      typeof body.source_product_id === 'string' && body.source_product_id.trim()
        ? body.source_product_id.trim().slice(0, 80)
        : null;
    const sourceProductName = sourceProductId ? sanitizeSocialText(body.source_product_name, 160) : null;

    const campaignName = sanitizeSocialText(body.campaign_name, 140) || 'مسودة حملة إعلانية';
    const adAccountRef = sanitizeSocialText(body.ad_account_ref, 120);
    const adAccountCurrency = String(body.ad_account_currency || body.currency || 'EGP')
      .trim()
      .toUpperCase()
      .slice(0, 8);
    const adAccountHasPaymentMethod = Boolean(body.ad_account_has_payment_method);
    const pageRef = sanitizeSocialText(body.page_ref, 120);

    const objective: AdsObjectiveId = (ADS_OBJECTIVES as readonly string[]).includes(String(body.objective || ''))
      ? (body.objective as AdsObjectiveId)
      : 'traffic';
    const targetCountry = String(body.target_country || 'EG').trim().toUpperCase().slice(0, 4);
    const audienceSummary = sanitizeSocialText(body.audience_summary, 400);
    const ageMin = Math.max(18, Math.min(65, Math.round(Number(body.age_min) || 18)));
    const ageMax = Math.max(ageMin, Math.min(65, Math.round(Number(body.age_max) || 55)));
    const gender = body.gender === 'male' || body.gender === 'female' ? body.gender : 'all';

    const headline = sanitizeSocialText(body.headline, 120);
    const primaryText = sanitizeSocialText(body.primary_text, 2000);
    const creativeUrl = typeof body.creative_url === 'string' ? body.creative_url.trim().slice(0, 1000) : '';
    const destinationUrl = typeof body.destination_url === 'string' ? body.destination_url.trim().slice(0, 1000) : '';
    const trackingPixelId = sanitizeSocialText(body.tracking_pixel_id, 64);

    const currency: AdsCurrency = (ADS_CURRENCIES as readonly string[]).includes(String(body.currency || '').toUpperCase())
      ? (String(body.currency).toUpperCase() as AdsCurrency)
      : 'EGP';
    const dailyBudget = Number.isFinite(Number(body.daily_budget)) ? Math.max(0, Number(body.daily_budget)) : 0;
    const durationDays = Number.isFinite(Number(body.duration_days)) ? Math.round(Number(body.duration_days)) : 7;
    const spendCapInput = body.spend_cap != null && Number.isFinite(Number(body.spend_cap)) ? Number(body.spend_cap) : null;
    const startDate = sanitizeDateKey(body.start_date) || new Date(now).toISOString().slice(0, 10);
    const endDate = sanitizeDateKey(body.end_date) || computeEndDate(startDate, Math.max(1, durationDays));

    const desiredStatus: 'draft' | 'ready_pending_oauth' =
      body.status === 'ready_pending_oauth' ? 'ready_pending_oauth' : 'draft';
    const spendConfirmed = Boolean(body.spend_confirmed);

    let destReachable: boolean | null = null;
    if (desiredStatus === 'ready_pending_oauth' && destinationUrl && options.checkUrlReachable) {
      destReachable = await options.checkUrlReachable(destinationUrl);
    }

    const preflight = evaluateAdsCampaign({
      provider,
      adAccountRef,
      adAccountCurrency,
      adAccountHasPaymentMethod,
      pageRef,
      objective,
      currency,
      dailyBudget,
      durationDays,
      spendCap: spendCapInput,
      headline,
      primaryText,
      creativeUrl,
      destinationUrl,
      destinationReachable: destReachable,
      trackingPixelId,
    });

    // Strict Gate: Confirming readiness (ready_pending_oauth) MUST pass ALL safety guards + explicit spend confirmation!
    // Saving as 'draft' is ALWAYS allowed without activating or charging anything!
    if (desiredStatus === 'ready_pending_oauth') {
      if (!spendConfirmed) {
        return json(
          {
            error: 'يجب تأكيد مراجعة الميزانية وسقف الإنفاق صراحةً قبل اعتماد الحملة للربط.',
            code: 'SPEND_CONFIRMATION_REQUIRED',
            preflight,
          },
          400
        );
      }
      if (!preflight.readyForSubmission) {
        return json(
          {
            error: preflight.blockers[0]?.messageAr || 'تعذر اعتماد الحملة لوجود عوائق فنية أو مالية.',
            code: preflight.blockers[0]?.code || 'PREFLIGHT_FAILED',
            preflight,
          },
          400
        );
      }
    }

    const id = `ads_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const externalExecStatus = desiredStatus === 'ready_pending_oauth' ? 'pending_meta_oauth' : 'not_submitted';

    await db
      .prepare(`
        INSERT INTO ads_campaigns (
          id, owner_id, idempotency_key, provider, workspace_type, store_id, source_product_id,
          source_product_name, campaign_name, ad_account_ref, ad_account_currency,
          ad_account_has_payment_method, page_ref, objective, target_country, audience_summary,
          age_min, age_max, gender, headline, primary_text, creative_url, destination_url,
          tracking_pixel_id, currency, daily_budget, duration_days, total_budget, spend_cap,
          daidar_platform_fee, start_date, end_date, status, external_execution_status,
          spend_confirmed, approved_by_user_id, approved_by_name, approved_at, created_at, updated_at
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      `)
      .bind(
        id,
        actor.id,
        idemKey,
        provider,
        workspaceType,
        storeId,
        sourceProductId,
        sourceProductName,
        campaignName,
        adAccountRef,
        adAccountCurrency,
        adAccountHasPaymentMethod ? 1 : 0,
        pageRef,
        objective,
        targetCountry,
        audienceSummary,
        ageMin,
        ageMax,
        gender,
        headline,
        primaryText,
        creativeUrl,
        destinationUrl,
        trackingPixelId,
        preflight.cost.currency,
        preflight.cost.dailyBudget,
        preflight.cost.durationDays,
        preflight.cost.merchantAdBudgetTotal,
        preflight.cost.spendCap,
        0, // daidar_platform_fee is ALWAYS 0 — strictly separated from merchant ad spend!
        startDate,
        endDate,
        desiredStatus,
        externalExecStatus,
        spendConfirmed ? 1 : 0,
        desiredStatus === 'ready_pending_oauth' ? actor.id : null,
        desiredStatus === 'ready_pending_oauth' ? actor.displayName : null,
        desiredStatus === 'ready_pending_oauth' ? now : null,
        now,
        now
      )
      .run();

    const created = await db
      .prepare(`SELECT * FROM ads_campaigns WHERE id = ? AND owner_id = ?`)
      .bind(id, actor.id)
      .first<StoredCampaignRow>();

    return json({ success: true, campaign: hydrateCampaign(created!, destReachable) }, 201);
  }

  // Match /api/ads/campaigns/:id(/preflight)?
  const match = subPath.match(/^campaigns\/([a-zA-Z0-9_-]+)(?:\/(preflight))?$/);
  if (match) {
    const campaignId = match[1];
    const action = match[2] || '';

    const existing = await db
      .prepare(`SELECT * FROM ads_campaigns WHERE id = ?`)
      .bind(campaignId)
      .first<StoredCampaignRow>();
    if (!existing) return json({ error: 'مسودة الحملة غير موجودة.' }, 404);
    if (existing.owner_id !== actor.id) {
      return json({ error: 'غير مصرح لك بالوصول إلى حملات نشاط آخر.' }, 403);
    }

    // 5. Server Pre-Flight Audit: POST /api/ads/campaigns/:id/preflight
    if (action === 'preflight' && method === 'POST') {
      let reachable: boolean | null = null;
      if (existing.destination_url && options.checkUrlReachable) {
        reachable = await options.checkUrlReachable(existing.destination_url);
      }
      const hydrated = hydrateCampaign(existing, reachable);
      return json({
        success: true,
        preflight: hydrated.preflight,
        campaign: hydrated,
      });
    }

    // 6. Get single campaign
    if (!action && method === 'GET') {
      return json({ success: true, campaign: hydrateCampaign(existing) });
    }

    // 7. Update / Confirm Ready / Cancel: PATCH /api/ads/campaigns/:id
    if (!action && method === 'PATCH') {
      let body: Record<string, unknown>;
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return json({ error: 'صيغة البيانات غير صحيحة.' }, 400);
      }

      const nextCampaignName =
        body.campaign_name !== undefined ? sanitizeSocialText(body.campaign_name, 140) : existing.campaign_name;
      const nextAdAccountRef =
        body.ad_account_ref !== undefined ? sanitizeSocialText(body.ad_account_ref, 120) : existing.ad_account_ref;
      const nextAdAccountCurrency =
        body.ad_account_currency !== undefined
          ? String(body.ad_account_currency || '').trim().toUpperCase().slice(0, 8)
          : existing.ad_account_currency;
      const nextHasPayment =
        body.ad_account_has_payment_method !== undefined
          ? Boolean(body.ad_account_has_payment_method)
          : Boolean(existing.ad_account_has_payment_method);
      const nextPageRef = body.page_ref !== undefined ? sanitizeSocialText(body.page_ref, 120) : existing.page_ref;
      const nextObjective: AdsObjectiveId =
        body.objective !== undefined && (ADS_OBJECTIVES as readonly string[]).includes(String(body.objective))
          ? (body.objective as AdsObjectiveId)
          : existing.objective;
      const nextCountry =
        body.target_country !== undefined
          ? String(body.target_country).trim().toUpperCase().slice(0, 4)
          : existing.target_country;
      const nextAudience =
        body.audience_summary !== undefined ? sanitizeSocialText(body.audience_summary, 400) : existing.audience_summary;
      const nextHeadline = body.headline !== undefined ? sanitizeSocialText(body.headline, 120) : existing.headline;
      const nextPrimaryText =
        body.primary_text !== undefined ? sanitizeSocialText(body.primary_text, 2000) : existing.primary_text;
      const nextCreativeUrl =
        body.creative_url !== undefined ? String(body.creative_url || '').trim().slice(0, 1000) : existing.creative_url;
      const nextDestinationUrl =
        body.destination_url !== undefined
          ? String(body.destination_url || '').trim().slice(0, 1000)
          : existing.destination_url;
      const nextPixelId =
        body.tracking_pixel_id !== undefined
          ? sanitizeSocialText(body.tracking_pixel_id, 64)
          : existing.tracking_pixel_id;
      const nextCurrency: AdsCurrency =
        body.currency !== undefined && (ADS_CURRENCIES as readonly string[]).includes(String(body.currency).toUpperCase())
          ? (String(body.currency).toUpperCase() as AdsCurrency)
          : existing.currency;
      const nextDailyBudget =
        body.daily_budget !== undefined && Number.isFinite(Number(body.daily_budget))
          ? Math.max(0, Number(body.daily_budget))
          : existing.daily_budget;
      const nextDurationDays =
        body.duration_days !== undefined && Number.isFinite(Number(body.duration_days))
          ? Math.round(Number(body.duration_days))
          : existing.duration_days;
      const nextSpendCap =
        body.spend_cap !== undefined && Number.isFinite(Number(body.spend_cap))
          ? Number(body.spend_cap)
          : existing.spend_cap;

      const nextStatus: 'draft' | 'ready_pending_oauth' | 'cancelled' =
        body.status === 'draft' || body.status === 'ready_pending_oauth' || body.status === 'cancelled'
          ? (body.status as 'draft' | 'ready_pending_oauth' | 'cancelled')
          : existing.status;
      const nextSpendConfirmed =
        body.spend_confirmed !== undefined ? Boolean(body.spend_confirmed) : Boolean(existing.spend_confirmed);

      let reachable: boolean | null = null;
      if (nextStatus === 'ready_pending_oauth' && nextDestinationUrl && options.checkUrlReachable) {
        reachable = await options.checkUrlReachable(nextDestinationUrl);
      }

      const preflight = evaluateAdsCampaign({
        provider: existing.provider,
        adAccountRef: nextAdAccountRef,
        adAccountCurrency: nextAdAccountCurrency,
        adAccountHasPaymentMethod: nextHasPayment,
        pageRef: nextPageRef,
        objective: nextObjective,
        currency: nextCurrency,
        dailyBudget: nextDailyBudget,
        durationDays: nextDurationDays,
        spendCap: nextSpendCap,
        headline: nextHeadline,
        primaryText: nextPrimaryText,
        creativeUrl: nextCreativeUrl,
        destinationUrl: nextDestinationUrl,
        destinationReachable: reachable,
        trackingPixelId: nextPixelId,
      });

      if (nextStatus === 'ready_pending_oauth') {
        if (!nextSpendConfirmed) {
          return json(
            {
              error: 'يجب تأكيد مراجعة الميزانية وسقف الإنفاق صراحةً قبل اعتماد الحملة للربط.',
              code: 'SPEND_CONFIRMATION_REQUIRED',
              preflight,
            },
            400
          );
        }
        if (!preflight.readyForSubmission) {
          return json(
            {
              error: preflight.blockers[0]?.messageAr || 'توجد عوائق تمنع اعتماد الحملة.',
              code: preflight.blockers[0]?.code || 'PREFLIGHT_FAILED',
              preflight,
            },
            400
          );
        }
      }

      const nextExternalExec =
        nextStatus === 'ready_pending_oauth' ? 'pending_meta_oauth' : 'not_submitted';

      await db
        .prepare(`
          UPDATE ads_campaigns
          SET campaign_name = ?, ad_account_ref = ?, ad_account_currency = ?,
              ad_account_has_payment_method = ?, page_ref = ?, objective = ?, target_country = ?,
              audience_summary = ?, headline = ?, primary_text = ?, creative_url = ?,
              destination_url = ?, tracking_pixel_id = ?, currency = ?, daily_budget = ?,
              duration_days = ?, total_budget = ?, spend_cap = ?, status = ?,
              external_execution_status = ?, spend_confirmed = ?,
              approved_by_user_id = ?, approved_by_name = ?, approved_at = ?, updated_at = ?
          WHERE id = ? AND owner_id = ?
        `)
        .bind(
          nextCampaignName,
          nextAdAccountRef,
          nextAdAccountCurrency,
          nextHasPayment ? 1 : 0,
          nextPageRef,
          nextObjective,
          nextCountry,
          nextAudience,
          nextHeadline,
          nextPrimaryText,
          nextCreativeUrl,
          nextDestinationUrl,
          nextPixelId,
          preflight.cost.currency,
          preflight.cost.dailyBudget,
          preflight.cost.durationDays,
          preflight.cost.merchantAdBudgetTotal,
          preflight.cost.spendCap,
          nextStatus,
          nextExternalExec,
          nextSpendConfirmed ? 1 : 0,
          nextStatus === 'ready_pending_oauth' ? actor.id : existing.approved_by_user_id,
          nextStatus === 'ready_pending_oauth' ? actor.displayName : existing.approved_by_name,
          nextStatus === 'ready_pending_oauth' ? now : existing.approved_at,
          now,
          campaignId,
          actor.id
        )
        .run();

      const updated = await db
        .prepare(`SELECT * FROM ads_campaigns WHERE id = ? AND owner_id = ?`)
        .bind(campaignId, actor.id)
        .first<StoredCampaignRow>();

      return json({ success: true, campaign: hydrateCampaign(updated!, reachable) });
    }

    // 8. Delete draft: DELETE /api/ads/campaigns/:id
    if (!action && method === 'DELETE') {
      await db
        .prepare(`DELETE FROM ads_campaigns WHERE id = ? AND owner_id = ?`)
        .bind(campaignId, actor.id)
        .run();
      return json({ success: true, deleted_id: campaignId });
    }
  }

  return json({ error: 'مسار غير معروف في D Ads.' }, 404);
}
