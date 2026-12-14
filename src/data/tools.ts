import type { Locale } from '@/types'

export interface FreeToolItem {
  slug: string
  categoryAr: string
  categoryEn: string
  titleAr: string
  titleEn: string
  shortDescAr: string
  shortDescEn: string
  seoTitleAr: string
  seoTitleEn: string
  seoDescAr: string
  seoDescEn: string
  badgeAr: string
  badgeEn: string
  iconName: 'percent' | 'message' | 'store'
}

export const FREE_TOOLS: FreeToolItem[] = [
  {
    slug: 'profit-margin-calculator',
    categoryAr: 'حاسبات التجارة والأرباح',
    categoryEn: 'Business & Profit Calculators',
    titleAr: 'حاسبة هامش الربح ونسبة الإضافة',
    titleEn: 'Profit Margin & Markup Calculator',
    shortDescAr:
      'احسب صافي الربح وهامش الربح (Margin) ونسبة الإضافة (Markup) وسعر البيع المقترح بالجنيه المصري فورًا.',
    shortDescEn:
      'Instantly calculate net profit, profit margin, markup percentage, and suggested selling price in EGP.',
    seoTitleAr: 'حاسبة هامش الربح ونسبة الإضافة مجانًا (بالجنيه المصري)',
    seoTitleEn: 'Free Profit Margin & Markup Calculator (EGP)',
    seoDescAr:
      'أداة مجانية للتجار وأصحاب المتاجر في مصر لحساب هامش الربح ونسبة الإضافة وصافي الربح لكل منتج بدقة.',
    seoDescEn:
      'Free calculator for store owners in Egypt to compute profit margin, markup, and net profit per item accurately.',
    badgeAr: 'الأكثر استخدامًا',
    badgeEn: 'Most Popular',
    iconName: 'percent',
  },
  {
    slug: 'whatsapp-link-generator',
    categoryAr: 'أدوات التسويق والتواصل',
    categoryEn: 'Marketing & Contact Tools',
    titleAr: 'مولد روابط واتساب المباشرة',
    titleEn: 'WhatsApp Direct Link Generator',
    shortDescAr:
      'أنشئ رابط واتساب مباشر (wa.me) مع رسالة ترحيب جاهزة للعملاء لإضافته في البايو والإعلانات والمتجر.',
    shortDescEn:
      'Create a direct wa.me WhatsApp link with a prefilled customer message for your bio, ads, and online store.',
    seoTitleAr: 'مولد رابط واتساب مباشر مجانًا مع رسالة جاهزة (wa.me)',
    seoTitleEn: 'Free WhatsApp Link Generator with Prefilled Message',
    seoDescAr:
      'أنشئ رابط واتساب مباشر لرقمك المصري أو الدولي مع رسالة ترحيب تلقائية جاهزة للنسخ والمشاركة في ثوانٍ.',
    seoDescEn:
      'Generate a clean wa.me WhatsApp link for Egyptian or international numbers with an automatic prefilled message.',
    badgeAr: 'مجانية 100%',
    badgeEn: '100% Free',
    iconName: 'message',
  },
  {
    slug: 'online-store-cost-calculator',
    categoryAr: 'حاسبات المشاريع الرقمية',
    categoryEn: 'Digital Project Estimators',
    titleAr: 'حاسبة تكلفة إنشاء متجر إلكتروني في مصر',
    titleEn: 'Online Store Cost Estimator (Egypt)',
    shortDescAr:
      'قارن بوضوح بين تكلفة المتجر الجاهز على منصة متجري (من 200 ج.م/شهر) وتكلفة المتجر المخصص حسب احتياج نشاطك.',
    shortDescEn:
      'Compare ready-made Matjari store plans (from 200 EGP/mo) vs. custom store development based on your needs.',
    seoTitleAr: 'حاسبة تكلفة إنشاء متجر إلكتروني في مصر 2026',
    seoTitleEn: 'Online Store Cost Calculator in Egypt 2026',
    seoDescAr:
      'احسب تكلفة إنشاء متجر إلكتروني في مصر وقارن بين الباقات الجاهزة (متجري) والتطوير المخصص بشفافية كاملة.',
    seoDescEn:
      'Estimate the cost of launching an online store in Egypt and compare ready-made plans vs. custom builds.',
    badgeAr: 'محدّثة 2026',
    badgeEn: 'Updated 2026',
    iconName: 'store',
  },
]

export function getFreeToolBySlug(slug: string): FreeToolItem | undefined {
  return FREE_TOOLS.find((t) => t.slug === slug)
}

export function getToolTitle(tool: FreeToolItem, locale: Locale): string {
  return locale === 'ar' ? tool.titleAr : tool.titleEn
}
