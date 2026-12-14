'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react'
import { useProjects } from '@/components/portfolio/useProjects'
import { ProjectMockupCard } from '@/components/portfolio/ProjectMockupCard'
import { getPublishedProjects } from '@/data/projects'
import { getTranslations } from '@/locales'
import type { Locale } from '@/types'
import { ScrollReveal } from '@/components/motion/MotionPrimitives'

interface PortfolioPreviewProps {
  locale: Locale
}

export function PortfolioPreview({ locale }: PortfolioPreviewProps) {
  const t = getTranslations(locale)
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const allPublished = useProjects(getPublishedProjects(), { includeOwnProducts: false })

  // Home page showcases Featured projects only (falls back to first 4 if none marked featured)
  const featuredList = allPublished.filter((p) => p.featured)
  const showcaseProjects = (featuredList.length > 0 ? featuredList : allPublished).slice(0, 6)
  const [spotlight, ...secondary] = showcaseProjects

  return (
    <section
      id="portfolio-preview"
      className="py-20 lg:py-28 bg-white dark:bg-[#071528] border-b border-[#dfe7ed] dark:border-[#172e4f]"
      aria-labelledby="portfolio-preview-heading"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 lg:mb-14">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#edf8fc] dark:bg-[#0d2442] border border-[#c6eaf7] dark:border-[#1c3d68] px-4 py-1.5 text-xs font-extrabold text-[#0088c2] dark:text-[#08bde1] mb-4">
              <Sparkles size={13} />
              {isAr ? 'أعمالنا ومشاريعنا المميزة' : 'Featured Portfolio'}
            </span>
            <h2
              id="portfolio-preview-heading"
              className="text-3xl sm:text-4xl lg:text-[42px] font-black text-[#081525] dark:text-[#f0f7ff] leading-[1.18] tracking-tight mb-3"
            >
              {isAr ? 'مشاريع حقيقية بنيناها لعملائنا' : 'Real Products Engineered for Clients'}
            </h2>
            <p className="text-sm sm:text-base text-[#64768a] dark:text-[#9cb8d6] leading-relaxed">
              {isAr
                ? 'مواقع إلكترونية، منصات حجز وتعليم، تطبيقات Windows، وأنظمة ERP وإدارة أعمال — كل مشروع له صفحة تفاصيل مستقلة.'
                : 'Corporate websites, booking & education platforms, Windows desktop apps, and ERP management systems.'}
            </p>
          </div>

          <Link
            href={`/${locale}/portfolio`}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#dfe7ed] dark:border-[#21416d] bg-[#f6f8fa] dark:bg-[#0e223d] hover:border-[#08bde1] hover:text-[#0088c2] px-6 py-3 text-sm font-extrabold text-[#081525] dark:text-[#e8f0fb] shadow-sm transition-all whitespace-nowrap shrink-0"
          >
            <span>{t.portfolio.viewAll}</span>
            <ArrowIcon size={16} />
          </Link>
        </ScrollReveal>

        {/* Primary Featured Spotlight */}
        {spotlight && (
          <ScrollReveal className="mb-7">
            <ProjectMockupCard project={spotlight} locale={locale} featured />
          </ScrollReveal>
        )}

        {/* Secondary Featured Grid */}
        {secondary.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {secondary.map((project, idx) => (
              <ScrollReveal key={project.id} delay={idx * 0.05} className="h-full">
                <ProjectMockupCard project={project} locale={locale} />
              </ScrollReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
