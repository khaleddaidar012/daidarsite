'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  ExternalLink,
  Layers,
  Maximize2,
  MessageSquareQuote,
  Quote,
  Sparkles,
  Star,
  Target,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { useDynamicProject } from './useProjects'
import {
  getCategoryLabel,
  getDeliveryBadge,
  ProjectDeviceVisual,
  ProjectMockupCard,
} from './ProjectMockupCard'
import { projects as seedProjects } from '@/data/projects'
import { migratedReviews } from '@/data/reviews'
import { getTranslations } from '@/locales'
import type { ClientReview, Locale, Project, ProjectGalleryItem } from '@/types'

interface ProjectDetailProps {
  locale: Locale
  project?: Project
  slug?: string
}

function serviceLinkForCategory(category: Project['category'], locale: Locale) {
  const isAr = locale === 'ar'
  switch (category) {
    case 'system':
    case 'desktop':
      return {
        href: `/${locale}/services/erp-crm-systems`,
        label: isAr ? 'تطوير أنظمة ERP وCRM والأنظمة المخصصة' : 'Custom ERP, CRM & Desktop Systems',
      }
    case 'ecommerce':
    case 'saas':
      return {
        href: `/${locale}/services/ecommerce-development`,
        label: isAr ? 'تطوير المتاجر الإلكترونية ومنصات SaaS' : 'E-Commerce & SaaS Development',
      }
    default:
      return {
        href: `/${locale}/services/website-development`,
        label: isAr ? 'تصميم وتطوير المواقع الإلكترونية الاحترافية' : 'Professional Website Development',
      }
  }
}

export function ProjectDetail({ locale, project: initialProject, slug: propSlug }: ProjectDetailProps) {
  const effectiveSlug = propSlug || initialProject?.slug || ''
  const fallbackPool = useMemo(() => {
    if (initialProject && !seedProjects.some((p) => p.id === initialProject.id)) {
      return [initialProject, ...seedProjects]
    }
    return seedProjects
  }, [initialProject])

  const { project: liveProject, allProjects, loaded } = useDynamicProject(effectiveSlug, fallbackPool)
  const project = liveProject || (loaded ? null : initialProject || null)

  const [reviews, setReviews] = useState<ClientReview[]>(migratedReviews)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [zoomed, setZoomed] = useState(false)
  const touchStartX = useRef<number | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/reviews', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.reviews) && data.reviews.length > 0) {
          setReviews(data.reviews)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const galleryItems: ProjectGalleryItem[] = useMemo(() => {
    if (!project) return []
    if (Array.isArray(project.gallery) && project.gallery.length > 0) {
      return project.gallery
    }
    const items: ProjectGalleryItem[] = []
    if (project.image) {
      items.push({
        id: 'cover',
        url: project.image,
        captionAr: 'الواجهة الرئيسية',
        captionEn: 'Main interface',
        kind: 'desktop',
      })
    }
    return items
  }, [project])

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null)
    setZoomed(false)
  }, [])

  const stepLightbox = useCallback(
    (delta: number) => {
      if (galleryItems.length === 0) return
      setZoomed(false)
      setLightboxIndex((prev) => {
        if (prev === null) return 0
        return (prev + delta + galleryItems.length) % galleryItems.length
      })
    },
    [galleryItems.length]
  )

  useEffect(() => {
    if (lightboxIndex === null) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox()
      else if (e.key === 'ArrowRight') stepLightbox(locale === 'ar' ? -1 : 1)
      else if (e.key === 'ArrowLeft') stepLightbox(locale === 'ar' ? 1 : -1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightboxIndex, closeLightbox, stepLightbox, locale])

  const isAr = locale === 'ar'
  const t = getTranslations(locale)
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const BackArrow = isAr ? ArrowRight : ArrowLeft

  if (!project) {
    return (
      <div className="pt-32 pb-24 px-4 text-center max-w-xl mx-auto space-y-5">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-[#edf8fc] text-[#0088c2] grid place-items-center">
          <Layers size={26} />
        </div>
        <h1 className="text-2xl font-black text-[#081525] dark:text-white">
          {isAr ? 'هذا المشروع غير متاح حاليًا' : 'This project is currently unavailable'}
        </h1>
        <p className="text-sm text-[#64768a] dark:text-[#9cb8d6]">
          {isAr
            ? 'ربما تم أرشفة المشروع أو تحويله إلى مسودة. يمكنك تصفح باقي أعمالنا المنشورة.'
            : 'This project may be archived or saved as a draft. Browse our published portfolio instead.'}
        </p>
        <Link
          href={`/${locale}/portfolio`}
          className="inline-flex items-center gap-2 rounded-full bg-[#081525] text-white px-6 py-3 text-sm font-black"
        >
          <BackArrow size={15} />
          <span>{t.portfolio_page.backToPortfolio}</span>
        </Link>
      </div>
    )
  }

  const title = isAr ? project.titleAr : project.titleEn
  const description = isAr ? project.descriptionAr : project.descriptionEn
  const longDescription = isAr ? project.longDescriptionAr : project.longDescriptionEn
  const challenge = isAr ? project.challengeAr : project.challengeEn
  const solution = isAr ? project.solutionAr : project.solutionEn
  const businessValue = isAr ? project.businessValueAr : project.businessValueEn
  const features = isAr ? project.featuresAr : project.featuresEn
  const technologies = isAr ? project.technologiesAr : project.technologiesEn
  const clientName = isAr ? project.clientNameAr : project.clientNameEn || project.clientNameAr
  const categoryLabel = getCategoryLabel(locale, project.category)
  const deliveryBadge = getDeliveryBadge(locale, project.deliveryStatus)
  const relatedService = serviceLinkForCategory(project.category, locale)

  // Related projects (matching relatedIds by id or slug)
  const relatedProjects = useMemo(() => {
    const ids = project.relatedIds || []
    if (ids.length === 0) return []
    return allProjects.filter(
      (other) =>
        other.id !== project.id &&
        (ids.includes(other.id) || ids.includes(other.slug))
    )
  }, [allProjects, project.id, project.relatedIds])

  // Linked testimonials (by project_slug or project_id)
  const linkedReviews = useMemo(() => {
    return reviews.filter(
      (r) =>
        r.visible !== 0 &&
        r.status !== 'archived' &&
        (r.project_slug === project.slug || r.project_id === project.id)
    )
  }, [reviews, project.id, project.slug])

  return (
    <div className="pt-24 pb-24 bg-[#f6f8fa] dark:bg-[#071528]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Breadcrumb */}
        <nav aria-label={isAr ? 'مسار الصفحة' : 'Breadcrumb'} className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#64768a] dark:text-[#9cb8d6]">
          <Link href={`/${locale}`} className="hover:text-[#0088c2]">
            {isAr ? 'الرئيسية' : 'Home'}
          </Link>
          <span>/</span>
          <Link href={`/${locale}/portfolio`} className="hover:text-[#0088c2]">
            {isAr ? 'أعمالنا' : 'Portfolio'}
          </Link>
          <span>/</span>
          <span className="text-[#081525] dark:text-white truncate">{title}</span>
        </nav>

        {/* Project Hero Card */}
        <section className="rounded-[30px] bg-white dark:bg-[#0c1d35] border border-[#dfe7ed] dark:border-[#1b3457] overflow-hidden shadow-[0_18px_46px_rgba(8,21,37,0.06)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#edf8fc] dark:bg-[#102644] border border-[#c6eaf7] dark:border-[#1f406b] px-3.5 py-1 text-xs font-extrabold text-[#0088c2] dark:text-[#08bde1]">
                    {categoryLabel}
                  </span>
                  {deliveryBadge && (
                    <span className="rounded-full bg-[#f6f8fa] dark:bg-white/10 border border-[#dfe7ed] dark:border-white/15 px-3 py-1 text-xs font-bold text-[#64768a] dark:text-sky-200">
                      {deliveryBadge}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3.5 mb-4">
                  {project.logo && (
                    <img
                      src={project.logo}
                      alt={clientName || title}
                      className="h-14 w-14 rounded-2xl border border-[#dfe7ed] bg-white p-1.5 object-contain shrink-0"
                    />
                  )}
                  <div>
                    {clientName && (
                      <div className="text-xs sm:text-sm font-extrabold text-[#0088c2] dark:text-[#08bde1] mb-0.5">
                        {clientName}
                      </div>
                    )}
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#081525] dark:text-white leading-tight">
                      {title}
                    </h1>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-[#64768a] dark:text-[#9cb8d6] leading-8 mb-6">
                  {description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-5 border-t border-[#edf2f7] dark:border-[#1a3457]">
                {project.link && (
                  <a
                    href={project.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#081525] dark:bg-[#08bde1] hover:bg-[#11263c] dark:hover:bg-[#00a6c7] px-6 py-3 text-sm font-black text-white dark:text-[#081525] transition-all"
                  >
                    <span>{isAr ? 'زيارة الموقع المباشر' : 'Visit Live Website'}</span>
                    <ExternalLink size={15} />
                  </a>
                )}

                {project.demoLink && (
                  <a
                    href={project.demoLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-[#dfe7ed] dark:border-[#21416d] bg-[#f6f8fa] dark:bg-[#102644] hover:border-[#08bde1] px-5 py-3 text-sm font-extrabold text-[#081525] dark:text-white transition-all"
                  >
                    <span>{isAr ? 'معاينة تجريبية' : 'Live Demo'}</span>
                    <ExternalLink size={14} />
                  </a>
                )}

                {project.extraLinks?.map((lnk) => (
                  <a
                    key={lnk.url}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-[#dfe7ed] dark:border-[#21416d] bg-white dark:bg-[#102644] hover:border-[#08bde1] px-4 py-2.5 text-xs font-extrabold text-[#11263c] dark:text-white"
                  >
                    <span>{isAr ? lnk.labelAr : lnk.labelEn || lnk.labelAr}</span>
                    <ExternalLink size={13} />
                  </a>
                ))}

                <Link
                  href={`/${locale}/request?service=${project.category}`}
                  className="inline-flex items-center gap-2 rounded-full border border-[#08bde1]/40 bg-[#edf8fc] dark:bg-[#0e2644] hover:bg-[#dbf2fa] px-5 py-3 text-sm font-extrabold text-[#0088c2] dark:text-[#08bde1] transition-colors"
                >
                  <span>{isAr ? 'اطلب مشروعًا مشابهًا' : 'Request Similar Project'}</span>
                  <ArrowIcon size={15} />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <ProjectDeviceVisual project={project} locale={locale} large />
            </div>
          </div>
        </section>

        {/* Main Body + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Column */}
          <div className="lg:col-span-8 space-y-8">
            {/* Overview */}
            {longDescription && (
              <section className="rounded-[26px] bg-white dark:bg-[#0c1d35] border border-[#dfe7ed] dark:border-[#1b3457] p-6 sm:p-8">
                <h2 className="text-xl font-black text-[#081525] dark:text-white mb-4 flex items-center gap-2">
                  <Sparkles size={19} className="text-[#08bde1]" />
                  <span>{isAr ? 'نبذة عن المشروع' : 'Project Overview'}</span>
                </h2>
                <p className="text-sm sm:text-base text-[#34495e] dark:text-[#cfe1f4] leading-8 whitespace-pre-line">
                  {longDescription}
                </p>
              </section>
            )}

            {/* Challenge & Solution (only if provided) */}
            {(challenge || solution) && (
              <section className="grid sm:grid-cols-2 gap-5">
                {challenge && (
                  <div className="rounded-[24px] bg-white dark:bg-[#0c1d35] border border-[#dfe7ed] dark:border-[#1b3457] p-6">
                    <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 px-3 py-1 text-xs font-extrabold text-amber-800 dark:text-amber-300 mb-3">
                      <Target size={14} />
                      <span>{isAr ? 'التحدي' : 'The Challenge'}</span>
                    </div>
                    <p className="text-sm text-[#34495e] dark:text-[#cfe1f4] leading-7">{challenge}</p>
                  </div>
                )}

                {solution && (
                  <div className="rounded-[24px] bg-white dark:bg-[#0c1d35] border border-[#c6eaf7] dark:border-[#1d466d] p-6">
                    <div className="inline-flex items-center gap-2 rounded-full bg-[#edf8fc] dark:bg-[#102644] border border-[#bde4fb] dark:border-[#1f406b] px-3 py-1 text-xs font-extrabold text-[#0088c2] dark:text-[#08bde1] mb-3">
                      <Wrench size={14} />
                      <span>{isAr ? 'الحل البرمجي من دعيدر' : 'Daidar Solution'}</span>
                    </div>
                    <p className="text-sm text-[#34495e] dark:text-[#cfe1f4] leading-7">{solution}</p>
                  </div>
                )}
              </section>
            )}

            {/* Key Features */}
            {features.length > 0 && (
              <section className="rounded-[26px] bg-white dark:bg-[#0c1d35] border border-[#dfe7ed] dark:border-[#1b3457] p-6 sm:p-8">
                <h2 className="text-xl font-black text-[#081525] dark:text-white mb-5 flex items-center gap-2">
                  <CheckCircle2 size={20} className="text-[#08bde1]" />
                  <span>{t.portfolio_page.keyFeatures}</span>
                </h2>
                <div className="grid sm:grid-cols-2 gap-3.5">
                  {features.map((feat) => (
                    <div
                      key={feat}
                      className="flex items-start gap-3 rounded-2xl bg-[#f6f8fa] dark:bg-[#081525] border border-[#edf2f7] dark:border-[#193253] p-4"
                    >
                      <CheckCircle2 size={17} className="text-[#0088c2] dark:text-[#08bde1] shrink-0 mt-0.5" />
                      <span className="text-sm font-bold text-[#11263c] dark:text-[#e3effb] leading-6">
                        {feat}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Real Screenshots Gallery with Lightbox (only rendered when real images exist) */}
            {galleryItems.length > 0 && (
              <section className="rounded-[26px] bg-white dark:bg-[#0c1d35] border border-[#dfe7ed] dark:border-[#1b3457] p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h2 className="text-xl font-black text-[#081525] dark:text-white">
                    {isAr ? 'معرض صور المشروع' : 'Project Gallery'}
                  </h2>
                  <span className="text-xs font-bold text-[#64768a] dark:text-[#9cb8d6]">
                    {isAr ? 'اضغط على أي صورة للتكبير والعرض الكامل' : 'Click any image for fullscreen view'}
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {galleryItems.map((item, idx) => {
                    const caption = isAr ? item.captionAr : item.captionEn || item.captionAr
                    return (
                      <button
                        key={item.id || idx}
                        type="button"
                        onClick={() => {
                          setLightboxIndex(idx)
                          setZoomed(false)
                        }}
                        className="group text-start rounded-2xl overflow-hidden border border-[#dfe7ed] dark:border-[#1b3457] bg-[#f6f8fa] dark:bg-[#081525] hover:border-[#08bde1] transition-all cursor-pointer"
                      >
                        <div className="relative aspect-[16/10] overflow-hidden bg-[#081525]">
                          <img
                            src={item.url}
                            alt={caption || title}
                            loading="lazy"
                            className={`w-full h-full ${
                              item.kind === 'mobile' ? 'object-contain p-2 bg-[#081525]' : 'object-cover object-top'
                            } group-hover:scale-[1.03] transition-transform duration-500`}
                          />
                          <span className="absolute bottom-3 end-3 h-9 w-9 rounded-full bg-[#081525]/80 text-white grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
                            <Maximize2 size={15} />
                          </span>
                        </div>
                        {caption && (
                          <div className="px-4 py-3 text-xs font-bold text-[#11263c] dark:text-[#dceafa]">
                            {caption}
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>
              </section>
            )}

            {/* Business Value (honest, no fabricated metrics) */}
            {businessValue && (
              <section className="rounded-[26px] bg-white dark:bg-[#0c1d35] border border-[#dfe7ed] dark:border-[#1b3457] p-6 sm:p-8">
                <h2 className="text-xl font-black text-[#081525] dark:text-white mb-3 flex items-center gap-2">
                  <Briefcase size={19} className="text-[#08bde1]" />
                  <span>{isAr ? 'القيمة التجارية للنشاط' : 'Business Value'}</span>
                </h2>
                <p className="text-sm sm:text-base text-[#34495e] dark:text-[#cfe1f4] leading-8">
                  {businessValue}
                </p>
              </section>
            )}

            {/* Linked Client Testimonials */}
            {linkedReviews.length > 0 && (
              <section className="rounded-[26px] bg-gradient-to-br from-[#081525] via-[#0d2442] to-[#10345c] p-6 sm:p-8 text-white shadow-lg">
                <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 border border-amber-300/35 px-3.5 py-1 text-xs font-extrabold text-amber-200 mb-4">
                  <MessageSquareQuote size={14} />
                  <span>{isAr ? 'تقييم العميل عن المشروع' : 'Client Testimonial'}</span>
                </div>
                <div className="space-y-5">
                  {linkedReviews.map((rev) => (
                    <div key={rev.id} className="relative rounded-2xl bg-white/8 border border-white/15 p-5 sm:p-6">
                      <Quote size={34} className="absolute top-4 end-4 text-[#08bde1]/20" />
                      <div className="flex items-center gap-1 mb-3">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={16}
                            className={star <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-white/25'}
                          />
                        ))}
                      </div>
                      <p className="text-sm sm:text-base text-sky-50 leading-8 mb-4 whitespace-pre-line">
                        «{isAr ? rev.comment : rev.comment_en || rev.comment}»
                      </p>
                      <div className="flex items-center gap-3">
                        {rev.company_logo ? (
                          <img
                            src={rev.company_logo}
                            alt={rev.client_company || rev.client_name}
                            className="h-10 w-10 rounded-xl bg-white p-1 object-contain"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-xl bg-[#08bde1]/20 border border-[#08bde1]/40 text-[#7fe3fb] font-black text-xs grid place-items-center">
                            {(rev.client_company || rev.client_name).slice(0, 2)}
                          </div>
                        )}
                        <div>
                          <div className="text-sm font-black text-white">{rev.client_name}</div>
                          <div className="text-xs font-bold text-[#7fe3fb]">
                            {[rev.client_role, rev.client_company].filter(Boolean).join(' · ')}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            {/* Verified Tech Stack */}
            {technologies.length > 0 && (
              <div className="rounded-[24px] bg-white dark:bg-[#0c1d35] border border-[#dfe7ed] dark:border-[#1b3457] p-6">
                <h3 className="text-base font-black text-[#081525] dark:text-white mb-4 flex items-center gap-2">
                  <Code2 size={17} className="text-[#08bde1]" />
                  <span>{t.portfolio_page.technologies}</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {technologies.map((tech) => (
                    <span
                      key={tech}
                      className="text-xs px-3 py-1.5 rounded-full bg-[#edf8fc] dark:bg-[#102644] text-[#0088c2] dark:text-[#7fe3fb] border border-[#c6eaf7] dark:border-[#1f406b] font-extrabold"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Related Service Internal Link (SEO) */}
            <div className="rounded-[24px] bg-white dark:bg-[#0c1d35] border border-[#dfe7ed] dark:border-[#1b3457] p-6 space-y-3">
              <div className="text-xs font-extrabold text-[#64768a] dark:text-[#9cb8d6]">
                {isAr ? 'الخدمة المرتبطة بهذا المشروع' : 'Related Service'}
              </div>
              <Link
                href={relatedService.href}
                className="flex items-center justify-between gap-2 rounded-2xl bg-[#f6f8fa] dark:bg-[#081525] border border-[#dfe7ed] dark:border-[#1b3457] hover:border-[#08bde1] p-4 text-sm font-black text-[#081525] dark:text-white transition-colors"
              >
                <span>{relatedService.label}</span>
                <ArrowIcon size={16} className="text-[#08bde1] shrink-0" />
              </Link>
            </div>

            {/* Project CTA */}
            <div className="rounded-[24px] bg-[#081525] text-white p-6 sm:p-7 space-y-4 shadow-lg">
              <h3 className="text-lg font-black leading-snug">
                {isAr
                  ? 'عندك فكرة مشابهة؟ نقدر نطوّر لك حلًا يناسب نشاطك.'
                  : 'Have a similar idea? We can build a tailored solution for your business.'}
              </h3>
              <p className="text-xs text-sky-100/80 leading-6">
                {isAr
                  ? 'احكي لنا عن نشاطك ومتطلباتك، ونقترح عليك خطة تنفيذ واضحة ومناسبة.'
                  : 'Tell us about your goals and we will map a clear, practical build plan.'}
              </p>
              <Link
                href={`/${locale}/request?service=${project.category}`}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#08bde1] hover:bg-[#00a6c7] text-[#081525] px-5 py-3 text-sm font-black transition-colors"
              >
                <span>{isAr ? 'اطلب مشروعك الآن' : 'Request Your Project Now'}</span>
                <ArrowIcon size={16} />
              </Link>
            </div>

            {/* Back link */}
            <Link
              href={`/${locale}/portfolio`}
              className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0088c2] dark:text-[#08bde1] hover:underline"
            >
              <BackArrow size={15} />
              <span>{t.portfolio_page.backToPortfolio}</span>
            </Link>
          </aside>
        </div>

        {/* Related Projects (Same Client / Same Ecosystem) */}
        {relatedProjects.length > 0 && (
          <section className="pt-8 border-t border-[#dfe7ed] dark:border-[#1b3457] space-y-6">
            <div>
              <span className="text-xs font-extrabold text-[#0088c2] dark:text-[#08bde1]">
                {isAr ? 'مشاريع مرتبطة' : 'Related Projects'}
              </span>
              <h2 className="text-2xl font-black text-[#081525] dark:text-white mt-1">
                {isAr ? 'أنظمة ومشاريع مكملة لنفس العميل' : 'Companion Systems & Related Work'}
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProjects.map((rel) => (
                <ProjectMockupCard key={rel.id} project={rel} locale={locale} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Fullscreen Interactive Lightbox with Zoom & Mobile Swipe */}
      {lightboxIndex !== null && galleryItems[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'عارض صور المشروع' : 'Project image lightbox'}
          className="fixed inset-0 z-50 bg-[#050d18]/95 backdrop-blur-md flex flex-col"
          onClick={closeLightbox}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current
            const delta = endX - touchStartX.current
            if (Math.abs(delta) > 45) {
              stepLightbox(delta > 0 ? (isAr ? 1 : -1) : isAr ? -1 : 1)
            }
            touchStartX.current = null
          }}
        >
          {/* Lightbox Topbar */}
          <div
            className="flex items-center justify-between px-4 sm:px-6 py-4 text-white border-b border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-xs sm:text-sm font-bold truncate">
              <span>{lightboxIndex + 1} / {galleryItems.length}</span>
              {(isAr ? galleryItems[lightboxIndex].captionAr : galleryItems[lightboxIndex].captionEn) && (
                <span className="ms-3 text-sky-200/85">
                  — {isAr ? galleryItems[lightboxIndex].captionAr : galleryItems[lightboxIndex].captionEn}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center cursor-pointer"
                aria-label={zoomed ? (isAr ? 'تصغير' : 'Zoom out') : (isAr ? 'تكبير' : 'Zoom in')}
              >
                {zoomed ? <ZoomOut size={17} /> : <ZoomIn size={17} />}
              </button>
              <button
                type="button"
                onClick={closeLightbox}
                className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center cursor-pointer"
                aria-label={isAr ? 'إغلاق' : 'Close'}
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Image Stage */}
          <div
            className="flex-1 relative flex items-center justify-center p-4 sm:p-8 overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {galleryItems.length > 1 && (
              <button
                type="button"
                onClick={() => stepLightbox(-1)}
                aria-label={isAr ? 'الصورة السابقة' : 'Previous image'}
                className="fixed start-3 sm:start-6 top-1/2 -translate-y-1/2 z-10 h-11 w-11 rounded-full bg-white/15 hover:bg-white/25 text-white grid place-items-center cursor-pointer backdrop-blur-sm"
              >
                {isAr ? <ChevronRight size={22} /> : <ChevronLeft size={22} />}
              </button>
            )}

            <img
              src={galleryItems[lightboxIndex].url}
              alt={
                (isAr ? galleryItems[lightboxIndex].captionAr : galleryItems[lightboxIndex].captionEn) ||
                title
              }
              onClick={() => setZoomed((z) => !z)}
              className={`rounded-xl shadow-2xl transition-transform duration-300 cursor-zoom-in ${
                zoomed ? 'max-w-none w-[140%] sm:w-[120%] cursor-zoom-out' : 'max-h-[78vh] max-w-full object-contain'
              }`}
            />

            {galleryItems.length > 1 && (
              <button
                type="button"
                onClick={() => stepLightbox(1)}
                aria-label={isAr ? 'الصورة التالية' : 'Next image'}
                className="fixed end-3 sm:end-6 top-1/2 -translate-y-1/2 z-10 h-11 w-11 rounded-full bg-white/15 hover:bg-white/25 text-white grid place-items-center cursor-pointer backdrop-blur-sm"
              >
                {isAr ? <ChevronLeft size={22} /> : <ChevronRight size={22} />}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
