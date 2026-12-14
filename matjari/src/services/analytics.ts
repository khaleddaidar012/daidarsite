import { type ClientEventName, sanitizeEventMeta } from '../../../shared/conversion-events';
import { captureGrowthContext } from '../../../shared/growth-context';

const SESSION_KEY = 'matjari:funnel_sid:v1';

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
