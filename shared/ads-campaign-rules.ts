// Task 289: D Ads Campaign Draft, Budget Cap, Currency, Payment Method & URL Safety Rules.
// Starts with Meta Ads; supports BOTH standalone businesses (no store) and store product import.
// Strictly separates Daidar platform fees (0) from Merchant ad spend paid directly to Meta.
// Saving or reviewing a draft NEVER launches an active campaign or deducts any money.

export const ADS_PROVIDERS = ['meta_ads', 'google_ads', 'tiktok_ads'] as const;
export type AdsProviderId = (typeof ADS_PROVIDERS)[number];

export const ADS_OBJECTIVES = ['traffic', 'messages', 'sales', 'awareness'] as const;
export type AdsObjectiveId = (typeof ADS_OBJECTIVES)[number];

export const ADS_CURRENCIES = ['EGP', 'SAR', 'AED', 'JOD', 'USD'] as const;
export type AdsCurrency = (typeof ADS_CURRENCIES)[number];

export const ADS_COUNTRIES = [
  { code: 'EG', labelAr: 'مصر', labelEn: 'Egypt', defaultCurrency: 'EGP' as AdsCurrency },
  { code: 'SA', labelAr: 'السعودية', labelEn: 'Saudi Arabia', defaultCurrency: 'SAR' as AdsCurrency },
  { code: 'JO', labelAr: 'الأردن', labelEn: 'Jordan', defaultCurrency: 'JOD' as AdsCurrency },
  { code: 'AE', labelAr: 'الإمارات', labelEn: 'UAE', defaultCurrency: 'AED' as AdsCurrency },
  { code: 'KW', labelAr: 'الكويت', labelEn: 'Kuwait', defaultCurrency: 'USD' as AdsCurrency },
] as const;

export const ADS_MIN_DAILY_BUDGET: Record<AdsCurrency, number> = {
  EGP: 60,
  SAR: 5,
  AED: 5,
  JOD: 1,
  USD: 1,
};

export interface AdsObjectiveSpec {
  id: AdsObjectiveId;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  requiresDestinationUrl: boolean;
  recommendsTracking: boolean;
}

export const ADS_OBJECTIVE_SPECS: Record<AdsObjectiveId, AdsObjectiveSpec> = {
  traffic: {
    id: 'traffic',
    labelAr: 'زيارات الموقع أو المتجر',
    labelEn: 'Website / Store Traffic',
    descAr: 'جلب زوار مهتمين إلى رابط منتجك أو صفحة الهبوط.',
    descEn: 'Drive interested visitors to your product page or landing URL.',
    requiresDestinationUrl: true,
    recommendsTracking: true,
  },
  messages: {
    id: 'messages',
    labelAr: 'رسائل واتساب وماسنجر',
    labelEn: 'WhatsApp & Messenger Inquiries',
    descAr: 'مناسب للأنشطة الخدمية والمحلات حتى بدون متجر إلكتروني.',
    descEn: 'Ideal for service businesses and local shops even without an online store.',
    requiresDestinationUrl: false,
    recommendsTracking: false,
  },
  sales: {
    id: 'sales',
    labelAr: 'تحويلات ومبيعات المتجر',
    labelEn: 'Store Conversions & Sales',
    descAr: 'استهداف العملاء الأقرب لإتمام الطلب مع ربط بكسل التتبع.',
    descEn: 'Optimize for completed orders when paired with your tracking pixel.',
    requiresDestinationUrl: true,
    recommendsTracking: true,
  },
  awareness: {
    id: 'awareness',
    labelAr: 'الانتشار والوعي بالعلامة',
    labelEn: 'Brand Awareness & Reach',
    descAr: 'الوصول لأكبر عدد من العملاء داخل مدينتك أو دولتك.',
    descEn: 'Maximize reach across your target city or country.',
    requiresDestinationUrl: false,
    recommendsTracking: false,
  },
};

export interface AdsProviderSpec {
  id: AdsProviderId;
  labelAr: string;
  labelEn: string;
  wizardEnabled: boolean;
  integrationStatus: 'pending_meta_oauth' | 'phase_2_planned';
  noteAr: string;
  noteEn: string;
}

export const ADS_PROVIDER_SPECS: Record<AdsProviderId, AdsProviderSpec> = {
  meta_ads: {
    id: 'meta_ads',
    labelAr: 'إعلانات ميتا (فيسبوك وإنستجرام)',
    labelEn: 'Meta Ads (Facebook & Instagram)',
    wizardEnabled: true,
    integrationStatus: 'pending_meta_oauth',
    noteAr: 'معالج المسودات وفحص الميزانية وسقف الإنفاق جاهز محليًا؛ الإطلاق الفعلي ينتظر ربط Meta Marketing API واعتماد الصلاحيات (284/290).',
    noteEn: 'Draft wizard, budget caps & safety checks are live; real ad launching awaits Meta Marketing API OAuth & review (284/290).',
  },
  google_ads: {
    id: 'google_ads',
    labelAr: 'إعلانات جوجل (Google Ads)',
    labelEn: 'Google Ads',
    wizardEnabled: false,
    integrationStatus: 'phase_2_planned',
    noteAr: 'مجدولة في المرحلة الثانية (292) بعد إتمام ربط Meta Marketing API.',
    noteEn: 'Scheduled in Phase 2 (Task 292) after Meta Marketing API integration.',
  },
  tiktok_ads: {
    id: 'tiktok_ads',
    labelAr: 'إعلانات تيك توك (TikTok Ads)',
    labelEn: 'TikTok Ads',
    wizardEnabled: false,
    integrationStatus: 'phase_2_planned',
    noteAr: 'مجدولة في المرحلة الثانية (292) بعد إتمام ربط Meta Marketing API.',
    noteEn: 'Scheduled in Phase 2 (Task 292) after Meta Marketing API integration.',
  },
};

export type AdsBlockerCode =
  | 'PROVIDER_NOT_ENABLED'
  | 'AD_ACCOUNT_MISSING'
  | 'PAGE_MISSING'
  | 'PAYMENT_METHOD_MISSING'
  | 'CURRENCY_MISMATCH'
  | 'BUDGET_BELOW_MINIMUM'
  | 'INVALID_DURATION'
  | 'SPEND_CAP_TOO_LOW'
  | 'INVALID_DESTINATION_URL'
  | 'DESTINATION_URL_UNREACHABLE'
  | 'INVALID_CREATIVE_MEDIA'
  | 'HEADLINE_OR_TEXT_MISSING';

export interface AdsBlocker {
  code: AdsBlockerCode;
  messageAr: string;
  messageEn: string;
}

export interface AdsValidationInput {
  provider: AdsProviderId;
  adAccountRef?: string | null;
  adAccountCurrency?: string | null;
  adAccountHasPaymentMethod?: boolean;
  pageRef?: string | null;
  objective: AdsObjectiveId;
  currency: AdsCurrency;
  dailyBudget: number;
  durationDays: number;
  spendCap?: number | null;
  headline?: string | null;
  primaryText?: string | null;
  creativeUrl?: string | null;
  destinationUrl?: string | null;
  destinationReachable?: boolean | null; // optional live check result from backend
  trackingPixelId?: string | null;
}

export interface AdsCostBreakdown {
  currency: AdsCurrency;
  dailyBudget: number;
  durationDays: number;
  merchantAdBudgetTotal: number;
  spendCap: number;
  daidarPlatformFee: 0;
  minDailyBudget: number;
  actualSpent: 0;
}

export interface AdsPreflightResult {
  readyForSubmission: boolean;
  blockers: AdsBlocker[];
  warningsAr: string[];
  warningsEn: string[];
  cost: AdsCostBreakdown;
}

const BAD_MEDIA_EXTS = ['.svg', '.pdf', '.txt', '.html', '.htm', '.bmp', '.ico', '.zip', '.exe', '.js'];

export function validateAdsDestinationUrl(raw: string | null | undefined, required: boolean): {
  valid: boolean;
  normalized: string;
  reasonAr?: string;
  reasonEn?: string;
} {
  const val = String(raw || '').trim();
  if (!val) {
    if (required) {
      return {
        valid: false,
        normalized: '',
        reasonAr: 'هذا الهدف الإعلاني يتطلب رابط وجهة صالحًا يبدأ بـ https://.',
        reasonEn: 'This ad objective requires a valid https:// destination URL.',
      };
    }
    return { valid: true, normalized: '' };
  }

  if (/^(javascript|data|vbscript):/i.test(val)) {
    return {
      valid: false,
      normalized: '',
      reasonAr: 'رابط الوجهة غير آمن ومرفوض.',
      reasonEn: 'Unsafe destination URL protocol.',
    };
  }

  try {
    const parsed = new URL(val);
    if (parsed.protocol !== 'https:') {
      return {
        valid: false,
        normalized: '',
        reasonAr: 'يجب أن يكون رابط وجهة الإعلان عبر HTTPS آمن فقط.',
        reasonEn: 'Ad destination URL must use secure HTTPS.',
      };
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      !host.includes('.')
    ) {
      return {
        valid: false,
        normalized: '',
        reasonAr: 'رابط الوجهة محلي أو غير عام ولا يمكن استخدامه في حملة إعلانية.',
        reasonEn: 'Destination URL is local/private and cannot be used in a public ad campaign.',
      };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return {
      valid: false,
      normalized: '',
      reasonAr: 'صيغة رابط الوجهة غير صالحة. مثال: https://daidarsoluations.com/...',
      reasonEn: 'Malformed destination URL. Example: https://daidarsoluations.com/...',
    };
  }
}

export function validateAdsCreativeUrl(raw: string | null | undefined): {
  valid: boolean;
  normalized: string;
  reasonAr?: string;
  reasonEn?: string;
} {
  const val = String(raw || '').trim();
  if (!val) return { valid: true, normalized: '' };
  const isSafeRel = val.startsWith('/') && !val.startsWith('//');
  let pathname = val.toLowerCase();
  if (!isSafeRel) {
    try {
      const parsed = new URL(val);
      if (parsed.protocol !== 'https:') {
        return {
          valid: false,
          normalized: '',
          reasonAr: 'يجب أن يكون رابط صورة الإعلان عبر HTTPS آمن أو من وسائط متجرك الحالية.',
          reasonEn: 'Ad creative image URL must use HTTPS or an existing store media asset.',
        };
      }
      pathname = parsed.pathname.toLowerCase();
    } catch {
      return {
        valid: false,
        normalized: '',
        reasonAr: 'رابط صورة الإعلان غير صالح.',
        reasonEn: 'Invalid creative image URL.',
      };
    }
  }
  const clean = pathname.split('?')[0].split('#')[0];
  for (const ext of BAD_MEDIA_EXTS) {
    if (clean.endsWith(ext)) {
      return {
        valid: false,
        normalized: '',
        reasonAr: `صيغة الملف (${ext}) غير مدعومة كصورة إعلان؛ استخدم JPG أو PNG أو WEBP فقط.`,
        reasonEn: `File extension (${ext}) is unsupported for ad creatives; use JPG, PNG, or WEBP only.`,
      };
    }
  }
  return { valid: true, normalized: val };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function evaluateAdsCampaign(input: AdsValidationInput): AdsPreflightResult {
  const blockers: AdsBlocker[] = [];
  const warningsAr: string[] = [];
  const warningsEn: string[] = [];

  const providerSpec = ADS_PROVIDER_SPECS[input.provider] || ADS_PROVIDER_SPECS.meta_ads;
  const objectiveSpec = ADS_OBJECTIVE_SPECS[input.objective] || ADS_OBJECTIVE_SPECS.traffic;
  const currency: AdsCurrency = (ADS_CURRENCIES as readonly string[]).includes(input.currency)
    ? input.currency
    : 'EGP';
  const minDaily = ADS_MIN_DAILY_BUDGET[currency];

  const daily = Number.isFinite(Number(input.dailyBudget)) ? round2(Math.max(0, Number(input.dailyBudget))) : 0;
  const days = Number.isFinite(Number(input.durationDays)) ? Math.round(Number(input.durationDays)) : 0;
  const totalBudget = round2(daily * Math.max(0, days));
  const effectiveSpendCap =
    input.spendCap != null && Number.isFinite(Number(input.spendCap)) && Number(input.spendCap) > 0
      ? round2(Number(input.spendCap))
      : totalBudget;

  if (!providerSpec.wizardEnabled) {
    blockers.push({
      code: 'PROVIDER_NOT_ENABLED',
      messageAr: providerSpec.noteAr,
      messageEn: providerSpec.noteEn,
    });
  }

  if (!String(input.adAccountRef || '').trim()) {
    blockers.push({
      code: 'AD_ACCOUNT_MISSING',
      messageAr: 'حدد معرّف أو اسم الحساب الإعلاني للتاجر على Meta أولًا.',
      messageEn: 'Select or enter the merchant Meta Ad Account reference first.',
    });
  }

  if (!String(input.pageRef || '').trim()) {
    blockers.push({
      code: 'PAGE_MISSING',
      messageAr: 'حدد صفحة فيسبوك المرتبطة بالحملة الإعلانية.',
      messageEn: 'Specify the Facebook Page associated with this ad campaign.',
    });
  }

  if (!input.adAccountHasPaymentMethod) {
    blockers.push({
      code: 'PAYMENT_METHOD_MISSING',
      messageAr: 'لا توجد وسيلة دفع مفعّلة على الحساب الإعلاني للتاجر لدى Meta — أضف وسيلة دفع في Meta Business قبل الإطلاق.',
      messageEn: 'No active payment method on the merchant Meta Ad Account — add billing inside Meta Business before launch.',
    });
  }

  const acctCurrency = String(input.adAccountCurrency || '').trim().toUpperCase();
  if (acctCurrency && acctCurrency !== currency) {
    blockers.push({
      code: 'CURRENCY_MISMATCH',
      messageAr: `اختلاف العملة: عملة الحساب الإعلاني (${acctCurrency}) تختلف عن عملة ميزانية الحملة (${currency}). وحّد العملة لتجنب أخطاء الصرف.`,
      messageEn: `Currency mismatch: Ad account billing currency (${acctCurrency}) differs from campaign currency (${currency}). Align currencies to avoid spend errors.`,
    });
  }

  if (daily < minDaily) {
    blockers.push({
      code: 'BUDGET_BELOW_MINIMUM',
      messageAr: `الميزانية اليومية (${daily} ${currency}) أقل من الحد الأدنى المسموح (${minDaily} ${currency}/يوم).`,
      messageEn: `Daily budget (${daily} ${currency}) is below the minimum allowed (${minDaily} ${currency}/day).`,
    });
  }

  if (days < 1 || days > 90) {
    blockers.push({
      code: 'INVALID_DURATION',
      messageAr: 'مدة الحملة يجب أن تكون بين يوم واحد و90 يومًا بحد أقصى.',
      messageEn: 'Campaign duration must be between 1 and 90 days.',
    });
  }

  if (effectiveSpendCap < daily || (totalBudget > 0 && effectiveSpendCap < totalBudget)) {
    blockers.push({
      code: 'SPEND_CAP_TOO_LOW',
      messageAr: `سقف الإنفاق (${effectiveSpendCap} ${currency}) أقل من الميزانية الإجمالية للحملة (${totalBudget} ${currency}).`,
      messageEn: `Spend cap (${effectiveSpendCap} ${currency}) cannot be lower than total campaign budget (${totalBudget} ${currency}).`,
    });
  }

  const destCheck = validateAdsDestinationUrl(input.destinationUrl, objectiveSpec.requiresDestinationUrl);
  if (!destCheck.valid) {
    blockers.push({
      code: 'INVALID_DESTINATION_URL',
      messageAr: destCheck.reasonAr || 'رابط الوجهة غير صالح.',
      messageEn: destCheck.reasonEn || 'Invalid destination URL.',
    });
  } else if (destCheck.normalized && input.destinationReachable === false) {
    blockers.push({
      code: 'DESTINATION_URL_UNREACHABLE',
      messageAr: 'رابط وجهة الإعلان معطّل أو لا يستجيب (404/خطأ اتصال) — أصلح الرابط قبل صرف أي ميزانية إعلانية.',
      messageEn: 'Ad destination URL is broken or unreachable — fix the landing URL before spending budget.',
    });
  }

  const creativeCheck = validateAdsCreativeUrl(input.creativeUrl);
  if (!creativeCheck.valid) {
    blockers.push({
      code: 'INVALID_CREATIVE_MEDIA',
      messageAr: creativeCheck.reasonAr || 'وسيط الإعلان غير متوافق.',
      messageEn: creativeCheck.reasonEn || 'Incompatible ad creative media.',
    });
  }

  if (!String(input.headline || '').trim() || !String(input.primaryText || '').trim()) {
    blockers.push({
      code: 'HEADLINE_OR_TEXT_MISSING',
      messageAr: 'أدخل عنوان الإعلان والنص الأساسي قبل اعتماد المسودة.',
      messageEn: 'Enter both an ad headline and primary text before confirming.',
    });
  }

  if (objectiveSpec.recommendsTracking && !String(input.trackingPixelId || '').trim()) {
    warningsAr.push('لم يُحدَّد معرّف Meta Pixel للتتبع بعد — يمكنك حفظ المسودة الآن وربط البكسل لاحقًا لقياس المبيعات بدقة.');
    warningsEn.push('No Meta Pixel ID configured yet — you can save the draft now and link a Pixel later for conversion tracking.');
  }

  return {
    readyForSubmission: blockers.length === 0,
    blockers,
    warningsAr,
    warningsEn,
    cost: {
      currency,
      dailyBudget: daily,
      durationDays: Math.max(0, days),
      merchantAdBudgetTotal: totalBudget,
      spendCap: effectiveSpendCap,
      daidarPlatformFee: 0,
      minDailyBudget: minDaily,
      actualSpent: 0,
    },
  };
}
