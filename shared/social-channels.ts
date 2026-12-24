// Task 285 (+ internal calendar foundation from 287):
// Shared D Social Channel Specifications, Media Compatibility & Product Drift Rules.
// Works for BOTH standalone businesses (no store required) AND store merchants importing products.
// Never claims external publishing succeeded before official OAuth/API integration (284/286).

export const SOCIAL_CHANNELS = [
  'facebook_page',
  'instagram_business',
  'tiktok_business',
] as const;

export type SocialChannelId = (typeof SOCIAL_CHANNELS)[number];

export type SocialPostStatus =
  | 'draft'
  | 'scheduled_pending_integration'
  | 'cancelled';

export interface SocialChannelSpec {
  id: SocialChannelId;
  labelAr: string;
  labelEn: string;
  composerSupported: boolean;
  externalPublishStatus: 'pending_oauth_review' | 'phase_2_planned';
  maxCaptionLength: number;
  requiresMedia: boolean;
  clickableLinksInCaption: boolean;
  supportedImageExtensions: readonly string[];
  minAspectRatio?: number;
  maxAspectRatio?: number;
  ineligibleBaseReasonAr?: string;
  ineligibleBaseReasonEn?: string;
  integrationNoteAr: string;
  integrationNoteEn: string;
}

export const SOCIAL_CHANNEL_SPECS: Record<SocialChannelId, SocialChannelSpec> = {
  facebook_page: {
    id: 'facebook_page',
    labelAr: 'صفحة فيسبوك',
    labelEn: 'Facebook Page',
    composerSupported: true,
    externalPublishStatus: 'pending_oauth_review',
    maxCaptionLength: 63206,
    requiresMedia: false,
    clickableLinksInCaption: true,
    supportedImageExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
    integrationNoteAr: 'المسودة والمعاينة والتقويم جاهزة محليًا؛ النشر التلقائي ينتظر اعتماد Meta App Review (pages_manage_posts).',
    integrationNoteEn: 'Drafts, preview & calendar are ready; auto-publishing awaits Meta App Review (pages_manage_posts).',
  },
  instagram_business: {
    id: 'instagram_business',
    labelAr: 'إنستجرام للأعمال',
    labelEn: 'Instagram Business',
    composerSupported: true,
    externalPublishStatus: 'pending_oauth_review',
    maxCaptionLength: 2200,
    requiresMedia: true,
    clickableLinksInCaption: false,
    supportedImageExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
    minAspectRatio: 0.8, // 4:5 portrait
    maxAspectRatio: 1.91, // 1.91:1 landscape
    integrationNoteAr: 'المسودة والمعاينة والتقويم جاهزة محليًا؛ النشر التلقائي ينتظر اعتماد Meta App Review (instagram_content_publish).',
    integrationNoteEn: 'Drafts, preview & calendar are ready; auto-publishing awaits Meta App Review (instagram_content_publish).',
  },
  tiktok_business: {
    id: 'tiktok_business',
    labelAr: 'تيك توك للأعمال',
    labelEn: 'TikTok Business',
    composerSupported: false,
    externalPublishStatus: 'phase_2_planned',
    maxCaptionLength: 2200,
    requiresMedia: true,
    clickableLinksInCaption: false,
    supportedImageExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
    ineligibleBaseReasonAr: 'قناة تيك توك غير مؤهلة للنشر في المرحلة الأولى (مجدولة في التوسّع 288 وتنتظر اعتماد TikTok Content Posting API).',
    ineligibleBaseReasonEn: 'TikTok is excluded in Phase 1 (scheduled under Task 288 and awaiting TikTok Content Posting API review).',
    integrationNoteAr: 'مجدولة للتوسّع في المرحلة الثانية (Task 288) بعد ربط Meta أولًا.',
    integrationNoteEn: 'Planned for Phase 2 expansion (Task 288) after Meta integration.',
  },
};

export interface MediaValidationResult {
  valid: boolean;
  hasMedia: boolean;
  code:
    | 'ok'
    | 'empty'
    | 'invalid_protocol'
    | 'unsupported_format'
    | 'aspect_ratio_out_of_range';
  reasonAr: string;
  reasonEn: string;
}

const DISALLOWED_MEDIA_EXTENSIONS = [
  '.svg',
  '.pdf',
  '.txt',
  '.html',
  '.htm',
  '.bmp',
  '.ico',
  '.gif',
  '.zip',
  '.exe',
  '.js',
];

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export function validatePublishLinkUrl(raw: string | null | undefined): {
  valid: boolean;
  normalized: string;
  reasonAr?: string;
  reasonEn?: string;
} {
  const value = String(raw || '').trim();
  if (!value) return { valid: true, normalized: '' };
  if (/^(javascript|data|vbscript):/i.test(value)) {
    return {
      valid: false,
      normalized: '',
      reasonAr: 'رابط غير آمن وغير مسموح به للنشر.',
      reasonEn: 'Unsafe link protocol is not allowed.',
    };
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        valid: false,
        normalized: '',
        reasonAr: 'يجب أن يبدأ الرابط بـ https:// ليكون صالحًا للنشر.',
        reasonEn: 'Link must use https:// to be valid for publishing.',
      };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return {
      valid: false,
      normalized: '',
      reasonAr: 'صيغة الرابط غير صحيحة. مثال: https://daidarsoluations.com/...',
      reasonEn: 'Invalid URL format. Example: https://daidarsoluations.com/...',
    };
  }
}

export function validateSocialMedia(input: {
  mediaUrl?: string | null;
  mediaMime?: string | null;
  mediaWidth?: number | null;
  mediaHeight?: number | null;
  channel: SocialChannelId;
}): MediaValidationResult {
  const spec = SOCIAL_CHANNEL_SPECS[input.channel];
  const rawUrl = String(input.mediaUrl || '').trim();
  if (!rawUrl) {
    return {
      valid: !spec.requiresMedia,
      hasMedia: false,
      code: 'empty',
      reasonAr: spec.requiresMedia
        ? `${spec.labelAr} يتطلب صورة متوافقة (JPG / PNG / WEBP) قبل الاعتماد.`
        : '',
      reasonEn: spec.requiresMedia
        ? `${spec.labelEn} requires a compatible image (JPG / PNG / WEBP) before confirmation.`
        : '',
    };
  }

  // Only existing https:// URLs or first-party relative /... assets are permitted (never data: / javascript:)
  const isSafeRelative = rawUrl.startsWith('/') && !rawUrl.startsWith('//');
  let pathname = rawUrl.toLowerCase();
  if (!isSafeRelative) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:') {
        return {
          valid: false,
          hasMedia: true,
          code: 'invalid_protocol',
          reasonAr: 'يجب أن يكون رابط الصورة عبر HTTPS آمن أو من وسائط متجرك الحالية.',
          reasonEn: 'Media URL must use secure HTTPS or an existing first-party store asset.',
        };
      }
      pathname = parsed.pathname.toLowerCase();
    } catch {
      return {
        valid: false,
        hasMedia: true,
        code: 'invalid_protocol',
        reasonAr: 'رابط الصورة غير صالح.',
        reasonEn: 'Invalid media URL.',
      };
    }
  }

  const mime = String(input.mediaMime || '').trim().toLowerCase();
  if (mime && !ALLOWED_IMAGE_MIMES.has(mime)) {
    return {
      valid: false,
      hasMedia: true,
      code: 'unsupported_format',
      reasonAr: `صيغة الوسيط (${mime}) غير متوافقة؛ استخدم JPG أو PNG أو WEBP فقط.`,
      reasonEn: `Media format (${mime}) is incompatible; use JPG, PNG, or WEBP only.`,
    };
  }

  const cleanPath = pathname.split('?')[0].split('#')[0];
  for (const badExt of DISALLOWED_MEDIA_EXTENSIONS) {
    if (cleanPath.endsWith(badExt)) {
      return {
        valid: false,
        hasMedia: true,
        code: 'unsupported_format',
        reasonAr: `صيغة الملف (${badExt}) غير مدعومة للنشر على ${spec.labelAr}؛ استخدم JPG أو PNG أو WEBP.`,
        reasonEn: `File extension (${badExt}) is unsupported on ${spec.labelEn}; use JPG, PNG, or WEBP.`,
      };
    }
  }

  const width = Number(input.mediaWidth || 0);
  const height = Number(input.mediaHeight || 0);
  if (width > 0 && height > 0 && spec.minAspectRatio && spec.maxAspectRatio) {
    const ratio = width / height;
    if (ratio < spec.minAspectRatio || ratio > spec.maxAspectRatio) {
      return {
        valid: false,
        hasMedia: true,
        code: 'aspect_ratio_out_of_range',
        reasonAr: `نسبة أبعاد الصورة (${width}×${height}) خارج النطاق المسموح لـ ${spec.labelAr} (من 4:5 إلى 1.91:1).`,
        reasonEn: `Image aspect ratio (${width}×${height}) is outside ${spec.labelEn} limits (4:5 to 1.91:1).`,
      };
    }
  }

  return { valid: true, hasMedia: true, code: 'ok', reasonAr: '', reasonEn: '' };
}

export interface ChannelEvaluation {
  channel: SocialChannelId;
  selected: boolean;
  eligible: boolean;
  effectiveCaption: string;
  captionLength: number;
  maxCaptionLength: number;
  ineligibleReasonAr: string;
  ineligibleReasonEn: string;
  warningsAr: string[];
  warningsEn: string[];
  externalPublishStatus: SocialChannelSpec['externalPublishStatus'];
}

export function evaluateSocialChannel(input: {
  channel: SocialChannelId;
  selected: boolean;
  baseCaption: string;
  customCaption?: string | null;
  linkUrl?: string | null;
  mediaUrl?: string | null;
  mediaMime?: string | null;
  mediaWidth?: number | null;
  mediaHeight?: number | null;
}): ChannelEvaluation {
  const spec = SOCIAL_CHANNEL_SPECS[input.channel];
  const effectiveCaption = String(
    input.customCaption && input.customCaption.trim() ? input.customCaption : input.baseCaption || ''
  ).trim();
  const warningsAr: string[] = [];
  const warningsEn: string[] = [];

  if (!spec.composerSupported) {
    return {
      channel: input.channel,
      selected: input.selected,
      eligible: false,
      effectiveCaption,
      captionLength: effectiveCaption.length,
      maxCaptionLength: spec.maxCaptionLength,
      ineligibleReasonAr: spec.ineligibleBaseReasonAr || 'القناة غير متاحة حاليًا.',
      ineligibleReasonEn: spec.ineligibleBaseReasonEn || 'Channel is not currently enabled.',
      warningsAr,
      warningsEn,
      externalPublishStatus: spec.externalPublishStatus,
    };
  }

  const linkCheck = validatePublishLinkUrl(input.linkUrl);
  if (!linkCheck.valid) {
    return {
      channel: input.channel,
      selected: input.selected,
      eligible: false,
      effectiveCaption,
      captionLength: effectiveCaption.length,
      maxCaptionLength: spec.maxCaptionLength,
      ineligibleReasonAr: linkCheck.reasonAr || 'الرابط غير صالح.',
      ineligibleReasonEn: linkCheck.reasonEn || 'Invalid link URL.',
      warningsAr,
      warningsEn,
      externalPublishStatus: spec.externalPublishStatus,
    };
  }

  if (linkCheck.normalized && !spec.clickableLinksInCaption) {
    warningsAr.push('الروابط داخل وصف إنستجرام لا تظهر قابلة للنقر — يُنصح بالإشارة إلى رابط المتجر في البايو.');
    warningsEn.push('Links inside Instagram captions are not clickable — consider pointing shoppers to your bio link.');
  }

  const mediaCheck = validateSocialMedia({
    mediaUrl: input.mediaUrl,
    mediaMime: input.mediaMime,
    mediaWidth: input.mediaWidth,
    mediaHeight: input.mediaHeight,
    channel: input.channel,
  });
  if (!mediaCheck.valid) {
    return {
      channel: input.channel,
      selected: input.selected,
      eligible: false,
      effectiveCaption,
      captionLength: effectiveCaption.length,
      maxCaptionLength: spec.maxCaptionLength,
      ineligibleReasonAr: mediaCheck.reasonAr,
      ineligibleReasonEn: mediaCheck.reasonEn,
      warningsAr,
      warningsEn,
      externalPublishStatus: spec.externalPublishStatus,
    };
  }

  if (!effectiveCaption && !mediaCheck.hasMedia) {
    return {
      channel: input.channel,
      selected: input.selected,
      eligible: false,
      effectiveCaption,
      captionLength: 0,
      maxCaptionLength: spec.maxCaptionLength,
      ineligibleReasonAr: 'أدخل نص المنشور أو أرفق صورة متوافقة قبل الاعتماد.',
      ineligibleReasonEn: 'Provide a caption or compatible image before confirming.',
      warningsAr,
      warningsEn,
      externalPublishStatus: spec.externalPublishStatus,
    };
  }

  if (effectiveCaption.length > spec.maxCaptionLength) {
    return {
      channel: input.channel,
      selected: input.selected,
      eligible: false,
      effectiveCaption,
      captionLength: effectiveCaption.length,
      maxCaptionLength: spec.maxCaptionLength,
      ineligibleReasonAr: `طول النص (${effectiveCaption.length}) يتجاوز الحد الأقصى لـ ${spec.labelAr} (${spec.maxCaptionLength} حرفًا).`,
      ineligibleReasonEn: `Caption length (${effectiveCaption.length}) exceeds ${spec.labelEn} limit (${spec.maxCaptionLength} chars).`,
      warningsAr,
      warningsEn,
      externalPublishStatus: spec.externalPublishStatus,
    };
  }

  return {
    channel: input.channel,
    selected: input.selected,
    eligible: true,
    effectiveCaption,
    captionLength: effectiveCaption.length,
    maxCaptionLength: spec.maxCaptionLength,
    ineligibleReasonAr: '',
    ineligibleReasonEn: '',
    warningsAr,
    warningsEn,
    externalPublishStatus: spec.externalPublishStatus,
  };
}

export interface ProductDriftResult {
  status: 'none' | 'ok' | 'deleted' | 'price_changed';
  snapshotPrice: number | null;
  livePrice: number | null;
  currency: string | null;
  messageAr: string;
  messageEn: string;
}

export function checkImportedProductDrift(input: {
  sourceProductId?: string | null;
  snapshotPrice?: number | null;
  snapshotCurrency?: string | null;
  liveProduct: { id: string; name: string; price: number; currency?: string; active?: number | boolean } | null | undefined;
}): ProductDriftResult {
  if (!input.sourceProductId) {
    return {
      status: 'none',
      snapshotPrice: null,
      livePrice: null,
      currency: null,
      messageAr: '',
      messageEn: '',
    };
  }

  if (!input.liveProduct || input.liveProduct.active === 0 || input.liveProduct.active === false) {
    return {
      status: 'deleted',
      snapshotPrice: input.snapshotPrice ?? null,
      livePrice: null,
      currency: input.snapshotCurrency || 'EGP',
      messageAr: 'المنتج المستورد تم حذفه أو إيقافه من المتجر! يرجى فصله عن المسودة أو اختيار منتج آخر قبل التأكيد.',
      messageEn: 'The imported store product was deleted or deactivated! Detach or pick another product before confirming.',
    };
  }

  const snap = input.snapshotPrice != null ? Number(input.snapshotPrice) : null;
  const live = Number(input.liveProduct.price);
  const currency = input.liveProduct.currency || input.snapshotCurrency || 'EGP';
  if (snap !== null && Number.isFinite(snap) && Number.isFinite(live) && Math.abs(snap - live) > 0.001) {
    return {
      status: 'price_changed',
      snapshotPrice: snap,
      livePrice: live,
      currency,
      messageAr: `تغيّر سعر المنتج في المتجر من ${snap} إلى ${live} ${currency} منذ استيراده! حدّث السعر داخل المنشور قبل التأكيد.`,
      messageEn: `Product price changed in your store from ${snap} to ${live} ${currency} since import! Sync the updated price before confirming.`,
    };
  }

  return {
    status: 'ok',
    snapshotPrice: snap,
    livePrice: live,
    currency,
    messageAr: '',
    messageEn: '',
  };
}
