'use client'

import Link from 'next/link'
import clsx from 'clsx'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Cloud,
  ExternalLink,
  Globe,
  GraduationCap,
  Layers,
  Monitor,
  Plane,
  Settings2,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react'
import { getTranslations } from '@/locales'
import type { Locale, Project, ProjectShowcaseType } from '@/types'

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  website: Globe,
  booking: Plane,
  education: GraduationCap,
  system: Settings2,
  desktop: Monitor,
  ecommerce: ShoppingBag,
  saas: Cloud,
}

export function resolveShowcaseType(project: Project): ProjectShowcaseType {
  if (project.showcaseType) return project.showcaseType
  if (project.category === 'desktop') return 'desktop_mock'
  if (project.category === 'system') return 'dashboard_mock'
  if (project.category === 'saas' || project.isOwnProduct) return 'saas_mock'
  return 'web_mock'
}

export function getCategoryLabel(locale: Locale, category: Project['category']): string {
  const t = getTranslations(locale)
  const map = t.portfolio.categories as Record<string, string>
  return map[category] || (locale === 'ar' ? 'مشروع برمجي' : 'Software Project')
}

export function getDeliveryBadge(locale: Locale, status?: Project['deliveryStatus']): string | null {
  const isAr = locale === 'ar'
  switch (status) {
    case 'completed':
      return isAr ? 'مُنفّذ ويعمل فعليًا' : 'Live & Delivered'
    case 'in_progress':
      return isAr ? 'قيد التطوير' : 'In Progress'
    case 'draft_content':
      return isAr ? 'تفاصيل قيد التحديث' : 'Details Updating'
    default:
      return null
  }
}

/**
 * Renders an authentic device-appropriate showcase frame for a project:
 * - web_mock: Laptop + optional floating Mobile frame with real screenshots
 * - desktop_mock: Windows Desktop Application window chrome (never shown as a website!)
 * - dashboard_mock: Enterprise Software multi-panel showcase (zero fake financial metrics)
 * - saas_mock: Modern SaaS multi-surface product frame
 */
export function ProjectDeviceVisual({
  project,
  locale,
  large = false,
}: {
  project: Project
  locale: Locale
  large?: boolean
}) {
  const isAr = locale === 'ar'
  const showcase = resolveShowcaseType(project)
  const title = isAr ? project.titleAr : project.titleEn
  const categoryLabel = getCategoryLabel(locale, project.category)
  const CatIcon = CATEGORY_ICONS[project.category] || Layers
  const features = (isAr ? project.featuresAr : project.featuresEn).slice(0, 4)
  const hasRealImage = Boolean(project.image)
  const mobileShot = project.gallery?.find((g) => g.kind === 'mobile')?.url || null
  const clientLabel = isAr ? project.clientNameAr : project.clientNameEn || project.clientNameAr

  // 1. WINDOWS DESKTOP APPLICATION MOCKUP (Al-Saha Desktop, Daidar Flow)
  if (showcase === 'desktop_mock') {
    return (
      <div
        className={clsx(
          'relative w-full overflow-hidden bg-gradient-to-br from-[#081525] via-[#0e223d] to-[#112f54] p-4 sm:p-5',
          large ? 'min-h-[290px] sm:min-h-[360px] flex items-center' : 'aspect-[16/10] flex items-center'
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -end-12 h-40 w-40 rounded-full bg-[#08bde1]/20 blur-3xl"
        />

        {/* Windows App Window Chrome */}
        <div className="relative w-full rounded-xl border border-white/15 bg-[#0b1b30] shadow-[0_18px_42px_rgba(0,0,0,0.45)] overflow-hidden">
          {/* Windows Titlebar */}
          <div className="flex items-center justify-between gap-2 bg-[#071222] border-b border-white/10 px-3 py-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-5 w-5 rounded bg-[#08bde1]/20 border border-[#08bde1]/40 text-[#08bde1] grid place-items-center shrink-0">
                <Monitor size={11} />
              </span>
              <span className="text-[11px] font-extrabold text-white/90 truncate">{title}</span>
              <span className="hidden sm:inline-block rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-mono text-[#7ad9f5]">
                Windows App
              </span>
            </div>
            {/* Authentic Windows Minimize / Maximize / Close glyphs */}
            <div className="flex items-center gap-2 text-[10px] text-white/60 font-mono shrink-0" aria-hidden="true">
              <span>—</span>
              <span>□</span>
              <span>×</span>
            </div>
          </div>

          {hasRealImage ? (
            <div className="aspect-[16/9] w-full bg-[#081525] overflow-hidden">
              <img
                src={project.image || undefined}
                alt={title}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
              />
            </div>
          ) : (
            <div className="grid grid-cols-12 min-h-[168px] sm:min-h-[190px] text-white">
              {/* Desktop Sidebar */}
              <div className="col-span-4 bg-[#081525] border-e border-white/10 p-3 space-y-1.5">
                <div className="text-[9px] font-extrabold uppercase tracking-wider text-[#08bde1] mb-2">
                  {isAr ? 'وحدات التطبيق' : 'App Modules'}
                </div>
                {(features.length
                  ? features
                  : isAr
                    ? ['إدارة العملاء', 'الرحلات والبرامج', 'تسكين الغرف', 'الحسابات والأقساط']
                    : ['Clients', 'Trips & Programs', 'Rooming', 'Installments']
                ).map((item, idx) => (
                  <div
                    key={item}
                    className={clsx(
                      'rounded-lg px-2 py-1.5 text-[10px] font-bold truncate',
                      idx === 0
                        ? 'bg-[#08bde1]/20 text-[#7fe3fb] border border-[#08bde1]/35'
                        : 'text-white/70 bg-white/5'
                    )}
                  >
                    {item}
                  </div>
                ))}
              </div>
              {/* Desktop Workspace */}
              <div className="col-span-8 p-3.5 flex flex-col justify-between bg-gradient-to-br from-[#0e223d] to-[#09182c]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black text-white">
                    {isAr ? 'واجهة سطح مكتب مخصصة لـ Windows' : 'Native Windows Workspace'}
                  </span>
                  <span className="rounded-full bg-white/10 border border-white/15 px-2 py-0.5 text-[9px] font-bold text-[#9fd7f9]">
                    {isAr ? 'عرض معماري' : 'Architecture View'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 my-3">
                  {(isAr
                    ? ['بيانات مركزية منظمة', 'بحث فوري وسريع', 'متابعة المدفوعات', 'تشغيل مستقر يوميًا']
                    : ['Central Records', 'Instant Search', 'Payment Tracking', 'Daily Reliability']
                  ).map((box) => (
                    <div
                      key={box}
                      className="rounded-lg bg-white/8 border border-white/10 px-2.5 py-2 text-[10px] font-bold text-sky-100/90 flex items-center gap-1.5"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#08bde1] shrink-0" />
                      <span className="truncate">{box}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[9.5px] text-white/55 border-t border-white/10 pt-2">
                  <span>{isAr ? 'تطبيق Windows مستقل عن الموقع' : 'Standalone Windows Desktop App'}</span>
                  <span className="font-mono text-[#08bde1]">Desktop</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Floating Category Badge */}
        <span className="absolute top-3 start-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-[#081525]/90 border border-white/15 px-3 py-1 text-[11px] font-extrabold text-white backdrop-blur-md shadow-sm">
          <CatIcon size={12} className="text-[#08bde1]" />
          {categoryLabel}
        </span>
      </div>
    )
  }

  // 2. ENTERPRISE SOFTWARE / ERP / MANAGEMENT SHOWCASE (Spark ERP, Etqan System, El Kayan CRM)
  if (showcase === 'dashboard_mock') {
    return (
      <div
        className={clsx(
          'relative w-full overflow-hidden bg-gradient-to-br from-[#081525] via-[#0c2340] to-[#0d3357] p-4 sm:p-5',
          large ? 'min-h-[290px] sm:min-h-[360px] flex items-center' : 'aspect-[16/10] flex items-center'
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -start-10 h-44 w-44 rounded-full bg-[#0088c2]/25 blur-3xl"
        />

        <div className="relative w-full rounded-2xl border border-white/15 bg-[#0a1b30]/95 shadow-[0_18px_42px_rgba(0,0,0,0.4)] overflow-hidden">
          {/* Enterprise Top Bar */}
          <div className="flex items-center justify-between gap-2 bg-[#071322] border-b border-white/10 px-3.5 py-2">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#08bde1]" />
              <span className="text-[10.5px] font-extrabold text-white/90 truncate">
                {clientLabel || title}
              </span>
            </div>
            <span className="rounded-full bg-[#08bde1]/15 border border-[#08bde1]/35 px-2 py-0.5 text-[9px] font-black text-[#7be2fa]">
              Enterprise System
            </span>
          </div>

          {hasRealImage ? (
            <div className="aspect-[16/9] w-full bg-[#081525] overflow-hidden">
              <img
                src={project.image || undefined}
                alt={title}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
              />
            </div>
          ) : (
            <div className="p-3.5 sm:p-4 space-y-3 text-white">
              {/* Multi-module showcase cards (no fake financial numbers!) */}
              <div className="grid grid-cols-3 gap-2">
                {(features.length
                  ? features.slice(0, 3)
                  : isAr
                    ? ['إدارة المشاريع', 'الموردون والمقاولون', 'الحسابات والتقارير']
                    : ['Projects', 'Suppliers', 'Reports']
                ).map((mod, i) => (
                  <div
                    key={mod}
                    className={clsx(
                      'rounded-xl border p-2.5 space-y-1.5',
                      i === 0
                        ? 'bg-[#0088c2]/20 border-[#08bde1]/40'
                        : 'bg-white/6 border-white/10'
                    )}
                  >
                    <div className="flex items-center gap-1 text-[#08bde1]">
                      {i === 0 ? <Layers size={12} /> : i === 1 ? <Users size={12} /> : <Building2 size={12} />}
                      <span className="text-[9px] font-mono opacity-80">0{i + 1}</span>
                    </div>
                    <div className="text-[10px] font-extrabold text-white leading-snug line-clamp-2">
                      {mod}
                    </div>
                  </div>
                ))}
              </div>

              {/* Clean schematic workflow strip */}
              <div className="rounded-xl bg-white/6 border border-white/10 p-2.5 flex items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="text-[10px] font-extrabold text-sky-100 truncate">
                    {isAr ? 'لوحة إدارة مركزية وصلاحيات منظمة' : 'Centralized Management & Permissions'}
                  </div>
                  <div className="text-[9px] text-sky-200/70">
                    {isAr
                      ? 'هيكل النظام — الصور الحقيقية للواجهات تُرفع من لوحة الإدارة دون كشف بيانات سرية'
                      : 'System overview — sanitized screenshots managed directly via Admin'}
                  </div>
                </div>
                <span className="shrink-0 rounded-lg bg-[#08bde1]/20 border border-[#08bde1]/35 px-2.5 py-1 text-[9.5px] font-mono font-bold text-[#7fe3fb]">
                  ERP / Ops
                </span>
              </div>
            </div>
          )}
        </div>

        <span className="absolute top-3 start-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-[#081525]/90 border border-white/15 px-3 py-1 text-[11px] font-extrabold text-white backdrop-blur-md shadow-sm">
          <CatIcon size={12} className="text-[#08bde1]" />
          {categoryLabel}
        </span>
      </div>
    )
  }

  // 3. WEBSITES & SAAS SHOWCASE (Side-by-side Desktop + Mobile Mockup — zero overlap)
  return (
    <div
      className={clsx(
        'relative w-full overflow-hidden bg-gradient-to-br from-[#edf8fc] via-[#e4f2fa] to-[#d6ebf7] dark:from-[#081525] dark:via-[#0d223d] dark:to-[#112f54] px-3.5 pb-3.5 pt-11 sm:px-5 sm:pb-5 sm:pt-12',
        large ? 'min-h-[290px] sm:min-h-[360px] flex items-end' : 'aspect-[16/10] flex items-end'
      )}
    >
      <div className={clsx('relative w-full flex items-end', mobileShot ? 'gap-2.5 sm:gap-3.5' : '')}>
        {/* Desktop Browser Frame */}
        <div className="relative flex-1 min-w-0 rounded-xl sm:rounded-2xl border border-[#c5dced] dark:border-white/15 bg-[#081525] shadow-[0_16px_36px_rgba(8,21,37,0.16)] overflow-hidden">
          {/* Minimal Browser Chrome */}
          <div className="flex items-center justify-between gap-2 bg-[#0c1e34] border-b border-white/10 px-2.5 sm:px-3 py-1.5">
            <div className="flex items-center gap-1" aria-hidden="true">
              <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-white/25" />
              <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-white/25" />
              <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-white/25" />
            </div>
            <span dir="ltr" className="text-[9px] sm:text-[9.5px] font-mono text-sky-200/75 truncate max-w-[75%]">
              {project.link ? project.link.replace(/^https?:\/\//, '').replace(/\/$/, '') : project.slug}
            </span>
            <span className="w-3" />
          </div>

          <div className="aspect-[16/10] w-full bg-[#081525] overflow-hidden">
            {hasRealImage ? (
              <img
                src={project.image || undefined}
                alt={title}
                loading="lazy"
                className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
              />
            ) : (
              <div className="h-full w-full p-5 flex flex-col justify-between bg-gradient-to-br from-[#081525] via-[#0e2644] to-[#0f3860] text-white">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#08bde1]/20 border border-[#08bde1]/35 px-2.5 py-0.5 text-[10px] font-extrabold text-[#7fe3fb]">
                    {categoryLabel}
                  </span>
                  <span className="text-[10px] font-mono text-white/55">Responsive Web</span>
                </div>
                <div>
                  <div className="text-sm sm:text-base font-black text-white mb-1.5 line-clamp-1">{title}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {features.slice(0, 3).map((f) => (
                      <span
                        key={f}
                        className="rounded-lg bg-white/10 border border-white/10 px-2 py-1 text-[9.5px] font-bold text-sky-100/90"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="text-[9.5px] text-sky-200/65">
                  {isAr ? 'معاينة هيكلية — بانتظار رفع لقطات الموقع من لوحة الإدارة' : 'Structure view — live screenshots pending upload'}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Clean Side-by-Side Mobile Phone Frame (Exact 9:19 ratio, zero overlap or cropping) */}
        {mobileShot && (
          <div
            className={clsx(
              'shrink-0 rounded-[14px] border-[3px] border-[#081525] bg-[#081525] shadow-[0_14px_30px_rgba(8,21,37,0.28)] overflow-hidden transition-transform duration-500 group-hover:-translate-y-1',
              large ? 'w-[22%] max-w-[112px]' : 'w-[21%] min-w-[62px] max-w-[90px]'
            )}
          >
            <div className="h-2 bg-[#081525] flex items-center justify-center">
              <span className="h-[2.5px] w-5 rounded-full bg-white/25" />
            </div>
            <div className="aspect-[9/19] w-full overflow-hidden bg-[#081525]">
              <img
                src={mobileShot}
                alt={`${title} — ${isAr ? 'عرض الموبايل' : 'Mobile view'}`}
                loading="lazy"
                className="w-full h-full object-contain object-top bg-[#081525]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Floating Category Badge */}
      <span className="absolute top-2.5 start-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-[#081525]/90 border border-white/15 px-3 py-1 text-[10.5px] font-extrabold text-white backdrop-blur-md shadow-sm">
        <CatIcon size={12} className="text-[#08bde1]" />
        {categoryLabel}
      </span>
    </div>
  )
}

/**
 * Premium Project Showcase Card matching the new DAIDAR visual identity
 * (#081525 navy, #08bde1 cyan, #0088c2 blue, #f6f8fa paper, #dfe7ed border)
 */
export function ProjectMockupCard({
  project,
  locale,
  featured = false,
}: {
  project: Project
  locale: Locale
  featured?: boolean
}) {
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const title = isAr ? project.titleAr : project.titleEn
  const description = isAr ? project.descriptionAr : project.descriptionEn
  const clientName = isAr ? project.clientNameAr : project.clientNameEn || project.clientNameAr
  const highlights = (isAr ? project.featuresAr : project.featuresEn).slice(0, 3)
  const deliveryBadge = getDeliveryBadge(locale, project.deliveryStatus)
  const detailsHref = `/${locale}/portfolio/${project.slug}`

  if (featured) {
    return (
      <article className="group rounded-[26px] bg-white dark:bg-[#0c1d35] border border-[#dfe7ed] dark:border-[#1b3457] overflow-hidden shadow-[0_14px_38px_rgba(8,21,37,0.06)] hover:border-[#08bde1]/60 hover:shadow-[0_22px_48px_rgba(8,189,225,0.12)] transition-all duration-300">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6">
            <ProjectDeviceVisual project={project} locale={locale} large />
          </div>

          <div className="lg:col-span-6 p-6 sm:p-8 lg:p-9 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#edf8fc] dark:bg-[#102644] border border-[#c6eaf7] dark:border-[#1f406b] px-3 py-1 text-[11px] font-extrabold text-[#0088c2] dark:text-[#08bde1]">
                  <Sparkles size={12} />
                  {isAr ? 'مشروع مميز' : 'Featured Project'}
                </span>
                {deliveryBadge && (
                  <span className="rounded-full bg-[#f6f8fa] dark:bg-white/10 border border-[#dfe7ed] dark:border-white/15 px-2.5 py-1 text-[11px] font-bold text-[#64768a] dark:text-sky-200">
                    {deliveryBadge}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 mb-3">
                {project.logo && (
                  <img
                    src={project.logo}
                    alt={clientName || title}
                    className="h-10 w-10 rounded-xl border border-[#dfe7ed] dark:border-white/15 bg-white p-1 object-contain shrink-0"
                  />
                )}
                <div>
                  {clientName && (
                    <div className="text-xs font-extrabold text-[#0088c2] dark:text-[#08bde1]">
                      {clientName}
                    </div>
                  )}
                  <h3 className="text-2xl sm:text-[26px] font-black text-[#081525] dark:text-[#f0f7ff] leading-snug">
                    {title}
                  </h3>
                </div>
              </div>

              <p className="text-sm sm:text-[15px] text-[#64768a] dark:text-[#9cb8d6] leading-relaxed mb-5 line-clamp-3">
                {description}
              </p>

              {highlights.length > 0 && (
                <ul className="space-y-2 mb-6">
                  {highlights.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2.5 text-sm font-bold text-[#11263c] dark:text-[#e3effb]"
                    >
                      <CheckCircle2 size={16} className="text-[#08bde1] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-5 border-t border-[#dfe7ed] dark:border-[#1a3457]">
              <Link
                href={detailsHref}
                className="inline-flex items-center gap-2 rounded-full bg-[#081525] dark:bg-[#08bde1] hover:bg-[#11263c] dark:hover:bg-[#00a6c7] px-5 py-2.5 text-sm font-black text-white dark:text-[#081525] transition-all"
              >
                <span>{isAr ? 'استكشف المشروع' : 'Explore Project'}</span>
                <ArrowIcon size={15} />
              </Link>

              {project.link && (
                <a
                  href={project.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[#dfe7ed] dark:border-[#21416d] bg-[#f6f8fa] dark:bg-[#102644] hover:border-[#08bde1] hover:text-[#0088c2] px-4 py-2.5 text-sm font-extrabold text-[#11263c] dark:text-[#e8f0fb] transition-all"
                >
                  <span>{isAr ? 'زيارة الموقع' : 'Visit Website'}</span>
                  <ExternalLink size={14} />
                </a>
              )}
            </div>
          </div>
        </div>
      </article>
    )
  }

  return (
    <article className="group h-full flex flex-col rounded-[24px] bg-white dark:bg-[#0c1d35] border border-[#dfe7ed] dark:border-[#1b3457] overflow-hidden shadow-[0_8px_26px_rgba(8,21,37,0.04)] hover:-translate-y-1 hover:border-[#08bde1]/60 hover:shadow-[0_18px_42px_rgba(8,189,225,0.12)] transition-all duration-300">
      <Link href={detailsHref} aria-label={title} className="block">
        <ProjectDeviceVisual project={project} locale={locale} />
      </Link>

      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {project.logo && (
                <img
                  src={project.logo}
                  alt={clientName || title}
                  className="h-8 w-8 rounded-lg border border-[#dfe7ed] dark:border-white/15 bg-white p-1 object-contain shrink-0"
                />
              )}
              <div className="min-w-0">
                {clientName && (
                  <div className="text-[11px] font-extrabold text-[#0088c2] dark:text-[#08bde1] truncate">
                    {clientName}
                  </div>
                )}
                <Link href={detailsHref}>
                  <h3 className="text-base sm:text-lg font-black text-[#081525] dark:text-[#f0f7ff] group-hover:text-[#0088c2] dark:group-hover:text-[#08bde1] transition-colors leading-snug line-clamp-2">
                    {title}
                  </h3>
                </Link>
              </div>
            </div>
            {deliveryBadge && (
              <span className="shrink-0 rounded-full bg-[#f6f8fa] dark:bg-white/10 border border-[#dfe7ed] dark:border-white/10 px-2.5 py-0.5 text-[10px] font-bold text-[#64768a] dark:text-sky-200">
                {deliveryBadge}
              </span>
            )}
          </div>

          <p className="text-xs sm:text-sm text-[#64768a] dark:text-[#9cb8d6] leading-relaxed line-clamp-2 mb-4">
            {description}
          </p>

          {highlights.length > 0 && (
            <ul className="space-y-1.5 mb-5">
              {highlights.slice(0, 3).map((feat) => (
                <li
                  key={feat}
                  className="flex items-start gap-2 text-xs font-bold text-[#11263c] dark:text-[#bfd6ee]"
                >
                  <CheckCircle2 size={14} className="text-[#08bde1] shrink-0 mt-0.5" />
                  <span className="line-clamp-1">{feat}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="pt-4 border-t border-[#edf2f7] dark:border-[#173052] flex items-center justify-between gap-2">
          <Link
            href={detailsHref}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#081525] dark:bg-[#08bde1] hover:bg-[#11263c] dark:hover:bg-[#00a6c7] px-4 py-2 text-xs font-black text-white dark:text-[#081525] transition-all"
          >
            <span>{isAr ? 'استكشف المشروع' : 'Explore Project'}</span>
            <ArrowIcon size={13} />
          </Link>

          {project.link && (
            <a
              href={project.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-extrabold text-[#64768a] dark:text-[#9cb8d6] hover:text-[#0088c2] dark:hover:text-[#08bde1] transition-colors"
            >
              <span>{isAr ? 'زيارة الموقع' : 'Visit Site'}</span>
              <ExternalLink size={12} />
            </a>
          )}
        </div>
      </div>
    </article>
  )
}
