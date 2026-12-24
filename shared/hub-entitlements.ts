// Task 283: Hub Plans, Quotas, Effective-Dated Price Versions & Idempotent Consumption.
// Strictly preserves existing production pricing (200 / 350 / 550 EGP) and grandfathers legacy rates.

import type { EcoDB } from './ecosystem';
import { STORE_PLANS, type StorePlanId } from '../matjari/lib/subscription-plans';

export type QuotaMetric =
  | 'stores'
  | 'products'
  | 'social_posts'
  | 'ad_campaigns'
  | 'staff_seats'
  | 'crm_contacts';

export interface HubPlanLimits {
  plan_id: StorePlanId | 'free';
  price_version: string;
  effective_from: string;
  monthly_price_egp: number;
  currency: 'EGP';
  quotas: Record<QuotaMetric, number>;
  features: {
    csv_import: boolean;
    sales_reports: boolean;
    order_export: boolean;
    remove_branding: boolean;
    custom_seo: boolean;
    api_access: boolean;
  };
}

export const HUB_PLAN_CATALOG: Record<StorePlanId | 'free', HubPlanLimits> = {
  free: {
    plan_id: 'free',
    price_version: 'egp-2026-v1',
    effective_from: '2026-01-01',
    monthly_price_egp: 0,
    currency: 'EGP',
    quotas: {
      stores: 1,
      products: 15,
      social_posts: 0,
      ad_campaigns: 0,
      staff_seats: 0,
      crm_contacts: 25,
    },
    features: {
      csv_import: false,
      sales_reports: false,
      order_export: false,
      remove_branding: false,
      custom_seo: false,
      api_access: false,
    },
  },
  basic: {
    plan_id: 'basic',
    price_version: 'egp-2026-v1',
    effective_from: '2026-01-01',
    monthly_price_egp: STORE_PLANS.basic.monthlyPrice, // 200 EGP unchanged
    currency: 'EGP',
    quotas: {
      stores: 1,
      products: STORE_PLANS.basic.activeProductLimit, // 100
      social_posts: 30,
      ad_campaigns: 5,
      staff_seats: STORE_PLANS.basic.nonOwnerStaffLimit, // 0
      crm_contacts: 500,
    },
    features: {
      csv_import: STORE_PLANS.basic.csvImport,
      sales_reports: STORE_PLANS.basic.salesReports,
      order_export: STORE_PLANS.basic.orderExport,
      remove_branding: false,
      custom_seo: true,
      api_access: false,
    },
  },
  silver: {
    plan_id: 'silver',
    price_version: 'egp-2026-v1',
    effective_from: '2026-01-01',
    monthly_price_egp: STORE_PLANS.silver.monthlyPrice, // 350 EGP unchanged
    currency: 'EGP',
    quotas: {
      stores: 2,
      products: STORE_PLANS.silver.activeProductLimit, // 300
      social_posts: 120,
      ad_campaigns: 20,
      staff_seats: STORE_PLANS.silver.nonOwnerStaffLimit, // 1
      crm_contacts: 2500,
    },
    features: {
      csv_import: STORE_PLANS.silver.csvImport,
      sales_reports: STORE_PLANS.silver.salesReports,
      order_export: STORE_PLANS.silver.orderExport,
      remove_branding: false,
      custom_seo: true,
      api_access: false,
    },
  },
  gold: {
    plan_id: 'gold',
    price_version: 'egp-2026-v1',
    effective_from: '2026-01-01',
    monthly_price_egp: STORE_PLANS.gold.monthlyPrice, // 550 EGP unchanged
    currency: 'EGP',
    quotas: {
      stores: 5,
      products: STORE_PLANS.gold.activeProductLimit, // 500
      social_posts: 500,
      ad_campaigns: 100,
      staff_seats: STORE_PLANS.gold.nonOwnerStaffLimit, // 3
      crm_contacts: 10000,
    },
    features: {
      csv_import: STORE_PLANS.gold.csvImport,
      sales_reports: STORE_PLANS.gold.salesReports,
      order_export: STORE_PLANS.gold.orderExport,
      remove_branding: true,
      custom_seo: true,
      api_access: true,
    },
  },
};

export interface RenewalQuote {
  plan_id: StorePlanId | 'free';
  price_version: string;
  effective_from: string;
  list_monthly_price: number;
  renewal_monthly_price: number;
  legacy_price_protected: boolean;
  currency: 'EGP';
  external_costs_disclosure_ar: string;
  external_costs_disclosure_en: string;
}

/**
 * Computes transparent renewal pricing before merchant approval.
 * Preserves grandfathered prices for existing subscribers and discloses external costs.
 */
export function resolveRenewalQuote(args: {
  planId: StorePlanId | 'free';
  existingContractPrice?: number | null;
  isExistingAccount?: boolean;
}): RenewalQuote {
  const plan = HUB_PLAN_CATALOG[args.planId] || HUB_PLAN_CATALOG.basic;
  const legacyPrice =
    args.isExistingAccount &&
    typeof args.existingContractPrice === 'number' &&
    Number.isFinite(args.existingContractPrice) &&
    args.existingContractPrice > 0 &&
    args.existingContractPrice < plan.monthly_price_egp
      ? args.existingContractPrice
      : null;

  return {
    plan_id: plan.plan_id,
    price_version: plan.price_version,
    effective_from: plan.effective_from,
    list_monthly_price: plan.monthly_price_egp,
    renewal_monthly_price: legacyPrice ?? plan.monthly_price_egp,
    legacy_price_protected: legacyPrice !== null,
    currency: 'EGP',
    external_costs_disclosure_ar:
      'يشمل السعر اشتراك دعيدر فقط. أي ميزانية إعلانات أو رسوم شحن أو عمولات بوابات دفع أو نطاقات خارجية تُدفع لمزودها مباشرة.',
    external_costs_disclosure_en:
      'Price covers Daidar Hub subscription only. Ad spend, shipping fees, payment gateway fees, and third-party domains are billed directly by their providers.',
  };
}

/**
 * Evaluates downgrade or expiry impact WITHOUT deleting any merchant data.
 * Excess items transition to read-only / over-limit notice instead of deletion.
 */
export function evaluateDowngradeImpact(
  targetPlanId: StorePlanId | 'free',
  currentUsage: Partial<Record<QuotaMetric, number>>
): {
  data_deleted: false;
  over_limit_metrics: Array<{ metric: QuotaMetric; current: number; new_limit: number; mode: 'read_only_over_limit' }>;
} {
  const target = HUB_PLAN_CATALOG[targetPlanId] || HUB_PLAN_CATALOG.free;
  const over: Array<{ metric: QuotaMetric; current: number; new_limit: number; mode: 'read_only_over_limit' }> = [];

  for (const metric of Object.keys(target.quotas) as QuotaMetric[]) {
    const used = Number(currentUsage[metric] || 0);
    const limit = target.quotas[metric];
    if (used > limit) {
      over.push({ metric, current: used, new_limit: limit, mode: 'read_only_over_limit' });
    }
  }

  return {
    data_deleted: false,
    over_limit_metrics: over,
  };
}

const ensuredDbs = new WeakSet<object>();

export async function ensureHubEntitlementsSchema(db: EcoDB): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS ec_workspace_quotas (
        workspace_id TEXT NOT NULL,
        period_key TEXT NOT NULL,
        metric TEXT NOT NULL,
        used_count INTEGER NOT NULL DEFAULT 0,
        limit_count INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (workspace_id, period_key, metric)
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS ec_quota_ledger (
        idempotency_key TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL,
        period_key TEXT NOT NULL,
        metric TEXT NOT NULL,
        delta INTEGER NOT NULL,
        actor_id TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )
    `)
    .run();

  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

export interface ConsumeQuotaResult {
  allowed: boolean;
  deduplicated: boolean;
  used_count: number;
  limit_count: number;
  remaining: number;
  error?: string;
}

/**
 * Concurrency-safe, idempotent server-side quota consumption.
 * - Retries with the same idempotency_key never double-count.
 * - Two concurrent operations competing for the last remaining unit allow strictly ONE.
 */
export async function consumeWorkspaceQuota(
  db: EcoDB,
  args: {
    workspaceId: string;
    periodKey: string;
    metric: QuotaMetric;
    limitCount: number;
    amount?: number;
    idempotencyKey: string;
    actorId: string;
    nowMs?: number;
  }
): Promise<ConsumeQuotaResult> {
  await ensureHubEntitlementsSchema(db);
  const amount = Math.max(1, Math.floor(args.amount ?? 1));
  const nowMs = args.nowMs ?? Date.now();
  const scopedKey = `${args.workspaceId}:${args.periodKey}:${args.metric}:${args.idempotencyKey}`;

  // 1. Check idempotency ledger first (prevents double-count on retry)
  const existingLedger = await db
    .prepare('SELECT idempotency_key FROM ec_quota_ledger WHERE idempotency_key = ?')
    .bind(scopedKey)
    .first();

  // Ensure quota row exists with current authoritative limit
  await db
    .prepare(
      `INSERT INTO ec_workspace_quotas (workspace_id, period_key, metric, used_count, limit_count, updated_at)
       VALUES (?, ?, ?, 0, ?, ?)
       ON CONFLICT(workspace_id, period_key, metric) DO UPDATE SET limit_count = excluded.limit_count`
    )
    .bind(args.workspaceId, args.periodKey, args.metric, args.limitCount, nowMs)
    .run();

  if (existingLedger) {
    const row = (await db
      .prepare('SELECT used_count, limit_count FROM ec_workspace_quotas WHERE workspace_id = ? AND period_key = ? AND metric = ?')
      .bind(args.workspaceId, args.periodKey, args.metric)
      .first()) as { used_count: number; limit_count: number };
    return {
      allowed: true,
      deduplicated: true,
      used_count: Number(row?.used_count || 0),
      limit_count: Number(row?.limit_count || args.limitCount),
      remaining: Math.max(0, Number(row?.limit_count || args.limitCount) - Number(row?.used_count || 0)),
    };
  }

  // 2. Claim idempotency key atomically before mutating counter
  const ledgerRes = (await db
    .prepare(
      `INSERT OR IGNORE INTO ec_quota_ledger (idempotency_key, workspace_id, period_key, metric, delta, actor_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(scopedKey, args.workspaceId, args.periodKey, args.metric, amount, args.actorId, nowMs)
    .run()) as { meta?: { changes?: number }; changes?: number };

  const claimed = Number(ledgerRes?.meta?.changes ?? ledgerRes?.changes ?? 0);
  if (claimed !== 1) {
    const row = (await db
      .prepare('SELECT used_count, limit_count FROM ec_workspace_quotas WHERE workspace_id = ? AND period_key = ? AND metric = ?')
      .bind(args.workspaceId, args.periodKey, args.metric)
      .first()) as { used_count: number; limit_count: number };
    return {
      allowed: true,
      deduplicated: true,
      used_count: Number(row?.used_count || 0),
      limit_count: Number(row?.limit_count || args.limitCount),
      remaining: Math.max(0, Number(row?.limit_count || args.limitCount) - Number(row?.used_count || 0)),
    };
  }

  // 3. Atomic bounded increment: strictly rejects concurrent race on last unit!
  const updateRes = (await db
    .prepare(
      `UPDATE ec_workspace_quotas
       SET used_count = used_count + ?, updated_at = ?
       WHERE workspace_id = ? AND period_key = ? AND metric = ? AND (used_count + ?) <= limit_count`
    )
    .bind(amount, nowMs, args.workspaceId, args.periodKey, args.metric, amount)
    .run()) as { meta?: { changes?: number }; changes?: number };

  const updated = Number(updateRes?.meta?.changes ?? updateRes?.changes ?? 0);
  if (updated !== 1) {
    // Release ledger key since quota was rejected
    await db.prepare('DELETE FROM ec_quota_ledger WHERE idempotency_key = ?').bind(scopedKey).run();
    const row = (await db
      .prepare('SELECT used_count, limit_count FROM ec_workspace_quotas WHERE workspace_id = ? AND period_key = ? AND metric = ?')
      .bind(args.workspaceId, args.periodKey, args.metric)
      .first()) as { used_count: number; limit_count: number };
    return {
      allowed: false,
      deduplicated: false,
      used_count: Number(row?.used_count || 0),
      limit_count: Number(row?.limit_count || args.limitCount),
      remaining: Math.max(0, Number(row?.limit_count || args.limitCount) - Number(row?.used_count || 0)),
      error: 'وصلت إلى الحد الأقصى المسموح به في باقتك الحالية دون حذف أي بيانات قائمة',
    };
  }

  const after = (await db
    .prepare('SELECT used_count, limit_count FROM ec_workspace_quotas WHERE workspace_id = ? AND period_key = ? AND metric = ?')
    .bind(args.workspaceId, args.periodKey, args.metric)
    .first()) as { used_count: number; limit_count: number };

  return {
    allowed: true,
    deduplicated: false,
    used_count: Number(after?.used_count || amount),
    limit_count: Number(after?.limit_count || args.limitCount),
    remaining: Math.max(0, Number(after?.limit_count || args.limitCount) - Number(after?.used_count || amount)),
  };
}

/**
 * Handles payment refund cleanly: revokes paid entitlement to 'cancelled'
 * while guaranteeing zero deletion of merchant products/orders/data.
 */
export async function applyRefundEntitlementRevocation(
  db: EcoDB,
  args: { system: string; resourceId: string; actorId: string; nowMs?: number }
): Promise<{ revoked: boolean; data_deleted: false }> {
  const nowMs = args.nowMs ?? Date.now();
  await db
    .prepare(
      `UPDATE ec_entitlements
       SET status = 'cancelled', expires_at = ?, updated_at = ?
       WHERE system = ? AND resource_id = ?`
    )
    .bind(nowMs, nowMs, args.system, args.resourceId)
    .run();
  return { revoked: true, data_deleted: false };
}
