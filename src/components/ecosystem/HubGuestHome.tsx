'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  Layers,
  Monitor,
  ShieldCheck,
  Sparkles,
  Store,
  Wrench,
} from 'lucide-react';
import { HUB_SERVICE_REGISTRY } from '../../../shared/hub-service-registry';
import { PageSectionHeader, StatusBadge } from '../../../shared/DaidarPrimitives';
import { HUB_SERVICE_UI_META, getDisplayStatusMeta } from './HubServiceIcons';

interface HubGuestHomeProps {
  locale: 'ar' | 'en';
  servicesHref: string;
  storesHref: string;
  systemsHref: string;
  customHref: string;
  loginHref: string;
  searchQuery?: string;
}

export function HubGuestHome({
  locale,
  servicesHref,
  storesHref,
  systemsHref,
  customHref,
  loginHref,
  searchQuery = '',
}: HubGuestHomeProps) {
  const ar = locale === 'ar';
  const text = (a: string, e: string) => (ar ? a : e);
  const Arrow = ar ? ArrowLeft : ArrowRight;

  const growthKeys = [
    'd_marketing',
    'd_analytics',
    'd_crm',
    'd_inbox',
    'd_ship',
    'd_pay',
    'd_ai',
    'd_community',
  ] as const;

  const growthItems = growthKeys
    .map((key) => HUB_SERVICE_REGISTRY.find((s) => s.key === key))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .filter((svc) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        svc.labelAr.toLowerCase().includes(q) ||
        svc.labelEn.toLowerCase().includes(q) ||
        svc.taglineAr.toLowerCase().includes(q) ||
        svc.taglineEn.toLowerCase().includes(q)
      );
    });

  return (
    <div className="space-y-10">
      {/* ── HERO SECTION (Section 11 Approved Copy + Original Ecosystem Architecture Visual) ── */}
      <section className="relative overflow-hidden rounded-[24px] border border-slate-200/80 dark:border-[#1E3A5F] bg-gradient-to-br from-[#081525] via-[#0C2034] to-[#102A40] text-white p-6 sm:p-8 lg:p-10 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(rgba(77, 216, 232, 0.14) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Copy Column */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#4DD8E8]/30 bg-[#08BCD4]/10 px-3.5 py-1.5 text-xs font-semibold text-[#4DD8E8]">
              <Layers className="w-3.5 h-3.5" />
              <span>{text('منظومة دعيدر هب الموحدة للأعمال', 'Daidar Unified Business Ecosystem')}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-white leading-[1.35]">
              {text(
                'كل ما يحتاجه مشروعك للنمو، في مكان واحد',
                'Everything your business needs to grow, in one place'
              )}
            </h1>

            <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed max-w-2xl">
              {text(
                'متجرك الإلكتروني، أنظمة إدارة أعمالك، وأدوات نمو مشروعك، ضمن منظومة رقمية متكاملة بحساب واحد.',
                'Your online store, business management systems, and growth tools — unified in one digital ecosystem with a single account.'
              )}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={loginHref+'?mode=signup'}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525] transition-colors shadow-xs"
              >
                <span>{text('إنشاء حساب مجاني', 'Create free account')}</span>
                <Arrow className="w-4 h-4" />
              </Link>
              <Link
                href={servicesHref}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] hover:bg-white/[0.12] px-5 text-sm font-semibold text-white transition-colors"
              >
                <Compass className="w-4 h-4 text-[#4DD8E8]" />
                <span>{text('استكشف الخدمات', 'Explore Services')}</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                {text('حساب واحد لكل خدمات دعيدر', 'One account across all Daidar services')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                {text('تجربة متجري 14 يومًا بدون عمولة', '14-day Matjari trial with 0% commission')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                {text('دعم عربي وإنجليزي كامل', 'Full Arabic & English support')}
              </span>
            </div>
          </div>

          {/* Original Architectural Ecosystem Connection Visual (No People Photos / No Clutter) */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-[#071426]/85 p-5 shadow-lg space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#08BCD4] text-[#081525] font-bold text-sm">
                    DH
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white leading-tight">
                      {text('حساب D_hub الموحد', 'Daidar Single Account')}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {text('دخول واحد · اشتراكات مركزية · عزل كامل للبيانات', 'SSO · Central Plans · Tenant Isolation')}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {text('متصل', 'Live')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  {
                    icon: Store,
                    title: text('متجري', 'D Store'),
                    sub: text('5 ثيمات · 0% عمولة', '5 themes · 0% fee'),
                    status: text('متاح', 'Live'),
                    accent: 'text-[#4DD8E8] bg-[#08BCD4]/15',
                  },
                  {
                    icon: Monitor,
                    title: text('دعيدر فلو', 'D Flow'),
                    sub: text('نقطة بيع ومخزون', 'POS & Inventory'),
                    status: text('متاح', 'Live'),
                    accent: 'text-sky-300 bg-sky-500/15',
                  },
                  {
                    icon: Wrench,
                    title: text('أدوات دعيدر', 'D Tools'),
                    sub: text('20 أداة مجانية', '20 Free Tools'),
                    status: text('مجاني', 'Free'),
                    accent: 'text-emerald-300 bg-emerald-500/15',
                  },
                  {
                    icon: BarChart3,
                    title: text('التحليلات والتسويق', 'Analytics & Deals'),
                    sub: text('كوبونات · تقارير CSV', 'Coupons · CSV Reports'),
                    status: text('مفعّل', 'Active'),
                    accent: 'text-amber-300 bg-amber-500/15',
                  },
                ].map((node, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-white/10 bg-white/[0.04] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`grid h-8 w-8 place-items-center rounded-lg ${node.accent}`}>
                        <node.icon className="w-4 h-4" />
                      </span>
                      <span className="text-[10px] font-semibold text-slate-300 rounded-full bg-white/10 px-2 py-0.5">
                        {node.status}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{node.title}</p>
                      <p className="text-[11px] text-slate-400">{node.sub}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <ShieldCheck className="w-4 h-4 text-[#4DD8E8]" />
                  {text('باقات واضحة تبدأ من 200 ج.م / شهريًا', 'Clear plans starting from 200 EGP/mo')}
                </span>
                <a href={loginHref} className="font-bold text-[#4DD8E8] hover:underline shrink-0">
                  {text('دخول', 'Sign in')}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CORE SERVICES (3 Pillars with Real Mini Product Previews) ── */}
      <section className="space-y-4">
        <PageSectionHeader
          title={text('الخدمات الأساسية في منظومة دعيدر', 'Core Services in Daidar Ecosystem')}
          subtitle={text(
            'ابدأ بالمنتج المناسب لمرحلة مشروعك، ووسّع أدواتك من نفس الحساب وقتما تحتاج.',
            'Start with the right product for your business stage and expand seamlessly from the same account.'
          )}
          action={
            <Link
              href={servicesHref}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#066C7F] dark:text-[#4DD8E8] hover:underline"
            >
              <span>{text('عرض كل الخدمات (16)', 'View all 16 services')}</span>
              <Arrow className="w-4 h-4" />
            </Link>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* 1. Matjari / D Store */}
          <article className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 flex flex-col justify-between gap-5 shadow-xs hover:shadow-md transition-shadow">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#081525] text-[#4DD8E8] shrink-0">
                    <Store className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-[#081525] dark:text-white">
                      {text('متجري · D Store', 'Matjari · D Store')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {text('منصة التجارة الإلكترونية', 'E-Commerce Platform')}
                    </p>
                  </div>
                </div>
                <StatusBadge label={text('متاح الآن', 'Available')} tone="success" withDot />
              </div>

              {/* Calm Mini Product Preview */}
              <div className="rounded-xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>{text('5 ثيمات احترافية + PWA', '5 Storefront Themes + PWA')}</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    {text('0% عمولة مبيعات', '0% Commission')}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { k: text('التجربة', 'Trial'), v: text('14 يومًا', '14 Days') },
                    { k: text('الباقة الأساسية', 'Basic Plan'), v: text('200 ج.م', '200 EGP') },
                    { k: text('التخصيص', 'Branding'), v: text('دومين خاص', 'Custom Domain') },
                  ].map((m, idx) => (
                    <div key={idx} className="rounded-lg bg-white dark:bg-[#0D1E33] border border-slate-200/70 dark:border-[#1E3A5F] p-2 text-center">
                      <span className="block text-[10px] text-slate-500 dark:text-slate-400">{m.k}</span>
                      <span className="block text-xs font-bold text-[#081525] dark:text-white mt-0.5">{m.v}</span>
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {text(
                  'أطلق متجرك خلال دقائق برابط خاص وQR Code، استقبل الطلبات مباشرة وأدر المنتجات والكوبونات والتقييمات من لوحة موحدة.',
                  'Launch your store in minutes with a dedicated link and QR code. Manage products, coupons, reviews, and orders in one dashboard.'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-[#1E3A5F]">
              <a
                href={storesHref}
                className="flex-1 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-sm font-bold text-[#081525] transition-colors"
              >
                <span>{text('ابدأ مجانًا', 'Start Free')}</span>
                <Arrow className="w-4 h-4" />
              </a>
              <a
                href={storesHref + '?view=explore_stores'}
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] hover:bg-slate-50 dark:hover:bg-[#1A3558] px-4 text-xs font-semibold text-[#081525] dark:text-slate-100 transition-colors"
              >
                {text('معاينة المتاجر', 'Preview')}
              </a>
            </div>
          </article>

          {/* 2. D Flow */}
          <article className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 flex flex-col justify-between gap-5 shadow-xs hover:shadow-md transition-shadow">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#081525] text-sky-300 shrink-0">
                    <Monitor className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-[#081525] dark:text-white">
                      {text('دعيدر فلو · D Flow', 'Daidar Flow · D Flow')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {text('المبيعات والمخزون والفواتير', 'POS, Inventory & Invoicing')}
                    </p>
                  </div>
                </div>
                <StatusBadge label={text('متاح الآن', 'Available')} tone="success" withDot />
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>{text('مصمّم للمحلات والفروع', 'Built for Retail & Branches')}</span>
                  <span className="text-[#066C7F] dark:text-[#4DD8E8] font-bold">Windows Desktop</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(ar
                    ? ['محل ملابس', 'سوبر ماركت', 'أدوات كهربائية', 'قطع غيار']
                    : ['Apparel', 'Supermarket', 'Electrical', 'Spare Parts']
                  ).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg bg-white dark:bg-[#0D1E33] border border-slate-200/70 dark:border-[#1E3A5F] px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {text(
                  'أدر نقطة البيع، المشتريات، حركة المخزون، وحسابات العملاء والموردين بدقة واستقرار يومي مع متابعة اشتراكك عبر دعيدر هب.',
                  'Manage POS billing, purchases, inventory stock, and customer/supplier ledgers reliably with centralized Hub subscription control.'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-[#1E3A5F]">
              <Link
                href={systemsHref}
                className="flex-1 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#081525] dark:bg-[#132945] hover:bg-[#102A40] dark:hover:bg-[#1A3558] px-4 text-sm font-bold text-white transition-colors"
              >
                <span>{text('استكشف دعيدر فلو', 'Explore D Flow')}</span>
                <Arrow className="w-4 h-4" />
              </Link>
            </div>
          </article>

          {/* 3. Custom Systems & Consulting */}
          <article className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 flex flex-col justify-between gap-5 shadow-xs hover:shadow-md transition-shadow">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#081525] text-amber-300 shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-[#081525] dark:text-white">
                      {text('الأنظمة والخدمات المخصصة', 'Custom Systems & Services')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {text('حلول مفصّلة لشركتك', 'Tailored Software Solutions')}
                    </p>
                  </div>
                </div>
                <StatusBadge label={text('حسب الطلب', 'On Request')} tone="gold" />
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-3.5 space-y-2">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {text('يشمل التطوير والدعم المستمر:', 'Includes development & ongoing ops:')}
                </p>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#08BCD4] shrink-0" />
                    <span>{text('مواقع الشركات وبوابات الخدمات', 'Corporate websites & client portals')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#08BCD4] shrink-0" />
                    <span>{text('أنظمة إدارة داخلية مخصصة', 'Custom ERP / internal business systems')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#08BCD4] shrink-0" />
                    <span>{text('استشارات تقنية وإدارة الأنظمة', 'Technical consulting & managed support')}</span>
                  </li>
                </ul>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {text(
                  'إذا كان لمشروعك متطلبات خاصة تتجاوز الباقات الجاهزة، ندرس احتياجك ونبني النظام الأنسب بتكلفة واضحة ومرحلية.',
                  'When your workflow goes beyond standard packages, our engineering team designs and delivers a tailored solution.'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-[#1E3A5F]">
              <Link
                href={customHref}
                className="flex-1 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#B8892D] hover:bg-[#CCA043] px-4 text-sm font-bold text-[#081525] transition-colors"
              >
                <span>{text('اطلب خدمة أو استشارة', 'Request Consultation')}</span>
                <Arrow className="w-4 h-4" />
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* ── GROWTH TOOLS OVERVIEW (Honest Real Status Per Module) ── */}
      <section className="space-y-4">
        <PageSectionHeader
          title={text('أدوات النمو والتشغيل المتكاملة', 'Integrated Growth & Operations Modules')}
          subtitle={text(
            'رؤية شفافة لحالة كل وحدة داخل منظومة دعيدر: المتاح الآن، التجريبي، والوحدات الجارية للتكامل.',
            'Transparent readiness across every module in Daidar Ecosystem: live today, in beta, or pending provider integration.'
          )}
          action={
            <Link
              href={servicesHref}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] hover:border-[#08BCD4] px-3.5 text-xs font-bold text-[#081525] dark:text-slate-100"
            >
              <span>{text('دليل الخدمات الكامل', 'Full Service Catalog')}</span>
              <Arrow className="w-3.5 h-3.5" />
            </Link>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {growthItems.map((svc) => {
            const ui = HUB_SERVICE_UI_META[svc.key];
            const Icon = ui.icon;
            const badge = getDisplayStatusMeta(ui.displayStatus, ar);
            return (
              <Link
                key={svc.key}
                href={svc.publicDetailsRoute(locale)}
                className="group rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 flex flex-col justify-between gap-3 hover:border-[#08BCD4] hover:shadow-sm transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 dark:bg-[#132945] text-[#081525] dark:text-[#4DD8E8] group-hover:bg-cyan-50 dark:group-hover:bg-[#08BCD4]/15 transition-colors">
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
                  <span>
                    {svc.availabilityStatus === 'available' || svc.availabilityStatus === 'beta'
                      ? text('استكشف الخدمة', 'Explore service')
                      : text('عرض التفاصيل', 'View details')}
                  </span>
                  <Arrow className="w-3.5 h-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── CLEAN FINAL CTA ── */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xs">
        <div className="space-y-1.5 max-w-xl">
          <h2 className="text-xl font-bold text-[#081525] dark:text-white">
            {text('جاهز لتنظيم مشروعك بحساب واحد؟', 'Ready to unify your business in one account?')}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {text(
              'أنشئ حسابك المجاني في دعيدر هب للبدء فورًا في متجري أو متابعة اشتراكاتك وخدماتك من مكان واحد.',
              'Create your free Daidar Hub account to launch Matjari or manage all your services from a single workspace.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href={loginHref}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#081525] dark:bg-[#08BCD4] hover:bg-[#102A40] dark:hover:bg-[#4DD8E8] px-6 text-sm font-bold text-white dark:text-[#081525] transition-colors"
          >
            <span>{text('إنشاء حساب / تسجيل الدخول', 'Create Account / Sign In')}</span>
            <Arrow className="w-4 h-4" />
          </a>
          <a
            href={servicesHref}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] hover:border-[#08BCD4] px-5 text-sm font-semibold text-[#081525] dark:text-slate-100 transition-colors"
          >
            {text('استكشف الخدمات', 'Explore Services')}
          </a>
        </div>
      </section>
    </div>
  );
}
