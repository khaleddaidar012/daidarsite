'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import clsx from 'clsx'
import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink, Layers, Sparkles } from 'lucide-react'
import { useProjects } from './useProjects'
import {
  getCategoryLabel,
  getDeliveryBadge,
  ProjectDeviceVisual,
  ProjectMockupCard,
} from './ProjectMockupCard'
import { daidarProducts } from '@/data/projects'
import { getTranslations } from '@/locales'
import type { Locale, Project, ProjectCategory } from '@/types'

interface PortfolioGridProps {
  locale: Locale
  projects: Project[]
}

const ORDERED_CATEGORIES: Array<'all' | ProjectCategory> = [
  'all',
  'website',
  'booking',
  'education',
  'system',
  'desktop',
  'ecommerce',
  'saas',
]

export function PortfolioGrid({ locale, projects: initialProjects }: PortfolioGridProps) {
  const allClientProjects = useProjects(initialProjects, { includeOwnProducts: false })
  const managedOwnProducts = useProjects(daidarProducts, { includeOwnProducts: true }).filter(
    (p) => p.isOwnProduct
  )
  const ownProducts = managedOwnProducts.length > 0 ? managedOwnProducts : daidarProducts
  const t = getTranslations(locale)
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const [activeCategory, setActiveCategory] = useState<'all' | ProjectCategory>('all')

  const availableCategories = useMemo(() => {
    const present = new Set(allClientProjects.map((p) => p.category))
    return ORDERED_CATEGORIES.filter((cat) => cat === 'all' || present.has(cat))
  }, [allClientProjects])

  const filtered = useMemo(
    () =>
      activeCategory === 'all'
        ? allClientProjects
        : allClientProjects.filter((p) => p.category === activeCategory),
    [allClientProjects, activeCategory]
  )

  return (
    <div className="space-y-20">
      {/* Section 1: Client Projects with Category Filters */}
      <div>
        <div className="flex flex-wrap justify-center gap-2 mb-10" role="tablist" aria-label={isAr ? 'تصنيفات المشاريع' : 'Project categories'}>
          {availableCategories.map((cat) => {
            const count =
              cat === 'all'
                ? allClientProjects.length
                : allClientProjects.filter((p) => p.category === cat).length
            const active = activeCategory === cat
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat)}
                className={clsx(
                  'inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-extrabold transition-all duration-200 cursor-pointer border',
                  active
                    ? 'bg-[#081525] dark:bg-[#08bde1] text-white dark:text-[#081525] border-[#081525] dark:border-[#08bde1] shadow-md'
                    : 'bg-white dark:bg-[#0c1d35] text-[#64768a] dark:text-[#9cb8d6] border-[#dfe7ed] dark:border-[#1b3457] hover:border-[#08bde1] hover:text-[#0088c2]'
                )}
              >
                <span>{cat === 'all' ? t.portfolio.categories.all : getCategoryLabel(locale, cat)}</span>
                <span
                  className={clsx(
                    'rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums',
                    active
                      ? 'bg-white/15 text-white dark:bg-[#081525]/15 dark:text-[#081525]'
                      : 'bg-[#f6f8fa] dark:bg-white/10 text-[#64768a] dark:text-sky-200'
                  )}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-16 rounded-2xl border border-dashed border-[#dfe7ed] dark:border-[#1b3457] text-[#64768a] dark:text-[#9cb8d6]">
            {t.portfolio_page.noProjects}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((project) => (
              <ProjectMockupCard key={project.id} project={project} locale={locale} />
            ))}
          </div>
        )}
      </div>

      {/* Section 2: Daidar Own Products (Independent from Client Projects) */}
      <section
        aria-labelledby="daidar-products-heading"
        className="rounded-[32px] bg-[#f6f8fa] dark:bg-[#08172c] border border-[#dfe7ed] dark:border-[#1b3457] p-6 sm:p-10"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#edf8fc] dark:bg-[#102644] border border-[#c6eaf7] dark:border-[#1f406b] px-4 py-1.5 text-xs font-extrabold text-[#0088c2] dark:text-[#08bde1] mb-3">
              <Sparkles size={13} />
              {isAr ? 'منتجات دعيدر الخاصة' : 'Daidar In-House Products'}
            </span>
            <h2
              id="daidar-products-heading"
              className="text-2xl sm:text-3xl font-black text-[#081525] dark:text-[#f0f7ff] mb-2"
            >
              {isAr ? 'منتجات ومنصات نطورها ونشغلها في دعيدر' : 'Platforms Built & Operated by Daidar'}
            </h2>
            <p className="text-sm text-[#64768a] dark:text-[#9cb8d6] leading-relaxed">
              {isAr
                ? 'مجموعة مستقلة عن مشاريع العملاء — منتجات رقمية طوّرناها لخدمة التجار والشركات، ونعرض حالة كل منتج والوظائف المنفذة فيه بشفافية كاملة.'
                : 'Separate from our client engagements — proprietary platforms engineered by Daidar with transparent status and delivered capabilities.'}
            </p>
          </div>
          <Link
            href={`/${locale}/hub`}
            className="inline-flex items-center gap-2 rounded-full bg-[#081525] dark:bg-[#08bde1] text-white dark:text-[#081525] px-5 py-2.5 text-xs sm:text-sm font-black hover:opacity-90 transition-opacity shrink-0 self-start md:self-auto"
          >
            <Layers size={15} />
            <span>{isAr ? 'استكشف منظومة دعيدر هب' : 'Explore Daidar Hub'}</span>
            <ArrowIcon size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {ownProducts.map((product) => {
            const title = isAr ? product.titleAr : product.titleEn
            const desc = isAr ? product.descriptionAr : product.descriptionEn
            const feats = (isAr ? product.featuresAr : product.featuresEn).slice(0, 4)
            const badge = getDeliveryBadge(locale, product.deliveryStatus)
            const internalHref =
              product.slug === 'daidar-store'
                ? `/${locale}/hub/stores?view=landing`
                : product.slug === 'daidar-hub'
                  ? `/${locale}/hub`
                  : `/${locale}/hub`

            return (
              <article
                key={product.id}
                className="group flex flex-col rounded-[24px] bg-white dark:bg-[#0c1d35] border border-[#dfe7ed] dark:border-[#1b3457] overflow-hidden shadow-[0_10px_30px_rgba(8,21,37,0.05)] hover:border-[#08bde1]/60 transition-all"
              >
                <ProjectDeviceVisual project={product} locale={locale} />
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h3 className="text-lg font-black text-[#081525] dark:text-[#f0f7ff]">
                        {title}
                      </h3>
                      {badge && (
                        <span
                          className={clsx(
                            'rounded-full px-2.5 py-0.5 text-[10px] font-extrabold border shrink-0',
                            product.deliveryStatus === 'in_progress'
                              ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                          )}
                        >
                          {badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-[#64768a] dark:text-[#9cb8d6] leading-relaxed mb-4">
                      {desc}
                    </p>
                    <ul className="space-y-1.5 mb-5">
                      {feats.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2 text-xs font-bold text-[#11263c] dark:text-[#bfd6ee]"
                        >
                          <CheckCircle2 size={14} className="text-[#08bde1] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-[#edf2f7] dark:border-[#173052] flex items-center justify-between gap-2">
                    <Link
                      href={internalHref}
                      className="inline-flex items-center gap-1.5 text-xs font-black text-[#0088c2] dark:text-[#08bde1] hover:gap-2.5 transition-all"
                    >
                      <span>{isAr ? 'تعرّف على المنتج' : 'Explore Product'}</span>
                      <ArrowIcon size={14} />
                    </Link>
                    {product.link && (
                      <a
                        href={product.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-extrabold text-[#64768a] dark:text-[#9cb8d6] hover:text-[#0088c2]"
                      >
                        <span>{isAr ? 'فتح المنصة' : 'Open'}</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
