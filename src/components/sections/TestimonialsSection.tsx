'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MessageSquareQuote,
  Pause,
  Play,
  Quote,
  Star,
} from 'lucide-react'
import type { ClientReview, Locale } from '@/types'
import { migratedReviews } from '@/data/reviews'
import { daidarProducts, projects as seedProjects } from '@/data/projects'
import { EASE_PREMIUM, ScrollReveal } from '@/components/motion/MotionPrimitives'

interface ReviewStats {
  count: number
  average: number
}

interface TestimonialsSectionProps {
  locale: Locale
}

const ALL_KNOWN_PROJECTS = [...seedProjects, ...daidarProducts]

function companyMonogram(review: ClientReview): string {
  const source = (review.client_company || review.client_name || 'د').trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase()
}

function resolveLinkedProject(review: ClientReview, locale: Locale): { label: string; href: string } | null {
  if (!review.project_slug && !review.project_id) return null
  const match = ALL_KNOWN_PROJECTS.find(
    (p) => p.slug === review.project_slug || p.id === review.project_id
  )
  if (match?.slug === 'daidar-store') {
    return {
      label: locale === 'ar' ? match.titleAr : match.titleEn,
      href: `/${locale}/hub/stores?view=landing`,
    }
  }
  if (match?.slug === 'daidar-hub') {
    return {
      label: locale === 'ar' ? match.titleAr : match.titleEn,
      href: `/${locale}/hub`,
    }
  }
  if (match) {
    return {
      label: locale === 'ar' ? match.titleAr : match.titleEn,
      href: `/${locale}/portfolio/${match.slug}`,
    }
  }
  if (review.project_slug) {
    return {
      label: locale === 'ar' ? 'استعراض المشروع' : 'View Project',
      href: `/${locale}/portfolio/${review.project_slug}`,
    }
  }
  return null
}

function ReviewCard({
  review,
  locale,
  index,
  prefersReduced,
}: {
  review: ClientReview
  locale: Locale
  index: number
  prefersReduced: boolean | null
}) {
  const isAr = locale === 'ar'
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight
  const rating = Math.max(1, Math.min(5, Math.round(Number(review.rating) || 5)))
  const quoteText = isAr ? review.comment : review.comment_en || review.comment
  const linked = resolveLinkedProject(review, locale)

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReduced ? undefined : { opacity: 0, y: -12 }}
      transition={{ duration: 0.4, delay: index * 0.06, ease: EASE_PREMIUM }}
      className="h-full"
    >
      <article className="group h-full flex flex-col justify-between rounded-[24px] bg-white dark:bg-[#0c1d35] border border-[#dfe7ed] dark:border-[#1b3457] p-6 sm:p-7 shadow-[0_10px_28px_rgba(8,21,37,0.05)] hover:border-[#08bde1]/60 hover:shadow-[0_18px_40px_rgba(8,189,225,0.1)] transition-all duration-300 relative">
        <Quote
          aria-hidden="true"
          size={38}
          className="pointer-events-none absolute top-5 end-5 text-[#08bde1]/12"
        />

        <div>
          {/* Stars */}
          <div
            className="flex items-center gap-1 mb-4"
            aria-label={isAr ? `التقييم ${rating} من 5 نجوم` : `Rated ${rating} out of 5 stars`}
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                size={16}
                className={
                  star <= rating
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-200 dark:text-slate-700'
                }
              />
            ))}
            <span className="ms-2 text-[11px] font-black text-[#081525] dark:text-amber-300 tabular-nums">
              {rating}.0
            </span>
          </div>

          {/* Full Quote Text */}
          <p className="text-sm sm:text-[15px] text-[#11263c] dark:text-[#d5e6f8] leading-8 font-medium mb-6 whitespace-pre-line">
            «{quoteText}»
          </p>
        </div>

        <div className="space-y-4">
          {/* Linked Project Pill */}
          {linked && (
            <Link
              href={linked.href}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#edf8fc] dark:bg-[#102644] border border-[#c6eaf7] dark:border-[#1f406b] hover:border-[#08bde1] px-3 py-1 text-[11px] font-extrabold text-[#0088c2] dark:text-[#08bde1] transition-colors"
            >
              <span className="truncate max-w-[220px]">{linked.label}</span>
              <ArrowIcon size={12} className="shrink-0" />
            </Link>
          )}

          {/* Client & Company Footer (Company Logo or Monogram only — Zero People Photos) */}
          <div className="pt-4 border-t border-[#edf2f7] dark:border-[#183154] flex items-center gap-3.5">
            {review.company_logo ? (
              <div className="h-11 w-11 rounded-xl border border-[#dfe7ed] dark:border-[#1f3b61] bg-white p-1.5 grid place-items-center shrink-0">
                <img
                  src={review.company_logo}
                  alt={review.client_company || review.client_name}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            ) : (
              <div className="h-11 w-11 rounded-xl bg-[#081525] text-[#08bde1] border border-[#08bde1]/30 font-black text-xs grid place-items-center shrink-0">
                {companyMonogram(review)}
              </div>
            )}

            <div className="min-w-0">
              <div className="text-sm sm:text-[15px] font-black text-[#081525] dark:text-[#f0f7ff] truncate">
                {review.client_name}
              </div>
              <div className="text-xs font-bold text-[#64768a] dark:text-[#9cb8d6] truncate mt-0.5">
                {[review.client_role, review.client_company].filter(Boolean).join(' · ')}
              </div>
            </div>
          </div>
        </div>
      </article>
    </motion.div>
  )
}

export function TestimonialsSection({ locale }: TestimonialsSectionProps) {
  const isAr = locale === 'ar'
  const prefersReduced = useReducedMotion()

  const defaultStats: ReviewStats = {
    count: migratedReviews.length,
    average: Number(
      (
        migratedReviews.reduce((acc, r) => acc + r.rating, 0) /
        Math.max(1, migratedReviews.length)
      ).toFixed(1)
    ),
  }

  const [reviews, setReviews] = useState<ClientReview[]>(migratedReviews)
  const [stats, setStats] = useState<ReviewStats>(defaultStats)
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [visibleCount, setVisibleCount] = useState(3)
  const touchStartX = useRef<number | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/reviews', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return
        if (Array.isArray(data.reviews) && data.reviews.length > 0) {
          setReviews(data.reviews)
          if (data.stats && typeof data.stats.count === 'number') {
            setStats(data.stats)
          }
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const updateCount = () => {
      if (window.innerWidth < 768) setVisibleCount(1)
      else if (window.innerWidth < 1024) setVisibleCount(2)
      else setVisibleCount(3)
    }
    updateCount()
    window.addEventListener('resize', updateCount)
    return () => window.removeEventListener('resize', updateCount)
  }, [])

  const isCarousel = reviews.length > visibleCount

  useEffect(() => {
    if (!isCarousel || paused || prefersReduced) return
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % reviews.length)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [isCarousel, paused, prefersReduced, reviews.length])

  const displayedReviews: ClientReview[] = isCarousel
    ? Array.from({ length: visibleCount }, (_, offset) => reviews[(activeIndex + offset) % reviews.length])
    : reviews

  const goPrev = () => {
    if (reviews.length === 0) return
    setActiveIndex((prev) => (prev - 1 + reviews.length) % reviews.length)
  }

  const goNext = () => {
    if (reviews.length === 0) return
    setActiveIndex((prev) => (prev + 1) % reviews.length)
  }

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      className="scroll-mt-24 py-20 lg:py-28 bg-[#f6f8fa] dark:bg-[#061326] border-b border-[#dfe7ed] dark:border-[#172e4f] relative overflow-hidden"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header Row */}
        <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 lg:mb-14">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#edf8fc] dark:bg-[#102644] border border-[#c6eaf7] dark:border-[#1f406b] px-4 py-1.5 text-xs font-extrabold text-[#0088c2] dark:text-[#08bde1] mb-4">
              <MessageSquareQuote size={14} />
              {isAr ? 'تقييمات عملائنا' : 'Client Testimonials'}
            </span>

            <h2
              id="testimonials-heading"
              className="text-3xl sm:text-4xl lg:text-[42px] font-black text-[#081525] dark:text-[#f0f7ff] leading-[1.18] tracking-tight mb-3"
            >
              {isAr
                ? 'ماذا يقول عملاؤنا عن تجربتهم معنا؟'
                : 'What Our Clients Say About Working With Us'}
            </h2>

            <p className="text-sm sm:text-base text-[#64768a] dark:text-[#9cb8d6] leading-relaxed">
              {isAr
                ? 'تقييمات حقيقية من أصحاب شركات ومشاريع تعاملوا مع دعيدر، مرتبطة مباشرة بالمشاريع المنفذة.'
                : 'Verified feedback from business owners and leaders linked directly to their delivered projects.'}
            </p>
          </div>

          {stats.count > 0 && (
            <div className="inline-flex items-center gap-3.5 rounded-2xl bg-white dark:bg-[#0c1d35] border border-[#dfe7ed] dark:border-[#1b3457] px-5 py-3.5 shadow-sm shrink-0">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={16}
                    className={
                      star <= Math.round(stats.average)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-200 dark:text-slate-700'
                    }
                  />
                ))}
              </div>
              <div className="h-6 w-px bg-[#dfe7ed] dark:bg-[#1c3960]" />
              <div className="leading-tight">
                <div className="text-sm font-black text-[#081525] dark:text-white tabular-nums">
                  {stats.average.toFixed(1)} / 5
                </div>
                <div className="text-[11px] font-bold text-[#64768a] dark:text-[#9cb8d6]">
                  {isAr
                    ? stats.count === 1
                      ? 'تقييم حقيقي واحد'
                      : `${stats.count} تقييمات حقيقية`
                    : `${stats.count} verified ${stats.count === 1 ? 'review' : 'reviews'}`}
                </div>
              </div>
            </div>
          )}
        </ScrollReveal>

        {/* Testimonials Stage with Mobile Touch Swipe */}
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null
          }}
          onTouchEnd={(e) => {
            if (!isCarousel || touchStartX.current === null) return
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current
            const delta = endX - touchStartX.current
            if (Math.abs(delta) > 40) {
              if (delta > 0) (isAr ? goNext() : goPrev())
              else (isAr ? goPrev() : goNext())
            }
            touchStartX.current = null
          }}
        >
          <div
            className={
              reviews.length === 1
                ? 'mx-auto max-w-xl'
                : reviews.length === 2
                  ? 'mx-auto max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6'
                  : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
            }
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {displayedReviews.map((review, idx) => (
                <ReviewCard
                  key={`${review.id}-${activeIndex}`}
                  review={review}
                  locale={locale}
                  index={idx}
                  prefersReduced={prefersReduced}
                />
              ))}
            </AnimatePresence>
          </div>

          {isCarousel && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={goPrev}
                aria-label={isAr ? 'التقييم السابق' : 'Previous testimonial'}
                className="h-10 w-10 rounded-full border border-[#dfe7ed] dark:border-[#21416d] bg-white dark:bg-[#0c1d35] text-[#081525] dark:text-[#e8f0fb] hover:border-[#08bde1] hover:text-[#0088c2] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
              >
                {isAr ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
              </button>

              <div className="flex items-center gap-2" role="tablist" aria-label={isAr ? 'شرائح التقييمات' : 'Testimonial slides'}>
                {reviews.map((rev, i) => (
                  <button
                    key={rev.id}
                    type="button"
                    role="tab"
                    aria-selected={i === activeIndex}
                    aria-label={isAr ? `عرض التقييم ${i + 1}` : `Show testimonial ${i + 1}`}
                    onClick={() => setActiveIndex(i)}
                    className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                      i === activeIndex
                        ? 'w-7 bg-[#08bde1]'
                        : 'w-2.5 bg-[#cbd8e4] dark:bg-[#223f68] hover:bg-[#08bde1]/60'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={goNext}
                aria-label={isAr ? 'التقييم التالي' : 'Next testimonial'}
                className="h-10 w-10 rounded-full border border-[#dfe7ed] dark:border-[#21416d] bg-white dark:bg-[#0c1d35] text-[#081525] dark:text-[#e8f0fb] hover:border-[#08bde1] hover:text-[#0088c2] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
              >
                {isAr ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
              </button>

              {!prefersReduced && (
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? (isAr ? 'تشغيل التحريك التلقائي' : 'Resume') : (isAr ? 'إيقاف التحريك التلقائي' : 'Pause')}
                  className="h-9 w-9 rounded-full border border-[#dfe7ed] dark:border-[#1c385e] bg-white dark:bg-[#0c1d35] text-[#64768a] dark:text-[#9cb8d6] hover:text-[#0088c2] flex items-center justify-center transition-colors cursor-pointer"
                >
                  {paused ? <Play size={14} /> : <Pause size={14} />}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
