import { type ClientEventName, sanitizeEventMeta } from '../../../shared/conversion-events';
import { captureGrowthContext } from '../../../shared/growth-context';
import { sanitizeRoutePath, sanitizeTechErrorHint, type TechErrorType } from '../../../shared/marketing-analytics';

const SESSION_KEY = 'matjari:funnel_sid:v1';
const PAGES_KEY = 'matjari:pages_viewed:v1';

function getSessionToken(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    let sid = window.sessionStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      window.sessionStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return crypto.randomUUID();
  }
}

export function trackMatjariEvent(
  eventName: ClientEventName,
  options?: {
    storeId?: string | null;
    dedupeKey?: string;
    isDemo?: boolean;
    isTest?: boolean;
    meta?: Record<string, string | number | boolean>;
  }
): void {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  const context = captureGrowthContext();
  const utm = context?.last;
  const sid = getSessionToken();
  const dedupeKey = options?.dedupeKey || `${eventName}:${options?.storeId || 'global'}:${sid}`;
  const payload = {
    event_name: eventName,
    dedupe_key: dedupeKey,
    store_id: options?.storeId || undefined,
    is_demo: Boolean(options?.isDemo),
    is_test: Boolean(options?.isTest),
    utm,
    meta: sanitizeEventMeta(options?.meta),
  };

  try {
    void fetch('/api/store/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).then(async response => {
      if (!response.ok) return;
      const { meta } = await response.json();
      if (meta) {
        const { sendBrowserMeta } = await import('./meta-pixel');
        sendBrowserMeta(meta);
      }
    }).catch(() => {});
  } catch {
    // Analytics must never interrupt user flows.
  }
}

export function reportMatjariTechError(
  errorType: TechErrorType,
  details?: {
    routePath?: string;
    statusCode?: number;
    loadMs?: number;
    codeHint?: string;
    dedupeKey?: string;
  }
): void {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  try {
    const context = captureGrowthContext();
    const sid = context?.session || getSessionToken();
    const payload = {
      error_type: errorType,
      route_path: sanitizeRoutePath(details?.routePath || window.location.pathname),
      status_code: details?.statusCode,
      load_ms: details?.loadMs,
      code_hint: sanitizeTechErrorHint(details?.codeHint || ''),
      session_id: sid,
      visitor_id: context?.visitor || sid,
      dedupe_key: details?.dedupeKey,
    };
    void fetch('/api/store/tech-error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Never interrupt user flow
  }
}

export interface BehaviorTrackerHandle {
  markStep: (step: 'landing' | 'video' | 'features' | 'pricing' | 'reviews' | 'demo' | 'start_free' | 'auth') => void;
  flush: () => void;
  stop: () => void;
}

export function startMatjariBehaviorSession(locale: 'ar' | 'en' = 'ar'): BehaviorTrackerHandle {
  const noop: BehaviorTrackerHandle = { markStep: () => {}, flush: () => {}, stop: () => {} };
  if (typeof window === 'undefined' || typeof document === 'undefined') return noop;

  let activeSeconds = 0;
  let maxScrollPct = 0;
  let watchedVideo = false;
  let viewedPricing = false;
  let viewedFeatures = false;
  let viewedReviews = false;
  let openedDemo = false;
  let clickedStartFree = false;
  let lastStep: 'landing' | 'video' | 'features' | 'pricing' | 'reviews' | 'demo' | 'start_free' | 'auth' = 'landing';
  let lastTick = Date.now();
  let jsErrorsSent = 0;

  let pagesViewed = 1;
  try {
    pagesViewed = Math.min(200, (Number(window.sessionStorage.getItem(PAGES_KEY)) || 0) + 1);
    window.sessionStorage.setItem(PAGES_KEY, String(pagesViewed));
  } catch {}

  const updateActive = () => {
    const now = Date.now();
    if (document.visibilityState === 'visible') {
      const delta = Math.floor((now - lastTick) / 1000);
      if (delta > 0 && delta <= 60) activeSeconds += delta;
    }
    lastTick = now;
  };

  const flush = () => {
    updateActive();
    const context = captureGrowthContext();
    const sid = context?.session || getSessionToken();
    const urlParams = new URLSearchParams(window.location.search);
    const payload = JSON.stringify({
      session_id: sid,
      visitor_id: context?.visitor || sid,
      active_seconds: activeSeconds,
      pages_viewed: pagesViewed,
      max_scroll_pct: maxScrollPct,
      watched_video: watchedVideo,
      viewed_pricing: viewedPricing,
      viewed_features: viewedFeatures,
      viewed_reviews: viewedReviews,
      opened_demo: openedDemo,
      clicked_start_free: clickedStartFree,
      last_step: lastStep,
      ref: urlParams.get('ref') || undefined,
    });
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon('/api/store/behavior', blob);
      } else {
        void fetch('/api/store/behavior', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {}
  };

  const markStep: BehaviorTrackerHandle['markStep'] = (step) => {
    lastStep = step;
    if (step === 'video' && !watchedVideo) {
      watchedVideo = true;
      trackMatjariEvent('video_watched', { meta: { locale } });
    }
    if (step === 'pricing' && !viewedPricing) {
      viewedPricing = true;
      trackMatjariEvent('pricing_viewed', { meta: { locale } });
    }
    if (step === 'features' && !viewedFeatures) {
      viewedFeatures = true;
      trackMatjariEvent('features_viewed', { meta: { locale } });
    }
    if (step === 'reviews' && !viewedReviews) {
      viewedReviews = true;
      trackMatjariEvent('reviews_viewed', { meta: { locale } });
    }
    if (step === 'demo') openedDemo = true;
    if (step === 'start_free') clickedStartFree = true;
  };

  let scrollTimer: number | null = null;
  const onScroll = () => {
    if (scrollTimer !== null) return;
    scrollTimer = window.setTimeout(() => {
      scrollTimer = null;
      const docEl = document.documentElement;
      const scrollable = Math.max(1, docEl.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / scrollable) * 100)));
      if (pct > maxScrollPct) maxScrollPct = pct;
    }, 250);
  };

  const onVisibility = () => {
    updateActive();
    if (document.visibilityState === 'hidden') flush();
  };

  const onError = (ev: ErrorEvent) => {
    if (jsErrorsSent >= 2) return;
    jsErrorsSent++;
    reportMatjariTechError('js_error', {
      codeHint: ev.message ? ev.message.slice(0, 48) : 'runtime_error',
    });
  };

  // Slow page load check (> 3.5s)
  const slowTimer = window.setTimeout(() => {
    try {
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      if (nav && nav.loadEventEnd > 3500) {
        reportMatjariTechError('slow_page_load', {
          loadMs: Math.round(nav.loadEventEnd),
          codeHint: 'navigation_slow',
        });
      }
    } catch {}
  }, 4500);

  // Observe pricing / features / reviews / video sections if present in DOM
  let observer: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          const id = (el.id || el.dataset.section || '').toLowerCase();
          if (id.includes('pricing') || id.includes('plan')) markStep('pricing');
          else if (id.includes('feature')) markStep('features');
          else if (id.includes('review') || id.includes('proof') || id.includes('testimonial')) markStep('reviews');
          else if (id.includes('video') || el.tagName === 'VIDEO') markStep('video');
        }
      },
      { threshold: 0.35 }
    );
    const targets = document.querySelectorAll('#pricing, #plans, #features, #reviews, #proof, [data-section], video');
    targets.forEach((el) => observer?.observe(el));
  }

  const tickInterval = window.setInterval(updateActive, 5000);
  const periodicFlush = window.setTimeout(flush, 15000);

  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', flush);
  window.addEventListener('error', onError);

  return {
    markStep,
    flush,
    stop: () => {
      flush();
      window.clearInterval(tickInterval);
      window.clearTimeout(periodicFlush);
      window.clearTimeout(slowTimer);
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      observer?.disconnect();
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('error', onError);
    },
  };
}
