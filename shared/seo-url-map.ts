/**
 * DAIDAR SEO-006 — Canonical Intent-Cluster URL Map & Cannibalization Guardrails
 *
 * Single source of truth for:
 * - Pillar vs. Support page ownership across AR and EN
 * - Live vs. Planned routes (preserving 100% of existing Hub/Store/Service/Tool URLs)
 * - Explicit anti-cannibalization boundaries between neighboring intents
 */

export type UrlRole = 'pillar' | 'support' | 'tool_hub' | 'tool_leaf' | 'content_cluster'
export type UrlStatus = 'live' | 'planned'

export type CanonicalUrlOwner = {
  subPath: string // locale-agnostic path e.g. '', '/hub/stores', '/services/websites'
  role: UrlRole
  status: UrlStatus
  plannedWaveTask?: number
  parentSubPath: string | null
  owningClusters: readonly string[]
  primaryIntent: 'informational' | 'commercial' | 'transactional' | 'navigational' | 'local'
  targetFunnel: string
  nonOverlapBoundaryAr: string
}

export const CANONICAL_URL_OWNERS: readonly CanonicalUrlOwner[] = [
  {
    subPath: '',
    role: 'pillar',
    status: 'live',
    parentSubPath: null,
    owningClusters: ['CL-BRAND-DAIDAR'],
    primaryIntent: 'navigational',
    targetFunnel: 'Purchase',
    nonOverlapBoundaryAr: 'تملك نية البحث باسم براند دعيدر والتعريف العام بالشركة؛ لا تنافس صفحات الخدمات أو متجري على الكلمات التجارية المتخصصة.',
  },
  {
    subPath: '/hub',
    role: 'pillar',
    status: 'live',
    parentSubPath: '',
    owningClusters: ['CL-PRODUCT-HUB'],
    primaryIntent: 'commercial',
    targetFunnel: 'Solution Discovery',
    nonOverlapBoundaryAr: 'تملك بوابة دعيدر هب الموحدة وإدارة الأنظمة والاشتراكات وخدمة إدارة السيستم؛ لا تنافس صفحة متجري /hub/stores.',
  },
  {
    subPath: '/hub/stores',
    role: 'pillar',
    status: 'live',
    parentSubPath: '/hub',
    owningClusters: ['CL-MATJARI-CORE', 'CL-MATJARI-COLLOQUIAL', 'CL-MATJARI-EN'],
    primaryIntent: 'transactional',
    targetFunnel: 'Purchase',
    nonOverlapBoundaryAr: 'تملك نية «منصة متاجر جاهزة SaaS / تجربة 14 يومًا / 200 جنيه شهريًا / بدون عمولة»؛ لا تنافس /services/ecommerce-stores المخصصة للبرمجة الخاصة.',
  },
  {
    subPath: '/services',
    role: 'pillar',
    status: 'live',
    parentSubPath: '',
    owningClusters: [],
    primaryIntent: 'commercial',
    targetFunnel: 'Solution Discovery',
    nonOverlapBoundaryAr: 'صفحة فهرس وتوجيه للخدمات الأربع؛ توزّع القوة الداخلية نحو صفحات الخدمات الفرعية بدون سرقة كلماتها الأساسية.',
  },
  {
    subPath: '/services/websites',
    role: 'support',
    status: 'live',
    parentSubPath: '/services',
    owningClusters: ['CL-WEB-DEV-AR', 'CL-WEB-COLLOQUIAL', 'CL-WEB-DEV-EN', 'CL-LOCAL-EGYPT-CITIES', 'CL-AEO-QUESTIONS-WEB-ERP'],
    primaryIntent: 'transactional',
    targetFunnel: 'Purchase',
    nonOverlapBoundaryAr: 'تملك نية التعاقد مع شركة تصميم وبرمجة مواقع في مصر؛ الأسعار التفصيلية تذهب لـ /pricing والحاسبة التفاعلية لـ /tools/website-cost-calculator.',
  },
  {
    subPath: '/services/ecommerce-stores',
    role: 'support',
    status: 'live',
    parentSubPath: '/services',
    owningClusters: ['CL-ECOMM-CUSTOM', 'CL-ECOMM-CUSTOM-EN', 'CL-AEO-QUESTIONS-ECOMM'],
    primaryIntent: 'transactional',
    targetFunnel: 'Purchase',
    nonOverlapBoundaryAr: 'تملك نية برمجة متجر إلكتروني مخصص / B2B / متعدد التجار / ربط ERP وبوابات دفع؛ وتوجّه أصحاب الميزانيات السريعة إلى /hub/stores.',
  },
  {
    subPath: '/services/erp-crm-systems',
    role: 'support',
    status: 'live',
    parentSubPath: '/services',
    owningClusters: ['CL-ERP-CRM-AR', 'CL-SHOP-SYSTEM-COLLOQUIAL', 'CL-ERP-CRM-EN'],
    primaryIntent: 'transactional',
    targetFunnel: 'Purchase',
    nonOverlapBoundaryAr: 'تملك نية تطوير أنظمة ERP وCRM وإدارة الشركات المخصصة على الويب؛ وتنفصل عن برنامج سطح المكتب الأوفلاين في /products/daidar-flow.',
  },
  {
    subPath: '/services/booking-systems',
    role: 'support',
    status: 'live',
    parentSubPath: '/services',
    owningClusters: ['CL-BOOKING-AR', 'CL-BOOKING-EN'],
    primaryIntent: 'transactional',
    targetFunnel: 'Purchase',
    nonOverlapBoundaryAr: 'تملك نية أنظمة الحجز الإلكتروني والمواعيد وشركات السياحة والرحلات في مصر.',
  },
  {
    subPath: '/portfolio',
    role: 'pillar',
    status: 'live',
    parentSubPath: '',
    owningClusters: ['CL-CASE-STUDIES'],
    primaryIntent: 'commercial',
    targetFunnel: 'Comparison',
    nonOverlapBoundaryAr: 'تملك نية استعراض سابقة الأعمال ودراسات الحالة الموثّقة كدليل ثقة يدعم صفحات الخدمات.',
  },
  {
    subPath: '/tools',
    role: 'tool_hub',
    status: 'live',
    parentSubPath: '',
    owningClusters: ['CL-TOOLS-HUB'],
    primaryIntent: 'informational',
    targetFunnel: 'Awareness',
    nonOverlapBoundaryAr: 'فهرس عام يجمع الأدوات الـ 20؛ كل أداة تملك صفحتها المستقلة /tools/<slug> لكلمتها المتخصصة فقط.',
  },
  {
    subPath: '/pricing',
    role: 'pillar',
    status: 'planned',
    plannedWaveTask: 108,
    parentSubPath: '',
    owningClusters: ['CL-PRICING-EGYPT', 'CL-PRICING-EGYPT-EN'],
    primaryIntent: 'commercial',
    targetFunnel: 'Comparison',
    nonOverlapBoundaryAr: 'تملك نية المقارنة الشاملة لأسعار المواقع والمتاجر والأنظمة بالجنيه المصري من المصدر المعتمد دون تضارب مع الحاسبات التفاعلية.',
  },
  {
    subPath: '/products/daidar-flow',
    role: 'support',
    status: 'planned',
    plannedWaveTask: 107,
    parentSubPath: '/hub',
    owningClusters: ['CL-PRODUCT-FLOW'],
    primaryIntent: 'commercial',
    targetFunnel: 'Solution Discovery',
    nonOverlapBoundaryAr: 'تملك نية برنامج إدارة المخزون لسطح المكتب (ويندوز أوفلاين SQLite) بصراحة تامة حول نطاقه الحالي بدون وعود POS غير منشورة.',
  },
  {
    subPath: '/compare/ecommerce-platforms-egypt',
    role: 'support',
    status: 'planned',
    plannedWaveTask: 118,
    parentSubPath: '/hub/stores',
    owningClusters: ['CL-COMPARE-PLATFORMS', 'CL-COMPARE-EN'],
    primaryIntent: 'commercial',
    targetFunnel: 'Comparison',
    nonOverlapBoundaryAr: 'تملك نية المقارنات الموضوعية (بديل شوبيفاي في مصر، جاهز مقابل مخصص، ووكومرس مقابل SaaS) وتربط نحو متجري والبرمجة المخصصة.',
  },
  {
    subPath: '/local/damietta',
    role: 'support',
    status: 'planned',
    plannedWaveTask: 112,
    parentSubPath: '/services',
    owningClusters: ['CL-LOCAL-DAMIETTA'],
    primaryIntent: 'local',
    targetFunnel: 'Purchase',
    nonOverlapBoundaryAr: 'تملك نية البحث المحلي عن شركة برمجة وتصميم مواقع في دمياط ودمياط الجديدة بدون إنشاء صفحات Doorway لباقي المحافظات.',
  },
  {
    subPath: '/industries/furniture-damietta',
    role: 'support',
    status: 'planned',
    plannedWaveTask: 109,
    parentSubPath: '/services',
    owningClusters: ['CL-IND-FURNITURE'],
    primaryIntent: 'commercial',
    targetFunnel: 'Solution Discovery',
    nonOverlapBoundaryAr: 'تملك نية حلول قطاع معارض ومصانع الأثاث والموبليا (كتالوج/متجر/تصنيع) منفصلة عن البحث المحلي العام في /local/damietta.',
  },
  {
    subPath: '/industries/fashion-retail',
    role: 'support',
    status: 'planned',
    plannedWaveTask: 109,
    parentSubPath: '/services',
    owningClusters: ['CL-IND-FASHION'],
    primaryIntent: 'commercial',
    targetFunnel: 'Solution Discovery',
    nonOverlapBoundaryAr: 'تملك نية متاجر وأنظمة الملابس والعطور والإكسسوارات في مصر.',
  },
  {
    subPath: '/industries/electronics-retail',
    role: 'support',
    status: 'planned',
    plannedWaveTask: 109,
    parentSubPath: '/services',
    owningClusters: ['CL-IND-ELECTRONICS'],
    primaryIntent: 'commercial',
    targetFunnel: 'Solution Discovery',
    nonOverlapBoundaryAr: 'تملك نية متاجر وحلول الموبايلات والإلكترونيات والأجهزة في مصر.',
  },
  {
    subPath: '/industries/logistics-shipping',
    role: 'support',
    status: 'planned',
    plannedWaveTask: 109,
    parentSubPath: '/services',
    owningClusters: ['CL-IND-LOGISTICS'],
    primaryIntent: 'commercial',
    targetFunnel: 'Solution Discovery',
    nonOverlapBoundaryAr: 'تملك نية حلول شركات الشحن والتخليص الجمركي وتتبع الطرود في مصر.',
  },
  {
    subPath: '/industries/clinics-centers',
    role: 'support',
    status: 'planned',
    plannedWaveTask: 109,
    parentSubPath: '/services',
    owningClusters: ['CL-IND-CLINICS'],
    primaryIntent: 'commercial',
    targetFunnel: 'Solution Discovery',
    nonOverlapBoundaryAr: 'تملك نية حلول العيادات والمراكز الطبية ومعامل التحاليل في مصر.',
  },
  {
    subPath: '/industries/engineering-contracting',
    role: 'support',
    status: 'planned',
    plannedWaveTask: 109,
    parentSubPath: '/services',
    owningClusters: ['CL-IND-CONTRACTING'],
    primaryIntent: 'commercial',
    targetFunnel: 'Solution Discovery',
    nonOverlapBoundaryAr: 'تملك نية حلول شركات المقاولات والمكاتب الهندسية ومتابعة المشاريع.',
  },
  {
    subPath: '/industries/wholesale-distribution',
    role: 'support',
    status: 'planned',
    plannedWaveTask: 109,
    parentSubPath: '/services',
    owningClusters: ['CL-IND-WHOLESALE'],
    primaryIntent: 'commercial',
    targetFunnel: 'Solution Discovery',
    nonOverlapBoundaryAr: 'تملك نية حلول شركات الجملة والتوزيع والمصانع والمناديب B2B في مصر.',
  },
  {
    subPath: '/articles/ecommerce-guides',
    role: 'content_cluster',
    status: 'planned',
    plannedWaveTask: 114,
    parentSubPath: '/articles',
    owningClusters: ['CL-CONTENT-ECOMM-GUIDES'],
    primaryIntent: 'informational',
    targetFunnel: 'Awareness',
    nonOverlapBoundaryAr: 'مجموعة مقالات توعوية للتجارة الإلكترونية في مصر تدعم /hub/stores و/services/ecommerce-stores بروابط داخلية.',
  },
  {
    subPath: '/articles/software-guides',
    role: 'content_cluster',
    status: 'planned',
    plannedWaveTask: 114,
    parentSubPath: '/articles',
    owningClusters: ['CL-CONTENT-SOFTWARE-GUIDES'],
    primaryIntent: 'informational',
    targetFunnel: 'Problem Discovery',
    nonOverlapBoundaryAr: 'مجموعة مقالات تعليمية لاختيار التقنيات والعقود وحماية البيانات تدعم /services/websites و/services/erp-crm-systems.',
  },
  {
    subPath: '/articles/store-growth-retention',
    role: 'content_cluster',
    status: 'planned',
    plannedWaveTask: 114,
    parentSubPath: '/articles',
    owningClusters: ['CL-CONTENT-RETENTION'],
    primaryIntent: 'informational',
    targetFunnel: 'Retention',
    nonOverlapBoundaryAr: 'مجموعة مقالات لمرحلة ما بعد الإطلاق والنمو وتكرار الطلب لأصحاب المتاجر والمواقع القائمة.',
  },
] as const

export const CANNIBALIZATION_RULES: readonly {
  id: string
  pair: readonly [string, string]
  ruleAr: string
}[] = [
  {
    id: 'CAN-01',
    pair: ['/hub/stores', '/services/ecommerce-stores'],
    ruleAr: 'متجري (/hub/stores) يملك نية المتجر الجاهز السريع باشتراك 200 ج/شهر وتجربة 14 يومًا، بينما /services/ecommerce-stores تملك البرمجة الخاصة والتكاملات المخصصة وB2B.',
  },
  {
    id: 'CAN-02',
    pair: ['/services/websites', '/pricing'],
    ruleAr: '/services/websites تملك نية التعاقد والتنفيذ، بينما /pricing تملك نية مقارنة الأسعار والباقات بالجنيه المصري، و/tools/*-cost-calculator تملك نية التقدير التفاعلي.',
  },
  {
    id: 'CAN-03',
    pair: ['/services/erp-crm-systems', '/products/daidar-flow'],
    ruleAr: '/services/erp-crm-systems تملك الأنظمة المخصصة على الويب، بينما /products/daidar-flow تملك برنامج سطح المكتب الأوفلاين لإدارة المخزون فقط.',
  },
  {
    id: 'CAN-04',
    pair: ['/local/damietta', '/industries/furniture-damietta'],
    ruleAr: '/local/damietta تملك نية البحث المحلي عن شركة برمجة في دمياط/دمياط الجديدة، بينما /industries/furniture-damietta تملك حلول قطاع الأثاث والموبليا.',
  },
  {
    id: 'CAN-05',
    pair: ['/tools', '/tools/<slug>'],
    ruleAr: 'فهرس /tools يملك الكلمات العامة للأدوات المجانية فقط، بينما كل أداة فرعية تملك كلمتها وحاسبتها المتخصصة 1-إلى-1.',
  },
  {
    id: 'CAN-06',
    pair: ['/articles/*', '/services/*'],
    ruleAr: 'المقالات تملك النية المعلوماتية (كيف/لماذا/خطوات) وتربط داخليًا بصفحات الخدمات التجارية دون استهداف نفس الكلمات الشرائية المباشرة.',
  },
] as const

export function findOwnerByCluster(clusterId: string): CanonicalUrlOwner | undefined {
  return CANONICAL_URL_OWNERS.find((owner) => owner.owningClusters.includes(clusterId))
}
