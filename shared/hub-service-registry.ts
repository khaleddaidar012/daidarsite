// Task 282 + Centralized Service Routing Architecture:
// Single Source of Truth for Daidar Hub's 16 Services, Independent Routes,
// Product Classification, Entitlements, and Smart Access Flow.
// System keys are immutable and decoupled from marketing labels.

import type { HubServiceSection } from './hub-navigation';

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
export type ServiceAvailabilityStatus = 'available' | 'beta' | 'integration_pending' | 'coming_soon';
export type ServiceDataOwner = 'store_db' | 'hub_db' | 'ecosystem_db' | 'flow_local';
export type ServiceRole = 'visitor' | 'customer' | 'merchant' | 'partner' | 'platform_admin';
export type ServiceProductClass = 'standalone' | 'store_dependent' | 'business_dependent' | 'hybrid';
export type ServiceCatalogCategory =
  | 'ecommerce'
  | 'business'
  | 'marketing'
  | 'customers'
  | 'payments_shipping'
  | 'tools_analytics'
  | 'learning_community';
export type ServiceCompactGroup = 'commerce' | 'operations' | 'growth' | 'tools';

export interface ServiceIntegrationRequirement {
  required: boolean;
  status: 'not_required' | 'optional' | 'pending_provider';
  providersAr: string;
  providersEn: string;
}

export interface HubServiceDefinition {
  key: HubServiceKey;
  slug: HubServiceSection;
  legacySystem: 'store' | 'flow' | 'hub' | 'partners' | 'tools';
  dataOwner: ServiceDataOwner;
  category: ServiceCatalogCategory;
  compactGroup: ServiceCompactGroup;
  productClass: ServiceProductClass;
  labelAr: string;
  labelEn: string;
  taglineAr: string;
  taglineEn: string;
  purposeAr: string;
  purposeEn: string;
  highlightsAr: readonly string[];
  highlightsEn: readonly string[];
  readiness: ServiceReadiness;
  availabilityStatus: ServiceAvailabilityStatus;
  countries: readonly string[] | 'ALL';
  requiredRoles: readonly ServiceRole[];
  requiresAuth: boolean;
  requiresStore: boolean;
  requiresPaidOrTrialEntitlement: boolean;
  featureEntitlements: readonly string[];
  integrationRequirements: ServiceIntegrationRequirement;
  supportedBusinessTypesAr: readonly string[];
  supportedBusinessTypesEn: readonly string[];
  publicDetailsRoute: (locale: 'ar' | 'en') => string;
  appRoute: (locale: 'ar' | 'en', opts?: { storeId?: string }) => string;
  /** Canonical independent route for this service inside Daidar Hub */
  route: (locale: 'ar' | 'en') => string;
}

export const HUB_SERVICE_REGISTRY: readonly HubServiceDefinition[] = [
  {
    key: 'd_store',
    slug: 'stores',
    legacySystem: 'store',
    dataOwner: 'store_db',
    category: 'ecommerce',
    compactGroup: 'commerce',
    productClass: 'standalone',
    labelAr: 'متجري (D Store)',
    labelEn: 'D Store (Matjari)',
    taglineAr: 'متجر إلكتروني متكامل بـ 5 ثيمات وتقييمات وكوبونات وربط واتساب',
    taglineEn: 'Full online storefront with 5 themes, reviews, coupons & WhatsApp orders',
    purposeAr: 'منصة تجارة إلكترونية متكاملة لإطلاق متجرك الخاص خلال دقائق بتجربة مجانية 14 يومًا وبدون عمولة على المبيعات.',
    purposeEn: 'Complete e-commerce platform to launch your store in minutes with a 14-day free trial and 0% sales commission.',
    highlightsAr: ['5 ثيمات احترافية متجاوبة', 'تجربة مجانية 14 يومًا بدون عمولة', 'طلبات واتساب، تقييمات، وكوبونات'],
    highlightsEn: ['5 responsive storefront themes', '14-day free trial, 0% commission', 'WhatsApp orders, reviews & coupons'],
    readiness: 'live',
    availabilityStatus: 'available',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresAuth: false,
    requiresStore: false,
    requiresPaidOrTrialEntitlement: false,
    featureEntitlements: ['store.basic', 'store.silver', 'store.gold'],
    integrationRequirements: {
      required: false,
      status: 'not_required',
      providersAr: 'لا يتطلب تكاملًا خارجيًا للبدء',
      providersEn: 'No external integration required to launch',
    },
    supportedBusinessTypesAr: ['محلات التجزئة', 'الملابس والأحذية', 'الأثاث والمنزل', 'المشروعات المنزلية'],
    supportedBusinessTypesEn: ['Retail Shops', 'Apparel & Footwear', 'Furniture & Home', 'Home Businesses'],
    publicDetailsRoute: (loc) => `/${loc}/hub/stores`,
    appRoute: (loc, opts) =>
      opts?.storeId
        ? `/${loc}/hub/stores?view=store_owner&store_id=${encodeURIComponent(opts.storeId)}`
        : `/${loc}/hub/stores?view=store_owner`,
    route: (loc) => `/${loc}/hub/stores`,
  },
  {
    key: 'd_flow',
    slug: 'systems',
    legacySystem: 'flow',
    dataOwner: 'flow_local',
    category: 'business',
    compactGroup: 'commerce',
    productClass: 'business_dependent',
    labelAr: 'دعيدر فلو (D Flow)',
    labelEn: 'D Flow (POS & Inventory)',
    taglineAr: 'إدارة المبيعات والمخازن ونقطة البيع للفروع والمحلات',
    taglineEn: 'Point of sale, invoices, and inventory management for retail shops',
    purposeAr: 'نظام مبيعات ومشتريات ومخزون وفواتير مصمم للمحلات التجارية والأنشطة اليومية بتشغيل مستقر على أجهزة Windows.',
    purposeEn: 'POS, purchasing, inventory, and invoicing system built for daily retail operations on Windows desktops.',
    highlightsAr: ['نقطة بيع POS وفواتير سريعة', 'إدارة المخزون والمشتريات', 'يعمل باستقرار على أجهزة Windows'],
    highlightsEn: ['Fast POS & thermal invoicing', 'Inventory & purchase tracking', 'Reliable Windows desktop performance'],
    readiness: 'live',
    availabilityStatus: 'available',
    countries: ['EG', 'SA', 'JO', 'AE'],
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresAuth: true,
    requiresStore: false,
    requiresPaidOrTrialEntitlement: true,
    featureEntitlements: ['flow.monthly', 'flow.yearly'],
    integrationRequirements: {
      required: false,
      status: 'not_required',
      providersAr: 'يعمل محليًا ويتصل باشتراك دعيدر هب فقط',
      providersEn: 'Runs locally with Daidar Hub license sync',
    },
    supportedBusinessTypesAr: ['محلات الملابس', 'السوبر ماركت', 'الأدوات الكهربائية', 'قطع الغيار'],
    supportedBusinessTypesEn: ['Clothing Shops', 'Supermarkets', 'Electrical Supplies', 'Spare Parts'],
    publicDetailsRoute: (loc) => `/${loc}/hub/systems`,
    appRoute: (loc) => `/${loc}/hub/systems`,
    route: (loc) => `/${loc}/hub/systems`,
  },
  {
    key: 'd_tools',
    slug: 'tools',
    legacySystem: 'tools',
    dataOwner: 'hub_db',
    category: 'tools_analytics',
    compactGroup: 'tools',
    productClass: 'standalone',
    labelAr: 'أدوات دعيدر (D Tools)',
    labelEn: 'D Tools',
    taglineAr: '20 أداة مجانية للتجار (حاسبات أرباح، QR، فواتير، نماذج Excel)',
    taglineEn: '20 free commerce calculators, QR & invoice generators, Excel templates',
    purposeAr: 'مجموعة أدوات عملية مجانية 100% متاحة مباشرة للجميع بدون تسجيل حساب أو امتلاك متجر.',
    purposeEn: '20 completely free business utilities open immediately to everyone without requiring an account or store.',
    highlightsAr: ['20 أداة مجانية 100% بدون تسجيل', 'حاسبات أرباح وتسعير ونقطة تعادل', 'مولد فواتير وQR ونماذج Excel'],
    highlightsEn: ['20 free tools without sign-up', 'Margin, pricing & break-even calculators', 'Invoice, QR & Excel templates'],
    readiness: 'live',
    availabilityStatus: 'available',
    countries: 'ALL',
    requiredRoles: ['visitor', 'customer', 'merchant', 'partner', 'platform_admin'],
    requiresAuth: false,
    requiresStore: false,
    requiresPaidOrTrialEntitlement: false,
    featureEntitlements: [],
    integrationRequirements: {
      required: false,
      status: 'not_required',
      providersAr: 'لا يتطلب تكاملًا خارجيًا',
      providersEn: 'No external integration required',
    },
    supportedBusinessTypesAr: ['جميع الأنشطة التجارية', 'رواد الأعمال', 'أصحاب المحلات'],
    supportedBusinessTypesEn: ['All Businesses', 'Entrepreneurs', 'Shop Owners'],
    publicDetailsRoute: (loc) => `/${loc}/hub/tools`,
    appRoute: (loc) => `/${loc}/tools`,
    route: (loc) => `/${loc}/hub/tools`,
  },
  {
    key: 'd_partners',
    slug: 'partners',
    legacySystem: 'partners',
    dataOwner: 'hub_db',
    category: 'learning_community',
    compactGroup: 'tools',
    productClass: 'standalone',
    labelAr: 'شركاء دعيدر (D Partners)',
    labelEn: 'D Partners',
    taglineAr: 'برنامج التسويق بالعمولة والرتب الخمسة وإنشاء متاجر العملاء',
    taglineEn: 'Affiliate partner program with 5 tiers, referrals & client store onboarding',
    purposeAr: 'برنامج شراكة مستقل للمسوّقين والوكالات لتحقيق عمولات متصاعدة من 20% إلى 30% دون الحاجة لامتلاك متجر.',
    purposeEn: 'Standalone affiliate & agency partner program offering 20%–30% tiered commissions without requiring a store.',
    highlightsAr: ['5 مستويات عمولة من 20% إلى 30%', 'روابط إحالة وتتبع شفاف', 'إنشاء متاجر للعملاء مباشرة'],
    highlightsEn: ['5 commission tiers (20%–30%)', 'Transparent referral tracking', 'Direct client store onboarding'],
    readiness: 'live',
    availabilityStatus: 'available',
    countries: 'ALL',
    requiredRoles: ['partner'],
    requiresAuth: true,
    requiresStore: false,
    requiresPaidOrTrialEntitlement: false,
    featureEntitlements: ['partners.program'],
    integrationRequirements: {
      required: false,
      status: 'not_required',
      providersAr: 'مبني بالكامل داخل دعيدر هب',
      providersEn: 'Built natively inside Daidar Hub',
    },
    supportedBusinessTypesAr: ['المسوّقون بالعمولة', 'وكالات التسويق', 'المستشارون التقنيون'],
    supportedBusinessTypesEn: ['Affiliate Marketers', 'Marketing Agencies', 'Tech Consultants'],
    publicDetailsRoute: (loc) => `/${loc}/hub/partners`,
    appRoute: (loc) => `/${loc}/hub/partners`,
    route: (loc) => `/${loc}/hub/partners`,
  },
  {
    key: 'd_academy',
    slug: 'academy',
    legacySystem: 'partners',
    dataOwner: 'hub_db',
    category: 'learning_community',
    compactGroup: 'tools',
    productClass: 'standalone',
    labelAr: 'أكاديمية دعيدر (D Academy)',
    labelEn: 'D Academy',
    taglineAr: 'مسارات تدريبية عملية للتجارة الإلكترونية ونمو المبيعات',
    taglineEn: 'Practical learning tracks for commerce growth and partner success',
    purposeAr: 'منصة تعليمية مستقلة للتجار والشركاء تضم مسارات عملية لإدارة المبيعات والتسويق والنمو الرقمي.',
    purposeEn: 'Standalone learning portal for merchants and partners with actionable commerce and sales tracks.',
    highlightsAr: ['مسارات عملية للتجارة الإلكترونية', 'دروس قصيرة منظمة للشركاء والتجار', 'تتبع التقدم والشهادات الداخلية'],
    highlightsEn: ['Practical e-commerce learning tracks', 'Structured lessons for merchants & partners', 'Progress tracking inside Hub'],
    readiness: 'live',
    availabilityStatus: 'available',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'partner', 'platform_admin'],
    requiresAuth: true,
    requiresStore: false,
    requiresPaidOrTrialEntitlement: false,
    featureEntitlements: ['academy.access'],
    integrationRequirements: {
      required: false,
      status: 'not_required',
      providersAr: 'محتوى داخلي مستضاف ضمن دعيدر هب',
      providersEn: 'Native learning content inside Daidar Hub',
    },
    supportedBusinessTypesAr: ['التجار المبتدئون', 'شركاء دعيدر', 'فرق المبيعات'],
    supportedBusinessTypesEn: ['New Merchants', 'Daidar Partners', 'Sales Teams'],
    publicDetailsRoute: (loc) => `/${loc}/hub/academy`,
    appRoute: (loc) => `/${loc}/hub/academy`,
    route: (loc) => `/${loc}/hub/academy`,
  },
  {
    key: 'd_marketing',
    slug: 'marketing',
    legacySystem: 'store',
    dataOwner: 'store_db',
    category: 'marketing',
    compactGroup: 'growth',
    productClass: 'store_dependent',
    labelAr: 'التسويق والعروض (D Marketing)',
    labelEn: 'D Marketing',
    taglineAr: 'كوبونات الخصم، العروض، السلات المتروكة، وشارات المنتجات',
    taglineEn: 'Discount coupons, promotions, abandoned carts & product badges',
    purposeAr: 'أدوات تسويق داخلية مرتبطة بمتجرك لزيادة معدل التحويل عبر الكوبونات، العروض المؤقتة، واسترجاع السلات المتروكة.',
    purposeEn: 'Store-linked growth engine for discount coupons, promotions, product badges, and abandoned cart recovery.',
    highlightsAr: ['كوبونات خصم وعروض محددة بمدة', 'استرجاع السلات المتروكة', 'شارات المنتجات والعروض المميزة'],
    highlightsEn: ['Time-bound coupons & promotions', 'Abandoned cart recovery flows', 'Product badges & featured offers'],
    readiness: 'live',
    availabilityStatus: 'available',
    countries: 'ALL',
    requiredRoles: ['merchant', 'platform_admin'],
    requiresAuth: true,
    requiresStore: true,
    requiresPaidOrTrialEntitlement: true,
    featureEntitlements: ['store.promotions', 'store.abandoned_carts'],
    integrationRequirements: {
      required: false,
      status: 'not_required',
      providersAr: 'يعمل داخليًا بالكامل بدون API خارجي',
      providersEn: 'Fully native inside Matjari without external APIs',
    },
    supportedBusinessTypesAr: ['متاجر التجزئة الإلكترونية', 'العلامات التجارية', 'متاجر العروض الموسمية'],
    supportedBusinessTypesEn: ['Online Retail Stores', 'DTC Brands', 'Promotional Shops'],
    publicDetailsRoute: (loc) => `/${loc}/hub/marketing`,
    appRoute: (loc, opts) =>
      opts?.storeId
        ? `/${loc}/hub/stores?view=store_owner&tab=promotions&store_id=${encodeURIComponent(opts.storeId)}`
        : `/${loc}/hub/stores?view=store_owner&tab=promotions`,
    route: (loc) => `/${loc}/hub/marketing`,
  },
  {
    key: 'd_analytics',
    slug: 'analytics',
    legacySystem: 'store',
    dataOwner: 'store_db',
    category: 'tools_analytics',
    compactGroup: 'growth',
    productClass: 'store_dependent',
    labelAr: 'التحليلات (D Analytics)',
    labelEn: 'D Analytics',
    taglineAr: 'تتبع الزيارات، مصادر UTM، ومراحل التحويل الداخلية وتقارير المبيعات',
    taglineEn: 'Store traffic, UTM attribution, conversion funnels & sales reports',
    purposeAr: 'تحليلات أداء حقيقية لمتجرك تشمل الزيارات ومصادر الحملات ومعدل التحويل وتقارير المبيعات وتصدير CSV.',
    purposeEn: 'First-party store analytics covering visits, UTM campaigns, conversion funnels, and exportable sales reports.',
    highlightsAr: ['تحليلات الزيارات ومصادر UTM', 'مسار التحويل والطلبات الحقيقية', 'تقارير المبيعات وتصدير CSV'],
    highlightsEn: ['Traffic & UTM attribution tracking', 'First-party conversion funnel', 'Sales reports & CSV order export'],
    readiness: 'live',
    availabilityStatus: 'available',
    countries: 'ALL',
    requiredRoles: ['merchant', 'platform_admin'],
    requiresAuth: true,
    requiresStore: true,
    requiresPaidOrTrialEntitlement: false,
    featureEntitlements: ['store.analytics', 'store.gold_reports'],
    integrationRequirements: {
      required: false,
      status: 'optional',
      providersAr: 'يعمل داخليًا؛ ويمكن لاحقًا ربط GA4 وPixels اختياريًا',
      providersEn: 'Native first-party tracking; optional GA4 & Pixels later',
    },
    supportedBusinessTypesAr: ['أصحاب المتاجر الإلكترونية', 'فرق النمو والتسويق'],
    supportedBusinessTypesEn: ['Online Store Owners', 'Growth & Marketing Teams'],
    publicDetailsRoute: (loc) => `/${loc}/hub/analytics`,
    appRoute: (loc, opts) =>
      opts?.storeId
        ? `/${loc}/hub/stores?view=store_owner&tab=reports&store_id=${encodeURIComponent(opts.storeId)}`
        : `/${loc}/hub/stores?view=store_owner&tab=reports`,
    route: (loc) => `/${loc}/hub/analytics`,
  },
  {
    key: 'd_crm',
    slug: 'crm',
    legacySystem: 'hub',
    dataOwner: 'hub_db',
    category: 'customers',
    compactGroup: 'operations',
    productClass: 'hybrid',
    labelAr: 'إدارة العملاء (D CRM)',
    labelEn: 'D CRM',
    taglineAr: 'إدارة العملاء المحتملين ومراحل البيع والمتابعة لكل نشاط',
    taglineEn: 'Customer accounts, deal pipeline, and follow-up tasks per workspace',
    purposeAr: 'نظام إدارة عملاء ومراحل بيع وملاحظات متابعة يعمل سواء كنت تمتلك متجرًا على متجري أو تدير نشاطًا خدميًا مستقلًا.',
    purposeEn: 'Customer management, sales pipeline, and follow-up tracking that works both standalone and linked to a store.',
    highlightsAr: ['ملفات العملاء ومراحل البيع', 'سجل المتابعات والملاحظات لكل نشاط', 'معزول بالكامل لكل حساب ومتجر'],
    highlightsEn: ['Customer profiles & deal pipeline', 'Follow-up tasks & notes per business', 'Strictly isolated per tenant'],
    readiness: 'beta',
    availabilityStatus: 'beta',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresAuth: true,
    requiresStore: false,
    requiresPaidOrTrialEntitlement: true,
    featureEntitlements: ['crm.basic'],
    integrationRequirements: {
      required: false,
      status: 'not_required',
      providersAr: 'يعمل داخليًا عبر قاعدة بيانات دعيدر بدون مزود خارجي',
      providersEn: 'Fully native inside Daidar without external providers',
    },
    supportedBusinessTypesAr: ['الشركات الخدمية', 'المتاجر الإلكترونية', 'فرق المبيعات'],
    supportedBusinessTypesEn: ['Service Businesses', 'Online Stores', 'Sales Teams'],
    publicDetailsRoute: (loc) => `/${loc}/hub/crm`,
    appRoute: (loc, opts) =>
      opts?.storeId
        ? `/${loc}/hub/stores?view=store_owner&tab=crm&store_id=${encodeURIComponent(opts.storeId)}`
        : `/${loc}/hub/crm`,
    route: (loc) => `/${loc}/hub/crm`,
  },
  {
    key: 'd_booking',
    slug: 'booking',
    legacySystem: 'hub',
    dataOwner: 'hub_db',
    category: 'business',
    compactGroup: 'operations',
    productClass: 'hybrid',
    labelAr: 'الحجوزات (D Booking)',
    labelEn: 'D Booking',
    taglineAr: 'إدارة المواعيد والخدمات والحجز العام للأنشطة الخدمية',
    taglineEn: 'Appointment scheduling, staff availability & public booking pages',
    purposeAr: 'نظام حجز مواعيد وجداول توافر للمراكز الخدمية والعيادات والاستشارات — متاح للأنشطة المستقلة وللمتاجر.',
    purposeEn: 'Appointment scheduling and availability management for clinics, studios, and consultants — standalone or store-linked.',
    highlightsAr: ['إدارة الخدمات وجداول التوافر', 'صفحة حجز عامة للعملاء', 'إعادة الجدولة وإدارة المواعيد'],
    highlightsEn: ['Services & staff availability slots', 'Public booking page for clients', 'Rescheduling & appointment lifecycle'],
    readiness: 'coming_soon',
    availabilityStatus: 'beta',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresAuth: true,
    requiresStore: false,
    requiresPaidOrTrialEntitlement: true,
    featureEntitlements: ['booking.core'],
    integrationRequirements: {
      required: false,
      status: 'not_required',
      providersAr: 'يعمل داخليًا بدون تكامل خارجي إلزامي',
      providersEn: 'Native scheduling engine without mandatory external APIs',
    },
    supportedBusinessTypesAr: ['العيادات والمراكز', 'المكاتب الاستشارية', 'مراكز الصيانة والخدمات'],
    supportedBusinessTypesEn: ['Clinics & Centers', 'Consultancies', 'Service & Maintenance Shops'],
    publicDetailsRoute: (loc) => `/${loc}/hub/booking`,
    appRoute: (loc, opts) =>
      opts?.storeId
        ? `/${loc}/hub/stores?view=store_owner&tab=booking&store_id=${encodeURIComponent(opts.storeId)}`
        : `/${loc}/hub/booking`,
    route: (loc) => `/${loc}/hub/booking`,
  },
  {
    key: 'd_social',
    slug: 'social',
    legacySystem: 'hub',
    dataOwner: 'ecosystem_db',
    category: 'marketing',
    compactGroup: 'growth',
    productClass: 'standalone',
    labelAr: 'النشر المتزامن (D Social)',
    labelEn: 'D Social',
    taglineAr: 'نشر وجدولة المحتوى على منصات التواصل (متاح حتى بدون متجر)',
    taglineEn: 'Cross-channel social publishing & scheduling (no store required)',
    purposeAr: 'محرر منشورات موحّد ومعاينة حية لفيسبوك وإنستجرام وتقويم محتوى مع مسودات داخلية — متاح لأي نشاط حتى بدون متجر (النشر التلقائي الخارجي ينتظر اعتماد Meta/TikTok الرسمي).',
    purposeEn: 'Unified post composer, live Facebook & Instagram previews, drafts & content calendar for any business — no store required (external auto-publishing awaits official Meta/TikTok App Review).',
    highlightsAr: ['محرر موحّد ومعاينة حية لكل قناة', 'استيراد منتجات متجري وتنبيه تغيّر السعر', 'مسودات وتقويم شهري · الربط الخارجي بانتظار OAuth'],
    highlightsEn: ['Unified composer & per-channel preview', 'Store product import with price-drift guard', 'Drafts & calendar · External OAuth pending'],
    readiness: 'beta',
    availabilityStatus: 'beta',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresAuth: true,
    requiresStore: false,
    requiresPaidOrTrialEntitlement: true,
    featureEntitlements: ['social.publishing'],
    integrationRequirements: {
      required: true,
      status: 'pending_provider',
      providersAr: 'Meta Pages & Instagram Graph API + TikTok Content Posting API (تتطلب App Review رسمي)',
      providersEn: 'Meta Pages/IG Graph API & TikTok Content Posting API (Official App Review required)',
    },
    supportedBusinessTypesAr: ['العلامات التجارية', 'الأنشطة الخدمية', 'صنّاع المحتوى التجاري'],
    supportedBusinessTypesEn: ['Brands', 'Service Businesses', 'Commercial Content Teams'],
    publicDetailsRoute: (loc) => `/${loc}/hub/social`,
    appRoute: (loc) => `/${loc}/hub/social`,
    route: (loc) => `/${loc}/hub/social`,
  },
  {
    key: 'd_ads',
    slug: 'ads',
    legacySystem: 'hub',
    dataOwner: 'ecosystem_db',
    category: 'marketing',
    compactGroup: 'growth',
    productClass: 'standalone',
    labelAr: 'الإعلانات (D Ads)',
    labelEn: 'D Ads',
    taglineAr: 'إعداد وإطلاق الحملات الإعلانية بضوابط الميزانية (متاح حتى بدون متجر)',
    taglineEn: 'Quick ad campaigns with spend caps and explicit confirmation (no store required)',
    purposeAr: 'معالج مبسط لإعداد ومراجعة مسودات حملات Meta الإعلانية بحدود إنفاق واضحة وفصل رسوم المنصة عن الميزانية — متاح لأي نشاط حتى بدون متجر (الإطلاق الفعلي ينتظر Meta Marketing API).',
    purposeEn: 'Guided Meta ad draft wizard with strict budget caps, billing checks & zero Daidar surcharge — works with or without a store (live launch awaits Meta Marketing API OAuth).',
    highlightsAr: ['معالج إعداد حملات وفحص العملة والروابط', 'سقف إنفاق واضح وفصل رسوم المنصة (0)', 'المسودات جاهزة · الإطلاق بانتظار Meta OAuth'],
    highlightsEn: ['Guided ad wizard with currency & URL checks', 'Hard spend caps & 0 Daidar ad surcharge', 'Drafts ready · Live launch pending Meta OAuth'],
    readiness: 'beta',
    availabilityStatus: 'beta',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresAuth: true,
    requiresStore: false,
    requiresPaidOrTrialEntitlement: true,
    featureEntitlements: ['ads.campaigns'],
    integrationRequirements: {
      required: true,
      status: 'pending_provider',
      providersAr: 'Meta Marketing API / Google Ads API / TikTok Ads API (تتطلب اعتماد حساب إعلاني وموافقة الصرف)',
      providersEn: 'Meta Marketing API / Google Ads API / TikTok Ads API (Ad account OAuth & explicit spend approval)',
    },
    supportedBusinessTypesAr: ['المتاجر الإلكترونية', 'المحلات المحلية', 'الشركات الخدمية'],
    supportedBusinessTypesEn: ['Online Stores', 'Local Shops', 'Service Companies'],
    publicDetailsRoute: (loc) => `/${loc}/hub/ads`,
    appRoute: (loc) => `/${loc}/hub/ads`,
    route: (loc) => `/${loc}/hub/ads`,
  },
  {
    key: 'd_inbox',
    slug: 'inbox',
    legacySystem: 'hub',
    dataOwner: 'ecosystem_db',
    category: 'customers',
    compactGroup: 'operations',
    productClass: 'standalone',
    labelAr: 'صندوق المحادثات (D Inbox)',
    labelEn: 'D Inbox',
    taglineAr: 'صندوق رسائل موحد لقنوات التواصل والبريد',
    taglineEn: 'Unified inbox for messaging channels and email threads',
    purposeAr: 'تجميع محادثات عملائك من القنوات الرسمية (واتساب الأعمال، ماسنجر، إنستجرام، والبريد) في شاشة فريق واحدة.',
    purposeEn: 'Unify customer threads across official WhatsApp Business, Messenger, Instagram, and Email channels.',
    highlightsAr: ['محادثات المتجر الداخلية والردود السريعة جاهزة', 'توزيع المحادثات وربط أرقام الطلبات', 'واتساب/ماسنجر/البريد بانتظار ربط API الرسمي'],
    highlightsEn: ['Store Inbox & quick replies live now', 'Staff assignment & order-ref linking', 'WhatsApp/Messenger/Email pending OAuth'],
    readiness: 'beta',
    availabilityStatus: 'beta',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresAuth: true,
    requiresStore: false,
    requiresPaidOrTrialEntitlement: true,
    featureEntitlements: ['inbox.unified'],
    integrationRequirements: {
      required: true,
      status: 'pending_provider',
      providersAr: 'WhatsApp Business Cloud API + Meta Messenger/IG Messaging + OAuth البريد',
      providersEn: 'WhatsApp Business Cloud API + Meta Messenger/IG + Email OAuth',
    },
    supportedBusinessTypesAr: ['فرق خدمة العملاء', 'المتاجر الإلكترونية', 'الشركات والمكاتب'],
    supportedBusinessTypesEn: ['Support Teams', 'Online Stores', 'Offices & Agencies'],
    publicDetailsRoute: (loc) => `/${loc}/hub/inbox`,
    appRoute: (loc) => `/${loc}/hub/inbox`,
    route: (loc) => `/${loc}/hub/inbox`,
  },
  {
    key: 'd_ship',
    slug: 'shipping',
    legacySystem: 'store',
    dataOwner: 'store_db',
    category: 'payments_shipping',
    compactGroup: 'commerce',
    productClass: 'store_dependent',
    labelAr: 'الشحن (D Ship)',
    labelEn: 'D Ship',
    taglineAr: 'ربط شركات الشحن وإنشاء البوالص وتتبع الشحنات',
    taglineEn: 'Carrier connections, shipment creation & live tracking',
    purposeAr: 'ربط مباشر مع شركات الشحن لإصدار البوالص وتتبع حالة التسليم وتحصيل الدفع عند الاستلام (COD) لطلبات متجرك.',
    purposeEn: 'Direct shipping carrier integration for waybills, tracking, and COD reconciliation on store orders.',
    highlightsAr: ['مناطق وأسعار الشحن وCOD جاهزة الآن', 'إنشاء وتتبع الشحنات والمرتجعات بلا تكرار', 'ربط Bosta/Aramex/Mylerz بانتظار مفاتيح التاجر'],
    highlightsEn: ['Shipping zones & COD rates live now', 'Idempotent shipments, returns & COD tracking', 'Bosta/Aramex/Mylerz pending carrier keys'],
    readiness: 'beta',
    availabilityStatus: 'beta',
    countries: ['EG', 'SA', 'JO', 'AE'],
    requiredRoles: ['merchant', 'platform_admin'],
    requiresAuth: true,
    requiresStore: true,
    requiresPaidOrTrialEntitlement: true,
    featureEntitlements: ['shipping.carriers'],
    integrationRequirements: {
      required: true,
      status: 'pending_provider',
      providersAr: 'عقود ومفاتيح API لشركات الشحن (مثل Bosta / Aramex / Mylerz) وWebhooks التتبع',
      providersEn: 'Shipping carrier API credentials (Bosta / Aramex / Mylerz) & delivery webhooks',
    },
    supportedBusinessTypesAr: ['المتاجر الإلكترونية', 'تجار الجملة والتوزيع'],
    supportedBusinessTypesEn: ['Online Stores', 'Wholesalers & Distributors'],
    publicDetailsRoute: (loc) => `/${loc}/hub/shipping`,
    appRoute: (loc) => `/${loc}/hub/shipping`,
    route: (loc) => `/${loc}/hub/shipping`,
  },
  {
    key: 'd_pay',
    slug: 'payments',
    legacySystem: 'store',
    dataOwner: 'store_db',
    category: 'payments_shipping',
    compactGroup: 'commerce',
    productClass: 'store_dependent',
    labelAr: 'المدفوعات (D Pay)',
    labelEn: 'D Pay',
    taglineAr: 'تحصيل مدفوعات التاجر الإلكترونية منفصلًا عن اشتراك دعيدر',
    taglineEn: 'Merchant payment gateways separated from Daidar subscription billing',
    purposeAr: 'بوابة تحصيل إلكترونية وروابط دفع وتسويات لعملاء متجرك، مفصولة بالكامل عن اشتراكك في منصة دعيدر.',
    purposeEn: 'Merchant payment gateways, payment links, and settlement logs strictly separated from Daidar platform billing.',
    highlightsAr: ['وسائل COD/InstaPay/فودافون كاش جاهزة الآن', 'سجل تحصيل واسترداد جزئي منفصل عن دعيدر', 'بوابات البطاقات بانتظار مفاتيح التاجر'],
    highlightsEn: ['COD/InstaPay/Wallets live today', 'Settlements & partial refunds isolated from Daidar', 'Card gateways pending merchant keys'],
    readiness: 'beta',
    availabilityStatus: 'beta',
    countries: ['EG', 'SA', 'JO', 'AE'],
    requiredRoles: ['merchant', 'platform_admin'],
    requiresAuth: true,
    requiresStore: true,
    requiresPaidOrTrialEntitlement: true,
    featureEntitlements: ['payments.gateways'],
    integrationRequirements: {
      required: true,
      status: 'pending_provider',
      providersAr: 'مفاتيح تاجر معتمدة لبوابات الدفع (Kashier / Paymob / Fawry) مع تحقق توقيع Webhooks',
      providersEn: 'Verified merchant gateway credentials (Kashier / Paymob / Fawry) with signed webhooks',
    },
    supportedBusinessTypesAr: ['المتاجر الإلكترونية', 'مقدمو الخدمات الرقمية'],
    supportedBusinessTypesEn: ['Online Stores', 'Digital Service Providers'],
    publicDetailsRoute: (loc) => `/${loc}/hub/payments`,
    appRoute: (loc) => `/${loc}/hub/payments`,
    route: (loc) => `/${loc}/hub/payments`,
  },
  {
    key: 'd_ai',
    slug: 'ai',
    legacySystem: 'hub',
    dataOwner: 'ecosystem_db',
    category: 'tools_analytics',
    compactGroup: 'growth',
    productClass: 'standalone',
    labelAr: 'المساعد الذكي (D AI)',
    labelEn: 'D AI',
    taglineAr: 'مساعد ذكي بإشراف التاجر لكتابة الأوصاف وتحليل الأداء',
    taglineEn: 'Human-reviewed AI assistant for copy and insights with strict quotas',
    purposeAr: 'مساعد ذكي مقيد بحصص استخدام واضحة لمساعدة التاجر في كتابة أوصاف المنتجات والمحتوى التسويقي بمراجعة بشرية.',
    purposeEn: 'Quota-governed AI assistant for drafting product copy, marketing content, and performance summaries with human review.',
    highlightsAr: ['مسودات المنتجات وSEO بمراجعة بشرية جاهزة', 'تنقية PII وحماية Prompt Injection وحدود استهلاك', 'تفعيل التوليد الحر بانتظار مفتاح Gemini/OpenAI'],
    highlightsEn: ['Human-reviewed product/SEO drafts ready', 'PII redaction, injection guard & monthly quotas', 'Live LLM generation pending Gemini/OpenAI key'],
    readiness: 'beta',
    availabilityStatus: 'beta',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'platform_admin'],
    requiresAuth: true,
    requiresStore: false,
    requiresPaidOrTrialEntitlement: true,
    featureEntitlements: ['ai.assistant'],
    integrationRequirements: {
      required: true,
      status: 'pending_provider',
      providersAr: 'مزود نماذج ذكاء اصطناعي عبر طبقة تجريد (Gemini / OpenAI API) مع اعتماد تكلفة الاستهلاك',
      providersEn: 'AI Provider API via abstraction layer (Gemini / OpenAI) pending usage cost approval',
    },
    supportedBusinessTypesAr: ['جميع الأنشطة التجارية', 'فرق المحتوى والتسويق'],
    supportedBusinessTypesEn: ['All Businesses', 'Content & Marketing Teams'],
    publicDetailsRoute: (loc) => `/${loc}/hub/ai`,
    appRoute: (loc) => `/${loc}/hub/ai`,
    route: (loc) => `/${loc}/hub/ai`,
  },
  {
    key: 'd_community',
    slug: 'community',
    legacySystem: 'hub',
    dataOwner: 'hub_db',
    category: 'learning_community',
    compactGroup: 'tools',
    productClass: 'standalone',
    labelAr: 'مجتمع دعيدر (D Community)',
    labelEn: 'D Community',
    taglineAr: 'مساحة نقاش وأسئلة وتصويت على المزايا لأصحاب الأنشطة التجارية',
    taglineEn: 'Closed merchant Q&A, discussions, and feature voting inside Hub',
    purposeAr: 'مجتمع داخلي آمن لأصحاب الأنشطة التجارية لتبادل الخبرات وطرح الأسئلة والتصويت على المزايا القادمة (صوت واحد لكل عضو).',
    purposeEn: 'Safe internal merchant community for Q&A, business discussions, and 1-vote-per-member feature voting.',
    highlightsAr: ['أسئلة ونقاشات مع اعتماد الإجابة الصحيحة', 'تصويت واحد لكل عضو على اقتراحات المزايا', 'حماية تلقائية ضد تسرب بيانات العملاء والسبام'],
    highlightsEn: ['Q&A threads with accepted solutions', '1-vote-per-member feature request voting', 'Built-in PII leak guard, anti-spam & moderation'],
    readiness: 'beta',
    availabilityStatus: 'beta',
    countries: 'ALL',
    requiredRoles: ['customer', 'merchant', 'partner', 'platform_admin'],
    requiresAuth: true,
    requiresStore: false,
    requiresPaidOrTrialEntitlement: false,
    featureEntitlements: ['community.access'],
    integrationRequirements: {
      required: false,
      status: 'not_required',
      providersAr: 'لا يتطلب تكاملًا خارجيًا — يُبنى داخليًا في المرحلة المستقلة',
      providersEn: 'No external integration required — built natively in Stage 5',
    },
    supportedBusinessTypesAr: ['جميع أعضاء وشركاء دعيدر'],
    supportedBusinessTypesEn: ['All Daidar Members & Partners'],
    publicDetailsRoute: (loc) => `/${loc}/hub/community`,
    appRoute: (loc) => `/${loc}/hub/community`,
    route: (loc) => `/${loc}/hub/community`,
  },
] as const;

export function getHubService(key: string): HubServiceDefinition | null {
  return HUB_SERVICE_REGISTRY.find((s) => s.key === key) || null;
}

export function getHubServiceBySlug(slug: string): HubServiceDefinition | null {
  return HUB_SERVICE_REGISTRY.find((s) => s.slug === slug) || null;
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
  partner?:boolean;
  roles?: ServiceRole[];
  country?: string;
  hasStore?: boolean;
  storeCount?: number;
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

  if(svc.key==='d_partners'){
    const allowed=ctx.authenticated && (ctx.partner===true || !!ctx.roles?.includes('partner'));
    return {service_key:svc.key,allowed,visible:allowed,is_subscribed:allowed,reason_code:allowed?'ok':'role_missing',
      reason_ar:allowed?'متاح للاستخدام':'غير متاح لهذا الحساب',reason_en:allowed?'Available':'Unavailable for this account'};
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
  const storeBooking = svc.key === 'd_booking' && ctx.authenticated &&
    ctx.entitlements?.some(e => e.system === 'd_hub' && e.plan === 'D_hub' && e.status === 'active' && !!e.expires_at && isEntitlementLive(e, nowMs));
  if (((svc.readiness === 'coming_soon' && !storeBooking) || svc.readiness === 'internal_only') && !isAdmin) {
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
    (e) => e.system === svc.legacySystem || e.system === svc.key || (ctx.authenticated && e.system === 'd_hub' && e.plan === 'D_hub' && e.status === 'active' && !!e.expires_at)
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
  if (!hasRole && !(hasLiveEnt && ctx.authenticated && !ctx.roles?.length && svc.requiresStore && !ctx.hasStore)) {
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

  // Store requirement (note: d_social, d_ads, d_crm, d_tools, d_partners, d_academy do NOT require a store!)
  if ((svc.requiresStore || storeBooking) && !ctx.hasStore && (!isAdmin || storeBooking)) {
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

export function subscribedHubKeys(ctx:HubAccessContext): string[] {
  return HUB_SERVICE_REGISTRY.filter(svc=>{
    const decision=canAccessHubService(svc.key,ctx);
    return decision.is_subscribed && (decision.allowed || decision.reason_code==='store_required');
  }).map(svc=>svc.key);
}

export type SmartServiceActionKind =
  | 'open_public'
  | 'open_service'
  | 'select_store'
  | 'create_store'
  | 'sign_in'
  | 'subscribe'
  | 'view_details';

export interface SmartServiceAction {
  kind: SmartServiceActionKind;
  href: string;
  labelAr: string;
  labelEn: string;
  isPrimary: boolean;
}

/**
 * Single Source of Truth for contextual CTA labels & destinations (Sections 5 & 7).
 * NEVER routes non-store services to /hub/stores as a fallback!
 */
export function resolveSmartServiceAction(
  svc: HubServiceDefinition,
  ctx: {
    authenticated: boolean;
    storeCount: number;
    subscribedKeys: ReadonlySet<string>;
    storeIds?: readonly string[];
    platformAdmin?: boolean;
  },
  locale: 'ar' | 'en'
): SmartServiceAction {
  const detailsUrl = svc.publicDetailsRoute(locale);
  const isSubscribed = ctx.subscribedKeys.has(svc.key);

  if(ctx.authenticated && isSubscribed){
    const needsStore=svc.requiresStore || svc.key==='d_store' || svc.key==='d_booking'
    if(needsStore && !ctx.storeCount)return {
      kind:'create_store',href:`/${locale}/hub/stores`,labelAr:'إعداد المتجر',labelEn:'Set up store',isPrimary:true
    }
    const tabs:Partial<Record<HubServiceKey,string>>={d_marketing:'promotions',d_analytics:'reports',d_booking:'booking',d_crm:'crm'}
    const tab=tabs[svc.key]
    const direct=ctx.storeCount===1 && (tab || svc.key==='d_store')
    return {kind:'open_service',href:direct?`/${locale}/hub/dashboard?workspace=store${tab?'&tab='+tab:''}`:svc.route(locale),
      labelAr:svc.key==='d_flow'?'فتح الكاشير':svc.key==='d_store'?'إدارة المتجر':'فتح الخدمة',
      labelEn:svc.key==='d_flow'?'Open POS':svc.key==='d_store'?'Manage store':'Open service',isPrimary:true}
  }

  // Case 5: Incomplete / Integration Pending / Coming Soon -> Dedicated Service Details page
  if (svc.availabilityStatus === 'coming_soon' || svc.availabilityStatus === 'integration_pending') {
    return {
      kind: 'view_details',
      href: detailsUrl,
      labelAr: 'عرض التفاصيل',
      labelEn: 'View Details',
      isPrimary: false,
    };
  }

  // Case 1: Public & Free (e.g. D Tools)
  if (!svc.requiresAuth && !svc.requiresStore && !svc.requiresPaidOrTrialEntitlement && svc.key === 'd_tools') {
    return {
      kind: 'open_public',
      href: detailsUrl,
      labelAr: 'ابدأ مجانًا',
      labelEn: 'Start Free',
      isPrimary: true,
    };
  }

  // D Store itself
  if (svc.key === 'd_store') {
    if (ctx.authenticated && ctx.storeCount > 0) {
      return {
        kind: 'open_service',
        href: detailsUrl,
        labelAr: ctx.storeCount > 1 ? 'اختر متجرك' : 'إدارة الخدمة',
        labelEn: ctx.storeCount > 1 ? 'Select Store' : 'Manage Service',
        isPrimary: true,
      };
    }
    return {
      kind: 'create_store',
      href: detailsUrl,
      labelAr: 'أنشئ متجرك',
      labelEn: 'Create Your Store',
      isPrimary: true,
    };
  }

  // Case 2: Visitor on auth-required service -> Dedicated service route (shows clear service overview + Sign in with return_to)
  if (!ctx.authenticated && svc.requiresAuth) {
    return {
      kind: 'sign_in',
      href: detailsUrl,
      labelAr: 'استكشف الخدمة',
      labelEn: 'Explore Service',
      isPrimary: true,
    };
  }

  // Case 3: Store-dependent service
  if (svc.requiresStore) {
    if (ctx.storeCount === 0 && !ctx.platformAdmin) {
      return {
        kind: 'create_store',
        href: detailsUrl,
        labelAr: 'عرض متطلبات التفعيل',
        labelEn: 'Activation Requirements',
        isPrimary: true,
      };
    }
    if (ctx.storeCount > 1) {
      return {
        kind: 'select_store',
        href: detailsUrl,
        labelAr: 'اختر متجرك',
        labelEn: 'Select Store',
        isPrimary: true,
      };
    }
    return {
      kind: 'open_service',
      href: detailsUrl,
      labelAr: 'افتح الخدمة',
      labelEn: 'Open Service',
      isPrimary: true,
    };
  }

  // Case 4: Subscription-gated standalone/business/hybrid service
  if (svc.requiresPaidOrTrialEntitlement && !isSubscribed && !ctx.platformAdmin) {
    return {
      kind: 'subscribe',
      href: detailsUrl,
      labelAr: svc.key === 'd_flow' ? 'اشترك الآن' : 'تفعيل الخدمة',
      labelEn: svc.key === 'd_flow' ? 'Subscribe Now' : 'Activate Service',
      isPrimary: true,
    };
  }

  // Ready & entitled standalone/hybrid service
  return {
    kind: 'open_service',
    href: detailsUrl,
    labelAr: isSubscribed ? 'إدارة الخدمة' : 'افتح الخدمة',
    labelEn: isSubscribed ? 'Manage Service' : 'Open Service',
    isPrimary: true,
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

    const booking = svc.key === 'd_booking' && decision.allowed && ctx.hasStore;
    const item = {
      key: svc.key,
      slug: svc.slug,
      product_class: svc.productClass,
      legacy_system: svc.legacySystem,
      data_owner: svc.dataOwner,
      label: locale === 'ar' ? svc.labelAr : svc.labelEn,
      tagline: locale === 'ar' ? svc.taglineAr : svc.taglineEn,
      readiness: booking ? 'beta' : svc.readiness,
      availability_status: svc.availabilityStatus,
      requires_store: booking || svc.requiresStore,
      route: booking ? `/${locale}/hub/stores?view=store_owner&tab=booking` : svc.route(locale),
      public_details_route: booking ? `/${locale}/hub/stores?view=store_owner&tab=booking` : svc.publicDetailsRoute(locale),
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
