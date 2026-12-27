'use client';

import type React from 'react';
import {
  BarChart3,
  Bot,
  CalendarCheck,
  CreditCard,
  GraduationCap,
  Inbox,
  Megaphone,
  MessageSquare,
  Monitor,
  Share2,
  Sparkles,
  Store,
  Tag,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';
import type { HubServiceKey, ServiceReadiness } from '../../../shared/hub-service-registry';
import type { BadgeTone } from '../../../shared/DaidarPrimitives';

export type CatalogCategoryId =
  | 'all'
  | 'ecommerce'
  | 'business'
  | 'marketing'
  | 'customers'
  | 'payments_shipping'
  | 'tools_analytics'
  | 'learning_community';

export type CompactGroupId = 'all' | 'commerce' | 'operations' | 'growth' | 'tools';

export interface HubServiceUiMeta {
  icon: React.ComponentType<{ className?: string }>;
  category: Exclude<CatalogCategoryId, 'all'>;
  compactGroup: Exclude<CompactGroupId, 'all'>;
  displayStatus: 'available' | 'beta' | 'integration_pending' | 'coming_soon';
  highlightsAr: string[];
  highlightsEn: string[];
}

export const HUB_SERVICE_UI_META: Record<HubServiceKey, HubServiceUiMeta> = {
  d_store: {
    icon: Store,
    category: 'ecommerce',
    compactGroup: 'commerce',
    displayStatus: 'available',
    highlightsAr: ['5 ثيمات احترافية متجاوبة', 'تجربة مجانية 14 يومًا بدون عمولة', 'طلبات واتساب، تقييمات، وكوبونات'],
    highlightsEn: ['5 responsive storefront themes', '14-day free trial, 0% commission', 'WhatsApp orders, reviews & coupons'],
  },
  d_flow: {
    icon: Monitor,
    category: 'business',
    compactGroup: 'commerce',
    displayStatus: 'available',
    highlightsAr: ['نقطة بيع POS وفواتير سريعة', 'إدارة المخزون والمشتريات', 'يعمل باستقرار على أجهزة Windows'],
    highlightsEn: ['Fast POS & thermal invoicing', 'Inventory & purchase tracking', 'Reliable Windows desktop performance'],
  },
  d_tools: {
    icon: Wrench,
    category: 'tools_analytics',
    compactGroup: 'tools',
    displayStatus: 'available',
    highlightsAr: ['20 أداة مجانية 100% بدون تسجيل', 'حاسبات أرباح وتسعير ونقطة تعادل', 'مولد فواتير وQR ونماذج Excel'],
    highlightsEn: ['20 free tools without sign-up', 'Margin, pricing & break-even calculators', 'Invoice, QR & Excel templates'],
  },
  d_partners: {
    icon: Sparkles,
    category: 'learning_community',
    compactGroup: 'tools',
    displayStatus: 'available',
    highlightsAr: ['5 مستويات عمولة من 20% إلى 30%', 'روابط إحالة وتتبع شفاف', 'إنشاء متاجر للعملاء مباشرة'],
    highlightsEn: ['5 commission tiers (20%–30%)', 'Transparent referral tracking', 'Direct client store onboarding'],
  },
  d_academy: {
    icon: GraduationCap,
    category: 'learning_community',
    compactGroup: 'tools',
    displayStatus: 'available',
    highlightsAr: ['مسارات عملية للتجارة الإلكترونية', 'دروس قصيرة منظمة للشركاء والتجار', 'تتبع التقدم والشهادات الداخلية'],
    highlightsEn: ['Practical e-commerce learning tracks', 'Structured lessons for merchants & partners', 'Progress tracking inside Hub'],
  },
  d_marketing: {
    icon: Tag,
    category: 'marketing',
    compactGroup: 'growth',
    displayStatus: 'available',
    highlightsAr: ['كوبونات خصم وعروض محددة بمدة', 'استرجاع السلات المتروكة', 'شارات المنتجات والعروض المميزة'],
    highlightsEn: ['Time-bound coupons & promotions', 'Abandoned cart recovery flows', 'Product badges & featured offers'],
  },
  d_analytics: {
    icon: BarChart3,
    category: 'tools_analytics',
    compactGroup: 'growth',
    displayStatus: 'available',
    highlightsAr: ['تحليلات الزيارات ومصادر UTM', 'مسار التحويل والطلبات الحقيقية', 'تقارير المبيعات وتصدير CSV'],
    highlightsEn: ['Traffic & UTM attribution tracking', 'First-party conversion funnel', 'Sales reports & CSV order export'],
  },
  d_crm: {
    icon: Users,
    category: 'customers',
    compactGroup: 'operations',
    displayStatus: 'beta',
    highlightsAr: ['ملفات العملاء ومراحل البيع', 'سجل المتابعات والملاحظات لكل متجر', 'معزول بالكامل لكل نشاط تجاري'],
    highlightsEn: ['Customer profiles & deal pipeline', 'Follow-up tasks & notes per store', 'Strictly isolated per merchant'],
  },
  d_booking: {
    icon: CalendarCheck,
    category: 'business',
    compactGroup: 'operations',
    displayStatus: 'beta',
    highlightsAr: ['إدارة الخدمات وجداول التوافر', 'صفحة حجز عامة للعملاء', 'إعادة الجدولة وإدارة المواعيد'],
    highlightsEn: ['Services & staff availability slots', 'Public booking page for clients', 'Rescheduling & appointment lifecycle'],
  },
  d_social: {
    icon: Share2,
    category: 'marketing',
    compactGroup: 'growth',
    displayStatus: 'integration_pending',
    highlightsAr: ['تقويم محتوى ومسودات منشورات', 'نشر متزامن عبر APIs الرسمية', 'ينتظر اعتماد تطبيقات المنصات'],
    highlightsEn: ['Content calendar & post drafts', 'Official multi-platform publishing', 'Pending platform app review'],
  },
  d_ads: {
    icon: Megaphone,
    category: 'marketing',
    compactGroup: 'growth',
    displayStatus: 'integration_pending',
    highlightsAr: ['معالج إعداد حملات مبسط للتاجر', 'سقف ميزانية وتأكيد صريح قبل الصرف', 'ينتظر ربط APIs الإعلانات الرسمية'],
    highlightsEn: ['Simplified merchant campaign wizard', 'Strict budget caps & confirmation', 'Pending official Ads API access'],
  },
  d_inbox: {
    icon: Inbox,
    category: 'customers',
    compactGroup: 'operations',
    displayStatus: 'integration_pending',
    highlightsAr: ['تجميع محادثات القنوات في شاشة واحدة', 'توزيع المحادثات والردود السريعة', 'ينتظر ربط WhatsApp/Meta الرسمي'],
    highlightsEn: ['Unified multi-channel conversations', 'Assignment & saved replies', 'Pending official messaging APIs'],
  },
  d_ship: {
    icon: Truck,
    category: 'payments_shipping',
    compactGroup: 'commerce',
    displayStatus: 'integration_pending',
    highlightsAr: ['ربط شركات الشحن وإصدار البوالص', 'مناطق الشحن وتتبع التسليم وCOD', 'ينتظر ربط مزودي الشحن'],
    highlightsEn: ['Carrier integration & shipping labels', 'Zones, rates & COD delivery tracking', 'Pending carrier provider keys'],
  },
  d_pay: {
    icon: CreditCard,
    category: 'payments_shipping',
    compactGroup: 'commerce',
    displayStatus: 'integration_pending',
    highlightsAr: ['تحصيل مدفوعات التاجر الإلكترونية', 'روابط دفع وسجل تسويات منفصل', 'معزول عن اشتراكات منصة دعيدر'],
    highlightsEn: ['Merchant online payment gateways', 'Payment links & reconciliation log', 'Separated from Daidar billing'],
  },
  d_ai: {
    icon: Bot,
    category: 'tools_analytics',
    compactGroup: 'growth',
    displayStatus: 'coming_soon',
    highlightsAr: ['كتابة أوصاف المنتجات والمحتوى', 'ملخصات أداء بمراجعة بشرية', 'يعمل بحدود استهلاك واضحة لكل باقة'],
    highlightsEn: ['Product copy & marketing drafts', 'Human-reviewed performance insights', 'Controlled per-plan usage quotas'],
  },
  d_community: {
    icon: MessageSquare,
    category: 'learning_community',
    compactGroup: 'tools',
    displayStatus: 'beta',
    highlightsAr: ['أسئلة ونقاشات مع اعتماد الإجابة الصحيحة', 'تصويت واحد لكل عضو على اقتراحات المزايا', 'حماية تلقائية ضد تسرب بيانات العملاء والسبام'],
    highlightsEn: ['Q&A threads with accepted solutions', '1-vote-per-member feature request voting', 'Built-in PII leak guard, anti-spam & moderation'],
  },
};

export const CATALOG_CATEGORIES: Array<{ id: CatalogCategoryId; ar: string; en: string }> = [
  { id: 'all', ar: 'الكل', en: 'All' },
  { id: 'ecommerce', ar: 'التجارة الإلكترونية', en: 'E-Commerce' },
  { id: 'business', ar: 'إدارة الأعمال', en: 'Business Management' },
  { id: 'marketing', ar: 'التسويق والنمو', en: 'Marketing & Growth' },
  { id: 'customers', ar: 'التواصل والعملاء', en: 'Customers & Messaging' },
  { id: 'payments_shipping', ar: 'المدفوعات والشحن', en: 'Payments & Shipping' },
  { id: 'tools_analytics', ar: 'الأدوات والتحليلات', en: 'Tools & Analytics' },
  { id: 'learning_community', ar: 'التعليم والمجتمع', en: 'Learning & Community' },
];

export const COMPACT_GROUPS: Array<{ id: CompactGroupId; ar: string; en: string }> = [
  { id: 'all', ar: 'الكل', en: 'All' },
  { id: 'commerce', ar: 'التجارة', en: 'Commerce' },
  { id: 'operations', ar: 'العملاء والتشغيل', en: 'Customers & Ops' },
  { id: 'growth', ar: 'النمو والتسويق', en: 'Growth & Marketing' },
  { id: 'tools', ar: 'الأدوات والمعرفة', en: 'Tools & Knowledge' },
];

export function getDisplayStatusMeta(
  displayStatus: HubServiceUiMeta['displayStatus'],
  ar: boolean,
  isSubscribed = false
): { label: string; tone: BadgeTone; withDot: boolean } {
  if (isSubscribed) {
    return { label: ar ? 'مفعّل' : 'Active', tone: 'success', withDot: true };
  }
  switch (displayStatus) {
    case 'available':
      return { label: ar ? 'متاح الآن' : 'Available', tone: 'success', withDot: true };
    case 'beta':
      return { label: ar ? 'تجريبي' : 'Beta', tone: 'info', withDot: true };
    case 'integration_pending':
      return { label: ar ? 'بانتظار التكامل' : 'Integration Pending', tone: 'warning', withDot: false };
    default:
      return { label: ar ? 'قريبًا' : 'Coming Soon', tone: 'neutral', withDot: false };
  }
}

export function isServiceOperational(readiness: ServiceReadiness, displayStatus: HubServiceUiMeta['displayStatus']) {
  return readiness === 'live' || displayStatus === 'available' || displayStatus === 'beta';
}

export function serviceBadge(svc:import('../../../shared/hub-service-registry').HubServiceDefinition,ar:boolean,active:boolean){
  if(!active && svc.requiresPaidOrTrialEntitlement && (svc.readiness==='live'||svc.readiness==='beta'))
    return {label:ar?'غير مفعّلة':'Inactive',tone:'neutral' as const,withDot:true}
  return getDisplayStatusMeta(svc.availabilityStatus,ar,active)
}
