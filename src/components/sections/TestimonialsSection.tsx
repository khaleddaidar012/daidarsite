'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  MessageSquareQuote,
  Pause,
  Play,
  Quote,
  Sparkles,
  Star,
} from 'lucide-react'
import type { Locale } from '@/types'
import { EASE_PREMIUM, ScrollReveal, SpotlightCard } from '@/components/motion/MotionPrimitives'

interface ClientReview {
  id: string
  client_name: string
  client_role: string
  rating: number
  comment: string
  created_at: number
}

interface ReviewStats {
  count: number
  average: number
}

interface TestimonialsSectionProps {
  locale: Locale
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'ع'
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase()
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase()
}

function ReviewCard({
  review,
  isAr,
  index,
  prefersReduced,
}: {
  review: ClientReview
  isAr: boolean
  index: number
  prefersReduced: boolean | null
}) {
  const rating = Math.max(1, Math.min(5, Math.round(Number(review.rating) || 5)))

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={prefersReduced ? undefined : { opacity: 0, y: -14, scale: 0.97 }}
      whileHover={prefersReduced ? undefined : { y: -6 }}
      transition={{ duration: 0.48, delay: index * 0.08, ease: EASE_PREMIUM }}
      className="h-full"
    >
      <SpotlightCard
        spotlightColor="rgba(245, 158, 11, 0.14)"
        className="group h-full rounded-[26px] bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1b3457] p-6 sm:p-7 shadow-[0_12px_32px_rgba(7,27,51,0.06)] hover:border-[#7cd4fa] dark:hover:border-[#38D5FF]/55 hover:shadow-[0_20px_46px_rgba(0,153,220,0.14)] transition-all duration-300"
      >
        <div className="flex flex-col justify-between h-full relative">
          {/* Decorative Watermark Quote */}
          <Quote
            aria-hidden="true"
            size={42}
            className="pointer-events-none absolute -top-1 end-0 text-[#0099DC]/10 dark:text-[#38D5FF]/12"
          />

          <div>
            {/* Animated Golden Stars */}
            <div
              className="flex items-center gap-1 mb-4"
              aria-label={isAr ? `التقييم ${rating} من 5 نجوم` : `Rated ${rating} out of 5 stars`}
            >
              {[1, 2, 3, 4, 5].map((star, sIdx) => {
                const filled = star <= rating
                return (
                  <motion.span
                    key={star}
                    initial={prefersReduced ? false : { opacity: 0, scale: 0.5 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true, amount: 'some' }}
                    transition={{
                      duration: 0.32,
                      delay: index * 0.06 + sIdx * 0.05,
                      ease: EASE_PREMIUM,
                    }}
                  >
                    <Star
                      size={17}
                      className={
                        filled
                          ? 'fill-amber-400 text-amber-400 drop-shadow-[0_1px_5px_rgba(251,191,36,0.4)]'
                          : 'text-slate-200 dark:text-slate-700'
                      }
                    />
                  </motion.span>
                )
              })}
              <span className="ms-2 text-[11px] font-black text-amber-600 dark:text-amber-400 tabular-nums">
                {rating}.0
              </span>
            </div>

            {/* Client Comment */}
            <p className="text-sm sm:text-[15px] text-[#223a58] dark:text-[#d5e6f8] leading-8 font-medium mb-6 whitespace-pre-line">
              «{review.comment}»
            </p>
          </div>

          {/* Client Name & Role Footer */}
          <div className="pt-4 border-t border-[#e8f0f9] dark:border-[#183154] flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-[#071B33] via-[#0e3660] to-[#0099DC] text-white font-black text-sm flex items-center justify-center shrink-0 shadow-md ring-2 ring-[#0099DC]/20">
              {initialsOf(review.client_name)}
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-[15px] font-black text-[#071B33] dark:text-[#f0f7ff] truncate">
                {review.client_name}
              </div>
              <div className="text-xs font-bold text-[#0099DC] dark:text-[#38D5FF] truncate mt-0.5">
                {review.client_role}
              </div>
            </div>
          </div>
        </div>
      </SpotlightCard>
    </motion.div>
  )
}

export function TestimonialsSection({ locale }: TestimonialsSectionProps) {
  const isAr = locale === 'ar'
  const prefersReduced = useReducedMotion()

  const [reviews, setReviews] = useState<ClientReview[]>([])
  const [stats, setStats] = useState<ReviewStats>({ count: 0, average: 0 })
  const [loaded, setLoaded] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [visibleCount, setVisibleCount] = useState(3)

  useEffect(() => {
    let active = true
    fetch('/api/reviews', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return
        if (Array.isArray(data.reviews)) {
          setReviews(data.reviews)
        }
        if (data.stats && typeof data.stats.count === 'number') {
          setStats(data.stats)
        }
      })
      .catch(() => {
        // Keep empty state gracefully if offline
      })
      .finally(() => {
        if (active) setLoaded(true)
      })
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
    }, 5500)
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
      className="py-20 lg:py-28 bg-gradient-to-b from-[#F4F8FC] via-white to-[#F4F8FC] dark:from-[#061326] dark:via-[#08172c] dark:to-[#061326] border-b border-[#e2ecf6] dark:border-[#172e4f] relative overflow-hidden"
    >
      {/* Subtle Background Glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-12 start-1/4 h-72 w-72 rounded-full bg-[#0099DC]/8 blur-3xl dark:bg-[#38D5FF]/10" />
        <div className="absolute bottom-8 end-1/4 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl" />
      </div>

      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header Row */}
        <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 lg:mb-14">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#e6f5fd] dark:bg-[#0d2442] border border-[#bde4fb] dark:border-[#1c3d68] px-4 py-1.5 text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-4">
              <MessageSquareQuote size={14} />
              {isAr ? 'آراء عملائنا' : 'Client Testimonials'}
            </span>

            <h2
              id="testimonials-heading"
              className="text-3xl sm:text-4xl lg:text-[42px] font-black text-[#071B33] dark:text-[#f0f7ff] leading-[1.2] tracking-tight mb-3"
            >
              {isAr
                ? 'ماذا يقول عملاؤنا عن تجربتهم معنا؟'
                : 'Trusted by Businesses We Build For'}
            </h2>

            <p className="text-sm sm:text-base text-[#496583] dark:text-[#9cb8d6] leading-relaxed">
              {isAr
                ? 'تقييمات حقيقية من عملاء دعيدر حول جودة التنفيذ، سرعة التواصل، وتأثير الحلول الرقمية على أعمالهم.'
                : 'Real feedback from Daidar clients on build quality, communication, and measurable business impact.'}
            </p>
          </div>

          {/* Live Average Rating Pill */}
          {stats.count > 0 && (
            <div className="inline-flex items-center gap-3.5 rounded-2xl bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1c3960] px-5 py-3.5 shadow-sm shrink-0">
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
              <div className="h-6 w-px bg-[#dce8f5] dark:bg-[#1c3960]" />
              <div className="leading-tight">
                <div className="text-sm font-black text-[#071B33] dark:text-white tabular-nums">
                  {stats.average.toFixed(1)} / 5
                </div>
                <div className="text-[11px] font-bold text-[#496583] dark:text-[#9cb8d6]">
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

        {/* Loading Skeleton */}
        {!loaded ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6" aria-busy="true">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-60 rounded-[26px] bg-white/80 dark:bg-[#0c1d35]/70 border border-[#dce8f5] dark:border-[#1b3457] p-6 animate-pulse"
              >
                <div className="h-4 w-28 rounded-full bg-slate-200 dark:bg-slate-800 mb-5" />
                <div className="space-y-2.5 mb-8">
                  <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-slate-800" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-2.5 w-20 rounded bg-slate-200 dark:bg-slate-800" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          /* Honest Empty State (Never invent fake testimonials) */
          <ScrollReveal>
            <div className="mx-auto max-w-2xl rounded-[28px] bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1b3457] p-8 sm:p-10 text-center shadow-[0_12px_32px_rgba(7,27,51,0.05)]">
              <div className="mx-auto mb-4 flex items-center justify-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star, idx) => (
                  <motion.span
                    key={star}
                    animate={prefersReduced ? undefined : { y: [0, -4, 0] }}
                    transition={{
                      duration: 2.2,
                      delay: idx * 0.14,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  >
                    <Star size={22} className="fill-amber-400 text-amber-400" />
                  </motion.span>
                ))}
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f5fd] dark:bg-[#102644] px-3 py-1 text-[11px] font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-3">
                <Sparkles size={12} />
                {isAr ? 'تقييمات حقيقية 100%' : '100% Real Client Feedback'}
              </div>
              <p className="text-sm sm:text-base font-bold text-[#223a58] dark:text-[#d5e6f8] leading-relaxed">
                {isAr
                  ? 'نستعرض هنا آراء وتقييمات عملائنا الحقيقية فور تسجيلها بعد تسليم المشاريع — بدون أي تقييمات وهمية.'
                  : 'Verified client reviews appear here as soon as our clients submit them after project delivery.'}
              </p>
            </div>
          </ScrollReveal>
        ) : (
          /* Animated Testimonials Stage */
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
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
                    isAr={isAr}
                    index={idx}
                    prefersReduced={prefersReduced}
                  />
                ))}
              </AnimatePresence>
            </div>

            {/* Carousel Controls when more reviews than visible slots */}
            {isCarousel && (
              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={isAr ? 'الرأي السابق' : 'Previous review'}
                  className="h-10 w-10 rounded-full border border-[#c8dff4] dark:border-[#21416d] bg-white dark:bg-[#0c1d35] text-[#071B33] dark:text-[#e8f0fb] hover:border-[#0099DC] hover:text-[#0099DC] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                >
                  {isAr ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                </button>

                <div className="flex items-center gap-2" role="tablist" aria-label={isAr ? 'شرائح الآراء' : 'Review slides'}>
                  {reviews.map((rev, i) => (
                    <button
                      key={rev.id}
                      type="button"
                      role="tab"
                      aria-selected={i === activeIndex}
                      aria-label={isAr ? `عرض الرأي ${i + 1}` : `Show review ${i + 1}`}
                      onClick={() => setActiveIndex(i)}
                      className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                        i === activeIndex
                          ? 'w-7 bg-[#0099DC]'
                          : 'w-2.5 bg-[#c8dcf0] dark:bg-[#223f68] hover:bg-[#7cd4fa]'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={goNext}
                  aria-label={isAr ? 'الرأي التالي' : 'Next review'}
                  className="h-10 w-10 rounded-full border border-[#c8dff4] dark:border-[#21416d] bg-white dark:bg-[#0c1d35] text-[#071B33] dark:text-[#e8f0fb] hover:border-[#0099DC] hover:text-[#0099DC] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                >
                  {isAr ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
                </button>

                {!prefersReduced && (
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    aria-label={paused ? (isAr ? 'تشغيل التحريك التلقائي' : 'Resume auto-play') : (isAr ? 'إيقاف التحريك التلقائي' : 'Pause auto-play')}
                    className="h-9 w-9 rounded-full border border-[#dce8f5] dark:border-[#1c385e] bg-white/80 dark:bg-[#0c1d35] text-[#496583] dark:text-[#9cb8d6] hover:text-[#0099DC] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    {paused ? <Play size={14} /> : <Pause size={14} />}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
