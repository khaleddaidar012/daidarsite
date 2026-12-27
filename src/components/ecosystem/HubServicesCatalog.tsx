'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  HUB_SERVICE_REGISTRY,
  resolveSmartServiceAction,
  type HubServiceDefinition,
} from '../../../shared/hub-service-registry';
import { EmptyStateCard, FilterPills, StatusBadge } from '../../../shared/DaidarPrimitives';
import {
  CATALOG_CATEGORIES,
  HUB_SERVICE_UI_META,
  getDisplayStatusMeta,
  isServiceOperational,
  type CatalogCategoryId,
} from './HubServiceIcons';

interface HubServicesCatalogProps {
  locale: 'ar' | 'en';
  authenticated: boolean;
  platformAdmin?: boolean;
  storeCount: number;
  subscribedServiceKeys: string[];
  dashboardHref: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

type StatusFilter = 'all' | 'available' | 'beta' | 'upcoming';

export function HubServicesCatalog({
  locale,
  authenticated,
  platformAdmin = false,
  storeCount,
  subscribedServiceKeys,
  dashboardHref,
  searchQuery,
  onSearchChange,
}: HubServicesCatalogProps) {
  const partner=subscribedServiceKeys.includes('d_partners')
  const registry=useMemo(()=>HUB_SERVICE_REGISTRY.filter(s=>s.key!=='d_partners'||partner),[partner])
  const ar = locale === 'ar';
  const text = (a: string, e: string) => (ar ? a : e);
  const Arrow = ar ? ArrowLeft : ArrowRight;

  const [category, setCategory] = useState<CatalogCategoryId>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [hideSubscribed, setHideSubscribed] = useState<boolean>(false);
  const [selectedSvc, setSelectedSvc] = useState<HubServiceDefinition | null>(null);

  const subscribedSet = useMemo(() => new Set(subscribedServiceKeys), [subscribedServiceKeys]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registry.filter((svc) => {
      const isSub = subscribedSet.has(svc.key);
      if (hideSubscribed && isSub) return false;
      if (category !== 'all' && svc.category !== category) return false;
      if (statusFilter === 'available' && svc.availabilityStatus !== 'available') return false;
      if (statusFilter === 'beta' && svc.availabilityStatus !== 'beta') return false;
      if (
        statusFilter === 'upcoming' &&
        svc.availabilityStatus !== 'coming_soon' &&
        svc.availabilityStatus !== 'integration_pending'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        svc.labelAr.toLowerCase().includes(q) ||
        svc.labelEn.toLowerCase().includes(q) ||
        svc.taglineAr.toLowerCase().includes(q) ||
        svc.taglineEn.toLowerCase().includes(q)
      );
    });
  }, [registry, category, statusFilter, hideSubscribed, subscribedSet, searchQuery]);

  const availableList = filtered.filter((s) =>
    isServiceOperational(s.readiness, s.availabilityStatus)
  );
  const upcomingList = filtered.filter(
    (s) => !isServiceOperational(s.readiness, s.availabilityStatus)
  );

  function renderCard(svc: HubServiceDefinition) {
    const ui = HUB_SERVICE_UI_META[svc.key];
    const Icon = ui.icon;
    const isSub = subscribedSet.has(svc.key);
    const operational = isServiceOperational(svc.readiness, svc.availabilityStatus);
    const badge = getDisplayStatusMeta(svc.availabilityStatus, ar, isSub);
    const highlights = ar ? svc.highlightsAr : svc.highlightsEn;

    // Single Source of Truth: Independent Route + Contextual Button Label (NEVER defaults to /hub/stores!)
    const action = resolveSmartServiceAction(
      svc,
      {
        authenticated,
        storeCount,
        subscribedKeys: subscribedSet,
        platformAdmin,
      },
      locale
    );

    const isStoreLanding = action.href.includes('/hub/stores');

    return (
      <article
        key={svc.key}
        data-catalog-service={svc.key}
        className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
          operational
            ? 'border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] shadow-xs hover:border-[#08BCD4] hover:shadow-md'
            : 'border-slate-200/70 dark:border-[#1E3A5F]/80 bg-white/80 dark:bg-[#0D1E33]/75 hover:border-slate-300 dark:hover:border-[#2A4C7A]'
        }`}
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <span
              className={`grid h-11 w-11 place-items-center rounded-xl shrink-0 ${
                operational
                  ? 'bg-[#081525] text-[#4DD8E8]'
                  : 'bg-slate-100 dark:bg-[#132945] text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-5 h-5" />
            </span>
            <StatusBadge label={badge.label} tone={badge.tone} withDot={badge.withDot} />
          </div>

          <div>
            <h3 className="text-base font-bold text-[#081525] dark:text-white">
              {ar ? svc.labelAr : svc.labelEn}
            </h3>
            <p className="mt-1 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {ar ? svc.taglineAr : svc.taglineEn}
            </p>
          </div>

          <ul className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-[#1E3A5F]">
            {highlights.slice(0, 3).map((item, idx) => (
              <li key={idx} className="flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <CheckCircle2
                  className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                    operational ? 'text-emerald-500' : 'text-slate-400'
                  }`}
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-[#1E3A5F]">
          {isStoreLanding ? (
            <a
              href={action.href}
              className="flex-1 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-3.5 text-xs sm:text-sm font-bold text-[#081525] transition-colors"
            >
              <span>{ar ? action.labelAr : action.labelEn}</span>
              <Arrow className="w-3.5 h-3.5" />
            </a>
          ) : action.isPrimary ? (
            <Link
              href={action.href}
              className="flex-1 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-3.5 text-xs sm:text-sm font-bold text-[#081525] transition-colors"
            >
              <span>{ar ? action.labelAr : action.labelEn}</span>
              <Arrow className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <Link
              href={action.href}
              className="flex-1 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] hover:border-[#08BCD4] px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{ar ? action.labelAr : action.labelEn}</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setSelectedSvc(svc)}
            className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] hover:bg-slate-50 dark:hover:bg-[#1A3558] px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {text('نبذة', 'Info')}
          </button>
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── CATALOG HEADER (Design 015) ── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#081525] dark:text-white tracking-tight">
            {text('استكشف جميع الخدمات', 'Explore All Services')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {text(
              'دليل وحدات منظومة دعيدر الـ 16 مصنفة بوضوح حسب نوع النشاط مع مسار مستقل وحالة حقيقية لكل خدمة.',
              'All 16 Daidar Ecosystem modules organized by category with dedicated routes and transparent status.'
            )}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] px-4 py-2 text-xs font-bold text-[#081525] dark:text-white shadow-xs">
          <span>
            {text(
              `معروض: ${filtered.length} من ${registry.length} خدمة`,
              `Showing ${filtered.length} of ${registry.length} services`
            )}
          </span>
        </span>
      </div>

      {/* ── AUTHENTICATED DEDUP BANNER (Design 015) ── */}
      {authenticated && subscribedServiceKeys.length > 0 && (
        <div className="rounded-2xl border border-cyan-200 dark:border-[#08BCD4]/30 bg-cyan-50/70 dark:bg-[#08BCD4]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2 text-[#066C7F] dark:text-[#4DD8E8] font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {text(
                `لديك ${subscribedServiceKeys.length} خدمة نشطة في حسابك — يمكنك إخفاؤها هنا لتصفح الخدمات الجديدة فقط.`,
                `You have ${subscribedServiceKeys.length} active service(s) — hide them here to focus on new modules.`
              )}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <label className="inline-flex items-center gap-2 font-semibold text-[#081525] dark:text-slate-100 cursor-pointer">
              <input
                type="checkbox"
                checked={hideSubscribed}
                onChange={(e) => setHideSubscribed(e.target.checked)}
                className="h-4 w-4 rounded accent-[#081525]"
              />
              <span>{text(`إخفاء خدماتي النشطة (${subscribedServiceKeys.length})`, `Hide active (${subscribedServiceKeys.length})`)}</span>
            </label>
            <Link
              href={dashboardHref}
              className="inline-flex items-center gap-1 font-bold text-[#066C7F] dark:text-[#4DD8E8] hover:underline"
            >
              <span>{text('افتح خدماتي', 'Open My Services')}</span>
              <Arrow className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* ── FILTER BAR (Search + 7 Categories + Status Pills) ── */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-4 space-y-3.5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={text('ابحث باسم الخدمة أو الوظيفة (مثال: متجري، مخزون، شحن، CRM)…', 'Search by service or capability (e.g., Store, POS, Shipping, CRM)…')}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] ps-10 pe-3 text-sm text-[#081525] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#08BCD4] focus:outline-none"
            />
          </div>

          <FilterPills
            label={text('الحالة:', 'Status:')}
            activeId={statusFilter}
            onChange={(id) => setStatusFilter(id as StatusFilter)}
            options={[
              { id: 'all', label: text('الكل', 'All') },
              { id: 'available', label: text('متاح الآن', 'Available') },
              { id: 'beta', label: text('تجريبي', 'Beta') },
              { id: 'upcoming', label: text('قادم / تكامل', 'Upcoming') },
            ]}
          />
        </div>

        <FilterPills
          label={text('الفئة:', 'Category:')}
          activeId={category}
          onChange={(id) => setCategory(id as CatalogCategoryId)}
          options={CATALOG_CATEGORIES.map((c) => ({ id: c.id, label: ar ? c.ar : c.en }))}
        />
      </div>

      {/* ── RESULTS: AVAILABLE & BETA SEPARATED FROM UPCOMING ── */}
      {filtered.length === 0 ? (
        <EmptyStateCard
          icon={Search}
          title={text('لا توجد خدمات مطابقة لبحثك', 'No services match your filters')}
          description={text(
            'جرّب مسح الفلاتر أو البحث بكلمة أخرى لعرض جميع وحدات منظومة دعيدر.',
            'Clear your filters or try another search term to see all Daidar Ecosystem modules.'
          )}
          actions={
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setStatusFilter('all');
                setHideSubscribed(false);
                onSearchChange('');
              }}
              className="inline-flex min-h-[40px] items-center rounded-xl bg-[#081525] dark:bg-[#08BCD4] px-4 text-sm font-bold text-white dark:text-[#081525] cursor-pointer"
            >
              {text('إعادة ضبط الفلاتر', 'Reset Filters')}
            </button>
          }
        />
      ) : (
        <div className="space-y-8">
          {availableList.length > 0 && (
            <section className="space-y-3.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#08BCD4]" />
                <h2 className="text-lg font-bold text-[#081525] dark:text-white">
                  {text(`الخدمات المتاحة والتجريبية (${availableList.length})`, `Available & Beta Services (${availableList.length})`)}
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {availableList.map(renderCard)}
              </div>
            </section>
          )}

          {upcomingList.length > 0 && (
            <section className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  <h2 className="text-lg font-bold text-[#081525] dark:text-white">
                    {text(`الخدمات القادمة والتكاملات المجدولة (${upcomingList.length})`, `Upcoming & Pending Integration (${upcomingList.length})`)}
                  </h2>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {text('لا تُفعّل للعملاء حتى اكتمال الربط الرسمي والاختبار', 'Unlocked only after official integration & QA')}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {upcomingList.map(renderCard)}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ── DETAILS MODAL ── */}
      {selectedSvc && registry.includes(selectedSvc) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#081525]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedSvc(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 shadow-2xl space-y-4"
          >
            {(() => {
              const ui = HUB_SERVICE_UI_META[selectedSvc.key];
              const Icon = ui.icon;
              const badge = getDisplayStatusMeta(selectedSvc.availabilityStatus, ar, subscribedSet.has(selectedSvc.key));
              const operational = isServiceOperational(selectedSvc.readiness, selectedSvc.availabilityStatus);
              const detailRoute = selectedSvc.publicDetailsRoute(locale);
              return (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#081525] text-[#4DD8E8]">
                        <Icon className="w-5 h-5" />
                      </span>
                      <div>
                        <h3 className="text-lg font-bold text-[#081525] dark:text-white">
                          {ar ? selectedSvc.labelAr : selectedSvc.labelEn}
                        </h3>
                        <StatusBadge label={badge.label} tone={badge.tone} withDot={badge.withDot} className="mt-1" />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedSvc(null)}
                      aria-label={text('إغلاق', 'Close')}
                      className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-[#132945] cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ar ? selectedSvc.purposeAr : selectedSvc.purposeEn}
                  </p>

                  <div className="rounded-xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-4 space-y-2">
                    <p className="text-xs font-bold text-[#081525] dark:text-white">
                      {text('أبرز الإمكانات:', 'Key capabilities:')}
                    </p>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      {(ar ? selectedSvc.highlightsAr : selectedSvc.highlightsEn).map((h, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#08BCD4] mt-0.5 shrink-0" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {!operational && (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200">
                      <Info className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        {ar
                          ? selectedSvc.integrationRequirements.providersAr
                          : selectedSvc.integrationRequirements.providersEn}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedSvc(null)}
                      className="inline-flex min-h-[40px] items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {text('إغلاق', 'Close')}
                    </button>
                    {detailRoute.includes('/hub/stores') ? (
                      <a
                        href={detailRoute}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-5 text-xs sm:text-sm font-bold text-[#081525]"
                      >
                        <span>{text('فتح صفحة الخدمة', 'Open Service Page')}</span>
                        <Arrow className="w-4 h-4" />
                      </a>
                    ) : (
                      <Link
                        href={detailRoute}
                        onClick={() => setSelectedSvc(null)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-5 text-xs sm:text-sm font-bold text-[#081525]"
                      >
                        <span>{text('فتح صفحة الخدمة', 'Open Service Page')}</span>
                        <Arrow className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
