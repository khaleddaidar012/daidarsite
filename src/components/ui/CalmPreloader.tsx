import React from 'react'

type CalmPreloaderProps = {
  locale?: 'ar' | 'en'
  title?: string
  subtitle?: string
  brand?: 'daidar' | 'matjari' | 'neutral'
  fullScreen?: boolean
  fallbackHref?: string
  fallbackLabel?: string
}

/**
 * Calm, zero-JS executive preloader rendered directly in initial HTML so visitors
 * never see raw unstyled text or blank flashes while client bundles hydrate.
 */
export function CalmPreloader({
  locale = 'ar',
  title,
  subtitle,
  brand = 'daidar',
  fullScreen = false,
  fallbackHref,
  fallbackLabel,
}: CalmPreloaderProps) {
  const isAr = locale === 'ar'
  const resolvedTitle =
    title ||
    (brand === 'matjari'
      ? isAr
        ? 'جارٍ تجهيز منصة متجري'
        : 'Preparing Matjari'
      : isAr
        ? 'جارٍ تجهيز الصفحة'
        : 'Preparing your workspace')
  const resolvedSubtitle =
    subtitle ||
    (isAr ? 'لحظات بسيطة وتكون جاهزًا…' : 'Just a moment…')

  return (
    <div
      role="status"
      aria-live="polite"
      dir={isAr ? 'rtl' : 'ltr'}
      className={`daidar-calm-preloader flex flex-col items-center justify-center px-6 text-center ${
        fullScreen ? 'min-h-screen bg-slate-50 dark:bg-[#060f1d]' : 'min-h-[68vh] w-full py-16'
      }`}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @keyframes daidarCalmSlide {
              0% { transform: translateX(-110%); }
              50% { transform: translateX(45%); }
              100% { transform: translateX(210%); }
            }
            @keyframes daidarCalmBreath {
              0%, 100% { transform: scale(1); opacity: 0.92; }
              50% { transform: scale(1.04); opacity: 1; }
            }
            .daidar-calm-bar {
              animation: daidarCalmSlide 1.5s cubic-bezier(0.4, 0, 0.2, 1) infinite;
            }
            .daidar-calm-mark {
              animation: daidarCalmBreath 2.2s ease-in-out infinite;
            }
            @media (prefers-reduced-motion: reduce) {
              .daidar-calm-bar, .daidar-calm-mark { animation: none !important; }
            }
          `,
        }}
      />

      <div className="flex flex-col items-center gap-5 max-w-sm">
        {/* Minimalist emblem inside soft halo */}
        <div className="daidar-calm-mark relative flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-sky-500/10 via-transparent to-cyan-400/15" />
          {brand === 'neutral' ? (
            <span className="relative h-6 w-6 rounded-full border-2 border-sky-600/30 border-t-sky-600 animate-spin" />
          ) : (
            <svg
              width="30"
              height="30"
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
              className="relative text-sky-600 dark:text-sky-400"
            >
              <rect x="4" y="4" width="28" height="28" rx="9" stroke="currentColor" strokeWidth="2.4" strokeOpacity="0.25" />
              <path
                d="M12.5 11.5H18.5C22.2 11.5 24.8 14.1 24.8 18C24.8 21.9 22.2 24.5 18.5 24.5H12.5V11.5Z"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <circle cx="17.5" cy="18" r="2.1" fill="currentColor" />
            </svg>
          )}
        </div>

        {/* Calm text */}
        <div className="space-y-1.5">
          <p className="text-base font-bold tracking-tight text-slate-800 dark:text-slate-100">
            {resolvedTitle}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {resolvedSubtitle}
          </p>
        </div>

        {/* Hairline smooth progress rail */}
        <div className="h-1 w-44 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
          <div className="daidar-calm-bar h-full w-1/2 rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-sky-600" />
        </div>

        {fallbackHref && fallbackLabel && (
          <a
            href={fallbackHref}
            className="mt-2 text-xs font-semibold text-sky-700 underline-offset-4 hover:underline dark:text-sky-400"
          >
            {fallbackLabel}
          </a>
        )}
      </div>
    </div>
  )
}
