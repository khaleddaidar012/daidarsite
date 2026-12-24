export const STORE_PLANS = {
  basic: {
    id: 'basic',
    nameAr: 'أساسي',
    nameEn: 'Basic',
    monthlyPrice: 200,
    currency: 'EGP',
    activeProductLimit: 100,
    imagesPerProduct: 3,
    themeLimit: 5,
    nonOwnerStaffLimit: 0,
    csvImport: false,
    salesReports: false,
    orderExport: false,
    prioritySupport: false,
    removeBranding: false,
  },
  silver: {
    id: 'silver',
    nameAr: 'فضي',
    nameEn: 'Silver',
    monthlyPrice: 350,
    currency: 'EGP',
    activeProductLimit: 300,
    imagesPerProduct: 3,
    themeLimit: 5,
    nonOwnerStaffLimit: 1,
    csvImport: true,
    salesReports: false,
    orderExport: false,
    prioritySupport: false,
    removeBranding: false,
  },
  gold: {
    id: 'gold',
    nameAr: 'ذهبي',
    nameEn: 'Gold',
    monthlyPrice: 550,
    currency: 'EGP',
    activeProductLimit: 500,
    imagesPerProduct: 3,
    themeLimit: 5,
    nonOwnerStaffLimit: 3,
    csvImport: true,
    salesReports: true,
    orderExport: true,
    prioritySupport: true,
    removeBranding: true,
  },
} as const;

export type StorePlanId = keyof typeof STORE_PLANS;
export type StorePlan = (typeof STORE_PLANS)[StorePlanId];

export function isStorePlanId(value: unknown): value is StorePlanId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(STORE_PLANS, value);
}

export function getStorePlan(planId: unknown): StorePlan | null {
  return isStorePlanId(planId) ? STORE_PLANS[planId] : null;
}

export function storePlanName(features: readonly string[], ar = true): string {
  const tier = features.find((feature) => feature.startsWith('store_plan:'))?.slice('store_plan:'.length);
  const plan = getStorePlan(tier);
  if (plan) return ar ? plan.nameAr : plan.nameEn;

  // Preserve historical names for existing subscriptions until their migration is handled.
  const protection = features.includes('protection_bundle');
  if (protection) return ar ? 'باقة الحماية والمتابعة' : 'Protection & alerts plan';
  if (features.some((feature) => ['backups', 'phone_notifications', 'whatsapp_management'].includes(feature))) {
    return ar ? 'الباقة المخصصة' : 'Custom plan';
  }
  return ar ? 'الباقة الأساسية' : 'Basic plan';
}

export function storePlanFromNotes(notes: unknown): StorePlan | null {
  if (typeof notes !== 'string' || !notes) return null;
  try {
    const value = JSON.parse(notes) as { plan_id?: unknown };
    return getStorePlan(value?.plan_id);
  } catch {
    return null;
  }
}
