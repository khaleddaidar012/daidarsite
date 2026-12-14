#!/usr/bin/env node
/**
 * DAIDAR SEO-005 — Egypt Keyword Dataset Builder (1,000+ curated, deduplicated queries)
 * Generates:
 *   - docs/SEO_KEYWORD_MAP.csv (UTF-8 BOM, RFC 4180 escaped, formula-safe)
 *   - docs/SEO_KEYWORD_SCHEMA.md (data contract + live breakdown statistics)
 *
 * Guardrails:
 *   - Every query maps directly to real Daidar services, products, 20 free tools, or planned content/industry hubs.
 *   - Zero fabricated search volumes or keyword difficulty scores (marked NOT_CONNECTED_REQUIRES_ACCESS).
 *   - Zero doorway/city-stuffing spam.
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const DATE = '2026-12-14'

function normalizeKey(raw) {
  return raw
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[؟?!.,،؛:"'()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const BRAND_PATTERNS = [/\bdaidar\b/i, /daidarsolu/i, /\bmatjari\b/i, /دعيدر/, /متجري/]
function brandType(kw) {
  const n = normalizeKey(kw)
  return BRAND_PATTERNS.some((re) => re.test(n)) ? 'branded' : 'non_branded'
}

const rows = []
const seen = new Set()

function add(entry) {
  const keyword = entry.keyword.replace(/\s+/g, ' ').trim()
  if (!keyword) return false
  const nk = normalizeKey(keyword)
  if (!nk || seen.has(nk)) return false
  seen.add(nk)
  const detectedLocale = entry.locale || (/[a-z]/i.test(keyword) && !/[\u0600-\u06FF]/.test(keyword) ? 'en' : 'ar')
  const resolvedRegister = detectedLocale === 'en' ? 'english' : (entry.register || 'msa')
  let resolvedUrl = entry.url
  if (detectedLocale === 'en' && /^\/ar(\/|$)/.test(resolvedUrl)) {
    resolvedUrl = resolvedUrl.replace(/^\/ar(\/|$)/, '/en$1')
  } else if (detectedLocale === 'en' && /^PLANNED:\/ar(\/|$)/.test(resolvedUrl)) {
    resolvedUrl = resolvedUrl.replace(/^PLANNED:\/ar(\/|$)/, 'PLANNED:/en$1')
  }
  rows.push({
    keyword,
    normalized_key: nk,
    locale: detectedLocale,
    register: resolvedRegister,
    brand_type: brandType(keyword),
    keyword_role: entry.role || 'long_tail',
    cluster_id: entry.cluster,
    search_intent: entry.intent,
    funnel_stage: entry.funnel,
    target_industry: entry.industry || 'general_sme',
    target_location: entry.location || 'Egypt',
    target_url: resolvedUrl,
    business_value: entry.value || 'medium',
    priority: entry.priority || 'P1',
    search_volume: 'NOT_CONNECTED_REQUIRES_ACCESS',
    keyword_difficulty: 'NOT_CONNECTED_REQUIRES_ACCESS',
    volume_source: 'unverified_pending_gsc_kwp',
    research_date: DATE,
    market: 'EG',
  })
  return true
}

function addGroup(base, list) {
  for (const item of list) {
    if (typeof item === 'string') {
      add({ ...base, keyword: item })
    } else {
      add({ ...base, ...item })
    }
  }
}

// ============================================================================
// 1. COLLOQUIAL EGYPTIAN & PROBLEM DISCOVERY (§5 Seeds + Real Egyptian Queries)
// ============================================================================
addGroup(
  { cluster: 'CL-MATJARI-COLLOQUIAL', intent: 'commercial', funnel: 'Problem Discovery', industry: 'retail_shop', url: '/ar/hub/stores', register: 'colloquial_eg', value: 'high', priority: 'P0' },
  [
    { keyword: 'اعمل متجر اون لاين ازاي', role: 'primary' },
    { keyword: 'ازاي ابيع منتجاتي على النت', role: 'primary' },
    'عاوز اعمل لينك لمنتجاتي',
    'اعمل كتالوج منتجات ازاي',
    'ازاي اعمل متجر الكتروني وابيع عليه',
    'عاوز اعمل متجر على النت من غير برمجة',
    'ازاي افتح محل اونلاين في مصر',
    'عايز اعمل صفحة بيع منتجات بالاسعار',
    'ازاي استقبل اوردرات على الواتس بشكل منظم',
    'تنظيم اوردرات فيسبوك وانستجرام',
    'عاوز رابط ابعته للزبائن يشوفوا الاسعار',
    'بديل الرد اليدوي على رسائل الاسعار',
    'ازاي ابيع اونلاين من البيت في مصر',
    'افتح متجر اونلاين ببلاش ازاي',
    'عايز اجرب متجر الكتروني مجاني قبل ما ادفع',
    'ارخص طريقة اعمل بيها متجر اونلاين في مصر',
    'متجر اونلاين من غير عمولة على البيع',
    'ازاي ابيع على النت واستلم فودافون كاش',
    'ازاي ابيع منتجاتي بـ انستاباي',
    'عايز متجر يفتح على الموبايل بسرعة',
    'عاوز اعمل متجر ملابس اونلاين في مصر',
    'عاوز اعمل متجر اكسسوارات وهدايا اونلاين',
    'عاوز اعمل متجر عطور اونلاين',
    'ازاي اعمل منيو منتجات بالصور والاسعار',
    'ازاي اعرض بضاعة المحل على النت',
    'عاوز اعمل متجر للمحل بتاعي في مصر',
    'ازاي ابيع منتجات جملة اونلاين',
    'عاوز رابط واحد لكل منتجات المحل',
    'ازاي اعمل متجر واديره من الموبايل بس',
    'متجر اونلاين باشتراك شهري بسيط في مصر',
    'ازاي اضيف منتجاتي على متجر الكتروني',
    'احسن طريقة لبيع المنتجات على الانترنت في مصر',
    'ازاي ابدأ تجارة الكترونية برأس مال صغير في مصر',
    'عاوز اعمل موقع بيع منتجات في مصر',
    'ازاي اعمل سلة مشتريات لزبائن المحل',
  ]
)

addGroup(
  { cluster: 'CL-WEB-COLLOQUIAL', intent: 'transactional', funnel: 'Solution Discovery', industry: 'general_sme', url: '/ar/services/websites', register: 'colloquial_eg', value: 'high', priority: 'P0' },
  [
    { keyword: 'عاوز أعمل موقع', role: 'primary' },
    { keyword: 'عايز اعمل موقع لمشروعي', role: 'primary' },
    'حد يعملي موقع',
    'بكام اعمل موقع لشركتي في مصر',
    'عايز اعمل ويب سايت للشركة',
    'عاوز اعمل موقع تعريفي لشغلي',
    'مين يعمل مواقع محترمة في مصر',
    'عايز موقع سريع وشكله شيك للشركة',
    'ازاي اعمل موقع باسم شركتي',
    'بكام تصميم ويب سايت في مصر',
    'عاوز اعمل صفحة هبوط للاعلانات',
    'محتاج حد يبرمجلي موقع خاص',
    'عاوز اطور موقع الشركة القديم',
    'ازاي اعمل موقع عربي وانجليزي لشركتي',
    'عاوز موقع يظهر في جوجل لما الناس تبحث',
    'تكلفة عمل ويب سايت صغير في مصر',
    'عاوز اعمل موقع لمصنعي',
    'عاوز اعمل موقع لمكتب هندسي',
    'عاوز اعمل موقع لشركة شحن',
    'عاوز اعمل موقع لمعرض اثاث',
    'ازاي احجز دومين واستضافة لموقعي في مصر',
    'هل الافضل ووردبريس ولا برمجة خاصة لموقعي',
    'عايز شركة برمجة مضمونة في مصر',
    'ازاي اختار شركة تصميم مواقع في مصر',
    'عايز موقع بملكية كاملة للكود والدومين',
  ]
)

addGroup(
  { cluster: 'CL-SHOP-SYSTEM-COLLOQUIAL', intent: 'commercial', funnel: 'Problem Discovery', industry: 'retail_shop', url: '/ar/services/erp-crm-systems', register: 'colloquial_eg', value: 'high', priority: 'P0' },
  [
    { keyword: 'عاوز برنامج للمحل', role: 'primary' },
    { keyword: 'محتاج سيستم للشركة', role: 'primary' },
    'ازاي احسب مكسب المحل',
    'ازاي انظم حسابات المحل',
    'عاوز ابطل استخدام الدفاتر',
    'برنامج يسجل ديون الناس',
    'برنامج يسجل البضاعة',
    'برنامج يحسب الأرباح',
    'برنامج للفواتير',
    'برنامج للمبيعات',
    'برنامج للمخزن',
    'برنامج شغال من غير نت',
    'برنامج شغال على الموبايل والكمبيوتر',
    'برنامج لإدارة الموظفين',
    'عايز سيستم ادارة مخازن ومبيعات للمحل',
    'عاوز برنامج جرد بضاعة بالباركود',
    'ازاي اعرف اللي بايعه واللي باقي في المخزن',
    'عايز برنامج يتابع حسابات الموردين والعملاء',
    'سيستم للمحل بدل الكشكول والدفاتر',
    'ازاي امنع العجز في مخزن المحل',
    'عاوز برنامج فواتير وحسابات سهل بالعربي',
    'برنامج ادارة محل ملابس ومقاسات والوان',
    'برنامج ادارة محل موبايلات واكسسوارات',
    'برنامج ادارة محل عطارة وسوبر ماركت',
    'برنامج ادارة معرض اثاث ومفروشات',
    'برنامج ادارة قطع غيار سيارات ومخازن',
    'ازاي اعمل صلاحيات للموظفين في السيستم',
    'محتاج برنامج يطلع تقارير ارباح يومية وشهرية',
    'بكام اعمل سيستم مخصوص لشركتي في مصر',
    'برنامج ادارة فروع متعددة في مصر',
  ]
)

// ============================================================================
// 2. MATJARI & E-COMMERCE PLATFORMS (AR + EN + Sectors + Comparisons + Pricing)
// ============================================================================
addGroup(
  { cluster: 'CL-MATJARI-CORE', intent: 'transactional', funnel: 'Purchase', industry: 'retail_shop', url: '/ar/hub/stores', register: 'msa', value: 'high', priority: 'P0' },
  [
    { keyword: 'إنشاء متجر إلكتروني', role: 'primary' },
    { keyword: 'إنشاء متجر إلكتروني في مصر', role: 'primary' },
    { keyword: 'متجر إلكتروني بتجربة مجانية', role: 'secondary' },
    'إنشاء متجر إلكتروني مجاني',
    'متجر إلكتروني رخيص في مصر',
    'متجر إلكتروني باشتراك شهري',
    'إنشاء متجر إلكتروني بدون برمجة',
    'إنشاء متجر إلكتروني في دقائق',
    'منصة إنشاء متاجر إلكترونية في مصر',
    'منصة متاجر إلكترونية مصرية بالجنيه',
    'متجر إلكتروني بدون عمولة على المبيعات',
    'أفضل منصة متاجر إلكترونية في مصر',
    'متجر إلكتروني عربي احترافي',
    'متجر إلكتروني يدعم واتساب',
    'متجر إلكتروني يدعم انستاباي وفودافون كاش',
    'متجر إلكتروني يدعم الدفع عند الاستلام في مصر',
    'عرض المنتجات أون لاين',
    'كتالوج منتجات إلكتروني',
    'رابط متجر إلكتروني مخصص',
    'ربط دومين خاص بالمتجر الإلكتروني',
    'متجر إلكتروني متجاوب مع الموبايل',
    'متجر إلكتروني بثيمات احترافية',
    'إدارة طلبات المتجر الإلكتروني',
    'لوحة تحكم متجر إلكتروني بالعربي',
    'تجربة 14 يوم مجانًا لمتجر إلكتروني',
    'متجر إلكتروني بـ 200 جنيه شهريًا',
    'ارخص اشتراك متجر إلكتروني في مصر',
    'فتح متجر إلكتروني للمشاريع الصغيرة',
    'إنشاء متجر إلكتروني لتجار الجملة والتجزئة',
    'تطوير متجر إلكتروني جاهز للبيع فورًا',
    'انشاء متجر الكتروني احترافي بدون خبرة تقنية',
    'منصة بيع اونلاين في مصر بالجنيه المصري',
    'إنشاء متجر إلكتروني مع إدارة منتجات سهلة',
    'متجر إلكتروني بواجهة عربية وإنجليزية',
    'تثبيت تطبيق المتجر على الموبايل PWA',
  ]
)

addGroup(
  { cluster: 'CL-MATJARI-EN', intent: 'transactional', funnel: 'Purchase', industry: 'retail_shop', url: '/en/hub/stores', locale: 'en', register: 'english', value: 'high', priority: 'P0' },
  [
    { keyword: 'Ecommerce Platform Egypt', role: 'primary' },
    { keyword: 'Online Store Builder Egypt', role: 'primary' },
    { keyword: 'create online store in Egypt', role: 'secondary' },
    'affordable ecommerce platform Egypt EGP',
    'online store builder with free trial Egypt',
    'zero commission ecommerce platform Egypt',
    'Arabic English online store builder Egypt',
    'launch online store in minutes Egypt',
    'WhatsApp ordering online store Egypt',
    'mobile friendly online store builder Egypt',
    'EGP subscription ecommerce platform',
    'best Shopify alternative in Egypt',
    'online store with custom domain Egypt',
    'small business ecommerce platform Egypt',
    'ready made online store themes Arabic',
    'cash on delivery online store Egypt',
    'online product catalog with cart Egypt',
    'PWA online store builder Egypt',
    'multi theme storefront platform Egypt',
    'start selling online in Egypt without coding',
  ]
)

const ECOMM_SECTORS = [
  ['للملابس', 'fashion_apparel', 'CL-IND-FASHION', 'PLANNED:/ar/industries/fashion-retail'],
  ['للعطور', 'perfumes_cosmetics', 'CL-IND-FASHION', 'PLANNED:/ar/industries/fashion-retail'],
  ['للأثاث', 'furniture_damietta', 'CL-IND-FURNITURE', 'PLANNED:/ar/industries/furniture-damietta'],
  ['للموبايلات', 'mobile_electronics', 'CL-IND-ELECTRONICS', 'PLANNED:/ar/industries/electronics-retail'],
  ['للأكل', 'food_grocery', 'CL-MATJARI-CORE', '/ar/hub/stores'],
  ['لمستحضرات التجميل', 'perfumes_cosmetics', 'CL-IND-FASHION', 'PLANNED:/ar/industries/fashion-retail'],
  ['للأحذية والشنط', 'fashion_apparel', 'CL-IND-FASHION', 'PLANNED:/ar/industries/fashion-retail'],
  ['للإكسسوارات والهدايا', 'fashion_apparel', 'CL-IND-FASHION', 'PLANNED:/ar/industries/fashion-retail'],
  ['للعطارة والمنتجات الغذائية', 'food_grocery', 'CL-MATJARI-CORE', '/ar/hub/stores'],
  ['للأدوات المنزلية', 'retail_shop', 'CL-MATJARI-CORE', '/ar/hub/stores'],
  ['لقطع غيار السيارات', 'retail_shop', 'CL-ECOMM-CUSTOM', '/ar/services/ecommerce-stores'],
  ['للإلكترونيات والأجهزة', 'mobile_electronics', 'CL-IND-ELECTRONICS', 'PLANNED:/ar/industries/electronics-retail'],
  ['للمفروشات والستائر', 'furniture_damietta', 'CL-IND-FURNITURE', 'PLANNED:/ar/industries/furniture-damietta'],
  ['للنظارات والساعات', 'fashion_apparel', 'CL-MATJARI-CORE', '/ar/hub/stores'],
  ['للمنتجات اليدوية الهاند ميد', 'retail_shop', 'CL-MATJARI-CORE', '/ar/hub/stores'],
  ['للأدوات المكتبية والكتب', 'retail_shop', 'CL-MATJARI-CORE', '/ar/hub/stores'],
  ['لمستلزمات الأطفال والألعاب', 'retail_shop', 'CL-MATJARI-CORE', '/ar/hub/stores'],
  ['للأدوات الرياضية', 'retail_shop', 'CL-MATJARI-CORE', '/ar/hub/stores'],
]
for (const [label, industry, cluster, url] of ECOMM_SECTORS) {
  add({ keyword: `متجر إلكتروني ${label}`, cluster, intent: 'commercial', funnel: 'Solution Discovery', industry, url, register: 'msa', role: 'secondary', value: 'high', priority: 'P1' })
  add({ keyword: `إنشاء متجر إلكتروني ${label} في مصر`, cluster, intent: 'transactional', funnel: 'Purchase', industry, url, register: 'msa', role: 'long_tail', value: 'high', priority: 'P1' })
  add({ keyword: `تصميم متجر ${label} أونلاين`, cluster, intent: 'commercial', funnel: 'Solution Discovery', industry, url, register: 'msa', role: 'long_tail', value: 'medium', priority: 'P1' })
}

addGroup(
  { cluster: 'CL-ECOMM-CUSTOM', intent: 'transactional', funnel: 'Purchase', industry: 'general_sme', url: '/ar/services/ecommerce-stores', register: 'msa', value: 'high', priority: 'P0' },
  [
    { keyword: 'تصميم متجر إلكتروني', role: 'primary' },
    { keyword: 'تصميم متجر إلكتروني في مصر', role: 'primary' },
    { keyword: 'شركة تصميم متاجر إلكترونية في مصر', role: 'secondary' },
    'برمجة متجر إلكتروني مخصص في مصر',
    'تطوير متجر إلكتروني احترافي',
    'تكلفة إنشاء متجر إلكتروني في مصر',
    'أسعار تصميم المتاجر الإلكترونية في مصر',
    'ربط المتجر الإلكتروني ببوابات الدفع في مصر',
    'ربط المتجر الإلكتروني بـ Paymob و Kashier',
    'ربط المتجر الإلكتروني بشركات الشحن في مصر',
    'تصميم متجر إلكتروني متعدد التجار في مصر',
    'تصميم متجر إلكتروني B2B للجملة في مصر',
    'تطوير متجر إلكتروني سريع ومحسن لمحركات البحث',
    'تصميم متجر إلكتروني مربوط بنظام ERP والمخازن',
    'برمجة متجر إلكتروني عربي وإنجليزي',
    'أفضل شركة إنشاء متاجر إلكترونية في مصر',
    'تحويل صفحة فيسبوك إلى متجر إلكتروني احترافي',
    'تطوير متجر إلكتروني مع تطبيق موبايل',
    'تصميم متجر إلكتروني مخصص للشركات الكبرى',
    'الفرق بين المتجر الجاهز والمتجر المبرمج خصيصًا',
  ]
)

addGroup(
  { cluster: 'CL-ECOMM-CUSTOM-EN', intent: 'transactional', funnel: 'Purchase', industry: 'general_sme', url: '/en/services/ecommerce-stores', locale: 'en', register: 'english', value: 'high', priority: 'P1' },
  [
    { keyword: 'ecommerce development company Egypt', role: 'primary' },
    'custom ecommerce website development Egypt',
    'ecommerce website cost in Egypt',
    'online store design agency Egypt',
    'B2B ecommerce platform development Egypt',
    'multi vendor marketplace development Egypt',
    'ecommerce ERP integration Egypt',
    'Paymob Kashier payment gateway integration Egypt',
    'bilingual Arabic English ecommerce store Egypt',
    'Next.js custom ecommerce development Egypt',
    'high speed mobile ecommerce website Egypt',
    'hire ecommerce developers in Egypt',
  ]
)

// ============================================================================
// 3. COMPARISONS & ALTERNATIVES (Objective, Honest — Task 118)
// ============================================================================
addGroup(
  { cluster: 'CL-COMPARE-PLATFORMS', intent: 'commercial', funnel: 'Comparison', industry: 'retail_shop', url: 'PLANNED:/ar/compare/ecommerce-platforms-egypt', register: 'msa', value: 'high', priority: 'P1' },
  [
    { keyword: 'بدائل منصات المتاجر الإلكترونية في مصر', role: 'primary' },
    { keyword: 'أفضل بديل شوبيفاي في مصر بالجنيه', role: 'primary' },
    'مقارنة منصات إنشاء المتاجر الإلكترونية في مصر',
    'الفرق بين شوبيفاي والمنصات المصرية للمتاجر',
    'شوبيفاي ولا متجر مصري بالجنيه',
    'مقارنة تكلفة شوبيفاي مقابل منصة محلية في مصر',
    'بديل شوبيفاي بدون عمولة مبيعات في مصر',
    'الفرق بين ووكومرس ومنصة متاجر جاهزة في مصر',
    'ووردبريس ووكومرس ولا متجر SaaS جاهز',
    'متجر جاهز باشتراك شهري ولا برمجة خاصة',
    'مقارنة بين المنصات الجاهزة والبرمجة المخصصة للمتاجر',
    'أرخص منصة متاجر إلكترونية في مصر مقارنة شاملة',
    'بديل فونديرا في مصر',
    'مقارنة منصات المتاجر التي تدعم الدفع المصري',
    'أفضل منصة متجر إلكتروني لمبتدئ في مصر',
    'أفضل منصة متجر إلكتروني بدون دفع بالدولار',
    'متى أختار متجر جاهز ومتى أختار برمجة خاصة',
    'مقارنة تكلفة المتجر الإلكتروني على سنة و3 سنوات',
    'عيوب ومميزات المتاجر الجاهزة في مصر',
    'مقارنة ووردبريس مقابل Next.js لمواقع الشركات',
    'مقارنة Odoo مقابل تطوير نظام ERP مخصص في مصر',
    'الفرق بين نظام ERP جاهز ونظام ERP مخصص للشركات',
    'برنامج كاشير أوفلاين ولا سحابي أيهما أفضل للمحل',
    'مقارنة أنظمة إدارة المخازن للشركات الصغيرة في مصر',
    'بديل الإكسيل لإدارة المحلات والمخازن في مصر',
  ]
)

addGroup(
  { cluster: 'CL-COMPARE-EN', intent: 'commercial', funnel: 'Comparison', industry: 'retail_shop', url: 'PLANNED:/en/compare/ecommerce-platforms-egypt', locale: 'en', register: 'english', value: 'high', priority: 'P2' },
  [
    { keyword: 'Shopify alternatives in Egypt EGP', role: 'primary' },
    'SaaS store builder vs custom ecommerce Egypt',
    'WooCommerce vs hosted ecommerce platform Egypt',
    'Odoo vs custom ERP development in Egypt',
    'ready made vs custom software cost Egypt',
    'WordPress vs Next.js for business websites Egypt',
    'Excel vs inventory management software small business',
    'offline desktop POS vs cloud POS Egypt',
    'best ecommerce platform comparison Egypt',
    'no commission Shopify alternative Egypt',
  ]
)

// ============================================================================
// 4. CORPORATE WEBSITES & WEB DEVELOPMENT (AR + EN)
// ============================================================================
addGroup(
  { cluster: 'CL-WEB-DEV-AR', intent: 'transactional', funnel: 'Purchase', industry: 'general_sme', url: '/ar/services/websites', register: 'msa', value: 'high', priority: 'P0' },
  [
    { keyword: 'تصميم مواقع إلكترونية', role: 'primary' },
    { keyword: 'شركة تصميم مواقع في مصر', role: 'primary' },
    { keyword: 'شركة برمجة مواقع', role: 'secondary' },
    { keyword: 'أسعار تصميم المواقع في مصر', role: 'secondary' },
    'أسعار تصميم المواقع',
    'تكلفة عمل موقع إلكتروني في مصر',
    'تصميم موقع شركة',
    'تصميم موقع شركة احترافي في مصر',
    'تصميم موقع لمحل',
    'تصميم موقع مصنع',
    'تصميم موقع شخصي',
    'إنشاء موقع لمشروع صغير',
    'تصميم Landing Page',
    'تصميم صفحة هبوط احترافية في مصر',
    'تصميم موقع عربي وإنجليزي',
    'برمجة مواقع إلكترونية مخصصة في مصر',
    'أفضل شركة تصميم مواقع إلكترونية في مصر',
    'تطوير مواقع الشركات والمؤسسات في مصر',
    'إعادة تصميم وتطوير موقع إلكتروني قديم',
    'تصميم موقع متوافق مع محركات البحث SEO',
    'تصميم موقع سريع الاستجابة للموبايل',
    'تصميم موقع تعريفي لشركة مقاولات في مصر',
    'تصميم موقع لشركة شحن ولوجستيات في مصر',
    'تصميم موقع لمكتب محاماة واستشارات',
    'تصميم موقع لعيادة أو مركز طبي في مصر',
    'تصميم موقع لشركة عقارات في مصر',
    'تصميم موقع لشركة استيراد وتصدير في مصر',
    'تصميم موقع لمعرض ومصنع أثاث في مصر',
    'تصميم موقع لشركة سياحة وسفر في مصر',
    'تصميم موقع لمدرسة أو أكاديمية تعليمية',
    'تصميم موقع لشركة هندسية في مصر',
    'تصميم موقع لمطعم أو كافيه مع منيو إلكتروني',
    'إنشاء موقع بورتفوليو لعرض الأعمال',
    'تطوير مواقع باستخدام Next.js و React في مصر',
    'تطوير تطبيقات ويب سريعة على Cloudflare',
    'صيانة ودعم فني للمواقع الإلكترونية في مصر',
    'نقل موقع إلكتروني لاستضافة أسرع بدون توقف',
    'تحسين سرعة الموقع الإلكتروني في مصر',
    'شركة تصميم مواقع بأسعار مناسبة في مصر',
    'عرض سعر تصميم موقع إلكتروني في مصر',
  ]
)

addGroup(
  { cluster: 'CL-WEB-DEV-EN', intent: 'transactional', funnel: 'Purchase', industry: 'general_sme', url: '/en/services/websites', locale: 'en', register: 'english', value: 'high', priority: 'P1' },
  [
    { keyword: 'Website Development Egypt', role: 'primary' },
    { keyword: 'Web Design Egypt', role: 'primary' },
    { keyword: 'Custom Website Development', role: 'secondary' },
    'Professional Business Website',
    'web development company in Egypt',
    'corporate website design Egypt',
    'website design pricing in Egypt',
    'bilingual Arabic English website development Egypt',
    'Next.js web development agency Egypt',
    'landing page design service Egypt',
    'SEO friendly website development Egypt',
    'factory and exporter website design Egypt',
    'fast mobile responsive website Egypt',
    'website redesign agency Egypt',
    'custom web application development Egypt',
    'software house in Egypt for websites',
    'Cloudflare Pages Next.js development Egypt',
    'B2B company profile website Egypt',
  ]
)

// ============================================================================
// 5. ERP, CRM, MANAGEMENT SYSTEMS & ENTERPRISE SOFTWARE (AR + EN)
// ============================================================================
addGroup(
  { cluster: 'CL-ERP-CRM-AR', intent: 'transactional', funnel: 'Purchase', industry: 'general_sme', url: '/ar/services/erp-crm-systems', register: 'msa', value: 'high', priority: 'P0' },
  [
    { keyword: 'تطوير أنظمة ERP مخصصة', role: 'primary' },
    { keyword: 'برنامج ERP في مصر', role: 'primary' },
    { keyword: 'برنامج CRM في مصر', role: 'secondary' },
    'برنامج حسابات',
    'برنامج كاشير',
    'برنامج POS',
    'برنامج ERP',
    'برنامج CRM',
    'برنامج إدارة مخزون',
    'برنامج إدارة مبيعات',
    'برنامج إدارة مشتريات',
    'برنامج إدارة عملاء',
    'برنامج إدارة موردين',
    'برنامج إدارة موظفين',
    'برنامج حسابات المحلات',
    'برنامج إدارة الشركات الصغيرة',
    'برنامج إدارة الأقساط',
    'برنامج إدارة المديونيات',
    'برنامج حساب الأرباح والخسائر',
    'برنامج إدارة الفروع',
    'برنامج يعمل بدون إنترنت',
    'برنامج إدارة محل على الكمبيوتر',
    'برنامج حسابات أون لاين',
    'برنامج إدارة أعمال',
    'برمجة نظام إدارة شركة مخصص في مصر',
    'شركة تطوير أنظمة ERP و CRM في مصر',
    'تصميم نظام CRM لإدارة المبيعات والعملاء في مصر',
    'نظام إدارة مخازن متعدد الفروع في مصر',
    'نظام إدارة حضور وانصراف ورواتب الموظفين',
    'نظام تتبع مشاريع العملاء والدفعات في مصر',
    'تطوير أنظمة SaaS',
    'تطوير تطبيقات سطح المكتب',
    'تطوير تطبيقات ويب متكاملة',
    'تطوير تطبيقات الموبايل',
    'تطوير لوحات تحكم إدارية',
    'تطوير أنظمة إدارة الاشتراكات',
    'تطوير بوابات العملاء',
    'أتمتة العمليات التجارية',
    'التحول الرقمي للشركات',
    'تطوير أنظمة متعددة المستخدمين',
    'تطوير أنظمة إدارة الصلاحيات',
    'تطوير منصات إلكترونية متكاملة',
    'نظام إدارة مصانع الأثاث والإنتاج في مصر',
    'نظام إدارة شركات التوزيع والمناديب في مصر',
    'نظام إدارة شركات المقاولات والمشروعات في مصر',
    'نظام إدارة شركات الشحن والطرود في مصر',
    'تكلفة تطوير نظام ERP مخصص في مصر',
    'سعر برنامج إدارة مخازن وحسابات في مصر',
    'نظام محاسبة ومخازن عربي سهل الاستخدام',
    'تطوير نظام فواتير وتحصيل للشركات في مصر',
    'نظام إدارة طلبات الصيانة والخدمات',
    'بناء بوابة عملاء لمتابعة المشاريع والفواتير',
  ]
)

addGroup(
  { cluster: 'CL-ERP-CRM-EN', intent: 'transactional', funnel: 'Purchase', industry: 'general_sme', url: '/en/services/erp-crm-systems', locale: 'en', register: 'english', value: 'high', priority: 'P1' },
  [
    { keyword: 'Custom Enterprise ERP Software Development Company in Egypt', role: 'primary' },
    { keyword: 'ERP Software Egypt', role: 'primary' },
    { keyword: 'Inventory Management System Egypt', role: 'secondary' },
    'Custom Business Management System',
    'Business Process Automation',
    'Enterprise Software Development',
    'Custom Software Solutions Egypt',
    'Digital Transformation Egypt',
    'SaaS Development Egypt',
    'custom CRM development company Egypt',
    'multi branch inventory and sales ERP Egypt',
    'role based access control web system Egypt',
    'employee attendance and payroll system Egypt',
    'client portal and project tracking software Egypt',
    'custom desktop application development Egypt',
    'admin dashboard development agency Egypt',
    'subscription management platform development Egypt',
    'custom ERP development cost in Egypt',
    'bespoke software house Egypt',
    'B2B operational web portal Egypt',
  ]
)

// ============================================================================
// 6. BOOKING, TOURISM & APPOINTMENT SYSTEMS (AR + EN)
// ============================================================================
addGroup(
  { cluster: 'CL-BOOKING-AR', intent: 'transactional', funnel: 'Purchase', industry: 'tourism_travel', url: '/ar/services/booking-systems', register: 'msa', value: 'high', priority: 'P1' },
  [
    { keyword: 'تطوير أنظمة الحجز الإلكتروني', role: 'primary' },
    { keyword: 'تصميم نظام حجز مواعيد في مصر', role: 'primary' },
    { keyword: 'برنامج إدارة شركات السياحة في مصر', role: 'secondary' },
    'تطوير موقع حجز رحلات سياحية في مصر',
    'نظام حجز فنادق ورحلات لشركات السياحة',
    'برنامج إدارة رحلات العمرة والحج في مصر',
    'نظام حجز مواعيد للعيادات والمراكز الطبية في مصر',
    'نظام حجز ملاعب وصالات رياضية في مصر',
    'نظام حجز قاعات اجتماعات ومساحات عمل مشتركة',
    'نظام حجز كورسات ودورات تدريبية أونلاين',
    'نظام حجز سيارات ونقل سياحي في مصر',
    'تصميم نظام حجز بالعربون والدفع الإلكتروني في مصر',
    'نظام حجز مواعيد مربوط بالواتساب',
    'محرك حجز مباشر لشركات السياحة الوافدة في مصر',
    'نظام حجز متعدد العملات جنيه ودولار ويورو',
    'تكلفة تصميم موقع حجز رحلات ومواعيد في مصر',
    'برنامج تشغيل وحسابات شركات السياحة في مصر',
    'تطوير نظام حجز تذاكر وفعاليات في مصر',
    'نظام جدولة مواعيد العملاء والموظفين',
    'برنامج إدارة حجوزات شاليهات ووحدات مصيفية في مصر',
  ]
)

addGroup(
  { cluster: 'CL-BOOKING-EN', intent: 'transactional', funnel: 'Purchase', industry: 'tourism_travel', url: '/en/services/booking-systems', locale: 'en', register: 'english', value: 'high', priority: 'P1' },
  [
    { keyword: 'booking system development Egypt', role: 'primary' },
    'travel agency booking website development Egypt',
    'tour operator software development Egypt',
    'online appointment scheduling system Egypt',
    'clinic booking system Egypt',
    'multi currency travel booking engine Egypt',
    'tourism back office ERP Egypt',
    'WhatsApp integrated booking platform Egypt',
    'custom reservation platform development Egypt',
    'vacation rental booking website Egypt',
  ]
)

// ============================================================================
// 7. PRICING PAGES & TRANSPARENT EGP COSTS (Task 108)
// ============================================================================
addGroup(
  { cluster: 'CL-PRICING-EGYPT', intent: 'commercial', funnel: 'Comparison', industry: 'general_sme', url: 'PLANNED:/ar/pricing', register: 'msa', value: 'high', priority: 'P0' },
  [
    { keyword: 'أسعار تصميم المواقع الإلكترونية في مصر 2026', role: 'primary' },
    { keyword: 'تكلفة إنشاء متجر إلكتروني في مصر 2026', role: 'primary' },
    'أسعار برمجة الأنظمة الإدارية في مصر',
    'باقات متجري وأسعار الاشتراك الشهري بالجنيه',
    'كم تكلفة تصميم موقع شركة في مصر',
    'كم سعر عمل متجر إلكتروني كامل في مصر',
    'تكلفة الدومين والاستضافة السنوية في مصر',
    'أسعار صيانة المواقع الإلكترونية شهريًا في مصر',
    'تكلفة تطوير تطبيق ويب مخصص في مصر',
    'أسعار تصميم صفحة هبوط في مصر',
    'تكلفة ربط بوابات الدفع الإلكتروني في مصر',
    'عمولات بوابات الدفع في مصر باي موب وكاشير',
    'أسعار برمجة نظام CRM للشركات الصغيرة في مصر',
    'تكلفة نظام ERP للمصانع والشركات في مصر',
    'مقارنة أسعار شركات البرمجة في مصر',
    'باقات إدارة الأنظمة والمواقع شهريًا في مصر',
    'سعر متجر إلكتروني سنوي في مصر',
    'تكلفة إنشاء موقع تعريفي عربي وإنجليزي في مصر',
    'هل يوجد متجر إلكتروني مجاني تمامًا في مصر',
    'ميزانية إطلاق مشروع تجارة إلكترونية في مصر',
  ]
)

addGroup(
  { cluster: 'CL-PRICING-EGYPT-EN', intent: 'commercial', funnel: 'Comparison', industry: 'general_sme', url: 'PLANNED:/en/pricing', locale: 'en', register: 'english', value: 'high', priority: 'P1' },
  [
    { keyword: 'website development cost in Egypt', role: 'primary' },
    'ecommerce store pricing Egypt EGP',
    'Matjari subscription plans EGP',
    'custom ERP software cost Egypt',
    'CRM development pricing Egypt',
    'software development hourly rates Egypt',
    'domain and hosting annual cost Egypt',
    'landing page design cost Egypt',
    'booking system development pricing Egypt',
    'website maintenance cost per month Egypt',
  ]
)

// ============================================================================
// 8. DAIDAR PRODUCTS & BRANDED / NAVIGATIONAL QUERIES (Hub, Matjari, Flow)
// ============================================================================
addGroup(
  { cluster: 'CL-BRAND-DAIDAR', intent: 'navigational', funnel: 'Purchase', industry: 'general_sme', url: '/ar', register: 'msa', value: 'high', priority: 'P0' },
  [
    { keyword: 'دعيدر للحلول البرمجية', role: 'primary' },
    { keyword: 'Daidar Solutions', role: 'primary', locale: 'en', register: 'english', url: '/en' },
    'شركة دعيدر للبرمجيات',
    'دعيدر هب',
    'Daidar Hub',
    'منصة متجري دعيدر',
    'متجري إنشاء متجر إلكتروني',
    'Matjari by Daidar',
    'تسجيل دخول متجري',
    'تسجيل دخول دعيدر هب',
    'أسعار منصة متجري',
    'تجربة متجري 14 يوم مجانًا',
    'برنامج Daidar Flow للمخزون',
    'دعيدر فلو لإدارة المخزون',
    'أعمال دعيدر للحلول البرمجية',
    'خدمات دعيدر للحلول البرمجية',
    'أدوات دعيدر المجانية للتجار',
    'تواصل مع دعيدر للحلول البرمجية',
    'طلب مشروع من دعيدر',
    'daidarsoluations.com',
  ]
)

addGroup(
  { cluster: 'CL-PRODUCT-FLOW', intent: 'commercial', funnel: 'Solution Discovery', industry: 'retail_shop', url: 'PLANNED:/ar/products/daidar-flow', register: 'msa', value: 'high', priority: 'P1' },
  [
    { keyword: 'برنامج إدارة مخزون سطح المكتب بدون إنترنت', role: 'primary' },
    'برنامج جرد مخازن يعمل أوفلاين على ويندوز',
    'برنامج تسجيل أصناف وباركود على الكمبيوتر بدون نت',
    'برنامج مخزون بسيط للمحلات على ويندوز',
    'برنامج مخزون محلي بقاعدة بيانات SQLite آمنة',
    'offline desktop inventory software Windows Egypt',
    'barcode inventory tracker Windows offline',
  ]
)

addGroup(
  { cluster: 'CL-PRODUCT-HUB', intent: 'commercial', funnel: 'Solution Discovery', industry: 'general_sme', url: '/ar/hub', register: 'msa', value: 'high', priority: 'P1' },
  [
    { keyword: 'نظام اشتراكات رقمية موحد لإدارة الأنظمة والخدمات', role: 'primary' },
    'بوابة عملاء لإدارة اشتراكات الأنظمة البرمجية',
    'متابعة حالة تنفيذ المشروع البرمجي أونلاين',
    'منصة موحدة لإدارة المتجر الإلكتروني والأنظمة الإدارية',
    'unified customer portal for software subscriptions',
  ]
)

// ============================================================================
// 9. LOCAL SEO — DAMIETTA, NEW DAMIETTA, DELTA, CAIRO, ALEXANDRIA (Zero Doorway Spam!)
// ============================================================================
addGroup(
  { cluster: 'CL-LOCAL-DAMIETTA', intent: 'local', funnel: 'Purchase', industry: 'furniture_damietta', url: 'PLANNED:/ar/local/damietta', register: 'msa', value: 'high', priority: 'P1' },
  [
    { keyword: 'شركة برمجة في دمياط', role: 'primary', location: 'Damietta & New Damietta' },
    { keyword: 'شركة تصميم مواقع في دمياط الجديدة', role: 'primary', location: 'Damietta & New Damietta' },
    'شركة برمجة في دمياط الجديدة',
    'تصميم مواقع إلكترونية في دمياط',
    'إنشاء متجر إلكتروني لمعرض أثاث في دمياط',
    'متجر إلكتروني لمصانع الأثاث في دمياط الجديدة',
    'تصميم كتالوج أثاث إلكتروني في دمياط',
    'نظام ERP لمصانع الأثاث في دمياط',
    'برنامج إدارة معارض الأثاث في دمياط',
    'شركة تطوير تطبيقات وأنظمة في دمياط',
    'أفضل شركة تصميم مواقع في دمياط والدلتا',
    'تسويق ومتجر إلكتروني لمعارض الأثاث دمياط',
    'software company in Damietta Egypt',
    'web design company New Damietta',
    'furniture ecommerce website Damietta Egypt',
    'custom ERP for furniture factories Damietta',
  ].map((item) => (typeof item === 'string' ? { keyword: item, location: 'Damietta & New Damietta' } : item))
)

addGroup(
  { cluster: 'CL-LOCAL-EGYPT-CITIES', intent: 'local', funnel: 'Purchase', industry: 'general_sme', url: '/ar/services/websites', register: 'msa', value: 'high', priority: 'P1' },
  [
    { keyword: 'شركة برمجة وتصميم مواقع في القاهرة', location: 'Cairo & Giza', role: 'secondary' },
    { keyword: 'شركة تصميم متاجر إلكترونية في القاهرة والجيزة', location: 'Cairo & Giza', cluster: 'CL-ECOMM-CUSTOM', url: '/ar/services/ecommerce-stores' },
    { keyword: 'شركة تطوير أنظمة ERP في القاهرة', location: 'Cairo & Giza', cluster: 'CL-ERP-CRM-AR', url: '/ar/services/erp-crm-systems' },
    { keyword: 'شركة تصميم مواقع في الإسكندرية', location: 'Alexandria', role: 'secondary' },
    { keyword: 'إنشاء متجر إلكتروني في الإسكندرية', location: 'Alexandria', cluster: 'CL-MATJARI-CORE', url: '/ar/hub/stores' },
    { keyword: 'شركة برمجة في المنصورة والدلتا', location: 'Delta Egypt' },
    { keyword: 'تصميم مواقع إلكترونية في المنصورة', location: 'Delta Egypt' },
    { keyword: 'شركة تصميم مواقع في بورسعيد والإسماعيلية', location: 'Delta Egypt' },
    { keyword: 'شركة برمجة في طنطا والغربية', location: 'Delta Egypt' },
    { keyword: 'شركة برمجة في الشرقية والعاشر من رمضان', location: 'Delta Egypt' },
    { keyword: 'software development company Cairo Egypt', location: 'Cairo & Giza', locale: 'en', register: 'english', url: '/en/services/websites' },
    { keyword: 'web design agency Alexandria Egypt', location: 'Alexandria', locale: 'en', register: 'english', url: '/en/services/websites' },
    { keyword: 'custom ERP developers Cairo Egypt', location: 'Cairo & Giza', locale: 'en', register: 'english', cluster: 'CL-ERP-CRM-EN', url: '/en/services/erp-crm-systems' },
    { keyword: 'ecommerce agency Cairo Giza Egypt', location: 'Cairo & Giza', locale: 'en', register: 'english', cluster: 'CL-ECOMM-CUSTOM-EN', url: '/en/services/ecommerce-stores' },
  ]
)

// ============================================================================
// 10. INDUSTRY SOLUTION PAGES (Task 109 — Original Egypt Verticals)
// ============================================================================
const INDUSTRY_PACKS = [
  {
    cluster: 'CL-IND-FURNITURE',
    industry: 'furniture_damietta',
    url: 'PLANNED:/ar/industries/furniture-damietta',
    enUrl: 'PLANNED:/en/industries/furniture-damietta',
    ar: [
      'حلول برمجية لمعارض ومصانع الأثاث في مصر',
      'تصميم موقع معرض أثاث وموبليا في مصر',
      'متجر إلكتروني لبيع الأثاث والموبليا أونلاين',
      'نظام إدارة أوامر تصنيع الأثاث والمخازن',
      'كتالوج أثاث إلكتروني للتصدير من دمياط',
      'نظام متابعة طلبات تفصيل الأثاث والعملاء',
      'إدارة مبيعات ومعارض الأثاث بأكثر من فرع',
      'حساب تكلفة تصنيع الغرف والموبليا والربح',
    ],
    en: [
      'furniture showroom website and catalog Egypt',
      'furniture factory ERP and inventory Egypt',
      'online furniture store builder Egypt',
      'Damietta furniture export catalog website',
    ],
  },
  {
    cluster: 'CL-IND-LOGISTICS',
    industry: 'logistics_shipping',
    url: 'PLANNED:/ar/industries/logistics-shipping',
    enUrl: 'PLANNED:/en/industries/logistics-shipping',
    ar: [
      'تصميم موقع شركة شحن وتخليص جمركي في مصر',
      'نظام تتبع الشحنات والطرود أونلاين في مصر',
      'برنامج إدارة شركات الشحن الداخلي والتوصيل',
      'بوابة عملاء لشركات النقل واللوجستيات في مصر',
      'تطوير نظام إدارة أسطول النقل والمناديب',
      'نظام فواتير وتحصيل لشركات الشحن في مصر',
    ],
    en: [
      'logistics company website development Egypt',
      'shipment tracking portal development Egypt',
      'courier management software Egypt',
      'freight forwarding ERP system Egypt',
    ],
  },
  {
    cluster: 'CL-IND-CLINICS',
    industry: 'clinics_centers',
    url: 'PLANNED:/ar/industries/clinics-centers',
    enUrl: 'PLANNED:/en/industries/clinics-centers',
    ar: [
      'تصميم موقع عيادة أو مركز طبي في مصر',
      'نظام حجز مواعيد العيادات والمراكز الطبية',
      'برنامج إدارة ملفات المرضى والحجوزات في مصر',
      'نظام تنظيم دور المرضى وحجز الكشف أونلاين',
      'نظام إدارة مراكز الأسنان والعلاج الطبيعي',
      'ربط حجز العيادة بتذكيرات واتساب',
    ],
    en: [
      'medical clinic website and booking Egypt',
      'clinic appointment management software Egypt',
      'patient scheduling web portal Egypt',
      'dental center booking system Egypt',
    ],
  },
  {
    cluster: 'CL-IND-CONTRACTING',
    industry: 'engineering_contracting',
    url: 'PLANNED:/ar/industries/engineering-contracting',
    enUrl: 'PLANNED:/en/industries/engineering-contracting',
    ar: [
      'تصميم موقع شركة مقاولات وهندسة في مصر',
      'نظام ERP لشركات المقاولات والمشروعات الهندسية',
      'برنامج متابعة مستخلصات ودفعات المقاولات',
      'نظام إدارة مخازن مواقع البناء والمواد',
      'بوابة متابعة تنفيذ المشاريع للعملاء والملاك',
      'نظام إدارة عقود ومشاريع المكاتب الهندسية',
    ],
    en: [
      'construction company ERP system Egypt',
      'engineering firm website design Egypt',
      'project progress tracking portal Egypt',
      'contractor payments and site inventory software Egypt',
    ],
  },
  {
    cluster: 'CL-IND-WHOLESALE',
    industry: 'wholesale_distribution',
    url: 'PLANNED:/ar/industries/wholesale-distribution',
    enUrl: 'PLANNED:/en/industries/wholesale-distribution',
    ar: [
      'نظام إدارة شركات التوزيع والتجارة بالجملة في مصر',
      'برنامج متابعة المناديب والتحصيل والمخازن',
      'منصة طلبات جملة B2B للتجار والموزعين',
      'برنامج حسابات الموردين والموزعين والآجل',
      'نظام تسعير متعدد الشرائح جملة ونصف جملة',
      'تقارير حركة الأصناف والراكد في المخازن',
    ],
    en: [
      'wholesale distribution ERP software Egypt',
      'B2B wholesale ordering portal Egypt',
      'sales rep and van sales management Egypt',
      'distributor inventory and receivables software Egypt',
    ],
  },
]

for (const pack of INDUSTRY_PACKS) {
  addGroup({ cluster: pack.cluster, intent: 'commercial', funnel: 'Solution Discovery', industry: pack.industry, url: pack.url, register: 'msa', value: 'high', priority: 'P1' }, pack.ar)
  addGroup({ cluster: pack.cluster, intent: 'commercial', funnel: 'Solution Discovery', industry: pack.industry, url: pack.enUrl, locale: 'en', register: 'english', value: 'high', priority: 'P2' }, pack.en)
}

// ============================================================================
// 11. ALL 20 FREE TOOLS — HIGH-INTENT UTILITY & LEAD MAGNET QUERIES (AR + EN)
// ============================================================================
const TOOL_CLUSTERS = [
  {
    slug: 'website-cost-calculator',
    cluster: 'CL-TOOL-WEB-COST',
    intent: 'commercial',
    funnel: 'Solution Discovery',
    value: 'high',
    priority: 'P0',
    ar: [
      'حاسبة تكلفة إنشاء موقع إلكتروني',
      'احسب تكلفة موقعك الإلكتروني في مصر',
      'كم يكلف تصميم موقع إلكتروني في مصر',
      'أداة تقدير سعر موقع شركة بالجنيه المصري',
      'حاسبة أسعار تصميم المواقع أونلاين',
      'تكلفة عمل موقع تعريفي أو صفحة هبوط',
      'تقدير ميزانية برمجة موقع إلكتروني',
      'حاسبة تكلفة ويب سايت مخصص في مصر',
      'اعرف سعر موقعك في دقيقة مجانًا',
      'تكلفة تطوير موقع متعدد اللغات في مصر',
      'حساب تكلفة استضافة ودومين وتصميم موقع',
      'أداة حساب ميزانية مشروع موقع إلكتروني',
    ],
    en: [
      'website cost calculator Egypt',
      'estimate website development price EGP',
      'how much does a business website cost in Egypt',
      'web design cost estimator free tool',
      'calculate corporate website budget Egypt',
      'custom website price calculator online',
    ],
  },
  {
    slug: 'online-store-cost-calculator',
    cluster: 'CL-TOOL-STORE-COST',
    intent: 'commercial',
    funnel: 'Solution Discovery',
    value: 'high',
    priority: 'P0',
    ar: [
      'حاسبة تكلفة إنشاء متجر إلكتروني',
      'احسب تكلفة متجرك الإلكتروني في مصر',
      'كم يكلف فتح متجر أونلاين في مصر',
      'حاسبة ميزانية المتجر الإلكتروني بالجنيه',
      'تكلفة متجر جاهز مقابل متجر مخصص',
      'أداة تقدير تكلفة تصميم متجر إلكتروني',
      'حساب مصاريف إطلاق متجر إلكتروني في مصر',
      'تكلفة متجر إلكتروني مع بوابة دفع وشحن',
      'اعرف تكلفة متجرك الشهري والسنوي في مصر',
      'حاسبة أسعار المتاجر الإلكترونية مجانًا',
      'تقدير تكلفة متجر ملابس أو عطور أونلاين',
      'كم رأس المال المطلوب لفتح متجر إلكتروني في مصر',
    ],
    en: [
      'online store cost calculator Egypt',
      'ecommerce website cost estimator EGP',
      'how much does an online store cost in Egypt',
      'calculate ecommerce launch budget Egypt',
      'online shop pricing calculator free',
      'ecommerce platform vs custom store cost tool',
    ],
  },
  {
    slug: 'custom-system-cost-calculator',
    cluster: 'CL-TOOL-SYS-COST',
    intent: 'commercial',
    funnel: 'Solution Discovery',
    value: 'high',
    priority: 'P0',
    ar: [
      'حاسبة تكلفة تطوير نظام إداري',
      'حاسبة تكلفة برمجة نظام ERP و CRM في مصر',
      'كم تكلفة عمل سيستم مخصص للشركة في مصر',
      'أداة تقدير سعر تطوير برنامج إداري خاص',
      'تكلفة برمجة لوحة تحكم ونظام صلاحيات',
      'تقدير ميزانية تطوير نظام SaaS في مصر',
      'حساب تكلفة نظام إدارة مخازن وحسابات مخصص',
      'كم يكلف بناء نظام حجز أو بوابة عملاء',
      'حاسبة تكلفة تطوير تطبيق ويب للشركات',
      'تقدير مدة وتكلفة برمجة سيستم مخصص',
      'سعر تطوير برنامج خاص لشركة في مصر',
      'حاسبة ميزانية التحول الرقمي للشركات',
    ],
    en: [
      'custom software cost calculator Egypt',
      'ERP development cost estimator EGP',
      'CRM system development price calculator',
      'how much does custom business software cost in Egypt',
      'SaaS MVP cost calculator Egypt',
      'custom web portal budget estimator',
    ],
  },
  {
    slug: 'shop-net-profit-calculator',
    cluster: 'CL-TOOL-NET-PROFIT',
    intent: 'informational',
    funnel: 'Awareness',
    value: 'medium',
    priority: 'P1',
    ar: [
      'حاسبة صافي أرباح المحل',
      'حساب صافي الربح الشهري للمحل التجاري',
      'ازاي احسب صافي مكسب المحل بعد المصاريف',
      'حاسبة أرباح وخسائر المحل أونلاين مجانًا',
      'طريقة حساب صافي ربح المتجر الإلكتروني في مصر',
      'حساب المكسب الصافي بعد الإيجار والكهرباء والرواتب',
      'حاسبة ربحية المحل بعد تكلفة الشحن والإعلانات',
      'حساب صافي ربح التجزئة بالجنيه المصري',
      'أداة حساب الأرباح الشهرية للمشاريع الصغيرة',
      'معادلة حساب صافي الربح للمحلات',
      'حساب هامش صافي الربح للتجار',
      'حاسبة مكسب البضاعة بعد المرتجعات والخصومات',
    ],
    en: [
      'shop net profit calculator free',
      'retail store monthly profit calculator',
      'ecommerce net profit calculator after ads and shipping',
      'small business profit and loss calculator online',
      'calculate shop net income Egypt EGP',
      'net profit margin calculator for retail',
    ],
  },
  {
    slug: 'profit-margin-calculator',
    cluster: 'CL-TOOL-MARGIN',
    intent: 'informational',
    funnel: 'Awareness',
    value: 'medium',
    priority: 'P1',
    ar: [
      'حاسبة هامش الربح',
      'حاسبة هامش الربح ونسبة الإضافة مجانًا',
      'الفرق بين هامش الربح ونسبة الإضافة Markup',
      'ازاي احسب هامش الربح على المنتج',
      'حساب نسبة الربح من سعر البيع والتكلفة',
      'حاسبة هامش الربح للمتاجر الإلكترونية',
      'معادلة حساب هامش الربح بالجنيه المصري',
      'أداة حساب الربح الإجمالي Gross Margin',
      'حساب نسبة المكسب في البضاعة',
      'حاسبة تسعير المنتجات وهامش الربح',
      'ازاي اعرف نسبة مكسبي في كل قطعة',
      'حاسبة هامش ربح الجملة والتجزئة',
    ],
    en: [
      'profit margin calculator free',
      'margin vs markup calculator online',
      'gross profit margin calculator ecommerce',
      'product profit percentage calculator',
      'retail profit margin formula calculator',
      'calculate profit margin from cost and selling price',
    ],
  },
  {
    slug: 'selling-price-calculator',
    cluster: 'CL-TOOL-SELLING-PRICE',
    intent: 'informational',
    funnel: 'Awareness',
    value: 'medium',
    priority: 'P1',
    ar: [
      'حاسبة سعر البيع',
      'ازاي اسعر منتجاتي صح عشان اكسب',
      'حاسبة تسعير المنتجات للمحلات والمتاجر',
      'حساب سعر البيع بناءً على التكلفة وهامش الربح',
      'طريقة تسعير المنتجات في التجارة الإلكترونية في مصر',
      'حاسبة سعر البيع شامل الشحن والتغليف والإعلان',
      'أداة تحديد سعر بيع القطعة للمتجر الأونلاين',
      'تسعير منتجات الملابس والعطور أونلاين',
      'حساب سعر البيع بعد إضافة نسبة الربح المطلوبة',
      'حاسبة تسعير البضاعة للتجار في مصر',
      'ازاي احدد سعر المنتج من غير ما اخسر',
      'حاسبة سعر البيع النهائي للعميل',
    ],
    en: [
      'selling price calculator free',
      'product pricing calculator ecommerce',
      'calculate selling price from cost and target margin',
      'retail product pricing tool online',
      'how to price products for online store',
      'cost plus pricing calculator free',
    ],
  },
  {
    slug: 'discount-calculator',
    cluster: 'CL-TOOL-DISCOUNT',
    intent: 'informational',
    funnel: 'Awareness',
    value: 'medium',
    priority: 'P1',
    ar: [
      'حاسبة الخصومات',
      'حساب السعر بعد الخصم أونلاين مجانًا',
      'حاسبة نسبة الخصم والعروض للمحلات',
      'ازاي احسب الخصم من غير ما اخسر في المكسب',
      'حساب خصم 10 و 20 و 30 في المية بسرعة',
      'حاسبة عروض البلاك فرايداي والجمعة البيضاء للتجار',
      'معرفة السعر الأصلي قبل الخصم',
      'تأثير الخصم على هامش الربح للمتجر',
      'حاسبة خصم إضافي على السعر المخفض',
      'حساب قيمة التوفير ونسبة الخصم للعميل',
      'أداة حساب خصومات الجملة والكميات',
      'حاسبة التخفيضات للمتاجر الإلكترونية',
    ],
    en: [
      'discount calculator online free',
      'percentage off price calculator',
      'calculate sale price after discount',
      'discount impact on profit margin calculator',
      'double discount calculator retail',
      'original price before discount calculator',
    ],
  },
  {
    slug: 'interest-free-installments-calculator',
    cluster: 'CL-TOOL-INSTALLMENTS',
    intent: 'informational',
    funnel: 'Awareness',
    value: 'medium',
    priority: 'P1',
    ar: [
      'حاسبة أقساط بدون فوائد أو غرامات',
      'حساب القسط الشهري بدون فوائد للمحلات',
      'تقسيم مبلغ الشراء على أقساط شهرية متساوية',
      'حاسبة التقسيط المباشر بدون فائدة بعد المقدم',
      'جدول سداد الأقساط الشهرية بدون فوائد',
      'حاسبة أقساط الموبايلات والأجهزة بدون فائدة',
      'حاسبة أقساط الأثاث والموبليا بدون فوائد',
      'حساب المقدم والقسط الشهري المتبقي',
      'أداة تنظيم خطة تقسيط حلال بدون فوائد',
      'تقسيم الدفعات الشهرية للعملاء والمشروعات',
      'حاسبة تقسيط 6 أو 12 شهر بدون فائدة',
      'حساب المتبقي بعد دفع المقدم بالتقسيط',
    ],
    en: [
      'interest free installment calculator',
      'zero interest monthly payment calculator',
      'split payment calculator with down payment',
      'installment schedule calculator without interest',
      'monthly payment breakdown tool free',
      'equal installment plan calculator EGP',
    ],
  },
  {
    slug: 'break-even-calculator',
    cluster: 'CL-TOOL-BREAK-EVEN',
    intent: 'informational',
    funnel: 'Awareness',
    value: 'medium',
    priority: 'P1',
    ar: [
      'حاسبة نقطة التعادل',
      'حساب نقطة التعادل Break-Even للمشاريع والمحلات',
      'كام قطعة لازم ابيعها عشان اغطي مصاريف المحل',
      'معادلة نقطة التعادل بالوحدات والجنيه',
      'حاسبة نقطة التعادل للتجارة الإلكترونية في مصر',
      'تحديد أقل مبيعات شهرية لتغطية التكاليف الثابتة',
      'حساب نقطة التعادل قبل فتح مشروع جديد',
      'تحليل التكاليف الثابتة والمتغيرة للمحل',
      'أداة حساب هامش المساهمة ونقطة التعادل',
      'متى يبدأ مشروعي في تحقيق أرباح حقيقية',
      'حاسبة نقطة التعادل للمطاعم والكافيهات والمحلات',
      'نقطة التعادل في دراسة الجدوى المبسطة',
    ],
    en: [
      'break even calculator free online',
      'break even point in units and revenue calculator',
      'small business break even analysis tool',
      'how many sales to cover fixed costs calculator',
      'ecommerce break even calculator EGP',
      'contribution margin and break even calculator',
    ],
  },
  {
    slug: 'qr-code-generator',
    cluster: 'CL-TOOL-QR',
    intent: 'informational',
    funnel: 'Awareness',
    value: 'medium',
    priority: 'P1',
    ar: [
      'مولد QR Code',
      'عمل QR Code مجاني بدون علامة مائية',
      'ازاي اعمل QR للمحل',
      'إنشاء باركود QR لرابط المتجر أو المنيو',
      'مولد كيو آر كود مجاني مع تحميل PNG و SVG',
      'عمل QR Code لرقم واتساب المحل',
      'إنشاء QR Code لصفحة فيسبوك وإنستجرام',
      'صنع QR Code للطباعة على كروت وشنط المحل',
      'مولد رمز استجابة سريعة عربي مجاني مدى الحياة',
      'عمل باركود QR للمنيو الإلكتروني للمطاعم',
      'إنشاء كود QR لرابط لوكيشن المحل',
      'تحويل رابط إلى QR Code جاهز للطباعة عالية الجودة',
    ],
    en: [
      'free QR code generator PNG SVG',
      'create QR code without watermark free',
      'QR code maker for online store and menu',
      'WhatsApp link QR code generator',
      'static QR code generator free forever',
      'printable QR code for shop business card',
    ],
  },
  {
    slug: 'whatsapp-link-generator',
    cluster: 'CL-TOOL-WHATSAPP',
    intent: 'informational',
    funnel: 'Awareness',
    value: 'medium',
    priority: 'P1',
    ar: [
      'مولد روابط واتساب',
      'عمل رابط واتساب مباشر برقم مصري wa.me',
      'إنشاء لينك واتساب مع رسالة ترحيب جاهزة',
      'ازاي اعمل رابط واتساب لصفحة فيسبوك وانستجرام',
      'رابط واتساب مباشر بدون حفظ الرقم',
      'مولد لينك واتساب بيزنس للمتاجر والمحلات',
      'عمل رابط واتساب جاهز للبايو والاعلانات',
      'تحويل رقم التليفون لرابط واتساب مباشر',
      'إنشاء رابط واتساب مع كود QR مجانًا',
      'رابط محادثة واتساب سريعة لاستقبال الأوردرات',
      'أداة إنشاء رابط wa.me مجانًا بالعربي',
      'توليد رابط واتساب مخصص لطلب منتج',
    ],
    en: [
      'WhatsApp link generator free',
      'create wa.me link with prefilled message',
      'direct WhatsApp chat link maker Egypt',
      'WhatsApp link generator for Instagram bio',
      'WhatsApp order link creator free',
      'custom WhatsApp URL generator with QR',
    ],
  },
  {
    slug: 'printable-invoice-generator',
    cluster: 'CL-TOOL-INVOICE',
    intent: 'informational',
    funnel: 'Awareness',
    value: 'medium',
    priority: 'P1',
    ar: [
      'مولد فواتير قابلة للطباعة',
      'عمل فاتورة مبيعات بالعربي مجانًا PDF',
      'برنامج عمل فواتير أونلاين مجاني بدون تسجيل',
      'نموذج فاتورة بيع جاهزة للطباعة بالجنيه المصري',
      'إنشاء فاتورة ضريبية أو تجارية بسيطة أونلاين',
      'مولد فواتير احترافية بلوجو المحل أو الشركة',
      'طباعة فاتورة عميل سريعة من الموبايل والكمبيوتر',
      'إيصال استلام وفاتورة بيع قابلة للحفظ PDF',
      'تصميم فاتورة بيع جاهزة بالعربي والإنجليزي',
      'مولد فواتير مجاني للفريلانسرز والشركات الصغيرة',
      'عمل فاتورة بيع بخصم ومصاريف شحن أونلاين',
      'أسهل أداة لإصدار فاتورة PDF مجانًا',
    ],
    en: [
      'free printable invoice generator PDF',
      'Arabic English invoice maker online free',
      'create invoice without signup EGP',
      'simple sales invoice generator for small business',
      'freelancer invoice PDF maker free',
      'custom logo invoice template generator online',
    ],
  },
  {
    slug: 'quotation-generator',
    cluster: 'CL-TOOL-QUOTATION',
    intent: 'informational',
    funnel: 'Awareness',
    value: 'medium',
    priority: 'P1',
    ar: [
      'مولد عروض أسعار',
      'عمل عرض سعر احترافي بالعربي PDF مجانًا',
      'نموذج عرض سعر جاهز للطباعة للشركات في مصر',
      'إنشاء عرض سعر لعميل أونلاين بدون تسجيل',
      'مولد عروض أسعار للشركات والمقاولين والخدمات',
      'تصميم عرض سعر رسمي بلوجو الشركة ومدة الصلاحية',
      'عمل مقايسة وعرض سعر للعملاء بسرعة',
      'نموذج عرض سعر توريد بضاعة أو خدمات PDF',
      'أداة إنشاء Quotation بالعربي والإنجليزي مجانًا',
      'تصدير عرض سعر جاهز للإرسال على واتساب',
      'طريقة كتابة عرض سعر احترافي لعميل شركة',
      'مولد عروض أسعار مجاني للمشاريع الصغيرة',
    ],
    en: [
      'free quotation generator PDF online',
      'business price quote maker Arabic English',
      'create professional quotation without login',
      'service quotation template generator EGP',
      'printable sales quote builder free',
      'B2B quotation document maker online',
    ],
  },
  {
    slug: 'inventory-excel-template',
    cluster: 'CL-TOOL-EXCEL-INV',
    intent: 'informational',
    funnel: 'Problem Discovery',
    value: 'high',
    priority: 'P1',
    ar: [
      'نموذج Excel لإدارة المخزون',
      'تحميل شيت إكسيل جرد مخازن مجاني بالعربي',
      'ملف إكسيل لمتابعة البضاعة والوارد والمنصرف',
      'نموذج إكسيل مخازن جاهز للتحميل للمحلات',
      'شيت جرد بضاعة المحل بالكميات والأسعار',
      'ملف إكسيل جاهز لإدارة المخزون وتنبيه الحد الأدنى',
      'جدول جرد مخزن إكسيل مجاني للشركات الصغيرة',
      'قالب إكسيل لمتابعة حركة الأصناف في المخزن',
      'تحميل شيت مخازن Excel عربي وإنجليزي',
      'إدارة مخزون المحل على الإكسيل قبل شراء برنامج',
      'شيت إكسيل لحساب قيمة البضاعة في المخزن',
      'نموذج بطاقة صنف ومخزون جاهز Excel',
    ],
    en: [
      'free inventory Excel template download',
      'Arabic English stock tracking spreadsheet free',
      'small shop inventory sheet Excel',
      'warehouse stock in out Excel template',
      'reorder level inventory spreadsheet free',
      'simple stocktaking Excel file download',
    ],
  },
  {
    slug: 'sales-excel-template',
    cluster: 'CL-TOOL-EXCEL-SALES',
    intent: 'informational',
    funnel: 'Problem Discovery',
    value: 'high',
    priority: 'P1',
    ar: [
      'نموذج Excel لتسجيل المبيعات',
      'تحميل شيت إكسيل مبيعات يومية وشهرية مجاني',
      'ملف إكسيل دفتر مبيعات للمحلات بالعربي',
      'شيت متابعة الأوردرات والمبيعات للتجارة الإلكترونية',
      'نموذج إكسيل تقرير مبيعات وأرباح جاهز',
      'جدول تسجيل مبيعات المحل اليومية Excel',
      'شيت إكسيل لحساب مبيعات الكاش والآجل وفودافون كاش',
      'قالب إكسيل متابعة مبيعات المناديب والعملاء',
      'تحميل شيت مبيعات ومرتجعات للمتاجر الأونلاين',
      'ملف إكسيل جاهز لتنظيم فواتير المبيعات',
      'شيت إكسيل لحساب إجمالي المبيعات الشهرية',
      'دفتر يومية مبيعات إكسيل مجاني للتحميل',
    ],
    en: [
      'free daily sales Excel template download',
      'sales tracker spreadsheet small business free',
      'ecommerce orders and sales Excel sheet',
      'Arabic sales log spreadsheet template',
      'monthly revenue tracking Excel template',
      'retail sales register spreadsheet free',
    ],
  },
  {
    slug: 'expenses-excel-template',
    cluster: 'CL-TOOL-EXCEL-EXP',
    intent: 'informational',
    funnel: 'Problem Discovery',
    value: 'medium',
    priority: 'P1',
    ar: [
      'نموذج Excel لإدارة المصروفات',
      'تحميل شيت إكسيل مصروفات المحل والشركة مجانًا',
      'ملف إكسيل لتنظيم المصاريف اليومية والشهرية',
      'نموذج إكسيل ميزانية ومصروفات مشروع صغير',
      'شيت مصروفات تشغيلية وإيجار ورواتب Excel',
      'جدول متابعة مصاريف الإعلانات والشحن للتجار',
      'قالب إكسيل لحساب الإيرادات والمصروفات بالعربي',
      'دفتر مصروفات يومية جاهز للتحميل Excel',
      'شيت إكسيل لضبط مصاريف الشركة الصغيرة',
      'ملف إكسيل مصروفات نثرية وعهدة الموظفين',
      'نموذج تتبع التدفق النقدي والمصروفات',
      'تحميل جدول حسابات ومصروفات محل مجاني',
    ],
    en: [
      'business expenses Excel template free',
      'monthly expense tracker spreadsheet small business',
      'Arabic company expense sheet download',
      'shop operating costs Excel template',
      'cash flow and expenses spreadsheet free',
      'daily petty cash Excel log template',
    ],
  },
  {
    slug: 'feasibility-study-template',
    cluster: 'CL-TOOL-FEASIBILITY',
    intent: 'informational',
    funnel: 'Awareness',
    value: 'medium',
    priority: 'P1',
    ar: [
      'نموذج دراسة جدوى مبسط',
      'تحميل نموذج دراسة جدوى مشروع صغير Excel مجانًا',
      'عمل دراسة جدوى لمحل أو متجر إلكتروني في مصر',
      'نموذج دراسة جدوى مالية مبسطة بالعربي',
      'ازاي اعمل دراسة جدوى لمشروعي الصغير بنفسي',
      'حساب رأس المال والتكاليف المتوقعة للمشروع',
      'نموذج دراسة جدوى جاهز للتعديل والطباعة',
      'قالب دراسة جدوى لمشروع تجارة إلكترونية في مصر',
      'حساب فترة استرداد رأس المال للمشروع',
      'خطوات إعداد دراسة جدوى عملية قبل فتح محل',
      'شيت إكسيل دراسة جدوى مالية ومبيعات متوقعة',
      'نموذج خطة عمل ودراسة جدوى مبسطة مجانًا',
    ],
    en: [
      'simple feasibility study template free',
      'small business feasibility Excel template download',
      'startup financial feasibility calculator Egypt',
      'ecommerce project feasibility template free',
      'capital and payback period template Excel',
      'how to write a simple feasibility study',
    ],
  },
  {
    slug: 'software-needs-assessment-tool',
    cluster: 'CL-TOOL-NEEDS',
    intent: 'commercial',
    funnel: 'Solution Discovery',
    value: 'high',
    priority: 'P0',
    ar: [
      'أداة تحديد الاحتياجات البرمجية',
      'ازاي اعرف مشروعي محتاج موقع ولا متجر ولا سيستم',
      'اختبار تحديد النظام البرمجي المناسب لشركتك',
      'هل مشروعي يحتاج ERP ولا CRM ولا متجر إلكتروني',
      'تقييم جاهزية الشركة للتحول الرقمي مجانًا',
      'دليل اختيار الحل البرمجي المناسب لحجم عملك',
      'أداة ترشيح النظام المناسب للمحل أو الشركة',
      'تحديد مواصفات المشروع البرمجي قبل التعاقد',
      'ماذا يحتاج مشروعي للبدء أونلاين في مصر',
      'أداة تخطيط نطاق المشروع البرمجي Scope',
      'اختيار بين متجر جاهز أو موقع تعريفي أو نظام إداري',
      'استشارة سريعة لتحديد احتياجاتك التقنية أونلاين',
    ],
    en: [
      'software needs assessment tool free',
      'which software does my business need quiz',
      'website vs online store vs ERP selector tool',
      'business digital readiness assessment free',
      'project scope discovery tool online',
      'choose right business software calculator',
    ],
  },
  {
    slug: 'ready-vs-custom-cost-comparison-tool',
    cluster: 'CL-TOOL-READY-VS-CUSTOM',
    intent: 'commercial',
    funnel: 'Comparison',
    value: 'high',
    priority: 'P0',
    ar: [
      'مقارنة تكلفة الجاهز والمخصص',
      'حاسبة مقارنة تكلفة المتجر الجاهز والمخصص في مصر',
      'أيهما أوفر متجر اشتراك شهري ولا برمجة خاصة',
      'مقارنة تكلفة SaaS مقابل البرمجة المخصصة على 3 سنوات',
      'حساب التكلفة الإجمالية لملكية النظام البرمجي TCO',
      'متى تكون البرمجة الخاصة أوفر من الاشتراك الشهري',
      'مقارنة تكلفة شوبيفاي مقابل متجر مخصص في مصر',
      'مقارنة تكلفة نظام ERP جاهز مقابل مخصص',
      'أداة اتخاذ قرار الجاهز ولا المخصص للمشاريع',
      'حساب الفرق المالي بين القالب الجاهز والبرمجة الخاصة',
      'تحليل تكلفة سنة و 3 سنوات للمتاجر والأنظمة',
      'أيهما أفضل لمشروعي متجر جاهز أم تطوير خاص',
    ],
    en: [
      'ready vs custom software cost comparison tool',
      'SaaS vs custom build 3 year cost calculator',
      'hosted store vs custom ecommerce TCO calculator',
      'buy vs build software calculator EGP',
      'compare monthly subscription vs one time development cost',
      'ready made vs bespoke ERP cost comparison',
    ],
  },
  {
    slug: 'product-catalog-builder',
    cluster: 'CL-TOOL-CATALOG',
    intent: 'informational',
    funnel: 'Solution Discovery',
    value: 'high',
    priority: 'P1',
    ar: [
      'أداة إنشاء كتالوج منتجات بسيط',
      'عمل كتالوج منتجات PDF للطباعة وواتساب مجانًا',
      'صنع قائمة أسعار ومنتجات بالصور أونلاين',
      'برنامج عمل كتالوج منتجات بالعربي بدون تسجيل',
      'تصميم كتالوج ملابس أو عطور أو أثاث للواتساب',
      'إنشاء بروشور منتجات بالأسعار بسرعة مجانًا',
      'أداة عرض بضاعة المحل في ملف PDF للزبائن',
      'عمل كتالوج جملة للتجار والموزعين أونلاين',
      'تحويل صور المنتجات لكتالوج منظم بالأسعار',
      'أسهل موقع لعمل كتالوج منتجات للطباعة',
      'كتالوج إلكتروني بسيط قبل فتح متجر كامل',
      'قائمة منتجات بالصور والوصف جاهزة للمشاركة',
    ],
    en: [
      'simple product catalog builder free',
      'create PDF product catalog for WhatsApp',
      'printable price list and catalog maker online',
      'Arabic product catalog generator free',
      'wholesale catalog builder without login',
      'digital product brochure maker free',
    ],
  },
]

for (const tc of TOOL_CLUSTERS) {
  addGroup(
    { cluster: tc.cluster, intent: tc.intent, funnel: tc.funnel, industry: 'retail_shop', url: `/ar/tools/${tc.slug}`, register: 'msa', value: tc.value, priority: tc.priority },
    tc.ar.map((kw, idx) => ({ keyword: kw, role: idx === 0 ? 'primary' : idx < 3 ? 'secondary' : 'long_tail' }))
  )
  addGroup(
    { cluster: tc.cluster, intent: tc.intent, funnel: tc.funnel, industry: 'retail_shop', url: `/en/tools/${tc.slug}`, locale: 'en', register: 'english', value: tc.value, priority: tc.priority },
    tc.en.map((kw, idx) => ({ keyword: kw, role: idx === 0 ? 'primary' : 'long_tail' }))
  )
}

// ============================================================================
// 12. CONTENT HUB, GUIDES, CASE STUDIES & RETENTION / GROWTH TOPICS (Tasks 114-117)
// ============================================================================
addGroup(
  { cluster: 'CL-CONTENT-ECOMM-GUIDES', intent: 'informational', funnel: 'Awareness', industry: 'retail_shop', url: 'PLANNED:/ar/articles/ecommerce-guides', register: 'msa', value: 'medium', priority: 'P1' },
  [
    { keyword: 'دليل إنشاء متجر إلكتروني ناجح في مصر', role: 'primary' },
    'خطوات بدء التجارة الإلكترونية في مصر من الصفر',
    'أفضل بوابات الدفع الإلكتروني في مصر مقارنة عملية',
    'كيفية الربط مع شركات الشحن في مصر وتقليل المرتجعات',
    'أسباب فشل المتاجر الإلكترونية في مصر وكيف تتجنبها',
    'كيف تصور منتجات متجرك بالموبايل باحترافية',
    'كتابة وصف منتج يزود المبيعات في المتجر الإلكتروني',
    'تحسين معدل التحويل في المتجر الإلكتروني في مصر',
    'استراتيجيات تقليل سلات التسوق المتروكة',
    'كيف تزيد مبيعات متجرك عبر واتساب بطريقة منظمة',
    'الفرق بين البيع عبر صفحات فيسبوك والبيع عبر متجر إلكتروني',
    'إعداد سياسة الاستبدال والاسترجاع للمتجر الإلكتروني في مصر',
    'كيفية تسعير الشحن المجاني بدون خسارة في مصر',
    'أهم مؤشرات قياس نجاح المتجر الإلكتروني للمبتدئين',
    'إدارة مواسم العروض ورمضان والجمعة البيضاء للمتاجر',
    'كيف تحول زائر الإعلان إلى عميل يشتري من متجرك',
    'أخطاء شائعة في تصميم صفحة المنتج تمنع الشراء',
    'كيفية اختيار اسم ودومين مناسب لمتجرك الإلكتروني',
    'تهيئة المتجر الإلكتروني لمحركات البحث جوجل في مصر',
    'أهمية تطبيق PWA لزيادة طلبات العملاء المتكررين',
    'كيف تستخدم كود QR لربط المحل الفعلي بالمتجر الإلكتروني',
    'نصائح لزيادة متوسط قيمة الطلب في متجرك الأونلاين',
    'كيف تتعامل مع طلبات الدفع عند الاستلام وتقلل الرفض',
    'دليل المتاجر الإلكترونية لاستخدام انستاباي وفودافون كاش',
    'how to start an online store in Egypt step by step',
    'best payment gateways in Egypt for ecommerce',
    'how to reduce COD return rates in Egypt ecommerce',
    'convert Facebook page buyers into online store customers',
  ]
)

addGroup(
  { cluster: 'CL-CONTENT-SOFTWARE-GUIDES', intent: 'informational', funnel: 'Problem Discovery', industry: 'general_sme', url: 'PLANNED:/ar/articles/software-guides', register: 'msa', value: 'high', priority: 'P1' },
  [
    { keyword: 'كيف تبدأ مشروعك البرمجي بميزانية محدودة', role: 'primary' },
    'كيف تختار التقنية المناسبة لمشروعك بعيدًا عن الترند',
    'أسئلة قبل التعاقد مع شركة برمجة في مصر',
    'لماذا موقعك بطيء وكيف تحدد المشكلة قبل تغيير الاستضافة',
    'كيف تحمي بيانات عملائك عند استخدام النظام لأكثر من موظف',
    'ما الذي يجعل النظام البرمجي سهل الصيانة والتطوير بعد التسليم',
    'كيف تحول طريقة عمل شركتك إلى وظائف واضحة داخل النظام',
    'كيف تنقل بيانات مشروعك من الإكسيل إلى نظام جديد بدون تعطيل العمل',
    'نظام واحد أم خدمات منفصلة متى يحتاج مشروعك لكل اختيار',
    'الفرق بين الموقع التعريفي وتطبيق الويب والمنصة',
    'كيف تكتب ملف متطلبات مشروع برمجي RFP ببساطة',
    'بنود يجب وجودها في عقد تصميم موقع أو نظام برمجي في مصر',
    'أهمية ملكية الدومين والاستضافة والكود البرمجي للعميل',
    'كيف تحسب العائد على الاستثمار من تطوير نظام ERP لشركتك',
    'أخطاء شركات التجارة عند الانتقال من الدفاتر للأنظمة الرقمية',
    'كيف تختار نظام إدارة مخازن مناسب لعدد فروعك',
    'دليل الصلاحيات والأمان في الأنظمة الإدارية متعددة الموظفين',
    'لماذا تفشل بعض مشاريع التحول الرقمي في الشركات الصغيرة',
    'أهمية النسخ الاحتياطي التلقائي لقواعد بيانات الشركات',
    'الفرق بين النظام السحابي Cloud والنظام المحلي Offline',
    'كيف تجهز شركتك لربط المتجر الإلكتروني بنظام المخزون',
    'معايير قياس سرعة الموقع وتجربة المستخدم Core Web Vitals',
    'how to choose a software development company in Egypt',
    'checklist before signing a software contract in Egypt',
    'migrating business operations from Excel to custom ERP',
    'protecting customer data with role based permissions',
  ]
)

addGroup(
  { cluster: 'CL-CONTENT-RETENTION', intent: 'informational', funnel: 'Retention', industry: 'retail_shop', url: 'PLANNED:/ar/articles/store-growth-retention', register: 'msa', value: 'medium', priority: 'P2' },
  [
    { keyword: 'كيف تزيد مبيعات العملاء الحاليين في متجرك الإلكتروني', role: 'primary' },
    'طرق متابعة العملاء بعد الشراء لزيادة تكرار الطلب',
    'تنظيم قاعدة بيانات عملاء المتجر واستخدام CRM بسيط',
    'كيف تحلل تقارير الطلبات لمعرفة أكثر المنتجات ربحية',
    'تحديث ثيم وتصميم متجرك لتحسين المبيعات في المواسم',
    'متى ترقي باقة متجرك الإلكتروني لزيادة عدد المنتجات',
    'كيف تستخدم روابط المتجر المختصرة في حملات واتساب',
    'إدارة فريق العمل داخل المتجر الإلكتروني وتقسيم المهام',
    'قياس أداء حملات فيسبوك وإنستجرام على مبيعات المتجر',
    'تحسين سرعة تصفح المتجر على شبكات الموبايل في مصر',
    'حماية متجرك الإلكتروني من الطلبات الوهمية والمكررة',
    'كيف تحافظ على دقة الجرد بين المحل والمتجر الأونلاين',
    'استخدام عروض الكميات والباقات لرفع قيمة السلة',
    'مراجعة أداء موقع شركتك شهريًا عبر Search Console',
    'خطة تحديث محتوى الموقع والخدمات للحفاظ على الظهور في جوجل',
    'how to increase repeat orders in an Egyptian online store',
    'retention strategies for small ecommerce brands in Egypt',
    'measuring ad campaign ROI for online stores',
    'keeping website fast and SEO healthy after launch',
    'scaling from starter store plan to custom commerce',
  ]
)

addGroup(
  { cluster: 'CL-CASE-STUDIES', intent: 'commercial', funnel: 'Comparison', industry: 'general_sme', url: '/ar/portfolio', register: 'msa', value: 'high', priority: 'P1' },
  [
    { keyword: 'نماذج أعمال شركات تصميم مواقع في مصر', role: 'primary' },
    'سابقة أعمال تصميم مواقع شركات شحن ولوجستيات',
    'نماذج أنظمة ERP و CRM منفذة لشركات مصرية',
    'دراسة حالة تطوير موقع شركة شحن دولي',
    'دراسة حالة بناء نظام إدارة علاقات عملاء CRM',
    'دراسة حالة نظام ERP لشركة هندسية',
    'أمثلة متاجر إلكترونية حقيقية مصممة في مصر',
    'نماذج تصميم لوحات تحكم إدارية عربية',
    'software development portfolio Egypt',
    'case studies custom ERP CRM websites Egypt',
    'real online store examples built in Egypt',
    'logistics and engineering web systems portfolio',
  ]
)

// ============================================================================
// 13. SEMANTIC, LONG-TAIL QUESTIONS (PAA / AEO / GEO READY — Egypt Arabic & EN)
// ============================================================================
addGroup(
  { cluster: 'CL-AEO-QUESTIONS-ECOMM', intent: 'informational', funnel: 'Solution Discovery', industry: 'retail_shop', url: '/ar/services/ecommerce-stores', register: 'msa', role: 'semantic', value: 'high', priority: 'P1' },
  [
    'هل أحتاج سجل تجاري لفتح متجر إلكتروني في مصر',
    'هل يمكن فتح متجر إلكتروني في مصر بدون بطاقة ائتمان دولارية',
    'كم يستغرق إنشاء متجر إلكتروني جاهز للعمل',
    'ما الفرق بين المتجر الإلكتروني والموقع التعريفي',
    'هل يدعم المتجر الإلكتروني الدفع بـ فودافون كاش وإنستاباي',
    'كيف أربط دومين .com بمتجري الإلكتروني',
    'هل أحتاج استضافة منفصلة عند الاشتراك في منصة متاجر',
    'ما هي أقل تكلفة لفتح متجر إلكتروني حقيقي في مصر',
    'كيف أستقبل طلبات العملاء على واتساب ولوحة التحكم معًا',
    'هل يمكن نقل منتجاتي من الإكسيل إلى المتجر الإلكتروني',
    'هل يمكن البدء بمتجر جاهز ثم الترقية لبرمجة خاصة لاحقًا',
    'كيف أضمن ظهور متجري الإلكتروني في نتائج بحث جوجل',
    'ما أفضل عدد صور لكل منتج في المتجر الإلكتروني',
    'هل متجر الويب PWA يغني عن تطبيق الموبايل في البداية',
    'كيف أختار بين متجري وشوبيفاي وووكومرس',
    'do I need commercial registration to open an online store in Egypt',
    'can I launch an online store in Egypt paying in EGP',
    'how long does it take to build a custom online store in Egypt',
    'is a PWA storefront enough before building a mobile app',
    'what is included in a monthly ecommerce subscription in Egypt',
  ]
)

addGroup(
  { cluster: 'CL-AEO-QUESTIONS-WEB-ERP', intent: 'informational', funnel: 'Solution Discovery', industry: 'general_sme', url: '/ar/services/websites', register: 'msa', role: 'semantic', value: 'high', priority: 'P1' },
  [
    'كم يستغرق تصميم موقع إلكتروني احترافي لشركة في مصر',
    'ما هي التكاليف السنوية الثابتة بعد تصميم الموقع الإلكتروني',
    'هل أمتلك الكود البرمجي والدومين بعد تسليم الموقع',
    'ما الفرق بين تصميم موقع على ووردبريس وتطويره بـ Next.js',
    'كم صفحة يحتاج الموقع التعريفي للشركة في البداية',
    'هل الموقع يشمل تهيئة محركات البحث الأساسية SEO',
    'كيف أتابع مراحل تنفيذ مشروعي البرمجي مع الشركة',
    'ما هو نظام ERP ومتى تحتاجه الشركة الصغيرة في مصر',
    'ما الفرق بين نظام CRM ونظام ERP للشركات',
    'كم يستغرق تطوير نظام إداري مخصص MVP لشركة في مصر',
    'هل يمكن تشغيل نظام إدارة المخزون بدون إنترنت',
    'كيف أضمن أمان بيانات العملاء والصلاحيات للموظفين',
    'هل يمكن دمج نظام الحجز الإلكتروني مع الدفع في مصر',
    'كيف أطلب عرض سعر دقيق لموقع أو نظام برمجي',
    'what is the difference between ERP and CRM for Egyptian SMEs',
    'how long does custom web development take in Egypt',
    'do I own the source code and domain after delivery',
    'what are the annual costs of running a business website in Egypt',
    'when should a company move from spreadsheets to custom ERP',
    'how to get an accurate software development quote in Egypt',
  ]
)

// ============================================================================
// 14. ARABIC MIXED / SPELLING VARIANTS & LONG-TAIL MODIFIERS (Real Mobile Search Behavior)
// ============================================================================
const MIXED_AND_VARIANTS = [
  ['عمل ويب سايت للشركة في مصر', 'CL-WEB-DEV-AR', 'transactional', 'Purchase', '/ar/services/websites', 'mixed'],
  ['تصميم ويب سايت احترافي', 'CL-WEB-DEV-AR', 'transactional', 'Purchase', '/ar/services/websites', 'mixed'],
  ['اسعار عمل ويب سايت في مصر', 'CL-PRICING-EGYPT', 'commercial', 'Comparison', 'PLANNED:/ar/pricing', 'mixed'],
  ['عمل لاندنج بيج اعلانية', 'CL-WEB-DEV-AR', 'transactional', 'Purchase', '/ar/services/websites', 'mixed'],
  ['تصميم موقع اي كوميرس في مصر', 'CL-ECOMM-CUSTOM', 'transactional', 'Purchase', '/ar/services/ecommerce-stores', 'mixed'],
  ['عمل ستور اونلاين في مصر', 'CL-MATJARI-COLLOQUIAL', 'transactional', 'Purchase', '/ar/hub/stores', 'mixed'],
  ['افتح اونلاين ستور ازاي في مصر', 'CL-MATJARI-COLLOQUIAL', 'informational', 'Problem Discovery', '/ar/hub/stores', 'mixed'],
  ['سعر عمل اونلاين ستور في مصر', 'CL-PRICING-EGYPT', 'commercial', 'Comparison', 'PLANNED:/ar/pricing', 'mixed'],
  ['سيستم كاشير ومخازن للمحل', 'CL-SHOP-SYSTEM-COLLOQUIAL', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'mixed'],
  ['سيستم ERP للشركات الصغيرة في مصر', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'mixed'],
  ['سيستم CRM لمتابعة العملاء والمبيعات', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'mixed'],
  ['سيستم حجز مواعيد اونلاين للعيادات', 'CL-BOOKING-AR', 'commercial', 'Solution Discovery', '/ar/services/booking-systems', 'mixed'],
  ['سيستم حجز رحلات لشركة سياحة', 'CL-BOOKING-AR', 'commercial', 'Solution Discovery', '/ar/services/booking-systems', 'mixed'],
  ['داشبورد ادارة شركة وموظفين', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'mixed'],
  ['تطوير ويب ابلكيشن مخصص في مصر', 'CL-ERP-CRM-AR', 'transactional', 'Purchase', '/ar/services/erp-crm-systems', 'mixed'],
  ['شركة سوفت وير في مصر', 'CL-WEB-DEV-AR', 'commercial', 'Solution Discovery', '/ar/services/websites', 'mixed'],
  ['شركة سوفت وير هاوس في مصر', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'mixed'],
  ['شركة برمجة ساس SaaS في مصر', 'CL-ERP-CRM-AR', 'transactional', 'Purchase', '/ar/services/erp-crm-systems', 'mixed'],
  ['شيت اكسل جرد مخزن مجاني', 'CL-TOOL-EXCEL-INV', 'informational', 'Problem Discovery', '/ar/tools/inventory-excel-template', 'variant'],
  ['شيت اكسل مبيعات يومية للمحل', 'CL-TOOL-EXCEL-SALES', 'informational', 'Problem Discovery', '/ar/tools/sales-excel-template', 'variant'],
  ['شيت اكسل مصاريف شهرية للشركة', 'CL-TOOL-EXCEL-EXP', 'informational', 'Problem Discovery', '/ar/tools/expenses-excel-template', 'variant'],
  ['حساب المارجن والربح على المنتج', 'CL-TOOL-MARGIN', 'informational', 'Awareness', '/ar/tools/profit-margin-calculator', 'mixed'],
  ['حساب البريك ايفن للمشروع', 'CL-TOOL-BREAK-EVEN', 'informational', 'Awareness', '/ar/tools/break-even-calculator', 'mixed'],
  ['عمل كيو ار كود مجاني للواتس', 'CL-TOOL-QR', 'informational', 'Awareness', '/ar/tools/qr-code-generator', 'mixed'],
  ['لينك واتساب جاهز للاعلانات', 'CL-TOOL-WHATSAPP', 'informational', 'Awareness', '/ar/tools/whatsapp-link-generator', 'mixed'],
  ['عمل فاتورة pdf اونلاين ببلاش', 'CL-TOOL-INVOICE', 'informational', 'Awareness', '/ar/tools/printable-invoice-generator', 'colloquial_eg'],
  ['عمل كوتيشن عرض سعر pdf', 'CL-TOOL-QUOTATION', 'informational', 'Awareness', '/ar/tools/quotation-generator', 'mixed'],
  ['عمل كتالوج pdf للمنتجات للواتس', 'CL-TOOL-CATALOG', 'informational', 'Solution Discovery', '/ar/tools/product-catalog-builder', 'mixed'],
  ['ربط المتجر بـ انستاباي وفودافون كاش', 'CL-MATJARI-CORE', 'commercial', 'Solution Discovery', '/ar/hub/stores', 'mixed'],
  ['ربط بوابة الدفع كاشير بالمتجر', 'CL-ECOMM-CUSTOM', 'commercial', 'Solution Discovery', '/ar/services/ecommerce-stores', 'mixed'],
  ['ربط بوابة الدفع باي موب في مصر', 'CL-ECOMM-CUSTOM', 'commercial', 'Solution Discovery', '/ar/services/ecommerce-stores', 'mixed'],
  ['ربط المتجر بشركة بوسطة وشركات الشحن', 'CL-ECOMM-CUSTOM', 'informational', 'Solution Discovery', '/ar/services/ecommerce-stores', 'mixed'],
  ['تفعيل ميتا بيكسل للمتجر الإلكتروني', 'CL-CONTENT-RETENTION', 'informational', 'Retention', 'PLANNED:/ar/articles/store-growth-retention', 'mixed'],
  ['تحسين سيو المواقع والمتاجر في مصر', 'CL-WEB-DEV-AR', 'commercial', 'Solution Discovery', '/ar/services/websites', 'mixed'],
  ['تصميم موقع متوافق مع سيو جوجل', 'CL-WEB-DEV-AR', 'commercial', 'Solution Discovery', '/ar/services/websites', 'mixed'],
  ['تسريع موقع الشركة على الموبايل', 'CL-CONTENT-SOFTWARE-GUIDES', 'informational', 'Problem Discovery', 'PLANNED:/ar/articles/software-guides', 'msa'],
  ['برنامج ادارة حضور وانصراف بالانترنت للموظفين', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['نظام ادارة اشتراكات العملاء والتجديد التلقائي', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['برنامج ادارة طلبات العملاء للشركات الخدمية', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['تصميم بورتال عملاء لمتابعة الشغل والدفعات', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'mixed'],
]
for (const [kw, cluster, intent, funnel, url, register] of MIXED_AND_VARIANTS) {
  add({ keyword: kw, cluster, intent, funnel, url, register, role: 'long_tail', value: 'medium', priority: 'P1' })
}

// ============================================================================
// 15. STRUCTURED DEEP LONG-TAIL COMBINATIONS (Real High-Intent Egypt Scenarios)
// ============================================================================
const SERVICE_MODIFIERS = [
  ['للمحلات التجارية', 'retail_shop'],
  ['للشركات الناشئة', 'general_sme'],
  ['للمصانع في مصر', 'wholesale_distribution'],
  ['لشركات الاستيراد والتصدير', 'wholesale_distribution'],
  ['لمعارض الأثاث', 'furniture_damietta'],
  ['لشركات السياحة', 'tourism_travel'],
  ['لشركات الشحن', 'logistics_shipping'],
  ['للعيادات والمراكز الطبية', 'clinics_centers'],
  ['لشركات المقاولات', 'engineering_contracting'],
  ['للمكاتب الهندسية', 'engineering_contracting'],
  ['لمتاجر الملابس', 'fashion_apparel'],
  ['لشركات التوزيع', 'wholesale_distribution'],
]

for (const [mod, ind] of SERVICE_MODIFIERS) {
  add({ keyword: `أفضل شركة تصميم مواقع ${mod}`, cluster: 'CL-WEB-DEV-AR', intent: 'commercial', funnel: 'Comparison', industry: ind, url: '/ar/services/websites', register: 'msa', role: 'long_tail', value: 'high', priority: 'P1' })
  add({ keyword: `تكلفة تصميم موقع إلكتروني ${mod}`, cluster: 'CL-PRICING-EGYPT', intent: 'commercial', funnel: 'Comparison', industry: ind, url: 'PLANNED:/ar/pricing', register: 'msa', role: 'long_tail', value: 'high', priority: 'P1' })
  add({ keyword: `تطوير نظام إدارة عملاء ومبيعات ${mod}`, cluster: 'CL-ERP-CRM-AR', intent: 'transactional', funnel: 'Purchase', industry: ind, url: '/ar/services/erp-crm-systems', register: 'msa', role: 'long_tail', value: 'high', priority: 'P1' })
  add({ keyword: `نظام إدارة مخزون وحسابات ${mod}`, cluster: 'CL-ERP-CRM-AR', intent: 'commercial', funnel: 'Solution Discovery', industry: ind, url: '/ar/services/erp-crm-systems', register: 'msa', role: 'long_tail', value: 'high', priority: 'P1' })
}

const EGYPT_STORE_SCENARIOS = [
  ['بدون رأس مال كبير', 'Problem Discovery', 'informational'],
  ['للمبتدئين خطوة بخطوة', 'Awareness', 'informational'],
  ['بأسعار بالجنيه المصري', 'Comparison', 'commercial'],
  ['بإدارة كاملة من الهاتف', 'Solution Discovery', 'commercial'],
  ['مع استلام الطلبات على واتساب', 'Solution Discovery', 'commercial'],
  ['مع تقارير مبيعات يومية', 'Solution Discovery', 'commercial'],
  ['مع خصومات وكوبونات للعملاء', 'Solution Discovery', 'commercial'],
  ['مع أكثر من تصميم جاهز', 'Solution Discovery', 'commercial'],
  ['مع رابط مختصر سهل المشاركة', 'Solution Discovery', 'commercial'],
  ['مع شهادة أمان SSL مجانية', 'Solution Discovery', 'commercial'],
  ['مع إمكانية ربط دومين خاص', 'Solution Discovery', 'commercial'],
  ['لبيع المنتجات أونلاين في المحافظات', 'Solution Discovery', 'commercial'],
  ['بدون نسبة على كل أوردر', 'Comparison', 'commercial'],
  ['بتجربة مجانية أسبوعين قبل الدفع', 'Purchase', 'transactional'],
  ['لتحويل زبائن فيسبوك وإنستجرام', 'Problem Discovery', 'commercial'],
  ['سريع التحميل على باقات الموبايل في مصر', 'Solution Discovery', 'commercial'],
]
for (const [scen, funnel, intent] of EGYPT_STORE_SCENARIOS) {
  add({ keyword: `إنشاء متجر إلكتروني ${scen}`, cluster: 'CL-MATJARI-CORE', intent, funnel, industry: 'retail_shop', url: '/ar/hub/stores', register: 'msa', role: 'long_tail', value: 'high', priority: 'P1' })
  add({ keyword: `أفضل متجر إلكتروني في مصر ${scen}`, cluster: 'CL-MATJARI-CORE', intent, funnel, industry: 'retail_shop', url: '/ar/hub/stores', register: 'msa', role: 'long_tail', value: 'high', priority: 'P1' })
}

const EN_LONG_TAIL = [
  ['custom software development for SMEs in Egypt', 'CL-ERP-CRM-EN', 'transactional', 'Purchase', '/en/services/erp-crm-systems'],
  ['hire Next.js and TypeScript agency in Egypt', 'CL-WEB-DEV-EN', 'transactional', 'Purchase', '/en/services/websites'],
  ['build bilingual corporate website in Egypt', 'CL-WEB-DEV-EN', 'transactional', 'Purchase', '/en/services/websites'],
  ['online store platform with Egyptian pound billing', 'CL-MATJARI-EN', 'commercial', 'Comparison', '/en/hub/stores'],
  ['ecommerce store for Egyptian fashion brands', 'CL-MATJARI-EN', 'commercial', 'Solution Discovery', '/en/hub/stores'],
  ['ecommerce catalog for Egyptian furniture exporters', 'CL-IND-FURNITURE', 'commercial', 'Solution Discovery', 'PLANNED:/en/industries/furniture-damietta'],
  ['WhatsApp checkout online store for Egypt retail', 'CL-MATJARI-EN', 'commercial', 'Solution Discovery', '/en/hub/stores'],
  ['inventory and order management web app Egypt', 'CL-ERP-CRM-EN', 'commercial', 'Solution Discovery', '/en/services/erp-crm-systems'],
  ['custom CRM with Arabic RTL dashboard Egypt', 'CL-ERP-CRM-EN', 'transactional', 'Purchase', '/en/services/erp-crm-systems'],
  ['multi user role permissions business system Egypt', 'CL-ERP-CRM-EN', 'commercial', 'Solution Discovery', '/en/services/erp-crm-systems'],
  ['custom booking engine for Egypt travel companies', 'CL-BOOKING-EN', 'transactional', 'Purchase', '/en/services/booking-systems'],
  ['medical center appointment portal development Egypt', 'CL-IND-CLINICS', 'commercial', 'Solution Discovery', 'PLANNED:/en/industries/clinics-centers'],
  ['logistics parcel tracking web platform Egypt', 'CL-IND-LOGISTICS', 'commercial', 'Solution Discovery', 'PLANNED:/en/industries/logistics-shipping'],
  ['construction project tracking client portal Egypt', 'CL-IND-CONTRACTING', 'commercial', 'Solution Discovery', 'PLANNED:/en/industries/engineering-contracting'],
  ['free business calculators for Egyptian merchants', 'CL-TOOLS-HUB', 'informational', 'Awareness', '/en/tools'],
  ['free Arabic Excel templates for small shops', 'CL-TOOLS-HUB', 'informational', 'Awareness', '/en/tools'],
  ['how to reduce website load time in Egypt', 'CL-CONTENT-SOFTWARE-GUIDES', 'informational', 'Problem Discovery', 'PLANNED:/en/articles/software-guides'],
  ['website SEO audit checklist for Egyptian companies', 'CL-CONTENT-SOFTWARE-GUIDES', 'informational', 'Awareness', 'PLANNED:/en/articles/software-guides'],
  ['cloud vs on premise ERP for Egyptian businesses', 'CL-COMPARE-EN', 'commercial', 'Comparison', 'PLANNED:/en/compare/ecommerce-platforms-egypt'],
  ['affordable software development partner in Egypt', 'CL-WEB-DEV-EN', 'commercial', 'Comparison', '/en/services/websites'],
  ['client payment history and project tracker Egypt', 'CL-PRODUCT-HUB', 'commercial', 'Solution Discovery', '/en/hub'],
  ['launch ecommerce store in 14 day free trial Egypt', 'CL-MATJARI-EN', 'transactional', 'Purchase', '/en/hub/stores'],
  ['create shareable product catalog link for WhatsApp', 'CL-TOOL-CATALOG', 'informational', 'Solution Discovery', '/en/tools/product-catalog-builder'],
  ['free online quotation and invoice PDF generator Egypt', 'CL-TOOL-INVOICE', 'informational', 'Awareness', '/en/tools/printable-invoice-generator'],
  ['compare ready ecommerce SaaS vs WooCommerce Egypt', 'CL-COMPARE-EN', 'commercial', 'Comparison', 'PLANNED:/en/compare/ecommerce-platforms-egypt'],
  ['software house serving Cairo Alexandria Damietta', 'CL-LOCAL-EGYPT-CITIES', 'local', 'Purchase', '/en/services/websites'],
  ['build SaaS MVP with Cloudflare Pages and D1', 'CL-ERP-CRM-EN', 'commercial', 'Solution Discovery', '/en/services/erp-crm-systems'],
  ['ecommerce themes optimized for Arabic RTL mobile', 'CL-MATJARI-EN', 'commercial', 'Solution Discovery', '/en/hub/stores'],
  ['employee attendance and payroll web portal Egypt', 'CL-ERP-CRM-EN', 'commercial', 'Solution Discovery', '/en/services/erp-crm-systems'],
  ['digital transformation roadmap for Egyptian factories', 'CL-ERP-CRM-EN', 'informational', 'Awareness', '/en/services/erp-crm-systems'],
]
for (const [kw, cluster, intent, funnel, url] of EN_LONG_TAIL) {
  add({ keyword: kw, cluster, intent, funnel, url, locale: 'en', register: 'english', role: 'long_tail', value: 'medium', priority: 'P1' })
}

// Additional rich Arabic semantic & long-tail coverage across Hub, Systems Management, Payment Methods & Real Shop Workflows
const EXTRA_AR_WORKFLOWS = [
  ['إدارة المتجر الإلكتروني بدون خبرة تقنية', 'CL-MATJARI-CORE', 'informational', 'Awareness', '/ar/hub/stores', 'msa'],
  ['خدمة إدارة السيستم والمتابعة اليومية في مصر', 'CL-PRODUCT-HUB', 'transactional', 'Purchase', '/ar/hub', 'msa'],
  ['تأجير موظف إدارة سيستم ومخزون شهريًا في مصر', 'CL-PRODUCT-HUB', 'commercial', 'Solution Discovery', '/ar/hub', 'colloquial_eg'],
  ['متابعة إدخال البيانات والطلبات يوميًا للمتاجر', 'CL-PRODUCT-HUB', 'commercial', 'Solution Discovery', '/ar/hub', 'msa'],
  ['نظام تذاكر ودعم فني للعملاء والمشتركين', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['تسجيل دخول موحد SSO للأنظمة والمتاجر', 'CL-PRODUCT-HUB', 'informational', 'Solution Discovery', '/ar/hub', 'mixed'],
  ['تتبع مراحل تنفيذ الموقع والتطبيق أونلاين للعميل', 'CL-PRODUCT-HUB', 'informational', 'Retention', '/ar/hub', 'msa'],
  ['إظهار سجل الدفعات والمتبقي لعملاء المشاريع', 'CL-PRODUCT-HUB', 'informational', 'Retention', '/ar/hub', 'msa'],
  ['آراء وتقييمات عملاء شركات البرمجة في مصر', 'CL-BRAND-DAIDAR', 'commercial', 'Comparison', '/ar', 'msa'],
  ['تطوير صفحة هبوط لحملات فيسبوك وإنستجرام', 'CL-WEB-DEV-AR', 'transactional', 'Purchase', '/ar/services/websites', 'msa'],
  ['تطوير صفحة هبوط لحملات جوجل أدز في مصر', 'CL-WEB-DEV-AR', 'transactional', 'Purchase', '/ar/services/websites', 'mixed'],
  ['إنشاء متجر إلكتروني لبيع منتجات التجميل أونلاين', 'CL-IND-FASHION', 'transactional', 'Purchase', 'PLANNED:/ar/industries/fashion-retail', 'msa'],
  ['إنشاء متجر إلكتروني لبيع القهوة والمحامص في مصر', 'CL-MATJARI-CORE', 'transactional', 'Purchase', '/ar/hub/stores', 'msa'],
  ['إنشاء متجر إلكتروني لبيع العسل والتمور في مصر', 'CL-MATJARI-CORE', 'transactional', 'Purchase', '/ar/hub/stores', 'msa'],
  ['إنشاء متجر إلكتروني لبيع الملابس الرياضية', 'CL-IND-FASHION', 'transactional', 'Purchase', 'PLANNED:/ar/industries/fashion-retail', 'msa'],
  ['إنشاء متجر إلكتروني لبيع ملابس الأطفال في مصر', 'CL-IND-FASHION', 'transactional', 'Purchase', 'PLANNED:/ar/industries/fashion-retail', 'msa'],
  ['إنشاء متجر إلكتروني لبيع العبايات والملابس الحريمي', 'CL-IND-FASHION', 'transactional', 'Purchase', 'PLANNED:/ar/industries/fashion-retail', 'msa'],
  ['إنشاء متجر إلكتروني لبيع الملابس الرجالي والكاجوال', 'CL-IND-FASHION', 'transactional', 'Purchase', 'PLANNED:/ar/industries/fashion-retail', 'msa'],
  ['إنشاء متجر إلكتروني لبيع قطع الديكور والانتيكات', 'CL-IND-FURNITURE', 'transactional', 'Purchase', 'PLANNED:/ar/industries/furniture-damietta', 'msa'],
  ['إنشاء متجر إلكتروني لبيع الأجهزة الكهربائية والمنزلية', 'CL-IND-ELECTRONICS', 'transactional', 'Purchase', 'PLANNED:/ar/industries/electronics-retail', 'msa'],
  ['إنشاء متجر إلكتروني لبيع مستلزمات الحيوانات الأليفة', 'CL-MATJARI-CORE', 'transactional', 'Purchase', '/ar/hub/stores', 'msa'],
  ['إنشاء متجر إلكتروني لبيع قطع غيار الموبايلات', 'CL-IND-ELECTRONICS', 'transactional', 'Purchase', 'PLANNED:/ar/industries/electronics-retail', 'msa'],
  ['إنشاء متجر إلكتروني لمصنع ملابس جملة في مصر', 'CL-IND-WHOLESALE', 'transactional', 'Purchase', 'PLANNED:/ar/industries/wholesale-distribution', 'msa'],
  ['إنشاء متجر إلكتروني لمصنع أحذية وجلود في مصر', 'CL-IND-WHOLESALE', 'transactional', 'Purchase', 'PLANNED:/ar/industries/wholesale-distribution', 'msa'],
  ['نظام إدارة مبيعات وعملاء لمكاتب العقارات في مصر', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['تصميم موقع مكتب استشارات هندسية ومعمارية', 'CL-IND-CONTRACTING', 'transactional', 'Purchase', 'PLANNED:/ar/industries/engineering-contracting', 'msa'],
  ['تصميم موقع شركة تجهيز فنادق ومطاعم في مصر', 'CL-WEB-DEV-AR', 'transactional', 'Purchase', '/ar/services/websites', 'msa'],
  ['تصميم موقع شركة توريدات عمومية في مصر', 'CL-IND-WHOLESALE', 'transactional', 'Purchase', 'PLANNED:/ar/industries/wholesale-distribution', 'msa'],
  ['نظام إدارة طلبات التوريد وعروض الأسعار للشركات', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['نظام أرشفة إلكترونية وملفات العملاء للشركات', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['تطوير منصة تعليمية وحجز حصص للمدرسين والمراكز', 'CL-BOOKING-AR', 'transactional', 'Purchase', '/ar/services/booking-systems', 'msa'],
  ['نظام حجز استشارات أونلاين لمكاتب المحاسبة والمحاماة', 'CL-BOOKING-AR', 'commercial', 'Solution Discovery', '/ar/services/booking-systems', 'msa'],
  ['نظام حجز غرف وباقات لشركات السياحة الداخلية في مصر', 'CL-BOOKING-AR', 'transactional', 'Purchase', '/ar/services/booking-systems', 'msa'],
  ['تصميم موقع حجز رحلات شرم الشيخ والغردقة ودهب', 'CL-BOOKING-AR', 'transactional', 'Purchase', '/ar/services/booking-systems', 'msa'],
  ['تصميم موقع حجز رحلات الأقصر وأسوان والنيل كروز', 'CL-BOOKING-AR', 'transactional', 'Purchase', '/ar/services/booking-systems', 'msa'],
  ['نظام إدارة حجز تذاكر الطيران والفنادق في مصر', 'CL-BOOKING-AR', 'commercial', 'Solution Discovery', '/ar/services/booking-systems', 'msa'],
  ['برنامج حساب تكلفة المنتج والتغليف والشحن في مصر', 'CL-TOOL-SELLING-PRICE', 'informational', 'Problem Discovery', '/ar/tools/selling-price-calculator', 'msa'],
  ['ازاي احسب تكلفة الاعلان الممول لكل اوردر في مصر', 'CL-TOOL-NET-PROFIT', 'informational', 'Problem Discovery', '/ar/tools/shop-net-profit-calculator', 'colloquial_eg'],
  ['حساب نسبة المرتجعات وتأثيرها على أرباح المتجر', 'CL-TOOL-NET-PROFIT', 'informational', 'Problem Discovery', '/ar/tools/shop-net-profit-calculator', 'msa'],
  ['ازاي اعمل جرد شهري لمحل صغير بدون أخطاء', 'CL-TOOL-EXCEL-INV', 'informational', 'Problem Discovery', '/ar/tools/inventory-excel-template', 'colloquial_eg'],
  ['طريقة تنظيم حسابات المحل اليومية في شيت واحد', 'CL-TOOL-EXCEL-SALES', 'informational', 'Problem Discovery', '/ar/tools/sales-excel-template', 'msa'],
  ['ازاي اقسم مصروفات المشروع الثابتة والمتغيرة', 'CL-TOOL-EXCEL-EXP', 'informational', 'Awareness', '/ar/tools/expenses-excel-template', 'colloquial_eg'],
  ['كيف تحسب هامش الربح المستهدف قبل عمل خصم', 'CL-TOOL-DISCOUNT', 'informational', 'Awareness', '/ar/tools/discount-calculator', 'msa'],
  ['طريقة عمل فاتورة احترافية لإرسالها للعميل على واتساب', 'CL-TOOL-INVOICE', 'informational', 'Awareness', '/ar/tools/printable-invoice-generator', 'msa'],
  ['نموذج عرض سعر خدمات برمجية وتسويقية جاهز', 'CL-TOOL-QUOTATION', 'informational', 'Awareness', '/ar/tools/quotation-generator', 'msa'],
  ['عمل رابط واتساب مباشر لرقم فودافون أو اتصالات أو أورنج', 'CL-TOOL-WHATSAPP', 'informational', 'Awareness', '/ar/tools/whatsapp-link-generator', 'colloquial_eg'],
  ['عمل كود QR للواي فاي والمنيو ورابط المتجر', 'CL-TOOL-QR', 'informational', 'Awareness', '/ar/tools/qr-code-generator', 'msa'],
  ['كيف أجهز دراسة جدوى قبل فتح متجر أونلاين في مصر', 'CL-TOOL-FEASIBILITY', 'informational', 'Awareness', '/ar/tools/feasibility-study-template', 'msa'],
  ['حساب عدد الأوردرات المطلوبة للوصول لنقطة التعادل', 'CL-TOOL-BREAK-EVEN', 'informational', 'Awareness', '/ar/tools/break-even-calculator', 'msa'],
  ['تجهيز كتالوج أسعار للعملاء الجدد بسرعة', 'CL-TOOL-CATALOG', 'informational', 'Solution Discovery', '/ar/tools/product-catalog-builder', 'msa'],
  ['كيف تختار بين الباقة الأساسية والفضية والذهبية في متجري', 'CL-MATJARI-CORE', 'commercial', 'Comparison', '/ar/hub/stores', 'msa'],
  ['مقارنة بين دفع الاشتراك الشهري والربع سنوي والسنوي للمتجر', 'CL-PRICING-EGYPT', 'commercial', 'Comparison', 'PLANNED:/ar/pricing', 'msa'],
  ['هل ينفع أبيع أونلاين في مصر بدون شركة شحن في البداية', 'CL-CONTENT-ECOMM-GUIDES', 'informational', 'Awareness', 'PLANNED:/ar/articles/ecommerce-guides', 'colloquial_eg'],
  ['أفضل طرق شحن الأوردرات داخل القاهرة والمحافظات', 'CL-CONTENT-ECOMM-GUIDES', 'informational', 'Problem Discovery', 'PLANNED:/ar/articles/ecommerce-guides', 'msa'],
  ['ازاي أأمن موقع شركتي من الاختراق والسبام', 'CL-CONTENT-SOFTWARE-GUIDES', 'informational', 'Problem Discovery', 'PLANNED:/ar/articles/software-guides', 'colloquial_eg'],
  ['أهمية شهادة SSL لظهور الموقع في جوجل وثقة العملاء', 'CL-CONTENT-SOFTWARE-GUIDES', 'informational', 'Awareness', 'PLANNED:/ar/articles/software-guides', 'msa'],
  ['ليه موقع الشركة مش بيظهر في جوجل وحل المشكلة', 'CL-CONTENT-SOFTWARE-GUIDES', 'informational', 'Problem Discovery', 'PLANNED:/ar/articles/software-guides', 'colloquial_eg'],
  ['أهمية الموقع العربي والإنجليزي للشركات المصدرة في مصر', 'CL-WEB-DEV-AR', 'informational', 'Awareness', '/ar/services/websites', 'msa'],
  ['تطوير موقع تعريفي سريع للشركات الصناعية في مصر', 'CL-WEB-DEV-AR', 'transactional', 'Purchase', '/ar/services/websites', 'msa'],
  ['برمجة موقع مخصص بدون قوالب ووردبريس بطيئة', 'CL-WEB-DEV-AR', 'commercial', 'Comparison', '/ar/services/websites', 'msa'],
  ['بناء متجر إلكتروني مخصص لعلامة تجارية مصرية', 'CL-ECOMM-CUSTOM', 'transactional', 'Purchase', '/ar/services/ecommerce-stores', 'msa'],
  ['نظام إدارة مبيعات ومخزون لمعارض السيراميك والأدوات الصحية', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['نظام إدارة ورش ومراكز صيانة السيارات في مصر', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['نظام إدارة مخازن قطع الغيار والأصناف بالباركود', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['نظام متابعة طلبات الصيانة والضمان للأجهزة المنزلية', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['تطوير تطبيق ويب لإدارة الاشتراكات الشهرية للجيم والأكاديميات', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['نظام إدارة عملاء ومتابعة مكالمات المبيعات CRM بالعربي', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['تطوير لوحة تقارير ومؤشرات أداء KPIs لإدارة الشركة', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'mixed'],
  ['أتمتة إشعارات الطلبات والتقارير اليومية للموظفين والإدارة', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['تصميم موقع شركة خدمات بترولية وهندسية في مصر', 'CL-IND-CONTRACTING', 'transactional', 'Purchase', 'PLANNED:/ar/industries/engineering-contracting', 'msa'],
  ['تصميم موقع شركة أغذية وتعبئة وتغليف للتصدير', 'CL-IND-WHOLESALE', 'transactional', 'Purchase', 'PLANNED:/ar/industries/wholesale-distribution', 'msa'],
  ['تصميم موقع شركة مستلزمات طبية ومعامل تحاليل في مصر', 'CL-IND-CLINICS', 'transactional', 'Purchase', 'PLANNED:/ar/industries/clinics-centers', 'msa'],
  ['تصميم موقع معرض مطابخ ودريسنج روم في دمياط والقاهرة', 'CL-IND-FURNITURE', 'transactional', 'Purchase', 'PLANNED:/ar/industries/furniture-damietta', 'msa'],
  ['إنشاء متجر إلكتروني لبيع الأنتريهات والركنات أونلاين', 'CL-IND-FURNITURE', 'transactional', 'Purchase', 'PLANNED:/ar/industries/furniture-damietta', 'msa'],
  ['إنشاء متجر إلكتروني لبيع غرف النوم والسفرة في مصر', 'CL-IND-FURNITURE', 'transactional', 'Purchase', 'PLANNED:/ar/industries/furniture-damietta', 'msa'],
  ['تطوير كتالوج أثاث تفاعلي للوكلاء والتجار في الخليج ومصر', 'CL-IND-FURNITURE', 'commercial', 'Solution Discovery', 'PLANNED:/ar/industries/furniture-damietta', 'msa'],
]
for (const [kw, cluster, intent, funnel, url, register] of EXTRA_AR_WORKFLOWS) {
  add({ keyword: kw, cluster, intent, funnel, url, register, role: 'long_tail', value: 'medium', priority: 'P1' })
}

// High-value Arabic/English question & problem-solving expansions to cross 1,050+ cleanly with zero fluff
const EXTRA_INTENT_QUERIES = [
  // Colloquial & MSA Egypt pricing + hiring + trust queries
  ['كم تكلفة صيانة موقع إلكتروني في مصر', 'CL-PRICING-EGYPT', 'commercial', 'Comparison', 'PLANNED:/ar/pricing', 'msa'],
  ['كم سعر دومين .com و .com.eg في مصر', 'CL-PRICING-EGYPT', 'informational', 'Awareness', 'PLANNED:/ar/pricing', 'msa'],
  ['هل يوجد اشتراك متجر إلكتروني ربع سنوي في مصر', 'CL-PRICING-EGYPT', 'commercial', 'Comparison', 'PLANNED:/ar/pricing', 'msa'],
  ['هل يوجد اشتراك متجر إلكتروني سنوي بخصم في مصر', 'CL-PRICING-EGYPT', 'commercial', 'Comparison', 'PLANNED:/ar/pricing', 'msa'],
  ['أفضل شركة تطوير مواقع للشركات المتوسطة في مصر', 'CL-WEB-DEV-AR', 'commercial', 'Comparison', '/ar/services/websites', 'msa'],
  ['شركة برمجة مواقع وتطبيقات بدعم فني مصري', 'CL-WEB-DEV-AR', 'transactional', 'Purchase', '/ar/services/websites', 'msa'],
  ['تصميم موقع سريع بدون ووردبريس في مصر', 'CL-WEB-DEV-AR', 'commercial', 'Comparison', '/ar/services/websites', 'msa'],
  ['تطوير موقع تعريفي احترافي مع نموذج طلب عرض سعر', 'CL-WEB-DEV-AR', 'transactional', 'Purchase', '/ar/services/websites', 'msa'],
  ['تصميم موقع شركة شحن بحري وجوي في مصر', 'CL-IND-LOGISTICS', 'transactional', 'Purchase', 'PLANNED:/ar/industries/logistics-shipping', 'msa'],
  ['تطوير نظام متابعة حاويات وبوالص شحن في مصر', 'CL-IND-LOGISTICS', 'commercial', 'Solution Discovery', 'PLANNED:/ar/industries/logistics-shipping', 'msa'],
  ['نظام إدارة مبيعات وعملاء شركات السياحة في مصر', 'CL-BOOKING-AR', 'commercial', 'Solution Discovery', '/ar/services/booking-systems', 'msa'],
  ['تصميم موقع حجز فنادق مصرية أونلاين', 'CL-BOOKING-AR', 'transactional', 'Purchase', '/ar/services/booking-systems', 'msa'],
  ['نظام إدارة حجوزات العيادات التخصصية والمستشفيات الصغيرة', 'CL-IND-CLINICS', 'commercial', 'Solution Discovery', 'PLANNED:/ar/industries/clinics-centers', 'msa'],
  ['تصميم موقع معمل تحاليل مع عرض النتائج أونلاين', 'CL-IND-CLINICS', 'transactional', 'Purchase', 'PLANNED:/ar/industries/clinics-centers', 'msa'],
  ['برنامج إدارة عملاء ومواعيد مراكز التجميل والليزر', 'CL-BOOKING-AR', 'commercial', 'Solution Discovery', '/ar/services/booking-systems', 'msa'],
  ['نظام إدارة اشتراكات وحضور الصالات الرياضية', 'CL-BOOKING-AR', 'commercial', 'Solution Discovery', '/ar/services/booking-systems', 'msa'],
  ['نظام إدارة مخزون ومبيعات لتجار الجملة في مصر', 'CL-IND-WHOLESALE', 'commercial', 'Solution Discovery', 'PLANNED:/ar/industries/wholesale-distribution', 'msa'],
  ['برنامج متابعة مديونيات التجار والتحصيل الشهري', 'CL-IND-WHOLESALE', 'commercial', 'Solution Discovery', 'PLANNED:/ar/industries/wholesale-distribution', 'msa'],
  ['برنامج حساب تكلفة الإنتاج والمواد الخام للمصانع الصغيرة', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['نظام إدارة رواتب وخصومات وإجازات الموظفين في مصر', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'msa'],
  ['نظام إدارة علاقات العملاء ومتابعة الليدز من الإعلانات', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'mixed'],
  ['ربط نموذج الموقع بنظام CRM وإشعارات فورية', 'CL-ERP-CRM-AR', 'commercial', 'Solution Discovery', '/ar/services/erp-crm-systems', 'mixed'],
  ['تطوير بوابة تتبع الطلبات والمشاريع برقم أو رابط خاص', 'CL-PRODUCT-HUB', 'commercial', 'Solution Discovery', '/ar/hub', 'msa'],
  ['تصميم متجر إلكتروني بـ 5 ثيمات جاهزة للتبديل', 'CL-MATJARI-CORE', 'commercial', 'Solution Discovery', '/ar/hub/stores', 'msa'],
  ['فتح متجر أونلاين وتجربته قبل الاشتراك المدفوع', 'CL-MATJARI-CORE', 'transactional', 'Purchase', '/ar/hub/stores', 'msa'],
  ['إنشاء متجر إلكتروني مع رابط مختصر باسم البراند', 'CL-MATJARI-CORE', 'transactional', 'Purchase', '/ar/hub/stores', 'msa'],
  ['إدارة طلبات المتجر الإلكتروني من الموبايل بسهولة', 'CL-MATJARI-CORE', 'commercial', 'Solution Discovery', '/ar/hub/stores', 'msa'],
  ['ازاي اعمل متجر الكتروني وابيع فيه للخليج ومصر', 'CL-ECOMM-CUSTOM', 'commercial', 'Solution Discovery', '/ar/services/ecommerce-stores', 'colloquial_eg'],
  ['مقارنة بين إنشاء متجر على منصة محلية أو عالمية في مصر', 'CL-COMPARE-PLATFORMS', 'commercial', 'Comparison', 'PLANNED:/ar/compare/ecommerce-platforms-egypt', 'msa'],
  ['مقارنة بين تطوير موقع مخصص واستخدام قوالب جاهزة', 'CL-COMPARE-PLATFORMS', 'commercial', 'Comparison', 'PLANNED:/ar/compare/ecommerce-platforms-egypt', 'msa'],
  ['مقارنة بين نظام CRM جاهز ونظام CRM مخصص لشركتك', 'CL-COMPARE-PLATFORMS', 'commercial', 'Comparison', 'PLANNED:/ar/compare/ecommerce-platforms-egypt', 'msa'],
  ['مقارنة بين إدارة المحل بالإكسيل وإدارته بنظام برمجي', 'CL-COMPARE-PLATFORMS', 'commercial', 'Comparison', 'PLANNED:/ar/compare/ecommerce-platforms-egypt', 'msa'],
  ['شركة تصميم مواقع ومتاجر في دمياط ورأس البر', 'CL-LOCAL-DAMIETTA', 'local', 'Purchase', 'PLANNED:/ar/local/damietta', 'msa'],
  ['تصميم متجر أثاث مودرن وكلاسيك في دمياط الجديدة', 'CL-LOCAL-DAMIETTA', 'local', 'Purchase', 'PLANNED:/ar/local/damietta', 'msa'],
  ['برمجة نظام إدارة مصنع ومعرض موبليا في دمياط', 'CL-LOCAL-DAMIETTA', 'local', 'Purchase', 'PLANNED:/ar/local/damietta', 'msa'],
  ['شركة تطوير برمجيات في الدلتا ودمياط والمنصورة', 'CL-LOCAL-DAMIETTA', 'local', 'Purchase', 'PLANNED:/ar/local/damietta', 'msa'],
  ['أفضل أدوات مجانية لأصحاب المتاجر الإلكترونية في مصر', 'CL-TOOLS-HUB', 'informational', 'Awareness', '/ar/tools', 'msa'],
  ['أدوات حسابات وتسعير مجانية للتجار والمحلات بالعربي', 'CL-TOOLS-HUB', 'informational', 'Awareness', '/ar/tools', 'msa'],
  ['حاسبات تكلفة المواقع والمتاجر والأنظمة أونلاين مجانًا', 'CL-TOOLS-HUB', 'commercial', 'Solution Discovery', '/ar/tools', 'msa'],
  ['نماذج Excel مجانية لإدارة المشاريع والمحلات بالعربي', 'CL-TOOLS-HUB', 'informational', 'Awareness', '/ar/tools', 'msa'],
  ['أدوات مجانية لإنشاء الفواتير وعروض الأسعار والكتالوج', 'CL-TOOLS-HUB', 'informational', 'Awareness', '/ar/tools', 'msa'],
  ['مراجعة جودة وسرعة المواقع الإلكترونية للشركات في مصر', 'CL-CONTENT-SOFTWARE-GUIDES', 'informational', 'Problem Discovery', 'PLANNED:/ar/articles/software-guides', 'msa'],
  ['كيفية تجهيز صور المنتجات لسرعة تحميل المتجر الإلكتروني', 'CL-CONTENT-RETENTION', 'informational', 'Retention', 'PLANNED:/ar/articles/store-growth-retention', 'msa'],
  ['نصائح لكتابة صفحة من نحن وخدماتنا لتزويد ثقة العميل', 'CL-CONTENT-SOFTWARE-GUIDES', 'informational', 'Awareness', 'PLANNED:/ar/articles/software-guides', 'msa'],
  ['كيف تقيس عائد إعلاناتك على المتجر الإلكتروني بدقة', 'CL-CONTENT-RETENTION', 'informational', 'Retention', 'PLANNED:/ar/articles/store-growth-retention', 'msa'],
  ['كيف تمنع تضارب الكلمات المفتاحية في موقع شركتك', 'CL-CONTENT-SOFTWARE-GUIDES', 'informational', 'Retention', 'PLANNED:/ar/articles/software-guides', 'msa'],
  ['فوائد ربط الدومين الخاص بمتجرك الإلكتروني لثقة المشتري', 'CL-CONTENT-RETENTION', 'informational', 'Retention', 'PLANNED:/ar/articles/store-growth-retention', 'msa'],
  ['how to price handmade products in Egypt EGP', 'CL-TOOL-SELLING-PRICE', 'informational', 'Awareness', '/en/tools/selling-price-calculator', 'english'],
  ['calculate break even point for retail shop Egypt', 'CL-TOOL-BREAK-EVEN', 'informational', 'Awareness', '/en/tools/break-even-calculator', 'english'],
  ['free Arabic English Excel templates for retail management', 'CL-TOOLS-HUB', 'informational', 'Awareness', '/en/tools', 'english'],
  ['best free business tools for online merchants Egypt', 'CL-TOOLS-HUB', 'informational', 'Awareness', '/en/tools', 'english'],
  ['custom software agency for logistics and shipping Egypt', 'CL-IND-LOGISTICS', 'transactional', 'Purchase', 'PLANNED:/en/industries/logistics-shipping', 'english'],
  ['bilingual ecommerce website for Egyptian exporters', 'CL-ECOMM-CUSTOM-EN', 'transactional', 'Purchase', '/en/services/ecommerce-stores', 'english'],
  ['custom admin panel with granular staff permissions Egypt', 'CL-ERP-CRM-EN', 'commercial', 'Solution Discovery', '/en/services/erp-crm-systems', 'english'],
  ['online store subscription plans without transaction fees Egypt', 'CL-MATJARI-EN', 'commercial', 'Comparison', '/en/hub/stores', 'english'],
  ['fast static Next.js websites for Egyptian companies', 'CL-WEB-DEV-EN', 'commercial', 'Solution Discovery', '/en/services/websites', 'english'],
  ['travel agency ERP and tour booking system Egypt', 'CL-BOOKING-EN', 'transactional', 'Purchase', '/en/services/booking-systems', 'english'],
  ['custom quotation and invoice generator for Egyptian freelancers', 'CL-TOOL-QUOTATION', 'informational', 'Awareness', '/en/tools/quotation-generator', 'english'],
  ['compare Shopify monthly fees vs Egyptian ecommerce platforms', 'CL-COMPARE-EN', 'commercial', 'Comparison', 'PLANNED:/en/compare/ecommerce-platforms-egypt', 'english'],
  ['software engineering partner in New Damietta and Cairo', 'CL-LOCAL-DAMIETTA', 'local', 'Purchase', 'PLANNED:/en/local/damietta', 'english'],
]
for (const [kw, cluster, intent, funnel, url, register] of EXTRA_INTENT_QUERIES) {
  add({
    keyword: kw,
    cluster,
    intent,
    funnel,
    url,
    register,
    locale: register === 'english' ? 'en' : 'ar',
    role: 'long_tail',
    value: intent === 'transactional' || intent === 'local' ? 'high' : 'medium',
    priority: 'P1',
  })
}

// ============================================================================
// 16. REAL EGYPTIAN COMMERCIAL / INFORMATIONAL LONG-TAIL EXPANSION (Problem -> Solution -> Retention)
// ============================================================================
const SHOP_PROBLEM_QUERIES = [
  ['محلات الملابس', 'fashion_apparel', 'CL-IND-FASHION', 'PLANNED:/ar/industries/fashion-retail'],
  ['معارض الأثاث والموبليا', 'furniture_damietta', 'CL-IND-FURNITURE', 'PLANNED:/ar/industries/furniture-damietta'],
  ['محلات الموبايلات والإكسسوارات', 'mobile_electronics', 'CL-IND-ELECTRONICS', 'PLANNED:/ar/industries/electronics-retail'],
  ['محلات العطور ومستحضرات التجميل', 'perfumes_cosmetics', 'CL-IND-FASHION', 'PLANNED:/ar/industries/fashion-retail'],
  ['محلات العطارة والسوبر ماركت', 'food_grocery', 'CL-MATJARI-CORE', '/ar/hub/stores'],
  ['شركات السياحة والرحلات', 'tourism_travel', 'CL-BOOKING-AR', '/ar/services/booking-systems'],
  ['شركات الشحن والتوصيل', 'logistics_shipping', 'CL-IND-LOGISTICS', 'PLANNED:/ar/industries/logistics-shipping'],
  ['العيادات والمراكز الطبية', 'clinics_centers', 'CL-IND-CLINICS', 'PLANNED:/ar/industries/clinics-centers'],
  ['شركات المقاولات والهندسة', 'engineering_contracting', 'CL-IND-CONTRACTING', 'PLANNED:/ar/industries/engineering-contracting'],
  ['شركات التوزيع والجملة', 'wholesale_distribution', 'CL-IND-WHOLESALE', 'PLANNED:/ar/industries/wholesale-distribution'],
]

for (const [sectorAr, ind, sectorCluster, url] of SHOP_PROBLEM_QUERIES) {
  add({ keyword: `كيف تزود مبيعات ${sectorAr} أونلاين في مصر`, cluster: 'CL-CONTENT-ECOMM-GUIDES', intent: 'informational', funnel: 'Awareness', industry: ind, url: 'PLANNED:/ar/articles/ecommerce-guides', register: 'msa', role: 'long_tail', value: 'medium', priority: 'P2' })
  add({ keyword: `تنظيم طلبات وحسابات ${sectorAr} إلكترونيًا`, cluster: sectorCluster, intent: 'commercial', funnel: 'Problem Discovery', industry: ind, url, register: 'msa', role: 'long_tail', value: 'high', priority: 'P1' })
  add({ keyword: `أفضل نظام رقمي لإدارة ${sectorAr} في مصر`, cluster: sectorCluster, intent: 'commercial', funnel: 'Comparison', industry: ind, url, register: 'msa', role: 'long_tail', value: 'high', priority: 'P1' })
  add({ keyword: `عرض منتجات وخدمات ${sectorAr} على الإنترنت`, cluster: sectorCluster, intent: 'commercial', funnel: 'Solution Discovery', industry: ind, url, register: 'msa', role: 'long_tail', value: 'medium', priority: 'P1' })
}

// ============================================================================
// CSV Serialization (UTF-8 BOM, RFC 4180, Formula-Safe)
// ============================================================================
const HEADERS = [
  'keyword_id',
  'keyword',
  'normalized_key',
  'locale',
  'register',
  'brand_type',
  'keyword_role',
  'cluster_id',
  'search_intent',
  'funnel_stage',
  'target_industry',
  'target_location',
  'target_url',
  'business_value',
  'priority',
  'search_volume',
  'keyword_difficulty',
  'volume_source',
  'research_date',
  'market',
]

function csvCell(val) {
  let s = String(val ?? '')
  // Neutralize spreadsheet formula prefixes
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  if (/[",\r\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"'
  }
  return s
}

const csvLines = [HEADERS.join(',')]
rows.forEach((row, idx) => {
  const id = `KW-${String(idx + 1).padStart(4, '0')}`
  const vals = [
    id,
    row.keyword,
    row.normalized_key,
    row.locale,
    row.register,
    row.brand_type,
    row.keyword_role,
    row.cluster_id,
    row.search_intent,
    row.funnel_stage,
    row.target_industry,
    row.target_location,
    row.target_url,
    row.business_value,
    row.priority,
    row.search_volume,
    row.keyword_difficulty,
    row.volume_source,
    row.research_date,
    row.market,
  ]
  csvLines.push(vals.map(csvCell).join(','))
})

const csvPath = path.join(ROOT, 'docs', 'SEO_KEYWORD_MAP.csv')
fs.writeFileSync(csvPath, '\uFEFF' + csvLines.join('\r\n') + '\r\n', 'utf8')

// Compute summary statistics
function countBy(field) {
  const map = {}
  for (const r of rows) map[r[field]] = (map[r[field]] || 0) + 1
  return Object.entries(map).sort((a, b) => b[1] - a[1])
}

const stats = {
  total: rows.length,
  clusters: new Set(rows.map((r) => r.cluster_id)).size,
  byLocale: countBy('locale'),
  byRegister: countBy('register'),
  byBrand: countBy('brand_type'),
  byRole: countBy('keyword_role'),
  byIntent: countBy('search_intent'),
  byFunnel: countBy('funnel_stage'),
  byPriority: countBy('priority'),
  byValue: countBy('business_value'),
  byUrlStatus: [
    ['Existing live routes', rows.filter((r) => !r.target_url.startsWith('PLANNED:')).length],
    ['Planned routes (Waves 2–4)', rows.filter((r) => r.target_url.startsWith('PLANNED:')).length],
  ],
}

const schemaDoc = `# DAIDAR SEO-005 — Egypt Keyword Dataset Contract & Summary

- **Task ID:** \`93\` / \`SEO-005\` (Wave 1 — Audit & Baseline)
- **Date:** \`${DATE}\`
- **Status:** \`Completed\` (Curated, normalized, deduplicated Egypt keyword dataset generated and validated; external search volume & keyword difficulty fields honestly marked \`NOT_CONNECTED_REQUIRES_ACCESS\`)
- **Dataset File:** [\`docs/SEO_KEYWORD_MAP.csv\`](./SEO_KEYWORD_MAP.csv) (UTF-8 with BOM for clean Arabic display in Excel & Google Sheets; formula-injection safe)
- **Generator & Validator:** [\`scripts/build-seo-keyword-map.mjs\`](../scripts/build-seo-keyword-map.mjs) · [\`scripts/test-seo-keyword-map.cjs\`](../scripts/test-seo-keyword-map.cjs)

---

## 1. Dataset Coverage Summary (\`${stats.total}\` Unique Relevant Queries)

- **Total Unique Keywords:** **\`${stats.total}\`** (strictly deduplicated after Arabic diacritic/hamza/ta-marbuta/ya normalization)
- **Distinct Semantic Clusters:** **\`${stats.clusters}\`** (zero 1-page-per-keyword doorway generation)
- **Market Scope:** Egypt (\`EG\`) — Nationwide + Damietta/New Damietta, Cairo/Giza, Alexandria, Delta
- **Volume / Difficulty Honesty:** \`search_volume\` and \`keyword_difficulty\` are explicitly \`NOT_CONNECTED_REQUIRES_ACCESS\` (never \`0\`) until Google Search Console / Keyword Planner access is connected in Wave 5 (\`143\`–\`144\`).

### Breakdown by Dimension

| Dimension | Distribution |
| --- | --- |
| **Locale** | ${stats.byLocale.map(([k, v]) => `\`${k}\`: **${v}**`).join(' · ')} |
| **Language Register** | ${stats.byRegister.map(([k, v]) => `\`${k}\`: **${v}**`).join(' · ')} |
| **Brand Type** | ${stats.byBrand.map(([k, v]) => `\`${k}\`: **${v}**`).join(' · ')} |
| **Keyword Role** | ${stats.byRole.map(([k, v]) => `\`${k}\`: **${v}**`).join(' · ')} |
| **Search Intent** | ${stats.byIntent.map(([k, v]) => `\`${k}\`: **${v}**`).join(' · ')} |
| **Funnel Stage** | ${stats.byFunnel.map(([k, v]) => `\`${k}\`: **${v}**`).join(' · ')} |
| **Business Value** | ${stats.byValue.map(([k, v]) => `\`${k}\`: **${v}**`).join(' · ')} |
| **Priority** | ${stats.byPriority.map(([k, v]) => `\`${k}\`: **${v}**`).join(' · ')} |
| **Target URL Status** | ${stats.byUrlStatus.map(([k, v]) => `${k}: **${v}**`).join(' · ')} |

---

## 2. CSV Field Contract (20 Columns)

| Column | Allowed Values / Format | Purpose |
| --- | --- | --- |
| \`keyword_id\` | \`KW-0001\`..\`KW-${String(stats.total).padStart(4, '0')}\` | Stable row identifier for D1 import (\`95\`) & SEO Center (\`150\`) |
| \`keyword\` | Natural Arabic or English query | Real searcher wording (colloquial, MSA, mixed, English) |
| \`normalized_key\` | Lowercase, stripped Arabic diacritics/punctuation, unified \`ا/ي/ه\` | Deterministic deduplication key |
| \`locale\` | \`ar\` · \`en\` | Target page language |
| \`register\` | \`colloquial_eg\` · \`msa\` · \`english\` · \`mixed\` · \`variant\` | Matches Egyptian searcher phrasing without unnatural stuffing |
| \`brand_type\` | \`branded\` · \`non_branded\` | Aligned 100% with \`classifySearchQuery()\` in \`shared/seo-kpi-contract.ts\` |
| \`keyword_role\` | \`primary\` · \`secondary\` · \`long_tail\` · \`semantic\` | Guides H1/title vs H2/body vs FAQ/AEO placement |
| \`cluster_id\` | \`CL-*\` (${stats.clusters} clusters) | Groups queries onto single canonical hubs to prevent cannibalization (\`94\`) |
| \`search_intent\` | \`informational\` · \`commercial\` · \`transactional\` · \`navigational\` · \`local\` | Drives page template & CTA matching (\`141\`) |
| \`funnel_stage\` | \`Awareness\` → \`Problem Discovery\` → \`Solution Discovery\` → \`Comparison\` → \`Purchase\` → \`Retention\` | Full-journey attribution |
| \`target_industry\` | \`general_sme\`, \`retail_shop\`, \`furniture_damietta\`, \`fashion_apparel\`, \`tourism_travel\`, \`logistics_shipping\`, etc. | Feeds Wave 2 industry pages (\`109\`) |
| \`target_location\` | \`Egypt\`, \`Damietta & New Damietta\`, \`Cairo & Giza\`, \`Alexandria\`, \`Delta Egypt\` | Honest geographic targeting without doorway pages |
| \`target_url\` | Existing route (\`/ar/...\`) or \`PLANNED:/ar/...\` | Explicit target mapping verified in Task \`94\` |
| \`business_value\` | \`high\` · \`medium\` · \`low\` | Commercial priority weight |
| \`priority\` | \`P0\` · \`P1\` · \`P2\` | Execution ordering |
| \`search_volume\` | \`NOT_CONNECTED_REQUIRES_ACCESS\` (or integer once verified) | Never \`0\` when unmeasured |
| \`keyword_difficulty\` | \`NOT_CONNECTED_REQUIRES_ACCESS\` (or 0–100 once verified) | Never \`0\` when unmeasured |
| \`volume_source\` | \`unverified_pending_gsc_kwp\` (or \`gsc\` / \`kwp\` later) | Explicit provenance |
| \`research_date\` | \`YYYY-MM-DD\` (\`${DATE}\`) | Audit timestamp |
| \`market\` | \`EG\` | Target country code |

---

## 3. Next Wave 1 Step
- **Task \`94\` (\`SEO-006\` — تجميع النوايا وخريطة الصفحات ومنع تنافس الكلمات):** Lock the 1-to-1 cluster-to-URL ownership map and automated cannibalization guardrails on top of these ${stats.clusters} clusters.
`

fs.writeFileSync(path.join(ROOT, 'docs', 'SEO_KEYWORD_SCHEMA.md'), schemaDoc, 'utf8')
console.log(JSON.stringify(stats, null, 2))
