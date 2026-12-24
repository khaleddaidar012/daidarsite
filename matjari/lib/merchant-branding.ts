import type { EcoDB } from '../../shared/ecosystem';
import type { Actor } from './auth';
import { getStorePlan, storePlanFromNotes, type StorePlanId } from './subscription-plans';
import { hasActivePaidSubscription, parseSubscriptionNotes } from './store-status';

export interface EffectiveStoreBranding {
  eligible: boolean;
  hide_daidar_branding_requested: boolean;
  hide_daidar_branding_effective: boolean;
  fallback_active: boolean;
  custom_footer_text: string;
  plan_id: StorePlanId | null;
}

const ensuredDbs = new WeakSet<object>();

export async function ensureMerchantBrandingSchema(db: EcoDB): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS store_branding_settings (
        store_id TEXT PRIMARY KEY,
        hide_daidar_branding INTEGER NOT NULL DEFAULT 0,
        custom_footer_text TEXT NOT NULL DEFAULT '',
        updated_by TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
    .run();
  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

export function sanitizeFooterText(input: unknown, maxLength = 120): string {
  if (typeof input !== 'string') return '';
  let text = input
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/?[a-zA-Z!][^>]*>/g, ' ')
    .replace(/javascript\s*:/gi, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length > maxLength) text = text.slice(0, maxLength).trim();
  return text;
}

/**
 * Resolves server-authoritative Remove Branding entitlement from the latest
 * subscription row. Guarantees automatic fallback to Daidar branding when a
 * subscription expires, cancels, suspends, or downgrades.
 */
export function resolveRemoveBrandingEntitlement(
  subscription: any | null | undefined,
  nowMs = Date.now()
): { eligible: boolean; planId: StorePlanId | null } {
  if (!subscription) return { eligible: false, planId: null };

  const activePaid = hasActivePaidSubscription(1, 1, subscription, nowMs);
  const parsedNotes = parseSubscriptionNotes(subscription.notes);
  const planFromNotes = storePlanFromNotes(subscription.notes);

  let resolvedPlan = planFromNotes;
  if (!resolvedPlan && typeof subscription.plan_name === 'string') {
    const lower = subscription.plan_name.toLowerCase();
    if (lower.includes('ذهبي') || lower.includes('gold')) {
      resolvedPlan = getStorePlan('gold');
    } else if (lower.includes('فضي') || lower.includes('silver')) {
      resolvedPlan = getStorePlan('silver');
    } else if (lower.includes('أساسي') || lower.includes('basic')) {
      resolvedPlan = getStorePlan('basic');
    }
  }

  const explicitFeatureGranted = Boolean(
    parsedNotes &&
      Array.isArray((parsedNotes as any).features) &&
      (parsedNotes as any).features.includes('remove_branding')
  );

  const planSupports = Boolean(resolvedPlan?.removeBranding) || explicitFeatureGranted;
  return {
    eligible: activePaid && planSupports,
    planId: resolvedPlan?.id ?? null,
  };
}

export function resolveEffectiveStoreBranding(
  subscription: any | null | undefined,
  settingsRow: { hide_daidar_branding?: number; custom_footer_text?: string } | null | undefined,
  nowMs = Date.now()
): EffectiveStoreBranding {
  const { eligible, planId } = resolveRemoveBrandingEntitlement(subscription, nowMs);
  const requested = Number(settingsRow?.hide_daidar_branding || 0) === 1;
  const effective = eligible && requested;
  return {
    eligible,
    hide_daidar_branding_requested: requested,
    hide_daidar_branding_effective: effective,
    fallback_active: requested && !eligible,
    custom_footer_text: sanitizeFooterText(settingsRow?.custom_footer_text || '', 120),
    plan_id: planId,
  };
}

function canManageStore(actor: Actor | null | undefined, storeId: string): boolean {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  return actor.role === 'merchant' && actor.store_id === storeId;
}

export async function merchantBrandingRoutes(
  request: Request,
  db: EcoDB,
  actor: Actor | null | undefined,
  path: string,
  headers: Record<string, string>,
  nowMs = Date.now()
): Promise<Response | null> {
  const match = path.match(/^stores\/([^/]+)\/branding$/);
  if (!match) return null;

  const storeId = decodeURIComponent(match[1]);
  const method = request.method;
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...headers, 'Cache-Control': 'no-store' },
    });

  await ensureMerchantBrandingSchema(db);

  const storeRow = await db.prepare('SELECT id FROM stores WHERE id = ?').bind(storeId).first();
  if (!storeRow) {
    return json({ success: false, error: 'المتجر غير موجود' }, 404);
  }

  const subRow = await db
    .prepare('SELECT * FROM subscriptions WHERE store_id = ? ORDER BY created_at DESC LIMIT 1')
    .bind(storeId)
    .first();

  const settingsRow = (await db
    .prepare('SELECT hide_daidar_branding, custom_footer_text FROM store_branding_settings WHERE store_id = ?')
    .bind(storeId)
    .first()) as { hide_daidar_branding?: number; custom_footer_text?: string } | null;

  if (method === 'GET') {
    const branding = resolveEffectiveStoreBranding(subRow, settingsRow, nowMs);
    return json({ success: true, branding });
  }

  if (method === 'PUT') {
    if (!canManageStore(actor, storeId)) {
      return json({ success: false, error: 'غير مصرح لك بتعديل إعدادات علامة هذا المتجر' }, 403);
    }

    const body = (await request.json().catch(() => null)) as any;
    if (!body || typeof body !== 'object') {
      return json({ success: false, error: 'بيانات الإعداد غير صالحة' }, 400);
    }

    const wantHide = Boolean(body.hide_daidar_branding);
    const customFooter = sanitizeFooterText(body.custom_footer_text ?? '', 120);
    const { eligible } = resolveRemoveBrandingEntitlement(subRow, nowMs);

    // Server-side entitlement gate: prevent client-side bypass!
    if (wantHide && !eligible) {
      return json(
        {
          success: false,
          error: 'ميزة إخفاء علامة دعيدر من واجهة المتجر متاحة للباقة الذهبية الفعّالة فقط.',
          code: 'BRANDING_ENTITLEMENT_REQUIRED',
        },
        403
      );
    }

    await db
      .prepare(
        `INSERT INTO store_branding_settings (store_id, hide_daidar_branding, custom_footer_text, updated_by, updated_at)
         VALUES (?, ?, ?, ?, datetime('now'))
         ON CONFLICT(store_id) DO UPDATE SET
           hide_daidar_branding = excluded.hide_daidar_branding,
           custom_footer_text = excluded.custom_footer_text,
           updated_by = excluded.updated_by,
           updated_at = datetime('now')`
      )
      .bind(storeId, wantHide ? 1 : 0, customFooter, actor!.id)
      .run();

    const updatedRow = (await db
      .prepare('SELECT hide_daidar_branding, custom_footer_text FROM store_branding_settings WHERE store_id = ?')
      .bind(storeId)
      .first()) as { hide_daidar_branding?: number; custom_footer_text?: string } | null;

    return json({
      success: true,
      branding: resolveEffectiveStoreBranding(subRow, updatedRow, nowMs),
    });
  }

  return null;
}
