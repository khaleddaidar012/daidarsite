'use client'

import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cloud,
  ExternalLink,
  Globe,
  Layers,
  Package,
  Settings2,
  Ship,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react'
import clsx from 'clsx'
import { useProjects } from '@/components/portfolio/useProjects'
import { getTranslations } from '@/locales'
import { getPublishedProjects } from '@/data/projects'
import type { Locale, Project } from '@/types'
import { ScrollReveal, SpotlightCard } from '@/components/motion/MotionPrimitives'

interface PortfolioPreviewProps {
  locale: Locale
}

const categoryIcons: Record<string, React.ElementType> = {
  website: Globe,
  ecommerce: ShoppingBag,
  system: Settings2,
  saas: Cloud,
}

/** Bespoke illustrated UI mockup for projects without a captured screenshot */
function DomainVisualPreview({ project, isAr }: { project: Project; isAr: boolean }) {
  const key = `${project.slug} ${project.titleEn} ${project.titleAr}`.toLowerCase()
  const isLogistics = key.includes('nile') || key.includes('logistic') || key.includes('شحن')
  const isErp = key.includes('erp') || key.includes('spark') || key.includes('هندس')
  const isCrm = key.includes('crm') || key.includes('kayan') || key.includes('عملاء')

  return (
    <div className="relative h-full w-full bg-gradient-to-br from-[#071B33] via-[#0d2c52] to-[#103C68] p-4 sm:p-5 text-white flex flex-col justify-between overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -end-10 h-36 w-36 rounded-full bg-[#38D5FF]/20 blur-2xl"
      />

      {/* Mock Browser Chrome */}
      <div className="relative flex items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-400/80" />
          <span className="h-2 w-2 rounded-full bg-amber-400/80" />
          <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
        </div>
        <span className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[10px] font-bold text-[#9fd7f9]">
          {isAr ? 'معاينة توضيحية للنظام' : 'Illustrative UI Preview'}
        </span>
      </div>

      {/* Domain-Specific Interface Preview */}
      {isLogistics ? (
        <div className="relative my-3 grid grid-cols-12 gap-2.5">
          <div className="col-span-7 rounded-xl bg-white/10 border border-white/15 p-3">
            <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold text-[#38D5FF] mb-2">
              <Ship size={13} />
              <span>{isAr ? 'مسار الشحن الدولي' : 'Global Freight Hub'}</span>
            </div>
            <div className="space-y-1.5">
              {(isAr
                ? ['شحن بحري وجوي منظم', 'تخليص جمركي ومتابعة', 'تواصل سريع لطلب عرض سعر']
                : ['Sea & Air Freight Routes', 'Customs & Live Status', 'Instant Quote Requests']
              ).map((item) => (
                <div key={item} className="flex items-center gap-1.5 text-[10px] text-[#d5e8fa]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#38D5FF]" />
                  <span className="truncate">{item}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="col-span-5 rounded-xl bg-[#0099DC]/20 border border-[#38D5FF]/30 p-3 flex flex-col justify-between">
            <div className="text-[10px] font-bold text-[#bce3fc]">
              {isAr ? 'حالة التتبع' : 'Live Tracking'}
            </div>
            <div className="my-2 flex items-end gap-1 h-10">
              {[42, 68, 56, 86, 74].map((h, i) => (
                <span
                  key={i}
                  className="flex-1 rounded-t bg-gradient-to-t from-[#0099DC] to-[#38D5FF]"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
            <div className="text-[10px] font-black text-emerald-300">
              {isAr ? 'واجهة متعددة اللغات' : 'Bilingual Portal'}
            </div>
          </div>
        </div>
      ) : isErp ? (
        <div className="relative my-3 space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            {(isAr
              ? [
                  { label: 'المشاريع', icon: Layers },
                  { label: 'المخزون', icon: Package },
                  { label: 'الحسابات', icon: Settings2 },
                ]
              : [
                  { label: 'Projects', icon: Layers },
                  { label: 'Inventory', icon: Package },
                  { label: 'Finance', icon: Settings2 },
                ]
            ).map((tile) => {
              const TileIcon = tile.icon
              return (
                <div
                  key={tile.label}
                  className="rounded-xl bg-white/10 border border-white/15 p-2.5 text-center"
                >
                  <TileIcon size={14} className="mx-auto text-[#38D5FF] mb-1" />
                  <div className="text-[10px] font-extrabold text-white">{tile.label}</div>
                </div>
              )
            })}
          </div>
          <div className="rounded-xl bg-white/10 border border-white/10 p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-[#b8d8f5]">
              <span>{isAr ? 'لوحة متابعة التنفيذ والمستخلصات' : 'Execution & Billing Tracker'}</span>
              <span className="font-mono text-[#38D5FF]">ERP</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-[#0099DC] to-[#38D5FF]" />
            </div>
          </div>
        </div>
      ) : isCrm ? (
        <div className="relative my-3 grid grid-cols-3 gap-2">
          {(isAr
            ? ['عملاء جدد', 'عروض أسعار', 'صفقات نشطة']
            : ['New Leads', 'Proposals', 'Active Deals']
          ).map((col, idx) => (
            <div key={col} className="rounded-xl bg-white/10 border border-white/15 p-2.5">
              <div className="flex items-center gap-1 text-[9.5px] font-extrabold text-[#38D5FF] mb-2">
                <Users size={11} />
                <span className="truncate">{col}</span>
              </div>
              <div className="space-y-1.5">
                <div className="h-2.5 rounded bg-white/15 w-full" />
                <div className="h-2.5 rounded bg-[#0099DC]/35" style={{ width: `${70 + idx * 10}%` }} />
                <div className="h-2 rounded bg-white/10 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="relative my-3 rounded-xl bg-white/10 border border-white/15 p-3.5 space-y-2">
          <div className="h-2.5 w-1/3 rounded bg-[#38D5FF]/60" />
          <div className="h-2 w-4/5 rounded bg-white/20" />
          <div className="grid grid-cols-3 gap-2 pt-1.5">
            <div className="h-10 rounded-lg bg-white/10" />
            <div className="h-10 rounded-lg bg-[#0099DC]/25" />
            <div className="h-10 rounded-lg bg-white/10" />
          </div>
        </div>
      )}

      {/* Subtle Footer Bar */}
      <div className="relative flex items-center justify-between text-[10.5px] text-[#9ec9eb]">
        <span className="font-extrabold text-white truncate">
          {isAr ? project.titleAr : project.titleEn}
        </span>
        <span className="font-mono text-[10px] text-[#38D5FF] shrink-0">Daidar Build</span>
      </div>
    </div>
  )
}

function ProjectVisualFrame({
  project,
  isAr,
  categoryLabel,
  large = false,
}: {
  project: Project
  isAr: boolean
  categoryLabel: string
  large?: boolean
}) {
  const Icon = categoryIcons[project.category] ?? Settings2
  const title = isAr ? project.titleAr : project.titleEn

  return (
    <div
      className={clsx(
        'relative overflow-hidden bg-[#eaf3fc] dark:bg-[#071528] p-3 sm:p-4',
        large ? 'h-full min-h-[260px] lg:min-h-[340px] flex items-center' : ''
      )}
    >
      {/* Subtle Laptop Frame */}
      <div className="relative w-full rounded-2xl border border-[#c8dcf0] dark:border-[#1e3c66] bg-[#071B33] overflow-hidden shadow-[0_16px_38px_rgba(7,27,51,0.18)]">
        <div className={clsx('w-full overflow-hidden', large ? 'aspect-[16/10]' : 'aspect-[16/10]')}>
          {project.image ? (
            <img
              src={project.image}
              alt={title}
              loading="lazy"
              className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
            />
          ) : (
            <DomainVisualPreview project={project} isAr={isAr} />
          )}
        </div>
      </div>

      {/* Category Pill */}
      <span className="absolute top-6 start-6 z-10 inline-flex items-center gap-1.5 rounded-full bg-[#071B33]/90 border border-white/20 px-3 py-1 text-[11px] font-extrabold text-white backdrop-blur-md shadow-sm">
        <Icon size={12} className="text-[#38D5FF]" />
        {categoryLabel}
      </span>
    </div>
  )
}

export function PortfolioPreview({ locale }: PortfolioPreviewProps) {
  const t = getTranslations(locale)
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const projects = useProjects(getPublishedProjects())

  const [featured, ...restProjects] = projects

  function getDetailsHref(project: Project) {
    if (project.managed) {
      return project.link || `/${locale}/request`
    }
    return `/${locale}/portfolio/${project.slug}`
  }

  return (
    <section
      id="portfolio-preview"
      className="py-20 lg:py-28 bg-white dark:bg-[#071528] border-b border-[#e2ecf6] dark:border-[#172e4f]"
      aria-labelledby="portfolio-preview-heading"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 lg:mb-14">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#e6f5fd] dark:bg-[#0d2442] border border-[#bde4fb] dark:border-[#1c3d68] px-4 py-1.5 text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-4">
              <Sparkles size={13} />
              {isAr ? 'أعمالنا ومشاريعنا' : 'Featured Case Studies'}
            </span>
            <h2
              id="portfolio-preview-heading"
              className="text-3xl sm:text-4xl lg:text-[44px] font-black text-[#071B33] dark:text-[#f0f7ff] leading-[1.18] tracking-tight mb-3"
            >
              {isAr ? 'أفكار تحولت إلى مشاريع حقيقية' : 'Ideas Transformed Into Real Products'}
            </h2>
            <p className="text-sm sm:text-base text-[#496583] dark:text-[#9cb8d6] leading-relaxed">
              {isAr
                ? 'نماذج حقيقية من المواقع والأنظمة التي طورناها لمساعدة الشركات والأنشطة على تنظيم عملها والوصول لعملائها بثقة.'
                : 'Selected websites, portals, and business systems engineered to organize operations and strengthen digital presence.'}
            </p>
          </div>

          <Link
            href={`/${locale}/portfolio`}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#c8dff4] dark:border-[#21416d] bg-[#f4f8fc] dark:bg-[#0e223d] hover:border-[#0099DC] hover:text-[#0099DC] px-5 py-3 text-sm font-extrabold text-[#071B33] dark:text-[#e8f0fb] shadow-sm transition-all whitespace-nowrap shrink-0"
          >
            <span>{t.portfolio.viewAll}</span>
            <ArrowIcon size={16} />
          </Link>
        </ScrollReveal>

        {/* Featured Spotlight Case Study */}
        {featured && (
          <ScrollReveal className="mb-7">
            <SpotlightCard className="group rounded-[28px] bg-[#F4F8FC] dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1b3457] overflow-hidden shadow-[0_14px_38px_rgba(7,27,51,0.06)] hover:border-[#7cd4fa] dark:hover:border-[#38D5FF]/55 transition-all duration-300">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-6">
                  <ProjectVisualFrame
                    project={featured}
                    isAr={isAr}
                    categoryLabel={t.portfolio.categories[featured.category]}
                    large
                  />
                </div>

                <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-[#102644] border border-[#d6e6f6] dark:border-[#1f406b] px-3 py-1 text-[11px] font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-4">
                      {isAr ? 'دراسة حالة مميزة' : 'Featured Case Study'}
                    </span>

                    <h3 className="text-2xl sm:text-3xl font-black text-[#071B33] dark:text-[#f0f7ff] mb-3 leading-snug">
                      {isAr ? featured.titleAr : featured.titleEn}
                    </h3>

                    <p className="text-sm sm:text-[15px] text-[#496583] dark:text-[#9cb8d6] leading-relaxed mb-5">
                      {isAr ? featured.descriptionAr : featured.descriptionEn}
                    </p>

                    {/* Business Value Highlights */}
                    {(isAr ? featured.featuresAr : featured.featuresEn).length > 0 && (
                      <div className="space-y-2.5 mb-6">
                        {(isAr ? featured.featuresAr : featured.featuresEn)
                          .slice(0, 3)
                          .map((feat) => (
                            <div
                              key={feat}
                              className="flex items-start gap-2.5 text-sm font-bold text-[#071B33] dark:text-[#e3effb]"
                            >
                              <CheckCircle2 size={16} className="text-[#0099DC] shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-5 border-t border-[#dce8f5] dark:border-[#1a3457]">
                    {!featured.managed ? (
                      <Link
                        href={getDetailsHref(featured)}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#071B33] dark:bg-[#0099DC] hover:bg-[#103C68] dark:hover:bg-[#14a9ea] px-5 py-2.5 text-sm font-black text-white transition-all"
                      >
                        <span>{isAr ? 'تفاصيل المشروع' : 'Project Details'}</span>
                        <ArrowIcon size={15} />
                      </Link>
                    ) : null}

                    {featured.link && (
                      <a
                        href={featured.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-[#c8dff4] dark:border-[#21416d] bg-white dark:bg-[#102644] hover:border-[#0099DC] hover:text-[#0099DC] px-4 py-2.5 text-sm font-extrabold text-[#071B33] dark:text-[#e8f0fb] transition-all"
                      >
                        <span>{isAr ? 'زيارة الموقع' : 'Visit Live Site'}</span>
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </SpotlightCard>
          </ScrollReveal>
        )}

        {/* Secondary Case Studies Grid */}
        {restProjects.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {restProjects.map((project, idx) => {
              const title = isAr ? project.titleAr : project.titleEn
              const description = isAr ? project.descriptionAr : project.descriptionEn
              const categoryLabel = t.portfolio.categories[project.category]
              const features = (isAr ? project.featuresAr : project.featuresEn).slice(0, 2)

              return (
                <ScrollReveal key={project.id} delay={idx * 0.05} className="h-full">
                  <SpotlightCard className="group h-full rounded-[24px] bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1b3457] overflow-hidden shadow-[0_8px_26px_rgba(7,27,51,0.04)] hover:border-[#7cd4fa] dark:hover:border-[#38D5FF]/55 hover:shadow-[0_18px_42px_rgba(0,153,220,0.12)] transition-all duration-300">
                    <div className="flex flex-col h-full">
                      <ProjectVisualFrame
                        project={project}
                        isAr={isAr}
                        categoryLabel={categoryLabel}
                      />

                      <div className="p-6 flex-1 flex flex-col justify-between">
                        <div>
                          <h3 className="text-lg font-black text-[#071B33] dark:text-[#f0f7ff] mb-2 group-hover:text-[#0099DC] dark:group-hover:text-[#38D5FF] transition-colors">
                            {title}
                          </h3>
                          <p className="text-sm text-[#4a6684] dark:text-[#9cb8d6] leading-relaxed line-clamp-3 mb-4">
                            {description}
                          </p>

                          {features.length > 0 && (
                            <ul className="space-y-1.5 mb-5">
                              {features.map((feat) => (
                                <li
                                  key={feat}
                                  className="flex items-start gap-2 text-xs font-bold text-[#314c6b] dark:text-[#bfd6ee]"
                                >
                                  <CheckCircle2
                                    size={14}
                                    className="text-[#0099DC] shrink-0 mt-0.5"
                                  />
                                  <span className="line-clamp-1">{feat}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="pt-4 border-t border-[#ebf2fa] dark:border-[#173052] flex items-center justify-between gap-3">
                          {!project.managed ? (
                            <Link
                              href={getDetailsHref(project)}
                              className="inline-flex items-center gap-1.5 text-xs font-black text-[#0099DC] dark:text-[#38D5FF] hover:gap-2.5 transition-all"
                            >
                              <span>{isAr ? 'تفاصيل المشروع' : 'Case Details'}</span>
                              <ArrowIcon size={14} />
                            </Link>
                          ) : (
                            <Link
                              href={`/${locale}/request`}
                              className="inline-flex items-center gap-1.5 text-xs font-black text-[#0099DC] dark:text-[#38D5FF] hover:gap-2.5 transition-all"
                            >
                              <span>{isAr ? 'اطلب مشروعًا مشابهًا' : 'Request Similar'}</span>
                              <ArrowIcon size={14} />
                            </Link>
                          )}

                          {project.link && (
                            <a
                              href={project.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-extrabold text-[#496583] dark:text-[#9cb8d6] hover:text-[#0099DC] dark:hover:text-[#38D5FF] transition-colors"
                            >
                              <span>{isAr ? 'زيارة الموقع' : 'Visit'}</span>
                              <ExternalLink size={12} />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </SpotlightCard>
                </ScrollReveal>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
