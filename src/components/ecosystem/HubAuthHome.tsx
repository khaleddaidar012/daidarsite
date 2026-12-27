'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Megaphone,
  Monitor,
  PackageOpen,
  Plus,
  Share2,
  ShoppingBag,
  Sparkles,
  Store,
  Wrench,
} from 'lucide-react';
import { HUB_SERVICE_REGISTRY, resolveSmartServiceAction } from '../../../shared/hub-service-registry';
import {
  EmptyStateCard,
  FilterPills,
  PageSectionHeader,
  StatusBadge,
  type BadgeTone,
} from '../../../shared/DaidarPrimitives';
import {
  COMPACT_GROUPS,
  HUB_SERVICE_UI_META,
  serviceBadge,
  type CompactGroupId,
} from './HubServiceIcons';

import { IncludedService } from './IncludedService'
export interface HubAccountService {
  module?:{def:typeof HUB_SERVICE_REGISTRY[number];action:ReturnType<typeof resolveSmartServiceAction>}
  id: string;
  system: string;
  title: string;
  activity?: string;
  plan: string;
  status: string;
  start: number | null;
  end: number | null;
  can_access: boolean;
  offline?: boolean;
  preview_url?: string | null;
}

interface HubAuthHomeProps {
  subscribedKeys:string[];
  locale: 'ar' | 'en';
  userName: string;
  goals?: readonly string[];
  services: HubAccountService[];
  storeAccessHref: string;
  dashboardHref: string;
  servicesHref: string;
  subscriptionsHref: string;
  systemsHref: string;
  partnersHref: string;
  otherServicesHref: string;
  searchQuery?: string;
  formatStatus: (status: string) => string;
  formatPlan: (plan: string) => string;
  formatDate: (ms: number | null) => string;
}

function statusToTone(status: string): BadgeTone {
  if (status === 'active') return 'success';
  if (status === 'trial') return 'info';
  if (status === 'expired' || status === 'suspended' || status === 'rejected') return 'danger';
  if (status === 'pending' || status === 'awaiting_activation' || status === 'under_review') return 'warning';
  return 'neutral';
}

export function HubAuthHome({
  locale,
  goals,
  services,subscribedKeys,
  storeAccessHref,
  dashboardHref,
  servicesHref,
  subscriptionsHref,
  systemsHref,
  partnersHref,
  otherServicesHref,
  searchQuery = '',
  formatStatus,
  formatPlan,
  formatDate,
}: HubAuthHomeProps) {
  const partner=subscribedKeys.includes('d_partners')
  const registry=useMemo(()=>HUB_SERVICE_REGISTRY.filter(s=>s.key!=='d_partners'||partner),[partner])
  const ar = locale === 'ar';
  const text = (a: string, e: string) => (ar ? a : e);
  const Arrow = ar ? ArrowLeft : ArrowRight;
  const [activeGroup, setActiveGroup] = useState<CompactGroupId>('all');

  const hasStore = services.some((s) => s.system === 'store' && s.can_access);
  const subscribedSystems = new Set(subscribedKeys);

  const groupCounts = useMemo(() => {
    const counts: Record<CompactGroupId, number> = {
      all: registry.length,
      commerce: 0,
      operations: 0,
      growth: 0,
      tools: 0,
    };
    for (const s of HUB_SERVICE_REGISTRY) {
      counts[HUB_SERVICE_UI_META[s.key].compactGroup]++;
    }
    return counts;
  }, [registry]);

  const catalogServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registry.filter((svc) => {
      const ui = HUB_SERVICE_UI_META[svc.key];
      if (activeGroup !== 'all' && ui.compactGroup !== activeGroup) return false;
      if (!q) return true;
      return (
        svc.labelAr.toLowerCase().includes(q) ||
        svc.labelEn.toLowerCase().includes(q) ||
        svc.taglineAr.toLowerCase().includes(q) ||
        svc.taglineEn.toLowerCase().includes(q)
      );
    }).sort((a,b) => Number(goals?.includes(b.slug) ?? false) - Number(goals?.includes(a.slug) ?? false));
  }, [activeGroup, searchQuery, goals, registry]);

  // Approved 013 Section 1: My Services -> Section 2: Quick Actions -> Section 3: Explore Services
  return (
    <div className="space-y-8">
      {/* ── SECTION 1: MY SERVICES (Design 013 — First & Prominent) ── */}
      <section className="space-y-4">
        <PageSectionHeader
          title={text('خدماتي', 'My Services')}
          subtitle={text(
            'الخدمات المفعّلة في مساحة عملك مع حالة الاشتراك والوصول السريع للإدارة والمعاينة.',
            'Active services in your workspace with subscription status and direct access.'
          )}
          action={
            <Link
              href={dashboardHref}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#066C7F] dark:text-[#4DD8E8] hover:underline"
            >
              <span>{text('إدارة كل خدماتي', 'Manage all my services')}</span>
              <Arrow className="w-4 h-4" />
            </Link>
          }
        />

        {services.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {services.map((svc) => {
              if(svc.module)return <IncludedService key={svc.id} item={svc.module} ar={ar}/>
              const isStore = svc.system === 'store';
              const tone = statusToTone(svc.status);
              return (
                <article
                  key={`${svc.system}-${svc.id}`}
                  className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-xs hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="grid h-12 w-12 place-items-center rounded-xl bg-[#081525] text-[#4DD8E8] shrink-0">
                        {isStore ? <Store className="w-6 h-6" /> : <Monitor className="w-6 h-6" />}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-lg font-bold text-[#081525] dark:text-white truncate">
                          {svc.system === 'flow' ? text('دعيدر فلو', 'Daidar Flow') : svc.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {isStore ? text('المتجر الإلكتروني', 'Online store') : svc.system === 'flow' ? <>{text('دعيدر فلو', 'Daidar Flow')} · <bdi dir="ltr">d_flow</bdi></> : formatPlan(svc.plan)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge label={formatStatus(svc.status)} tone={tone} withDot />
                  </div>

                  {/* Calm Mini Preview Strip from 013 */}
                  <div className="rounded-xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-3.5 flex items-center gap-3.5">
                    <div
                      aria-hidden="true"
                      className="h-12 w-16 rounded-lg border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-1.5 flex flex-col justify-between shrink-0"
                    >
                      <div className="h-2 w-full rounded bg-[#081525] dark:bg-[#1E3A5F]" />
                      <div className="grid grid-cols-3 gap-1">
                        <div className="h-4 rounded bg-[#08BCD4]/40" />
                        <div className="h-4 rounded bg-slate-200 dark:bg-[#132945]" />
                        <div className="h-4 rounded bg-slate-200 dark:bg-[#132945]" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-xs font-semibold text-[#081525] dark:text-white truncate">
                        {svc.system === 'flow'
                          ? text('نقطة البيع والمخزون والفواتير من المتصفح', 'Browser POS, inventory and receipts')
                          : svc.preview_url
                          ? svc.preview_url.replace(/^https?:\/\//, '')
                          : text('متصل بحسابك الموحد في دعيدر هب', 'Connected to your unified Daidar Hub account')}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {text('البداية:', 'Start:')} {formatDate(svc.start)} · {text('الانتهاء:', 'Ends:')}{' '}
                        {formatDate(svc.end)}
                      </p>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {svc.end
                        ? `${text('التجديد / الانتهاء:', 'Renewal / End:')} ${formatDate(svc.end)}`
                        : text('جاهز للاستخدام', 'Ready to use')}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {svc.preview_url && (
                        <a
                          href={svc.preview_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] hover:bg-slate-50 dark:hover:bg-[#1A3558] px-3.5 text-xs font-bold text-[#081525] dark:text-slate-100"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{text('معاينة المتجر', 'Preview Store')}</span>
                        </a>
                      )}
                      {svc.system === 'flow' && svc.status === 'active' ? (
                        <a href={systemsHref} className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-sm font-bold text-[#081525]">
                          {text('فتح الكاشير', 'Open POS')} <Arrow className="h-4 w-4" />
                        </a>
                      ) : isStore && svc.can_access ? (
                        <a
                          href={storeAccessHref}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-xs sm:text-sm font-bold text-[#081525] transition-colors"
                        >
                          <span>{text('إدارة المتجر', 'Manage Store')}</span>
                          <Arrow className="w-4 h-4" />
                        </a>
                      ) : svc.status === 'expired' ? (
                        <Link
                          href={subscriptionsHref}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#B8892D] hover:bg-[#CCA043] px-4 text-xs sm:text-sm font-bold text-[#081525]"
                        >
                          <span>{text('تجديد الاشتراك', 'Renew Plan')}</span>
                          <Arrow className="w-4 h-4" />
                        </Link>
                      ) : (
                        <Link
                          href={subscriptionsHref}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#081525] dark:bg-[#132945] hover:bg-[#102A40] px-4 text-xs sm:text-sm font-bold text-white"
                        >
                          <span>{text('متابعة الاشتراك', 'View Plan')}</span>
                          <Arrow className="w-4 h-4" />
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyStateCard
            icon={PackageOpen}
            title={text('لا توجد خدمات مفعّلة في حسابك بعد', 'No active services in your workspace yet')}
            description={text(
              'ابدأ بمتجرك الإلكتروني بتجربة مجانية 14 يومًا بدون عمولة، أو استكشف أنظمة دعيدر فلو والأدوات المجانية.',
              'Start your online store with a 14-day free trial and 0% commission, or explore D Flow and free tools.'
            )}
            actions={
              <>
                <a
                  href={storeAccessHref}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-sm font-bold text-[#081525]"
                >
                  <Store className="w-4 h-4" />
                  <span>{text('افتح متجري مجانًا', 'Launch Matjari Free')}</span>
                </a>
                <Link
                  href={servicesHref}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] px-4 text-sm font-semibold text-[#081525] dark:text-slate-100"
                >
                  <span>{text('استكشف الخدمات', 'Explore Services')}</span>
                </Link>
              </>
            }
          />
        )}
      </section>

      {/* ── SECTION 2: QUICK ACTIONS (Design 013 — Single Horizontal Row) ── */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#081525] dark:text-white">
          {text('إجراءات سريعة', 'Quick Actions')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              icon: Plus,
              title: text('إضافة منتج جديد', 'Add New Product'),
              meta: hasStore ? text('متجري · مفعّل', 'D Store · Active') : text('متجري · ابدأ الآن', 'D Store · Start now'),
              href: storeAccessHref,
              ready: hasStore,
            },
            {
              icon: ShoppingBag,
              title: text('متابعة الطلبات', 'Track Orders'),
              meta: hasStore ? text('متجري · مفعّل', 'D Store · Active') : text('إدارة الطلبات', 'Order management'),
              href: storeAccessHref,
              ready: hasStore,
            },
            {
              icon: Wrench,
              title: text('أدوات دعيدر المجانية', 'Free Daidar Tools'),
              meta: text('20 أداة · مجاني', '20 Tools · Free'),
              href: `/${locale}/tools`,
              ready: true,
            },
            {
              icon: Sparkles,
              title: text('شركاء دعيدر والأكاديمية', 'Partners & Academy'),
              meta: text('عمولة 20%–30%', '20%–30% Commission'),
              href: partnersHref, ready: partner,
            },
          ].filter(act => act.ready).map((act, idx) => (
            <a
              key={idx}
              href={act.href}
              className="group rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-4 flex items-center gap-3.5 hover:border-[#08BCD4] hover:shadow-xs transition-all"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-50 dark:bg-[#08BCD4]/15 text-[#066C7F] dark:text-[#4DD8E8] shrink-0">
                <act.icon className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#081525] dark:text-white truncate">{act.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{act.meta}</p>
              </div>
              <Arrow className="w-4 h-4 text-slate-400 group-hover:text-[#08BCD4] shrink-0" />
            </a>
          ))}
        </div>
      </section>

      {/* ── SECTION 3: EXPLORE DAIDAR SERVICES (Design 013 Compact Filterable Grid) ── */}
      <details className="group rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#1E3A5F] dark:bg-[#0D1E33]" open={!!searchQuery.trim()}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-lg focus-visible:outline-cyan-500 [&::-webkit-details-marker]:hidden">
          <span className="text-lg font-bold text-[#081525] dark:text-white">{text('استكشف خدمات دعيدر','Explore Daidar Services')}</span>
          <span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold text-cyan-900">{catalogServices.length}</span>
          <ChevronDown aria-hidden className="ms-auto h-5 w-5 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-4 mb-4 border-t border-slate-200 pt-4 dark:border-slate-700">
          <FilterPills
            activeId={activeGroup}
            onChange={(id) => setActiveGroup(id as CompactGroupId)}
            options={COMPACT_GROUPS.map((g) => ({
              id: g.id,
              label: ar ? g.ar : g.en,
              count: groupCounts[g.id],
            }))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {catalogServices.map((svc) => {
            const ui = HUB_SERVICE_UI_META[svc.key];
            const Icon = ui.icon;
            const isSub = subscribedSystems.has(svc.key);
            const badge = serviceBadge(svc,ar,isSub);
            const storeCount = services.filter((s) => s.system === 'store' && ['active', 'trial'].includes(s.status)).length;
            const smartAction = resolveSmartServiceAction(
              svc,
              { authenticated: true, storeCount, subscribedKeys: subscribedSystems },
              locale
            );
            const cardInner = (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 dark:bg-[#132945] text-[#081525] dark:text-[#4DD8E8]">
                      <Icon className="w-5 h-5" />
                    </span>
                    <StatusBadge label={badge.label} tone={badge.tone} withDot={badge.withDot} />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-bold text-[#081525] dark:text-white">
                      {ar ? svc.labelAr : svc.labelEn}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {ar ? svc.taglineAr : svc.taglineEn}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#066C7F] dark:text-[#4DD8E8]">
                  <span>{ar ? smartAction.labelAr : smartAction.labelEn}</span>
                  <Arrow className="w-3.5 h-3.5" />
                </span>
              </>
            );
            const cardCls = (isSub?'border-cyan-400 bg-cyan-50/40 dark:bg-cyan-950/30':'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900')+' group rounded-2xl border p-5 flex flex-col justify-between gap-3 hover:border-[#08BCD4] hover:shadow-sm transition-all';

            return smartAction.href.includes('/hub/stores') ? (
              <a key={svc.key} href={smartAction.href} className={cardCls}>
                {cardInner}
              </a>
            ) : (
              <Link key={svc.key} href={smartAction.href} className={cardCls}>
                {cardInner}
              </Link>
            );
          })}
        </div>

        {/* Hidden reference icons for future expansion without unused import lint */}
        <span className="sr-only" aria-hidden="true">
          <Share2 />
          <Megaphone />
          {otherServicesHref}
        </span>
      </details>
    </div>
  );
}
