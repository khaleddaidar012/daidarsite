export const PRODUCT_BADGE_IDS = ['offer', 'available_today', 'preorder'] as const;
export type ProductBadgeId = (typeof PRODUCT_BADGE_IDS)[number];

export interface ProductBadgeMeta {
  id: ProductBadgeId;
  labelAr: string;
  labelEn: string;
  helperAr: string;
  helperEn: string;
  pillClass: string;
  darkPillClass: string;
  softClass: string;
}

export const PRODUCT_BADGES: Record<ProductBadgeId, ProductBadgeMeta> = {
  offer: {
    id: 'offer',
    labelAr: 'عرض',
    labelEn: 'Offer',
    helperAr: 'شارة تسويقية فقط ولا تغيّر السعر أو تختلق سعرًا سابقًا.',
    helperEn: 'Promotional badge only; does not alter price or invent a prior price.',
    pillClass: 'bg-rose-600 text-white border border-rose-700/30',
    darkPillClass: 'bg-rose-500 text-white border border-rose-300/30',
    softClass: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  available_today: {
    id: 'available_today',
    labelAr: 'متوفر اليوم',
    labelEn: 'Available Today',
    helperAr: 'تظهر للزبائن طوال اليوم الحالي (بتوقيت القاهرة) وتختفي تلقائيًا بنهايته حتى تجددها. ليست وعدًا بتوصيل نفس اليوم.',
    helperEn: 'Shown for today (Cairo date) and expires automatically at day end until refreshed. Not a same-day delivery promise.',
    pillClass: 'bg-emerald-700 text-white border border-emerald-800/30',
    darkPillClass: 'bg-emerald-400 text-slate-950 border border-emerald-300/50',
    softClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  preorder: {
    id: 'preorder',
    labelAr: 'حجز مسبق',
    labelEn: 'Pre-order',
    helperAr: 'شارة توضيحية فقط ولا تنشئ دفعًا تلقائيًا ولا تتجاوز حالة التوفر.',
    helperEn: 'Informational label only; does not trigger auto-payment or override availability.',
    pillClass: 'bg-indigo-700 text-white border border-indigo-800/30',
    darkPillClass: 'bg-indigo-400 text-slate-950 border border-indigo-300/50',
    softClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
};

export function isValidProductBadge(value: unknown): value is ProductBadgeId {
  return typeof value === 'string' && (PRODUCT_BADGE_IDS as readonly string[]).includes(value);
}

export function parseProductBadgeInput(raw: unknown): { valid: boolean; badge: ProductBadgeId | null } {
  if (raw === undefined || raw === null || raw === '') {
    return { valid: true, badge: null };
  }
  if (isValidProductBadge(raw)) {
    return { valid: true, badge: raw };
  }
  return { valid: false, badge: null };
}

export function cairoTodayDate(nowMs = Date.now()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Cairo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(nowMs));
  } catch {
    return new Date(nowMs).toISOString().slice(0, 10);
  }
}

export function resolveEffectiveProductBadge(
  badge: unknown,
  badgeDate?: string | null,
  todayCairo = cairoTodayDate()
): ProductBadgeId | null {
  if (!isValidProductBadge(badge)) return null;
  if (badge === 'available_today') {
    if (!badgeDate || badgeDate !== todayCairo) return null;
  }
  return badge;
}

export function isDailyBadgeExpired(
  badge: unknown,
  badgeDate?: string | null,
  todayCairo = cairoTodayDate()
): boolean {
  return badge === 'available_today' && (!badgeDate || badgeDate !== todayCairo);
}

export function productBadgeLabel(badge: ProductBadgeId, isArabic: boolean): string {
  return isArabic ? PRODUCT_BADGES[badge].labelAr : PRODUCT_BADGES[badge].labelEn;
}
