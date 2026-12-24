// Task 282: Single Source of Truth for Daidar Hub's 16 Services & Access Permissions.
// System keys are immutable and decoupled from marketing labels.

export type HubServiceKey =
  | 'd_store'
  | 'd_flow'
  | 'd_ship'
  | 'd_pay'
  | 'd_inbox'
  | 'd_crm'
  | 'd_social'
  | 'd_ads'
  | 'd_marketing'
  | 'd_analytics'
  | 'd_ai'
  | 'd_booking'
  | 'd_partners'
  | 'd_academy'
  | 'd_community'
  | 'd_tools';

export type ServiceReadiness = 'live' | 'beta' | 'coming_soon' | 'internal_only';
export type ServiceDataOwner = 'store_db' | 'hub_db' | 'ecosystem_db' | 'flow_local';
export type ServiceRole = 'visitor' | 'customer' | 'merchant' | 'partner' | 'platform_admin';

export interface HubServiceDefinition {
  key: HubServiceKey;
  legacySystem: 'store' | 'flow' | 'hub' | 'partners' | 'tools';
  dataOwner: ServiceDataOwner;
  labelAr: string;
  labelEn: string;
  taglineAr: string;
  taglineEn: string;
  readiness: ServiceReadiness;
  countries: readonly string[] | 'ALL';
  requiredRoles: readonly ServiceRole[];
  requiresStore: boolean;
  requiresPaidOrTrialEntitlement: boolean;
  route: (locale: 'ar' | 'en') => string;
}

export const HUB_SERVICE_REGISTRY: readonly HubServiceDefinition[] = [
  {
    key: 'd_store',
    legacySystem: 'store',
    dataOwner: 'store_db',
    labelAr: 'متجري (D Store)',
    labelEn: 'D Store (Matjari)',
    taglineAr: 'متجر إلكتروني متكامل بـ 5 ثيمات وتقييمات وكوبونات وربط واتساب',
    taglineEn: 'Full online storefront with 5 themes, reviews, coupons & WhatsApp orders',
    readiness: 'live',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresStore: false,
    requiresPaidOrTrialEntitlement: false,
    route: (loc) => `/${loc}/hub/stores?view=store_owner`,
  },
  {
    key: 'd_flow',
    legacySystem: 'flow',
    dataOwner: 'flow_local',
    labelAr: 'دعيدر فلو (D Flow)',
    labelEn: 'D Flow (POS & Inventory)',
    taglineAr: 'إدارة المبيعات والمخازن ونقطة البيع للفروع والمحلات',
    taglineEn: 'Point of sale, invoices, and inventory management for retail shops',
    readiness: 'live',
    countries: ['EG', 'SA', 'JO', 'AE'],
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresStore: false,
    requiresPaidOrTrialEntitlement: true,
    route: (loc) => `/${loc}/hub/systems`,
  },
  {
    key: 'd_tools',
    legacySystem: 'tools',
    dataOwner: 'hub_db',
    labelAr: 'أدوات دعيدر (D Tools)',
    labelEn: 'D Tools',
    taglineAr: '20 أداة مجانية للتجار (حاسبات أرباح، QR، فواتير، نماذج Excel)',
    taglineEn: '20 free commerce calculators, QR & invoice generators, Excel templates',
    readiness: 'live',
    countries: 'ALL',
    requiredRoles: ['visitor', 'customer', 'merchant', 'partner', 'platform_admin'],
    requiresStore: false,
    requiresPaidOrTrialEntitlement: false,
    route: (loc) => `/${loc}/tools`,
  },
  {
    key: 'd_partners',
    legacySystem: 'partners',
    dataOwner: 'hub_db',
    labelAr: 'شركاء دعيدر (D Partners)',
    labelEn: 'D Partners',
    taglineAr: 'برنامج التسويق بالعمولة والرتب الخمسة وإنشاء متاجر العملاء',
    taglineEn: 'Affiliate partner program with 5 tiers, referrals & client store onboarding',
    readiness: 'live',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'partner', 'platform_admin'],
    requiresStore: false,
    requiresPaidOrTrialEntitlement: false,
    route: (loc) => `/${loc}/hub/partners`,
  },
  {
    key: 'd_academy',
    legacySystem: 'partners',
    dataOwner: 'hub_db',
    labelAr: 'أكاديمية دعيدر (D Academy)',
    labelEn: 'D Academy',
    taglineAr: 'مسارات تدريبية عملية للتجارة الإلكترونية ونمو المبيعات',
    taglineEn: 'Practical learning tracks for commerce growth and partner success',
    readiness: 'live',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'partner', 'platform_admin'],
    requiresStore: false,
    requiresPaidOrTrialEntitlement: false,
    route: (loc) => `/${loc}/hub/partners?tab=academy`,
  },
  {
    key: 'd_marketing',
    legacySystem: 'store',
    dataOwner: 'store_db',
    labelAr: 'التسويق والعروض (D Marketing)',
    labelEn: 'D Marketing',
    taglineAr: 'كوبونات الخصم، العروض، السلات المتروكة، وشارات المنتجات',
    taglineEn: 'Discount coupons, promotions, abandoned carts & product badges',
    readiness: 'live',
    countries: 'ALL',
    requiredRoles: ['merchant', 'platform_admin'],
    requiresStore: true,
    requiresPaidOrTrialEntitlement: true,
    route: (loc) => `/${loc}/hub/stores?view=store_owner&tab=promotions`,
  },
  {
    key: 'd_analytics',
    legacySystem: 'store',
    dataOwner: 'store_db',
    labelAr: 'التحليلات (D Analytics)',
    labelEn: 'D Analytics',
    taglineAr: 'تتبع الزيارات، مصادر UTM، ومراحل التحويل الداخلية',
    taglineEn: 'Store traffic, UTM attribution, and first-party conversion funnels',
    readiness: 'live',
    countries: 'ALL',
    requiredRoles: ['merchant', 'platform_admin'],
    requiresStore: true,
    requiresPaidOrTrialEntitlement: false,
    route: (loc) => `/${loc}/hub/stores?view=store_owner&tab=overview`,
  },
  {
    key: 'd_crm',
    legacySystem: 'hub',
    dataOwner: 'hub_db',
    labelAr: 'إدارة العملاء (D CRM)',
    labelEn: 'D CRM',
    taglineAr: 'إدارة العملاء المحتملين ومراحل البيع والمتابعة لكل نشاط',
    taglineEn: 'Customer accounts, deal pipeline, and follow-up tasks per workspace',
    readiness: 'beta',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresStore: false,
    requiresPaidOrTrialEntitlement: true,
    route: (loc) => `/${loc}/hub/dashboard`,
  },
  {
    key: 'd_social',
    legacySystem: 'hub',
    dataOwner: 'ecosystem_db',
    labelAr: 'النشر المتزامن (D Social)',
    labelEn: 'D Social',
    taglineAr: 'نشر وجدولة المحتوى على منصات التواصل (متاح حتى بدون متجر)',
    taglineEn: 'Cross-channel social publishing & scheduling (no store required)',
    readiness: 'coming_soon',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresStore: false,
    requiresPaidOrTrialEntitlement: true,
    route: (loc) => `/${loc}/hub/services`,
  },
  {
    key: 'd_ads',
    legacySystem: 'hub',
    dataOwner: 'ecosystem_db',
    labelAr: 'الإعلانات (D Ads)',
    labelEn: 'D Ads',
    taglineAr: 'إعداد وإطلاق الحملات الإعلانية بضوابط الميزانية (متاح حتى بدون متجر)',
    taglineEn: 'Quick ad campaigns with spend caps and explicit confirmation (no store required)',
    readiness: 'coming_soon',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresStore: false,
    requiresPaidOrTrialEntitlement: true,
    route: (loc) => `/${loc}/hub/services`,
  },
  {
    key: 'd_inbox',
    legacySystem: 'hub',
    dataOwner: 'ecosystem_db',
    labelAr: 'صندوق المحادثات (D Inbox)',
    labelEn: 'D Inbox',
    taglineAr: 'صندوق رسائل موحد لقنوات التواصل والبريد',
    taglineEn: 'Unified inbox for messaging channels and email threads',
    readiness: 'coming_soon',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresStore: false,
    requiresPaidOrTrialEntitlement: true,
    route: (loc) => `/${loc}/hub/services`,
  },
  {
    key: 'd_ship',
    legacySystem: 'store',
    dataOwner: 'store_db',
    labelAr: 'الشحن (D Ship)',
    labelEn: 'D Ship',
    taglineAr: 'ربط شركات الشحن وإنشاء البوالص وتتبع الشحنات',
    taglineEn: 'Carrier connections, shipment creation & live tracking',
    readiness: 'coming_soon',
    countries: ['EG', 'SA', 'JO', 'AE'],
    requiredRoles: ['merchant', 'platform_admin'],
    requiresStore: true,
    requiresPaidOrTrialEntitlement: true,
    route: (loc) => `/${loc}/hub/services`,
  },
  {
    key: 'd_pay',
    legacySystem: 'store',
    dataOwner: 'store_db',
    labelAr: 'المدفوعات (D Pay)',
    labelEn: 'D Pay',
    taglineAr: 'تحصيل مدفوعات التاجر الإلكترونية منفصلًا عن اشتراك دعيدر',
    taglineEn: 'Merchant payment gateways separated from Daidar subscription billing',
    readiness: 'coming_soon',
    countries: ['EG', 'SA', 'JO', 'AE'],
    requiredRoles: ['merchant', 'platform_admin'],
    requiresStore: true,
    requiresPaidOrTrialEntitlement: true,
    route: (loc) => `/${loc}/hub/services`,
  },
  {
    key: 'd_ai',
    legacySystem: 'hub',
    dataOwner: 'ecosystem_db',
    labelAr: 'المساعد الذكي (D AI)',
    labelEn: 'D AI',
    taglineAr: 'مساعد ذكي بإشراف التاجر لكتابة الأوصاف وتحليل الأداء',
    taglineEn: 'Human-reviewed AI assistant for copy and insights with strict quotas',
    readiness: 'coming_soon',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresStore: false,
    requiresPaidOrTrialEntitlement: true,
    route: (loc) => `/${loc}/hub/services`,
  },
  {
    key: 'd_booking',
    legacySystem: 'hub',
    dataOwner: 'hub_db',
    labelAr: 'الحجوزات (D Booking)',
    labelEn: 'D Booking',
    taglineAr: 'إدارة المواعيد والخدمات والحجز العام للأنشطة الخدمية',
    taglineEn: 'Appointment scheduling, staff availability & public booking pages',
    readiness: 'coming_soon',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresStore: false,
    requiresPaidOrTrialEntitlement: true,
    route: (loc) => `/${loc}/hub/services`,
  },
  {
    key: 'd_community',
    legacySystem: 'hub',
    dataOwner: 'hub_db',
    labelAr: 'مجتمع دعيدر (D Community)',
    labelEn: 'D Community',
    taglineAr: 'مساحة نقاش وتبادل خبرات واقتراحات للتجار',
    taglineEn: 'Merchant Q&A community, best practices & feature voting',
    readiness: 'coming_soon',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'partner', 'platform_admin'],
    requiresStore: false,
    requiresPaidOrTrialEntitlement: false,
    route: (loc) => `/${loc}/hub/services`,
  },
] as const;

export function getHubService(key: string): HubServiceDefinition | null {
  return HUB_SERVICE_REGISTRY.find((s) => s.key === key) || null;
}

export interface UserEntitlementRecord {
  system: string;
  resource_id: string;
  status: string; // 'active' | 'trial' | 'expired' | 'suspended' | 'cancelled'
  plan?: string;
  starts_at?: number | null;
  expires_at?: number | null;
}

export interface HubAccessContext {
  authenticated: boolean;
  platformAdmin?: boolean;
  roles?: ServiceRole[];
  country?: string;
  hasStore?: boolean;
  entitlements?: UserEntitlementRecord[];
  nowMs?: number;
}

export interface ServiceAccessDecision {
  service_key: HubServiceKey;
  allowed: boolean;
  visible: boolean;
  is_subscribed: boolean;
  reason_code:
    | 'ok'
    | 'not_ready'
    | 'auth_required'
    | 'country_unsupported'
    | 'role_missing'
    | 'store_required'
    | 'subscription_expired'
    | 'subscription_required';
  reason_ar: string;
  reason_en: string;
}

function isEntitlementLive(ent: UserEntitlementRecord, nowMs: number): boolean {
  if (!['active', 'trial'].includes(ent.status)) return false;
  if (ent.starts_at != null && Number.isFinite(ent.starts_at) && ent.starts_at > nowMs) return false;
  if (ent.expires_at != null && Number.isFinite(ent.expires_at) && ent.expires_at <= nowMs) return false;
  return true;
}

export function canAccessHubService(
  serviceKey: string,
  ctx: HubAccessContext
): ServiceAccessDecision {
  const svc = getHubService(serviceKey);
  if (!svc) {
    return {
      service_key: 'd_store',
      allowed: false,
      visible: false,
      is_subscribed: false,
      reason_code: 'not_ready',
      reason_ar: 'الخدمة غير موجودة',
      reason_en: 'Service not found',
    };
  }

  const nowMs = ctx.nowMs ?? Date.now();
  const isAdmin = Boolean(ctx.platformAdmin);
  const roles = new Set<ServiceRole>(
    ctx.roles && ctx.roles.length
      ? ctx.roles
      : ctx.authenticated
      ? isAdmin
        ? ['customer', 'merchant', 'partner', 'platform_admin']
        : ctx.hasStore
        ? ['customer', 'merchant']
        : ['customer']
      : ['visitor']
  );

  // Hide non-ready services from non-admins and block direct access
  if ((svc.readiness === 'coming_soon' || svc.readiness === 'internal_only') && !isAdmin) {
    return {
      service_key: svc.key,
      allowed: false,
      visible: false,
      is_subscribed: false,
      reason_code: 'not_ready',
      reason_ar: 'هذه الخدمة غير متاحة للتفعيل بعد',
      reason_en: 'This service is not available yet',
    };
  }

  const matchingEnts = (ctx.entitlements || []).filter(
    (e) => e.system === svc.legacySystem || e.system === svc.key
  );
  const hasLiveEnt = matchingEnts.some((e) => isEntitlementLive(e, nowMs));
  const hasExpiredEnt = !hasLiveEnt && matchingEnts.length > 0;

  // Country check
  if (ctx.country && svc.countries !== 'ALL' && !svc.countries.includes(ctx.country.toUpperCase()) && !isAdmin) {
    return {
      service_key: svc.key,
      allowed: false,
      visible: false,
      is_subscribed: hasLiveEnt,
      reason_code: 'country_unsupported',
      reason_ar: 'هذه الخدمة غير مدعومة في بلدك حاليًا',
      reason_en: 'This service is not currently supported in your country',
    };
  }

  // Auth / Visitor check
  if (!ctx.authenticated && !svc.requiredRoles.includes('visitor')) {
    return {
      service_key: svc.key,
      allowed: false,
      visible: svc.readiness === 'live',
      is_subscribed: false,
      reason_code: 'auth_required',
      reason_ar: 'سجّل الدخول أولًا للوصول إلى هذه الخدمة',
      reason_en: 'Sign in first to access this service',
    };
  }

  // Role check
  const hasRole = isAdmin || svc.requiredRoles.some((r) => roles.has(r));
  if (!hasRole) {
    return {
      service_key: svc.key,
      allowed: false,
      visible: svc.readiness === 'live',
      is_subscribed: hasLiveEnt,
      reason_code: 'role_missing',
      reason_ar: 'لا تملك الصلاحية المطلوبة لهذه الخدمة',
      reason_en: 'You do not have the required role for this service',
    };
  }

  // Store requirement (note: d_social, d_ads, d_crm do NOT require a store!)
  if (svc.requiresStore && !ctx.hasStore && !isAdmin) {
    return {
      service_key: svc.key,
      allowed: false,
      visible: svc.readiness === 'live',
      is_subscribed: hasLiveEnt,
      reason_code: 'store_required',
      reason_ar: 'تتطلب هذه الخدمة وجود متجر مفعّل في متجري أولًا',
      reason_en: 'This service requires an active D Store first',
    };
  }

  // Entitlement check
  if (svc.requiresPaidOrTrialEntitlement && !hasLiveEnt && !isAdmin) {
    return {
      service_key: svc.key,
      allowed: false,
      visible: svc.readiness === 'live' || svc.readiness === 'beta',
      is_subscribed: false,
      reason_code: hasExpiredEnt ? 'subscription_expired' : 'subscription_required',
      reason_ar: hasExpiredEnt
        ? 'انتهت صلاحية اشتراك هذه الخدمة — جدّد الاشتراك للمتابعة'
        : 'تتطلب هذه الخدمة اشتراكًا فعّالًا للتشغيل',
      reason_en: hasExpiredEnt
        ? 'Your subscription for this service has expired — renew to continue'
        : 'An active subscription is required to use this service',
    };
  }

  return {
    service_key: svc.key,
    allowed: true,
    visible: true,
    is_subscribed: hasLiveEnt,
    reason_code: 'ok',
    reason_ar: 'متاح للاستخدام',
    reason_en: 'Available',
  };
}

/**
 * Builds the personalized Hub catalog:
 * - For subscribers: "My Services" first, then "Explore / Request New Service".
 * - Hides coming_soon / internal_only services from non-admins.
 */
export function resolveUserHubCatalog(ctx: HubAccessContext, locale: 'ar' | 'en' = 'ar') {
  const my_services: Array<Record<string, unknown>> = [];
  const discover_services: Array<Record<string, unknown>> = [];

  for (const svc of HUB_SERVICE_REGISTRY) {
    const decision = canAccessHubService(svc.key, ctx);
    if (!decision.visible) continue;

    const item = {
      key: svc.key,
      legacy_system: svc.legacySystem,
      data_owner: svc.dataOwner,
      label: locale === 'ar' ? svc.labelAr : svc.labelEn,
      tagline: locale === 'ar' ? svc.taglineAr : svc.taglineEn,
      readiness: svc.readiness,
      requires_store: svc.requiresStore,
      route: svc.route(locale),
      allowed: decision.allowed,
      is_subscribed: decision.is_subscribed,
      reason_code: decision.reason_code,
      reason: locale === 'ar' ? decision.reason_ar : decision.reason_en,
    };

    if (ctx.authenticated && decision.is_subscribed) {
      my_services.push(item);
    } else {
      discover_services.push(item);
    }
  }

  return {
    my_services,
    discover_services,
    request_custom_service: {
      label: locale === 'ar' ? 'اطلب خدمة جديدة' : 'Request custom service',
      route: `/${locale}/hub/other-services`,
    },
  };
}
