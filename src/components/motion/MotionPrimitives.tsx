'use client'

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import clsx from 'clsx'

export const EASE_PREMIUM = [0.22, 1, 0.36, 1] as const

export function useSafeReducedMotion(): boolean {
  const prefersReduced = useReducedMotion()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return mounted && Boolean(prefersReduced)
}

/** Subtle top scroll-progress bar matching Daidar Cyan Glow (passive scroll listener, zero spring loop) */
export function ScrollProgressBar() {
  const prefersReduced = useSafeReducedMotion()
  const barRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (prefersReduced) return
    let rafId = 0
    const update = () => {
      rafId = 0
      const el = barRef.current
      if (!el) return
      const max = document.documentElement.scrollHeight - window.innerHeight
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      el.style.transform = `scaleX(${progress})`
    }
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [prefersReduced])

  if (prefersReduced) return null

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      style={{ transform: 'scaleX(0)', transformOrigin: '0% 50%' }}
      className="fixed top-0 inset-x-0 z-50 h-[3px] bg-gradient-to-r from-[#0099DC] via-[#38D5FF] to-[#0099DC] pointer-events-none will-change-transform"
    />
  )
}

/** GPU-accelerated viewport scroll reveal */
export function ScrollReveal({
  children,
  className,
  delay = 0,
  y = 24,
}: {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
}) {
  const prefersReduced = useSafeReducedMotion()

  if (prefersReduced) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      initial={{ opacity: 0.88, y: Math.min(y, 18) }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.52, delay, ease: EASE_PREMIUM }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/** Cursor-tracking Spotlight Hover Card (Linear / Vercel style) */
export function SpotlightCard({
  children,
  className,
  spotlightColor = 'rgba(0, 153, 220, 0.13)',
}: {
  children: ReactNode
  className?: string
  spotlightColor?: string
}) {
  const ref = useRef<HTMLDivElement | null>(null)
  const prefersReduced = useSafeReducedMotion()
  const [pos, setPos] = useState({ x: 0, y: 0, active: false })

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    if (prefersReduced || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    })
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      className={clsx('relative overflow-hidden', className)}
    >
      {!prefersReduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: pos.active ? 1 : 0,
            background: `radial-gradient(420px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 68%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  )
}

/** Ambient gentle float wrapper using GPU CSS keyframes (zero JS main-thread loop) */
export function GentleFloat({
  children,
  className,
  duration = 5.5,
  delay = 0,
}: {
  children: ReactNode
  className?: string
  offset?: number
  duration?: number
  delay?: number
}) {
  return (
    <div
      className={clsx('daidar-float', className)}
      style={{ animationDuration: `${duration}s`, animationDelay: `${delay}s` }}
    >
      {children}
    </div>
  )
}
