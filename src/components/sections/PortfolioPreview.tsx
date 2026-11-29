'use client'

import Link from 'next/link'
import { useProjects } from '@/components/portfolio/useProjects'
import { ArrowLeft, ArrowRight, Cloud, Globe, Settings2, ShoppingBag } from 'lucide-react'
import { getTranslations } from '@/locales'
import { getPublishedProjects } from '@/data/projects'
import type { Locale, Project } from '@/types'
import clsx from 'clsx'

interface PortfolioPreviewProps {
  locale: Locale
}

const categoryIcons: Record<string, React.ElementType> = {
  website: Globe,
  ecommerce: ShoppingBag,
  system: Settings2,
  saas: Cloud,
}

const categoryGradients: Record<string, string> = {
  website: 'from-[#062044] via-[#0b3870] to-[#0284c7]',
  ecommerce: 'from-[#1a184a] via-[#312e81] to-[#6366f1]',
  system: 'from-[#07203f] via-[#0e3c6b] to-[#0891b2]',
  saas: 'from-[#063c35] via-[#047857] to-[#0284c7]',
}

function ProjectCard({
  project,
  locale,
  t,
}: {
  project: Project
  locale: Locale
  t: ReturnType<typeof getTranslations>
}) {
  const isRTL = locale === 'ar'
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight
  const Icon = categoryIcons[project.category] ?? Settings2
  const gradient = categoryGradients[project.category] ?? categoryGradients.system

  const title = locale === 'ar' ? project.titleAr : project.titleEn
  const description = locale === 'ar' ? project.descriptionAr : project.descriptionEn
  const categoryLabel = t.portfolio.categories[project.category]
  const techs = (locale === 'ar' ? project.technologiesAr : project.technologiesEn).slice(0, 3)

  return (
    <Link
      href={project.managed ? project.link || `/${locale}/request` : `/${locale}/portfolio/${project.slug}`}
      className="group rounded-2xl bg-white dark:bg-[#0f1f38] border border-[#dce7f4] dark:border-[#1e3558] overflow-hidden flex flex-col h-full shadow-[0_6px_22px_rgba(10,30,60,0.05)] hover:shadow-[0_16px_38px_rgba(2,132,199,0.16)] hover:border-[#7dd3fc] dark:hover:border-[#38bdf8]/60 hover:-translate-y-1 transition-all duration-300"
      aria-label={title}
    >
      {project.image ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#eaf3fb] dark:bg-[#0a182d] border-b border-[#e5eef7] dark:border-[#1c3355]">
          <img
            src={project.image}
            alt={title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <span className="absolute top-3 start-3 inline-flex items-center gap-1.5 rounded-full bg-[#061c3a]/80 border border-white/20 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
            <Icon size={11} className="text-[#38bdf8]" />
            {categoryLabel}
          </span>
        </div>
      ) : (
        <div
          className={`relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br ${gradient} p-5 flex flex-col justify-between text-white`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
              <Icon size={12} />
              {categoryLabel}
            </span>
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/15 border border-white/20 text-sky-200 group-hover:bg-white/25 transition-colors">
              <ArrowIcon size={15} />
            </span>
          </div>
          <div className="text-lg font-extrabold tracking-tight text-white truncate">{title}</div>
        </div>
      )}

      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-extrabold text-[#0b1f3a] dark:text-[#eef5fd] text-base mb-1.5 group-hover:text-[#0284c7] dark:group-hover:text-[#38bdf8] transition-colors">
            {title}
          </h3>
          <p className="text-xs sm:text-[13.5px] text-[#4e6682] dark:text-[#9cb6d3] leading-relaxed line-clamp-3">
            {description}
          </p>
        </div>

        <div className="mt-4 pt-3.5 border-t border-[#ebf2fa] dark:border-[#1a3052] flex items-center justify-between gap-2 flex-wrap">
          {techs.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {techs.map((tech) => (
                <span
                  key={tech}
                  className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[#f1f7fd] dark:bg-[#152a48] text-[#3d5673] dark:text-[#a8c3e0] border border-[#dce7f4] dark:border-[#213e69]"
                >
                  {tech}
                </span>
              ))}
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0284c7] dark:text-[#38bdf8] group-hover:gap-2 transition-all">
              {t.portfolio.viewProject}
              <ArrowIcon size={14} />
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}

export function PortfolioPreview({ locale }: PortfolioPreviewProps) {
  const t = getTranslations(locale)
  const isRTL = locale === 'ar'
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight
  const projects = useProjects(getPublishedProjects())

  return (
    <section
      id="portfolio-preview"
      className="py-16 lg:py-22 bg-white dark:bg-[#0b172a] border-y border-[#e2ecf6] dark:border-[#182c4a]"
      aria-labelledby="portfolio-preview-heading"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#e6f4fe] dark:bg-[#102542] border border-[#c5e4fc] dark:border-[#1e3c66] px-3.5 py-1 text-xs font-extrabold text-[#0284c7] dark:text-[#38bdf8] mb-3">
              {t.portfolio.sectionLabel}
            </span>
            <h2
              id="portfolio-preview-heading"
              className="text-2xl sm:text-4xl font-black text-[#0b1f3a] dark:text-[#eef5fd] leading-snug mb-2"
            >
              {t.portfolio.title}
            </h2>
            <p className="text-sm sm:text-base text-[#4e6682] dark:text-[#9cb6d3] max-w-xl leading-relaxed">
              {t.portfolio.subtitle}
            </p>
          </div>
          <Link
            href={`/${locale}/portfolio`}
            className="inline-flex items-center gap-2 rounded-xl border border-[#c9dff4] dark:border-[#21416d] bg-[#f7fafd] dark:bg-[#10223d] hover:border-[#0284c7] hover:text-[#0284c7] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[#0b1f3a] dark:text-[#e8f0fb] shadow-sm transition-all whitespace-nowrap shrink-0"
          >
            <span>{t.portfolio.viewAll}</span>
            <ArrowIcon size={15} />
          </Link>
        </div>

        {/* Responsive Multi-Row Grid for all published projects */}
        <div
          className={clsx(
            'grid gap-5',
            projects.length === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3'
          )}
        >
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} locale={locale} t={t} />
          ))}
        </div>
      </div>
    </section>
  )
}
