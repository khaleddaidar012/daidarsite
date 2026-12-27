'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
const WorkspaceCrm=dynamic(()=>import('../../../matjari/src/components/MerchantCrmView').then(m=>m.MerchantCrmView),{ssr:false});
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Info,
  Layers,
  Lock,
  Plug,
  ShieldCheck,
  Store,
  Wrench,
} from 'lucide-react';
import {
  canAccessHubService,
  type HubServiceDefinition,
  type UserEntitlementRecord,
} from '../../../shared/hub-service-registry';
import {
  PageSectionHeader,
  StatusBadge,
  WorkspaceSkeleton,
} from '../../../shared/DaidarPrimitives';
import type { HubAuthStatus, HubAccountData } from '@/components/providers/HubAuthProvider';
import { HUB_SERVICE_UI_META, getDisplayStatusMeta } from './HubServiceIcons';

interface HubServiceModulePageProps {
  locale: 'ar' | 'en';
  service: HubServiceDefinition;
  authStatus: HubAuthStatus;
  account: HubAccountData | null;
  storeAccessHref: string;
  servicesHref: string;
  subscriptionsHref: string;
  otherServicesHref: string;
  loginHrefForService: string;
  createStoreHref: string;
}

const PRODUCT_CLASS_LABELS: Record<HubServiceDefinition['productClass'], { ar: string; en: string }> = {
  standalone: { ar: 'منتج مستقل (لا يتطلب متجرًا)', en: 'Standalone Product (No store required)' },
  store_dependent: { ar: 'مرتبط بمتجرك في متجري', en: 'Store-Dependent Module' },
  business_dependent: { ar: 'مخصص للأنشطة والمحلات', en: 'Business-Dependent System' },
  hybrid: { ar: 'مرن (مستقل أو مرتبط بمتجر)', en: 'Hybrid (Standalone or Store-Linked)' },
};

export function HubServiceModulePage({
  locale,
  service,
  authStatus,
  account,
  storeAccessHref,
  servicesHref,
  subscriptionsHref,
  otherServicesHref,
  loginHrefForService,
  createStoreHref,
}: HubServiceModulePageProps) {
  const ar = locale === 'ar';
  const text = (a: string, e: string) => (ar ? a : e);
  const Arrow = ar ? ArrowLeft : ArrowRight;

  const ui = HUB_SERVICE_UI_META[service.key];
  const Icon = ui.icon;

  const userStores = (account?.services || []).filter(
    (s) => s.system === 'store' && ['active', 'trial'].includes(s.status)
  );
  const [personalCrm,setPersonalCrm]=useState(false);
  const [selectedStoreId, setSelectedStoreId] = useState<string>(userStores[0]?.id || '');

  const entitlements: UserEntitlementRecord[] = (account?.services || []).filter(s=>s.system==='flow'||s.system==='store').map((s) => ({
    system: s.system,
    resource_id: s.id,
    status: s.status,
    plan: s.plan,
    starts_at: s.start,
    expires_at: s.end,
  }));

  entitlements.push(...(account?.entitlements||[]));
  const isAuthenticated = authStatus === 'authenticated' && Boolean(account);
  const decision = canAccessHubService(service.key, {
    authenticated: isAuthenticated,
    platformAdmin: Boolean(account?.user.platform_admin),
    hasStore: userStores.length > 0,
    storeCount: userStores.length,
    entitlements,
  });

  const badge = getDisplayStatusMeta(service.availabilityStatus, ar, decision.is_subscribed);
  const isIncomplete =
    decision.reason_code==='not_ready' || service.availabilityStatus === 'coming_soon' || service.availabilityStatus === 'integration_pending';
  const isPublicFree =
    !service.requiresAuth && !service.requiresStore && !service.requiresPaidOrTrialEntitlement;

  const activeStoreId = selectedStoreId || userStores[0]?.id || undefined;
  const resolvedAppHref =
    service.key === 'd_tools'
      ? `/${locale}/tools`
      : service.key === 'd_academy'
      ? `/${locale}/hub/partners?tab=academy`
      : userStores.length===1 && ['d_crm','d_booking','d_analytics','d_marketing'].includes(service.key)
        ? storeAccessHref+'&tab='+({d_crm:'crm',d_booking:'booking',d_analytics:'reports',d_marketing:'promotions'} as Record<string,string>)[service.key]
        : service.appRoute(locale, { storeId: activeStoreId });

  if(service.key==='d_crm' && isAuthenticated && decision.allowed && decision.is_subscribed && (!userStores.length || personalCrm)){
    return <section data-access-state="workspace-crm" className="space-y-4">
      <h1 className="text-xl font-bold">{text('إدارة العملاء','Customer management')}</h1>
      {userStores.length>0&&<button className="text-sm font-bold underline" onClick={()=>setPersonalCrm(false)}>{text('العودة إلى عملاء المتجر','Back to store CRM')}</button>}
      <WorkspaceCrm key={account?.user.id} standalone storeId="workspace" currency="EGP" isArabic={ar}/>
    </section>
  }
  const classLabel = PRODUCT_CLASS_LABELS[service.productClass];

  return (
    <div className="space-y-6" data-service-route={service.slug} data-service-key={service.key}>
      {/* ── SERVICE HERO HEADER (Preserves Unified Design System) ── */}
      <section className="rounded-[24px] border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#081525] text-[#4DD8E8] shrink-0">
              <Icon className="w-7 h-7" />
            </span>
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-[#081525] dark:text-white tracking-tight">
                  {ar ? service.labelAr : service.labelEn}
                </h1>
                <StatusBadge label={badge.label} tone={badge.tone} withDot={badge.withDot} />
              </div>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                {ar ? service.purposeAr : service.purposeEn}
              </p>
            </div>
          </div>

          <Link
            href={servicesHref}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] hover:border-[#08BCD4] px-4 text-xs sm:text-sm font-semibold text-[#081525] dark:text-slate-100 shrink-0"
          >
            <span>{text('الرجوع إلى كل الخدمات', 'Back to All Services')}</span>
          </Link>
        </div>

        {/* Metadata Badges Strip */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-[#1E3A5F] text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F8FA] dark:bg-[#081525] border border-slate-200/80 dark:border-[#1E3A5F] px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200">
            <Layers className="w-3.5 h-3.5 text-[#08BCD4]" />
            <span>{ar ? classLabel.ar : classLabel.en}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F8FA] dark:bg-[#081525] border border-slate-200/80 dark:border-[#1E3A5F] px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>
              {service.requiresAuth
                ? text('يتطلب حساب D_hub', 'Requires D_hub Account')
                : text('متاح مباشرة بدون تسجيل دخول', 'Open directly without sign-in')}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F8FA] dark:bg-[#081525] border border-slate-200/80 dark:border-[#1E3A5F] px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200">
            <Store className="w-3.5 h-3.5 text-sky-500" />
            <span>
              {service.requiresStore
                ? text('يتطلب امتلاك متجر في متجري', 'Requires an active Matjari Store')
                : text('لا يشترط امتلاك متجر', 'No store required')}
            </span>
          </span>
        </div>
      </section>

      {/* ── SMART SERVICE ACCESS FLOW (All 5 Cases from Section 5) ── */}
      {isIncomplete ? (
        /* CASE 5: Incomplete / Pending Integration — Honest Professional Details Page (ZERO Fake UI) */
        <section
          data-access-state="incomplete"
          className="rounded-2xl border border-amber-200/90 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/25 p-6 space-y-4"
        >
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 shrink-0">
              {service.availabilityStatus === 'integration_pending' ? (
                <Plug className="w-5 h-5" />
              ) : (
                <Clock className="w-5 h-5" />
              )}
            </span>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-[#081525] dark:text-white">
                {service.availabilityStatus === 'integration_pending'
                  ? text('لم يتم ربط مزود الخدمة الخارجي بعد', 'External service provider is not connected yet')
                  : text('هذه الخدمة قيد التجهيز ضمن خطة المنظومة', 'This module is currently scheduled for development')}
              </h2>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {service.availabilityStatus === 'integration_pending'
                  ? text(
                      'لا نعرض واجهة وهمية قبل اكتمال الربط الرسمي واعتماد صلاحيات المزود لضمان أمان حساباتك.',
                      'We do not expose mock controls before official provider API approval and security verification are complete.'
                    )
                  : text(
                      'يتم بناء هذه الوحدة بصورة أصلية داخل منظومة دعيدر وستُتاح فور اجتياز اختبارات الجودة والأمان.',
                      'This module is being built natively inside Daidar Ecosystem and will launch once QA and security gates pass.'
                    )}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200/80 dark:border-amber-800/60 bg-white dark:bg-[#0D1E33] p-4 space-y-2">
            <p className="text-xs font-bold text-[#081525] dark:text-white">
              {text('متطلبات التكامل والتطوير:', 'Integration & Development Requirements:')}
            </p>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {ar ? service.integrationRequirements.providersAr : service.integrationRequirements.providersEn}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`${otherServicesHref}?interest=${service.key}`}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#081525] dark:bg-[#08BCD4] hover:bg-[#102A40] dark:hover:bg-[#4DD8E8] px-5 text-sm font-bold text-white dark:text-[#081525]"
            >
              <span>{text('سجّل اهتمامك للحصول على إشعار الإطلاق', 'Request Launch Notification')}</span>
              <Arrow className="w-4 h-4" />
            </Link>
            <Link
              href={servicesHref}
              className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] px-4 text-sm font-semibold text-[#081525] dark:text-slate-100"
            >
              {text('تصفح الخدمات المتاحة الآن', 'Browse Available Services')}
            </Link>
          </div>
        </section>
      ) : isPublicFree ? (
        /* CASE 1: Public & Free Service (D Tools) — Opens immediately without login */
        <section
          data-access-state="public_free"
          className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-[#0D1E33] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
        >
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0">
              <Wrench className="w-5 h-5" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#081525] dark:text-white">
                {text('متاحة للاستخدام المجاني الفوري', 'Ready for immediate free use')}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {text(
                  'تضم 20 أداة عملية للتجار (حاسبات أرباح، تسعير، مولد QR، فواتير PDF، ونماذج Excel) بدون الحاجة لتسجيل الدخول.',
                  'Includes 20 practical business tools (profit calculators, QR, printable invoices, Excel templates) with zero login required.'
                )}
              </p>
            </div>
          </div>
          <a
            href={resolvedAppHref}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525] shrink-0"
          >
            <span>{text('ابدأ مجانًا الآن', 'Start Free Now')}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </section>
      ) : authStatus === 'loading' ? (
        /* Strict 3-State Handling: Compact exact-height action-card skeleton (Zero CLS) */
        <section
          data-access-state="loading"
          aria-busy="true"
          className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 h-[116px] flex items-center justify-between gap-4 animate-pulse shadow-xs"
        >
          <div className="flex items-center gap-3.5 flex-1">
            <div className="h-11 w-11 rounded-xl bg-slate-100 dark:bg-[#132945] shrink-0" />
            <div className="space-y-2 flex-1 max-w-md">
              <div className="h-4 w-56 rounded-lg bg-slate-100 dark:bg-[#132945]" />
              <div className="h-3 w-80 max-w-full rounded-lg bg-slate-100 dark:bg-[#132945]" />
            </div>
          </div>
          <div className="hidden sm:block h-11 w-40 rounded-xl bg-slate-100 dark:bg-[#132945] shrink-0" />
        </section>
      ) : !isAuthenticated ? (
        /* CASE 2: Auth Required — Sign in with safe return_to back to THIS exact service */
        <section
          data-access-state="auth_required"
          className="rounded-2xl border border-cyan-200/90 dark:border-[#08BCD4]/30 bg-white dark:bg-[#0D1E33] p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xs"
        >
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-cyan-50 dark:bg-[#08BCD4]/15 text-[#066C7F] dark:text-[#4DD8E8] shrink-0">
              <Lock className="w-5 h-5" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#081525] dark:text-white">
                {text('سجّل الدخول للوصول المباشر إلى هذه الخدمة', 'Sign in to access this service directly')}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
                {text(
                  'بعد تسجيل الدخول بحساب D_hub الموحد، سنعيدك تلقائيًا إلى هذه الخدمة نفسها لاستكمال عملك فورًا.',
                  'After signing in with your unified D_hub account, you will return directly to this exact service.'
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href={loginHrefForService}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525]"
            >
              <span>{text('تسجيل الدخول والمتابعة', 'Sign In & Continue')}</span>
              <Arrow className="w-4 h-4" />
            </Link>
            <Link
              href={`${loginHrefForService}&mode=signup`}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] px-5 text-sm font-semibold text-[#081525] dark:text-slate-100"
            >
              {text('إنشاء حساب مجاني', 'Create Free Account')}
            </Link>
          </div>
        </section>
      ) : service.requiresStore && userStores.length === 0 && !account?.user.platform_admin ? (
        /* CASE 3A: Store Required, User has 0 Stores -> Explain WHY + Create Store (preserving return_service) + Back */
        <section
          data-access-state="store_required"
          className="rounded-2xl border border-sky-200 dark:border-sky-800/70 bg-white dark:bg-[#0D1E33] p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 shrink-0">
              <Store className="w-5 h-5" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#081525] dark:text-white">
                {text('تحتاج هذه الخدمة إلى متجر مفعّل في متجري', 'This service requires an active Matjari store')}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {text(
                  `تعمل خدمة ${service.labelAr} مباشرة على منتجات وطلبات وبيانات متجرك الإلكتروني. أنشئ متجرك الآن بتجربة مجانية 14 يومًا، وسنحتفظ بوجهتك لتعود إلى هذه الخدمة فور الانتهاء.`,
                  `${service.labelEn} operates directly on your store's products, orders, and analytics. Create your store with a 14-day free trial and return straight to this service afterward.`
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={createStoreHref}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525]"
            >
              <Store className="w-4 h-4" />
              <span>{text('أنشئ متجرك (تجربة 14 يومًا)', 'Create Your Store (14-Day Trial)')}</span>
              <Arrow className="w-4 h-4" />
            </a>
            <Link
              href={servicesHref}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] px-5 text-sm font-semibold text-[#081525] dark:text-slate-100"
            >
              {text('الرجوع إلى الخدمات', 'Back to Services')}
            </Link>
          </div>
        </section>
      ) : service.requiresStore && userStores.length > 1 ? (
        /* CASE 3B: Store Required, User has Multiple Stores -> Store Selector */
        <section
          data-access-state="select_store"
          className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 space-y-4 shadow-xs"
        >
          <PageSectionHeader
            title={text('اختر المتجر الذي تريد فتح الخدمة عليه', 'Select a store for this service')}
            subtitle={text(
              'لديك أكثر من متجر في حسابك — اختر المتجر المطلوب لفتح الخدمة في سياقه مع كامل صلاحياتك.',
              'You have multiple stores in your account — choose which store workspace to launch.'
            )}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {userStores.map((st) => {
              const selected = activeStoreId === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedStoreId(st.id)}
                  className={`rounded-xl border p-4 text-start transition-all cursor-pointer ${
                    selected
                      ? 'border-[#08BCD4] bg-cyan-50/70 dark:bg-[#08BCD4]/15'
                      : 'border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] hover:border-[#08BCD4]'
                  }`}
                >
                  <p className="text-sm font-bold text-[#081525] dark:text-white truncate">{st.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{st.plan}</p>
                </button>
              );
            })}
          </div>
          <div className="pt-1">
            <a
              href={service.appRoute(locale, { storeId: activeStoreId })}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525]"
            >
              <span>{text('افتح الخدمة للمتجر المختار', 'Open Service for Selected Store')}</span>
              <Arrow className="w-4 h-4" />
            </a>
          </div>
        </section>
      ) : !decision.allowed &&
        (decision.reason_code === 'subscription_required' || decision.reason_code === 'subscription_expired') ? (
        /* CASE 4: Subscription Required / Expired -> Clear Activation/Upgrade Gate (NEVER redirects to unrelated page) */
        <section
          data-access-state="subscription_required"
          className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-white dark:bg-[#0D1E33] p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 shrink-0">
              <CreditCard className="w-5 h-5" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#081525] dark:text-white">
                {decision.reason_code === 'subscription_expired'
                  ? text('انتهت صلاحية الاشتراك لهذه الخدمة', 'Your subscription for this service has expired')
                  : text('تفعيل الاشتراك مطلوب لاستخدام هذه الخدمة', 'Active subscription required for this service')}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {ar ? decision.reason_ar : decision.reason_en}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={subscriptionsHref}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#B8892D] hover:bg-[#CCA043] px-6 text-sm font-bold text-[#081525]"
            >
              <span>
                {decision.reason_code === 'subscription_expired'
                  ? text('تجديد الاشتراك الآن', 'Renew Subscription')
                  : text('تفعيل أو ترقية الباقة', 'Activate / Upgrade Plan')}
              </span>
              <Arrow className="w-4 h-4" />
            </Link>
            {service.productClass === 'hybrid' && userStores.length > 0 && (
              <a
                href={service.appRoute(locale, { storeId: activeStoreId })}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] px-5 text-sm font-semibold text-[#081525] dark:text-slate-100"
              >
                <span>{text('الفتح عبر متجرك الحالي', 'Open via Your Store')}</span>
              </a>
            )}
          </div>
        </section>
      ) : !decision.allowed ? (
        <p role="status">{ar?decision.reason_ar:decision.reason_en}</p>
      ) : (
        /* READY & ALLOWED -> Direct Launch into Real Working Service */
        <section
          data-access-state="ready"
          className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-[#0D1E33] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#081525] dark:text-white">
              {text('الخدمة جاهزة ومفعّلة لحسابك', 'Service is ready for your workspace')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {userStores.length === 1 && service.requiresStore
                ? text(
                    `سيتم فتح الخدمة مباشرة في سياق متجرك: ${userStores[0].title}`,
                    `Opening directly in your store workspace: ${userStores[0].title}`
                  )
                : text('يمكنك الدخول وإدارة الخدمة مباشرة من حسابك الموحد.', 'Open and manage this service directly from your unified account.')}
            </p>
          </div>
          {service.key==='d_crm' && decision.is_subscribed && userStores.length>0 && (
            <button className="text-sm font-bold underline" onClick={()=>setPersonalCrm(true)}>{text('عملاء الحساب المستقل','Workspace contacts')}</button>
          )}
          <a
            href={resolvedAppHref}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525] shrink-0"
          >
            <span>{text('افتح الخدمة الآن', 'Open Service Now')}</span>
            <Arrow className="w-4 h-4" />
          </a>
        </section>
      )}

      {/* ── DETAILS GRID: CAPABILITIES + SUPPORTED BUSINESS TYPES + INTEGRATIONS ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <article className="lg:col-span-2 rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 space-y-4 shadow-xs">
          <h2 className="text-lg font-bold text-[#081525] dark:text-white">
            {isIncomplete
              ? text('المزايا المخطط لها داخل الوحدة', 'Planned Capabilities')
              : text('المزايا المتاحة في هذه الخدمة', 'Key Features & Capabilities')}
          </h2>
          <ul className="space-y-2.5">
            {(ar ? service.highlightsAr : service.highlightsEn).map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-[#08BCD4] mt-0.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </article>

        <aside className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 space-y-4 shadow-xs">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#081525] dark:text-white">
              <Building2 className="w-4 h-4 text-[#08BCD4]" />
              <span>{text('الأنشطة المستفيدة', 'Supported Business Types')}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(ar ? service.supportedBusinessTypesAr : service.supportedBusinessTypesEn).map((bt) => (
                <span
                  key={bt}
                  className="rounded-lg bg-[#F5F8FA] dark:bg-[#081525] border border-slate-200/80 dark:border-[#1E3A5F] px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {bt}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-[#1E3A5F] space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#081525] dark:text-white">
              <Info className="w-4 h-4 text-[#08BCD4]" />
              <span>{text('التكاملات الخارجية', 'External Integrations')}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {ar ? service.integrationRequirements.providersAr : service.integrationRequirements.providersEn}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
