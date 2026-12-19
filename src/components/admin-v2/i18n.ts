import type { AdminLocale, AdminTab } from './types'

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'brand'

interface StatusMeta {
  ar: string
  en: string
  tone: BadgeTone
}

const STATUS_MAP: Record<string, StatusMeta> = {
  // General & subscriptions
  active: { ar: 'مفعل ونشط', en: 'Active', tone: 'success' },
  valid: { ar: 'ساري المفعول', en: 'Valid', tone: 'success' },
  trial: { ar: 'فترة تجريبية', en: 'Trial', tone: 'info' },
  awaiting_activation: { ar: 'بانتظار التفعيل', en: 'Awaiting activation', tone: 'warning' },
  scheduled: { ar: 'مجدول', en: 'Scheduled', tone: 'info' },
  unsubscribed: { ar: 'غير مشترك', en: 'Unsubscribed', tone: 'neutral' },
  expired: { ar: 'منتهي الصلاحية', en: 'Expired', tone: 'danger' },
  suspended: { ar: 'موقوف', en: 'Suspended', tone: 'danger' },
  inactive: { ar: 'موقوف', en: 'Inactive', tone: 'danger' },
  cancelled: { ar: 'ملغي', en: 'Cancelled', tone: 'neutral' },
  canceled: { ar: 'ملغي', en: 'Cancelled', tone: 'neutral' },
  // Orders & payments
  pending: { ar: 'قيد المراجعة', en: 'Pending review', tone: 'warning' },
  under_review: { ar: 'قيد المراجعة', en: 'Under review', tone: 'warning' },
  awaiting_transfer: { ar: 'بانتظار التحويل', en: 'Awaiting transfer', tone: 'warning' },
  needs_info: { ar: 'بانتظار استكمال البيانات', en: 'Needs info', tone: 'warning' },
  approved: { ar: 'تم الاعتماد', en: 'Approved', tone: 'success' },
  confirmed: { ar: 'مؤكد', en: 'Confirmed', tone: 'success' },
  received: { ar: 'تم استلام الدفع', en: 'Received', tone: 'success' },
  rejected: { ar: 'مرفوض', en: 'Rejected', tone: 'danger' },
  // Domains
  quoted: { ar: 'عرض سعر — بانتظار التحويل', en: 'Quoted — awaiting transfer', tone: 'neutral' },
  purchased: { ar: 'تم الشراء — بانتظار الربط', en: 'Purchased — awaiting link', tone: 'info' },
  linking: { ar: 'جارٍ ربط DNS والشهادة', en: 'Linking DNS & SSL', tone: 'brand' },
  // Modules / releases
  draft: { ar: 'مسودة — غير متاح للبيع', en: 'Draft — not for sale', tone: 'neutral' },
  published: { ar: 'منشور', en: 'Published', tone: 'success' },
  unpublished: { ar: 'مسودة', en: 'Draft', tone: 'neutral' },
  // Payment modes / kinds
  demo: { ar: 'تجريبي', en: 'Demo', tone: 'neutral' },
  instapay: { ar: 'إنستاباي', en: 'InstaPay', tone: 'brand' },
  vodafone: { ar: 'فودافون كاش', en: 'Vodafone Cash', tone: 'danger' },
  manual: { ar: 'دفع يدوي', en: 'Manual payment', tone: 'info' },
  consultation: { ar: 'طلب استشارة', en: 'Consultation', tone: 'brand' },
  'system-management': { ar: 'إدارة سيستم', en: 'System Management', tone: 'info' },
  // Links
  linked: { ar: 'مرتبط', en: 'Linked', tone: 'success' },
  unlinked: { ar: 'بانتظار الربط', en: 'Unlinked', tone: 'warning' },
}

export function getStatusMeta(status: string | null | undefined, locale: AdminLocale): { label: string; tone: BadgeTone } {
  const key = String(status || '').trim().toLowerCase()
  const found = STATUS_MAP[key]
  if (found) return { label: locale === 'ar' ? found.ar : found.en, tone: found.tone }
  if (!key) return { label: locale === 'ar' ? 'غير محدد' : 'Unspecified', tone: 'neutral' }
  return { label: locale === 'ar' ? 'حالة مخصصة' : key.replace(/[_-]/g, ' '), tone: 'neutral' }
}

const AUDIT_LABELS: Record<string, { ar: string; en: string; category: string }> = {
  'customer-deactivated': { ar: 'إيقاف حساب عميل مع الاحتفاظ بسجلاته', en: 'Customer deactivated (records retained)', category: 'customers' },
  'service-ownership-linked': { ar: 'ربط ملكية خدمة بحساب عميل', en: 'Service ownership linked to customer', category: 'services' },
  'store-admin-POST': { ar: 'عملية إدارية على المتاجر (إنشاء/تعديل/مراجعة)', en: 'Store admin POST action', category: 'stores' },
  'store-admin-PUT': { ar: 'تحديث إعدادات أو حالة متجر/دومين', en: 'Store or domain settings updated', category: 'stores' },
  'hub-admin-POST': { ar: 'عملية إدارية في منظومة دعيدر هب', en: 'Hub administration action', category: 'systems' },
  'hub-admin-PUT': { ar: 'تحديث بيانات منظومة دعيدر هب', en: 'Hub configuration updated', category: 'systems' },
  'entitlement-renew': { ar: 'تمديد صلاحية اشتراك', en: 'Subscription renewed', category: 'subscriptions' },
  'entitlement-suspend': { ar: 'إيقاف صلاحية اشتراك', en: 'Subscription suspended', category: 'subscriptions' },
  approve_order: { ar: 'اعتماد طلب نظام وإصدار الاشتراك', en: 'System order approved', category: 'requests' },
  reject: { ar: 'رفض طلب عميل', en: 'Customer request rejected', category: 'requests' },
  'request-info': { ar: 'طلب استكمال بيانات من العميل', en: 'Requested info from customer', category: 'requests' },
  update_catalog: { ar: 'تحديث كتالوج الأنظمة والأسعار والإضافات', en: 'Catalog & pricing updated', category: 'pricing' },
  upload_release: { ar: 'رفع إصدار جديد إلى التخزين الخاص', en: 'New private release uploaded', category: 'releases' },
  publish_release: { ar: 'نشر إصدار للتسليم للعملاء', en: 'Release published', category: 'releases' },
  unpublish_release: { ar: 'إلغاء نشر إصدار', en: 'Release unpublished', category: 'releases' },
  approve_device_transfer: { ar: 'الموافقة على نقل ترخيص لجهاز جديد', en: 'Device transfer approved', category: 'licenses' },
  reject_device_transfer: { ar: 'رفض طلب نقل ترخيص جهاز', en: 'Device transfer rejected', category: 'licenses' },
  manual_subscription: { ar: 'تسجيل دفعة واشتراك يدوي للعميل', en: 'Manual subscription recorded', category: 'subscriptions' },
  service_request_approve: { ar: 'اعتماد طلب خدمة/استشارة', en: 'Service request approved', category: 'requests' },
  service_request_reject: { ar: 'رفض طلب خدمة/استشارة', en: 'Service request rejected', category: 'requests' },
  'service_request_request-info': { ar: 'طلب معلومات إضافية لطلب خدمة', en: 'Service request info asked', category: 'requests' },
}

export function translateAuditAction(action: string, locale: AdminLocale): { label: string; category: string } {
  const exact = AUDIT_LABELS[action]
  if (exact) return { label: locale === 'ar' ? exact.ar : exact.en, category: exact.category }
  if (action.startsWith('store-admin')) return { label: locale === 'ar' ? 'عملية إدارية على المتاجر' : 'Store admin operation', category: 'stores' }
  if (action.startsWith('hub-admin')) return { label: locale === 'ar' ? 'عملية إدارية في دعيدر هب' : 'Hub admin operation', category: 'systems' }
  if (action.includes('login') || action.includes('auth')) return { label: locale === 'ar' ? 'عملية مصادقة وجلسات' : 'Authentication event', category: 'settings' }
  if (action.includes('link')) return { label: locale === 'ar' ? 'عملية ربط حسابات' : 'Account link event', category: 'customers' }
  return { label: locale === 'ar' ? `عملية نظام (${action})` : action, category: 'other' }
}

export const TAB_TITLES: Record<AdminTab, { ar: string; en: string; descAr: string; descEn: string }> = {
  analytics: {
    ar: 'إحصائيات متجري',
    en: 'Matjari Analytics',
    descAr: 'إجمالي المنتجات والطلبات وتوزيع الطلبات شهريًا.',
    descEn: 'Product and order totals, with a monthly order breakdown.',
  },
  overview: {
    ar: 'لوحة القيادة التنفيذية',
    en: 'Executive Overview',
    descAr: 'ملخص فوري لحالة المنظومة، المهام العاجلة، وأحدث الأنشطة الفعلية.',
    descEn: 'Real-time overview of Daidar Hub health, urgent tasks, and recent audit activity.',
  },
  customers: {
    ar: 'إدارة العملاء والحسابات',
    en: 'Customers & Accounts',
    descAr: 'الحسابات الموحدة والقديمة، حالة الربط الصريح، والخدمات المملوكة لكل عميل.',
    descEn: 'Unified and legacy accounts, explicit linking status, and customer services.',
  },
  stores: {
    ar: 'إدارة المتاجر الإلكترونية',
    en: 'Online Stores',
    descAr: 'جميع متاجر منصة متجري، حالة التفعيل، الاشتراكات، وإنشاء متاجر جديدة.',
    descEn: 'All Matjari stores, activation status, subscriptions, and merchant creation.',
  },
  domains: {
    ar: 'إدارة الدومينات',
    en: 'Domains Management',
    descAr: 'طلبات شراء وربط الدومينات الخاصة، فحص التوافر، وإعدادات تسعير الصرف.',
    descEn: 'Custom domain purchase/linking requests, availability checks, and FX pricing.',
  },
  systems: {
    ar: 'الأنظمة البرمجية والإضافات',
    en: 'Software Systems & Add-ons',
    descAr: 'كتالوج المنتجات البرمجية (Daidar Flow)، التوافر، وإدارة الإضافات والاعتماديات.',
    descEn: 'Software catalog (Daidar Flow), availability, and add-ons dependency rules.',
  },
  releases: {
    ar: 'إدارة الإصدارات',
    en: 'Release Management',
    descAr: 'رفع ونشر حزم التثبيت الخاصة على R2 مع شريط التقدم والتحكم الدقيق في النشر.',
    descEn: 'Private R2 release uploads with progress tracking and explicit publish controls.',
  },
  licenses: {
    ar: 'التراخيص والأجهزة',
    en: 'Licenses & Devices',
    descAr: 'متابعة تراخيص الأنظمة المفعّلة ومراجعة طلبات نقل الترخيص بين الأجهزة.',
    descEn: 'Active software licenses and device transfer approval queue.',
  },
  services: {
    ar: 'الخدمات الأخرى — إدارة السيستم',
    en: 'Other Services — System Management',
    descAr: 'إدارة اشتراكات ساعات العمل اليومية (توقيت القاهرة) وربطها الصريح بحسابات العملاء.',
    descEn: 'Daily Cairo-time system management subscriptions and explicit ownership linking.',
  },
  subscriptions: {
    ar: 'مركز الاشتراكات الموحد',
    en: 'Unified Subscriptions',
    descAr: 'كل اشتراكات المتاجر والأنظمة والخدمات، مع معالج تسجيل الاشتراك اليدوي.',
    descEn: 'All store, system, and service subscriptions plus the manual subscription wizard.',
  },
  payments: {
    ar: 'مركز مراجعة المدفوعات',
    en: 'Payment Review Center',
    descAr: 'مراجعة إيصالات المتاجر، تجديدات الموظفين، إيصالات الدومينات، وطلبات الأنظمة في مكان واحد.',
    descEn: 'Unified receipt verification across stores, employee renewals, domains, and systems.',
  },
  requests: {
    ar: 'مركز الطلبات والاستشارات',
    en: 'Requests & Consultations',
    descAr: 'طلبات الأنظمة، الاستشارات، وطلبات إدارة السيستم مع قواعد الحماية من الطلبات التجريبية.',
    descEn: 'System orders, consultations, and service requests with demo & release safety guards.',
  },
  pricing: {
    ar: 'إدارة التسعير المركزي',
    en: 'Central Pricing',
    descAr: 'عرض وتحديث أسعار الأنظمة والإضافات والخدمات ومراجعة أثر التعديلات قبل الحفظ.',
    descEn: 'Centralized pricing matrix for stores, systems, add-ons, and services.',
  },
  partners: {
    ar: 'شركاء دعيدر والمستويات والأكاديمية',
    en: 'Daidar Partners, Levels & Academy',
    descAr: 'إدارة مستويات المسوّقين الخمسة (20%–30%)، إصدارات القواعد، تقارير العمولات، الأكاديمية، ومراجعة إحالات 5 أصدقاء.',
    descEn: 'Manage the 5 partner levels (20%–30%), rule versions, commission reports, Academy CMS, and 5-friends referrals.',
  },
  settings: {
    ar: 'إعدادات النظام',
    en: 'System Settings',
    descAr: 'البيع التجاري، معلومات الدفع، حالة التكامل والمصادقة، وضوابط الأمان.',
    descEn: 'Commercial toggle, payment info, auth/integration status, and security controls.',
  },
  'audit-logs': {
    ar: 'سجل النشاط والتدقيق',
    en: 'Audit Logs',
    descAr: 'سجل موثق لكل العمليات الإدارية والأنظمة مع تصفية متقدمة وتفاصيل منظمة.',
    descEn: 'Tamper-evident administrative audit trail with filters and structured detail drawer.',
  },
}

export function formatMoneyEGP(amountEgp: number | null | undefined, locale: AdminLocale): string {
  if (amountEgp === null || amountEgp === undefined || Number.isNaN(Number(amountEgp))) {
    return locale === 'ar' ? 'غير محدد' : 'Not set'
  }
  const formatted = Number(amountEgp).toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
  return locale === 'ar' ? `${formatted} ج.م` : `EGP ${formatted}`
}

export function formatPiastersEGP(piasters: number | null | undefined, locale: AdminLocale): string {
  if (piasters === null || piasters === undefined || Number.isNaN(Number(piasters))) {
    return locale === 'ar' ? 'غير مسعّر' : 'Unpriced'
  }
  return formatMoneyEGP(Number(piasters) / 100, locale)
}

export function formatDate(value: number | string | null | undefined, locale: AdminLocale, withTime = false): string {
  if (!value) return '—'
  const date = typeof value === 'number' ? new Date(value) : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString(
    locale === 'ar' ? 'ar-EG' : 'en-GB',
    withTime
      ? { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { year: 'numeric', month: 'short', day: 'numeric' }
  )
}

export function shortId(id: string | null | undefined, max = 14): string {
  if (!id) return '—'
  const clean = String(id)
  if (clean.length <= max) return clean
  return `${clean.slice(0, 8)}…${clean.slice(-4)}`
}

export function daysUntil(value: number | string | null | undefined): number | null {
  if (!value) return null
  const date = typeof value === 'number' ? new Date(value) : new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return Math.ceil((date.getTime() - Date.now()) / 86400000)
}

export function formatCairoHour(hour: number, locale: AdminLocale): string {
  if (hour === 24) return locale === 'ar' ? '١٢ منتصف الليل' : '12:00 AM'
  if (hour === 12) return locale === 'ar' ? '١٢ ظهرًا' : '12:00 PM'
  if (hour > 12) return locale === 'ar' ? `${(hour - 12).toLocaleString('ar-EG')} مساءً` : `${hour - 12}:00 PM`
  return locale === 'ar' ? `${hour.toLocaleString('ar-EG')} صباحًا` : `${hour}:00 AM`
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let idx = 0
  let v = bytes
  while (v >= 1024 && idx < units.length - 1) {
    v /= 1024
    idx++
  }
  return `${v.toFixed(v >= 10 || idx === 0 ? 0 : 1)} ${units[idx]}`
}
