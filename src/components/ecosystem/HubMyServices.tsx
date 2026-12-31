'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Layers,
  Monitor,
  PackageOpen,
  RefreshCw,
  ShieldCheck,
  Store,
} from 'lucide-react';
import {
  EmptyStateCard,
  FilterPills,
  StatCard,
  StatusBadge,
  type BadgeTone,
} from '../../../shared/DaidarPrimitives';
import { IncludedService } from './IncludedService'
import type { HubAccountService } from './HubAuthHome';

interface HubOrder {
  id: string;
  number: string;
  service: string;
  status: string;
  created_at: number;
}

interface HubMyServicesProps {
  locale: 'ar' | 'en';
  authenticated: boolean;
  showOrdersSection?: boolean;
  services: HubAccountService[];
  orders: HubOrder[];
  unavailableNotice?: boolean;
  storeAccessHref: string;
  servicesHref: string;
  subscriptionsHref: string;
  accountHref: string;
  loginHref: string;
  formatStatus: (s: string) => string;
  formatPlan: (p: string) => string;
  formatDate: (ms: number | null) => string;
}

function getTone(status: string): BadgeTone {
  if (status === 'active') return 'success';
  if (status === 'trial') return 'info';
  if (status === 'expired' || status === 'suspended' || status === 'rejected') return 'danger';
  if (status === 'pending' || status === 'awaiting_activation' || status === 'under_review') return 'warning';
  return 'neutral';
}

export function HubMyServices({
  locale,
  authenticated,
  showOrdersSection = false,
  services,
  orders,
  unavailableNotice = false,
  storeAccessHref,
  servicesHref,
  subscriptionsHref,
  accountHref,
  loginHref,
  formatStatus,
  formatPlan,
  formatDate,
}: HubMyServicesProps) {
  const ar = locale === 'ar';
  const text = (a: string, e: string) => (ar ? a : e);
  const Arrow = ar ? ArrowLeft : ArrowRight;
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'trial' | 'expiring' | 'expired'>('all');

  const now = Date.now();
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

  const stats = useMemo(() => {
    let active = 0;
    let trial = 0;
    let expiringSoon = 0;
    let needsAction = 0;
    let expired = 0;
    for (const s of services) {
      if (s.status === 'active') active++;
      if (s.status === 'trial') trial++;
      if (s.end && s.end > now && s.end - now <= sevenDaysMs && ['active', 'trial'].includes(s.status)) {
        expiringSoon++;
      }
      if (['expired', 'suspended', 'cancelled'].includes(s.status)) expired++;
      if (!s.coveredByHub && ['expired', 'suspended', 'pending', 'awaiting_transfer', 'needs_info'].includes(s.status)) {
        needsAction++;
      }
    }
    return { active, trial, expiringSoon, needsAction, expired };
  }, [services, now]);

  const filteredServices = useMemo(() => {
    return services.filter((s) => {
      if (statusFilter === 'all') return true;
      if (statusFilter === 'active') return s.status === 'active';
      if (statusFilter === 'trial') return s.status === 'trial';
      if (statusFilter === 'expiring') {
        return Boolean(s.end && s.end > now && s.end - now <= sevenDaysMs);
      }
      if (statusFilter === 'expired') {
        return ['expired', 'suspended', 'cancelled'].includes(s.status);
      }
      return true;
    });
  }, [services, statusFilter, now]);

  // ── COMPACT, HIGH-CLARITY GUEST STATE (Section 13 — NO Giant Empty Login Box) ──
  if (!authenticated) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#081525] dark:text-white tracking-tight">
              {showOrdersSection ? text('الاشتراكات والطلبات', 'Subscriptions & Requests') : text('خدماتي', 'My Services')}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {text(
                'سجّل الدخول بحساب D_hub الموحد لإدارة متاجرك وأنظمتك واشتراكاتك من مكان واحد.',
                'Sign in with your unified D_hub account to manage your stores, systems, and subscriptions.'
              )}
            </p>
          </div>
          <a
            href={servicesHref}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] px-4 text-xs sm:text-sm font-bold text-[#081525] dark:text-slate-100 hover:border-[#08BCD4]"
          >
            <span>{text('استكشف الخدمات', 'Explore Services')}</span>
            <Arrow className="w-4 h-4" />
          </a>
        </div>

        <section className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 sm:p-7 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-5 border-b border-slate-100 dark:border-[#1E3A5F]">
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#081525] text-[#4DD8E8] shrink-0">
                <Layers className="w-6 h-6" />
              </span>
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-[#081525] dark:text-white">
                  {text('مساحة خدماتك جاهزة بعد تسجيل الدخول', 'Your services workspace unlocks on sign-in')}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
                  {text(
                    'ستعود تلقائيًا إلى هذه الصفحة فور الدخول، مع عرض مباشر لكل متجر ونظام واشتراك مرتبط بحسابك.',
                    'You will return right here after signing in, with direct access to all your active stores and plans.'
                  )}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={loginHref}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-5 text-sm font-bold text-[#081525] transition-colors"
              >
                <span>{text('تسجيل الدخول', 'Sign In')}</span>
                <Arrow className="w-4 h-4" />
              </a>
              <a
                href={`${loginHref}&mode=signup`}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] px-5 text-sm font-semibold text-[#081525] dark:text-slate-100 hover:border-[#08BCD4]"
              >
                {text('إنشاء حساب مجاني', 'Create Free Account')}
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                icon: Store,
                title: text('متاجرك في متجري', 'Your Matjari Stores'),
                desc: text('دخول مباشر للوحة التاجر ومعاينة المتجر ومتابعة التجربة المجانية 14 يومًا.', 'One-click dashboard access, storefront preview, and 14-day trial status.'),
              },
              {
                icon: Monitor,
                title: text('أنظمة دعيدر فلو', 'Your D Flow Systems'),
                desc: text('متابعة صلاحية ترخيص نقاط البيع والمخزون وتجديد الباقات بسهولة.', 'Track POS & inventory licenses and renew subscriptions easily.'),
              },
              {
                icon: CreditCard,
                title: text('الاشتراكات والطلبات', 'Subscriptions & Requests'),
                desc: text('سجل واضح للباقات وتواريخ التجديد وحالة طلبات الخدمات المخصصة.', 'Clear history of plans, renewal dates, and custom service requests.'),
              },
            ].map((item, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-4 space-y-2"
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-white dark:bg-[#0D1E33] text-[#066C7F] dark:text-[#4DD8E8] border border-slate-200/70 dark:border-[#1E3A5F]">
                  <item.icon className="w-4 h-4" />
                </span>
                <h3 className="text-sm font-bold text-[#081525] dark:text-white">{item.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // ── AUTHENTICATED MY SERVICES & SUBSCRIPTIONS (Design 014) ──
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#081525] dark:text-white tracking-tight">
            {showOrdersSection ? text('الاشتراكات والطلبات', 'Subscriptions & Requests') : text('خدماتي', 'My Services')}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {text(
              'جميع خدماتك الفعلية مع حالة الاشتراك ومواعيد التجديد والإجراء المناسب لكل حالة.',
              'All your subscribed services with real-time plan status, renewal dates, and quick actions.'
            )}
          </p>
        </div>
        <a
          href={servicesHref}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] hover:border-[#08BCD4] px-4 text-xs sm:text-sm font-bold text-[#081525] dark:text-slate-100"
        >
          <span>{text('استكشف خدمات إضافية', 'Explore More Services')}</span>
          <Arrow className="w-4 h-4" />
        </a>
      </div>

      {/* 4 KPI Stat Cards (Design 014) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard label={text('نشط ومفعّل', 'Active')} value={stats.active} icon={CheckCircle2} tone="success" />
        <StatCard label={text('فترة تجربة', 'Free Trial')} value={stats.trial} icon={Clock} tone="info" />
        <StatCard label={text('ينتهي قريبًا', 'Expiring Soon')} value={stats.expiringSoon} icon={AlertTriangle} tone="warning" />
        <StatCard label={text('يحتاج إجراء', 'Needs Action')} value={stats.needsAction} icon={RefreshCw} tone="danger" />
      </div>

      {unavailableNotice && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
          <span>
            {text(
              'بعض الخدمات السابقة قد تحتاج إلى ربط حسابك القديم من صفحة إعدادات الحساب لإظهارها هنا.',
              'Some legacy services may require linking your older account from Account Settings.'
            )}
          </span>
          <a href={accountHref} className="font-bold underline shrink-0">
            {text('إعدادات الحساب', 'Account Settings')}
          </a>
        </div>
      )}

      {/* Filter Bar (Design 014) */}
      {services.length > 0 && (
        <div className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] px-4 py-3 shadow-xs">
          <FilterPills
            label={text('الحالة:', 'Status:')}
            activeId={statusFilter}
            onChange={(id) => setStatusFilter(id as typeof statusFilter)}
            options={[
              { id: 'all', label: text('الكل', 'All'), count: services.length },
              { id: 'active', label: text('نشط', 'Active'), count: stats.active },
              { id: 'trial', label: text('تجربة', 'Trial'), count: stats.trial },
              { id: 'expiring', label: text('ينتهي قريبًا', 'Expiring Soon'), count: stats.expiringSoon },
              { id: 'expired', label: text('منتهي', 'Expired'), count: stats.expired },
            ]}
          />
        </div>
      )}

      {/* Services List */}
      {services.length === 0 ? (
        <EmptyStateCard
          icon={PackageOpen}
          title={text('لسه ما عندكش خدمات مفعّلة', 'No active services yet')}
          description={text(
            'اختار الخدمة المناسبة لنشاطك (مثل متجري بتجربة 14 يومًا مجانًا أو أنظمة دعيدر فلو) وسنساعدك تبدأ فورًا.',
            'Choose the right service for your business (like Matjari 14-day free trial or D Flow) and start immediately.'
          )}
          actions={
            <>
              <a
                href={storeAccessHref}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-5 text-sm font-bold text-[#081525]"
              >
                <Store className="w-4 h-4" />
                <span>{text('ابدأ متجري مجانًا', 'Start Matjari Free')}</span>
              </a>
              <a
                href={servicesHref}
                className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] px-4 text-sm font-semibold text-[#081525] dark:text-slate-100"
              >
                {text('استكشف كل الخدمات', 'Explore All Services')}
              </a>
            </>
          }
        />
      ) : filteredServices.length === 0 ? (
        <EmptyStateCard
          icon={ShieldCheck}
          title={text('لا توجد خدمات بهذه الحالة', 'No services match this filter')}
          description={text('جرّب عرض جميع الخدمات لمراجعة كامل اشتراكاتك.', 'Switch back to All to view every service.')}
          actions={
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="inline-flex min-h-[40px] items-center rounded-xl bg-[#081525] dark:bg-[#08BCD4] px-4 text-xs font-bold text-white dark:text-[#081525] cursor-pointer"
            >
              {text('عرض الكل', 'Show All')}
            </button>
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] divide-y divide-slate-100 dark:divide-[#1E3A5F] shadow-xs overflow-hidden">
          {filteredServices.map((s) => {
            if(s.module)return <IncludedService key={s.id} item={s.module} ar={ar} row/>
            const isStore = s.system === 'store';
            return (
              <div
                key={`${s.system}-${s.id}`}
                className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-[#132945]/40 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#081525] text-[#4DD8E8] shrink-0">
                    {isStore ? <Store className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-[#081525] dark:text-white truncate">{s.system==='flow'?text('الحسابات','Accounts'):s.title}</h3>
                      <StatusBadge label={formatStatus(s.status)} tone={getTone(s.status)} withDot />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isStore ? text('المتجر الإلكتروني', 'Online store') : s.system === 'flow' ? <>{text('دعيدر فلو', 'Daidar Flow')} · <bdi dir="ltr">d_flow</bdi></> : formatPlan(s.plan)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {text('البداية:', 'Start:')} {formatDate(s.start)} · {text('الانتهاء:', 'Renewal / End:')}{' '}
                      <strong className="text-slate-700 dark:text-slate-200">{formatDate(s.end)}</strong>
                      {s.offline && (
                        <span className="ms-2 text-[#066C7F] dark:text-[#4DD8E8]">
                          · {text('الكاشير متاح من المتصفح', 'Web POS available')}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {s.preview_url && (
                    <a
                      href={s.preview_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] px-3.5 text-xs font-bold text-[#081525] dark:text-slate-100 hover:border-[#08BCD4]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{text('معاينة', 'Preview')}</span>
                    </a>
                  )}
                  {s.system==='flow' && s.status==='active' ? <a href={'/'+locale+'/hub/systems?tab=pos'} className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-300">{text('فتح الكاشير','Open POS')}<Arrow size={16}/></a> : isStore && s.can_access ? (
                    <a
                      href={storeAccessHref}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-xs sm:text-sm font-bold text-[#081525]"
                    >
                      <span>{text('إدارة المتجر', 'Manage Store')}</span>
                      <Arrow className="w-4 h-4" />
                    </a>
                  ) : s.status === 'expired' && !s.coveredByHub ? (
                    <a
                      href={subscriptionsHref}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#B8892D] hover:bg-[#CCA043] px-4 text-xs sm:text-sm font-bold text-[#081525]"
                    >
                      <span>{text('تجديد الاشتراك', 'Renew Plan')}</span>
                    </a>
                  ) : (
                    <a
                      href={subscriptionsHref}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#081525] dark:bg-[#132945] px-4 text-xs sm:text-sm font-bold text-white"
                    >
                      <span>{text('تفاصيل الاشتراك', 'Plan Details')}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Orders / Requests History */}
      {showOrdersSection && (
        <section className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#081525] dark:text-white">
              {text('سجل الطلبات والاشتراكات', 'Orders & Requests History')}
            </h2>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {orders.length} {text('طلب', 'request(s)')}
            </span>
          </div>

          {orders.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {text('لا توجد طلبات مسجلة في حسابك بعد.', 'No recorded requests yet.')}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
              {orders.map((o) => (
                <div key={o.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#081525] dark:text-white">
                      {o.service}{' '}
                      <span dir="ltr" className="text-xs font-mono text-slate-500 dark:text-slate-400 ms-1">
                        #{o.number}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{formatDate(o.created_at)}</p>
                  </div>
                  <StatusBadge label={formatStatus(o.status)} tone={getTone(o.status)} withDot />
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
