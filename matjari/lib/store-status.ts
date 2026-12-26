import { storePlanName } from './subscription-plans';

export const TRIAL_DURATION_DAYS = 14;
export const SOFT_DELETE_RETENTION_DAYS = 30;

export type StoreSubscription =
  | {
      status?: string;
      start_date?: string | null;
      end_date?: string | null;
      plan_name?: string;
      price?: number | string;
      notes?: string;
    }
  | null
  | undefined;

export function freeStorePlanName(ar = true) {
  return ar ? 'الباقة المجانية' : 'Free Plan';
}

export function trialStorePlanName(ar = true) {
  return ar ? 'الفترة التجريبية المجانية (14 يومًا)' : '14-Day Free Trial';
}

export function parseSubscriptionNotes(notes: unknown): Record<string, any> {
  if (typeof notes !== 'string' || !notes.trim()) return {};
  try {
    const parsed = JSON.parse(notes);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function isTrialStoreSubscription(subscription: StoreSubscription): boolean {
  if (!subscription) return false;
  if (subscription.status === 'trial') return true;
  const notes = parseSubscriptionNotes(subscription.notes);
  return notes.is_trial === true || notes.trial_source !== undefined;
}

export function isPaidStoreSubscription(subscription: StoreSubscription): boolean {
  if (!subscription) return false;
  if (
    subscription.status === 'awaiting_activation' ||
    subscription.status === 'unsubscribed' ||
    subscription.status === 'cancelled' ||
    subscription.status === 'trial'
  ) {
    return false;
  }
  if (subscription.plan_name === 'D_hub' && subscription.status === 'active') {
    try {
      const meta=JSON.parse(subscription.notes || '{}')
      if (meta.payment_provider==='dhub' && /^dhub-[0-9a-f-]{36}$/.test(meta.dhub_id)) return true
    } catch { return false }
  }
  const price = Number(subscription.price);
  return Number.isFinite(price) && price > 0;
}

export function parseSubscriptionTimestamp(value: string | null | undefined): number {
  if (typeof value !== 'string' || !value.trim()) return Number.NaN;
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return Date.parse(`${trimmed}T00:00:00.000Z`);
  }
  return Date.parse(trimmed);
}

export function effectiveStoreStatus(
  userActive: number | boolean | null | undefined,
  storeActive: number | boolean | null | undefined,
  subscription: StoreSubscription,
  now = Date.now()
): string {
  if (userActive === 0 || userActive === false) return 'suspended';
  if (storeActive !== 1 && storeActive !== true) return 'awaiting_activation';
  if (!subscription) return 'unsubscribed';
  if (!['active', 'trial'].includes(subscription.status || '')) return subscription.status || 'unsubscribed';
  const start = parseSubscriptionTimestamp(subscription.start_date);
  const end = parseSubscriptionTimestamp(subscription.end_date);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 'awaiting_activation';
  if (start > now) return 'scheduled';
  if (end <= now) return 'expired';
  return subscription.status || 'active';
}

export function storeIsAvailable(status: string) {
  return status === 'active' || status === 'trial';
}

export function hasActivePaidSubscription(
  userActive: number | boolean | null | undefined,
  storeActive: number | boolean | null | undefined,
  subscription: StoreSubscription,
  now = Date.now()
): boolean {
  return (
    isPaidStoreSubscription(subscription) &&
    effectiveStoreStatus(userActive, storeActive, subscription, now) === 'active'
  );
}

export function needsStoreUpgrade(
  userActive: number | boolean | null | undefined,
  storeActive: number | boolean | null | undefined,
  subscription: StoreSubscription,
  now = Date.now()
): boolean {
  return !hasActivePaidSubscription(userActive, storeActive, subscription, now);
}

export function displayStorePlan(subscription: StoreSubscription, ar = true) {
  if (isTrialStoreSubscription(subscription) && !isPaidStoreSubscription(subscription)) {
    return trialStorePlanName(ar);
  }
  if (!isPaidStoreSubscription(subscription)) return freeStorePlanName(ar);
  if(subscription?.plan_name==='D_hub')return 'D_hub'
  const notes = parseSubscriptionNotes(subscription!.notes);
  if (Array.isArray(notes.features) && notes.features.length) {
    return storePlanName(notes.features, ar);
  }
  if (subscription!.plan_name?.includes('واتساب')) return storePlanName(['main_store', 'whatsapp_management'], ar);
  if (subscription!.plan_name?.includes('نسخ') || subscription!.plan_name?.includes('إشعارات')) {
    return storePlanName(['main_store', 'backups'], ar);
  }
  return subscription!.plan_name?.trim() || storePlanName(['main_store'], ar);
}

export function computeRemainingTime(endDate: string | null | undefined, now = Date.now()) {
  const endMs = parseSubscriptionTimestamp(endDate);
  if (!Number.isFinite(endMs)) {
    return { remaining_ms: 0, remaining_days: 0, remaining_hours: 0, is_expired: false };
  }
  const diff = Math.max(0, endMs - now);
  const remaining_hours = Math.ceil(diff / (60 * 60 * 1000));
  const remaining_days = Math.ceil(diff / (24 * 60 * 60 * 1000));
  return {
    remaining_ms: diff,
    remaining_days,
    remaining_hours,
    is_expired: diff <= 0,
  };
}

/**
 * Approved early-upgrade rule (DECISIONS.md):
 * If the store is currently in an active trial (end > now), paid months start AFTER the remaining trial ends
 * so zero trial days are silently wasted, while start_date stays today so the store remains immediately active.
 */
export function computePaidStartFromCurrent(
  currentSub: StoreSubscription,
  now = Date.now()
): { startDate: string; baseMs: number } {
  const todayIso = new Date(now).toISOString().slice(0, 10);
  if (!currentSub) return { startDate: todayIso, baseMs: now };
  const currentEndMs = parseSubscriptionTimestamp(currentSub.end_date);
  const preserveTrial = isTrialStoreSubscription(currentSub) && currentSub.status === 'trial';
  const preservePaid = isPaidStoreSubscription(currentSub) && currentSub.status === 'active';
  if ((preserveTrial || preservePaid) && Number.isFinite(currentEndMs) && currentEndMs > now) {
    return {
      startDate: todayIso,
      baseMs: currentEndMs,
    };
  }
  return { startDate: todayIso, baseMs: now };
}

export function addCalendarMonths(baseMs: number, months: number): string {
  const d = new Date(baseMs);
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, d.getUTCDate()));
  return target.toISOString().slice(0, 10);
}

export function serializeStoreSubscription<T extends Record<string, any>>(
  subscription: T | null | undefined,
  ar = true,
  now = Date.now()
) {
  if (!subscription) return null;
  const paid = isPaidStoreSubscription(subscription);
  const trial = !paid && isTrialStoreSubscription(subscription);
  const showDates = paid || trial;
  const remaining = showDates ? computeRemainingTime(subscription.end_date, now) : null;
  const notes = parseSubscriptionNotes(subscription.notes);
  return {
    ...subscription,
    plan_name: displayStorePlan(subscription, ar),
    is_paid: paid,
    is_trial: trial,
    trial_source: trial ? (notes.trial_source || 'self_publish') : undefined,
    plan_tier: paid ? ('paid' as const) : trial ? ('trial' as const) : ('free' as const),
    start_date: showDates ? (subscription.start_date ?? null) : null,
    end_date: showDates ? (subscription.end_date ?? null) : null,
    remaining_days: remaining ? remaining.remaining_days : null,
    remaining_hours: remaining ? remaining.remaining_hours : null,
    trial_expired: trial && Boolean(remaining?.is_expired || subscription.status === 'expired'),
    trial_warning: trial && Boolean(remaining && !remaining.is_expired && remaining.remaining_days <= 3),
  };
}
