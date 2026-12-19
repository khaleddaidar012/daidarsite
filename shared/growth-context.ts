import { extractAllowedUtm, type UtmParams } from './utm';

export type GrowthConsent = 'essential' | 'analytics' | 'marketing';
export const GROWTH_CONSENT = 'matjari_growth_consent';
export const GROWTH_CONTEXT = 'matjari_growth_context';
const VISITOR = 'matjari:growth_visitor';
const SESSION = 'matjari:growth_session';
const TOUCHES = 'matjari:growth_touches';
const SESSION_GAP = 30 * 60_000;
const touchIds = ['campaign_id', 'adset_id', 'ad_id'] as const;
export type GrowthTouch = UtmParams & Partial<Record<(typeof touchIds)[number], string>>;
export interface GrowthContext {
  visitor: string;
  session: string;
  first: GrowthTouch;
  last: GrowthTouch;
  referrer: string | null;
  landing: string;
  device: string;
  browser: string;
}

function readCookie(cookies: string, name: string): string {
  return cookies.split(';').map(cookie => cookie.trim()).find(cookie => cookie.startsWith(name + '='))?.slice(name.length + 1) || '';
}

export function growthConsent(cookies: string): GrowthConsent | undefined {
  const value = readCookie(cookies, GROWTH_CONSENT);
  if (value === 'essential' || value === 'analytics' || value === 'marketing') return value;
}

export function setGrowthConsent(value: GrowthConsent) {
  const flags = '; Path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
  document.cookie = GROWTH_CONSENT + '=' + value + '; Max-Age=15552000' + flags;
  if (value !== 'marketing') {
    const pixel = (window as Window & { fbq?: (...args: string[]) => void }).fbq;
    try { pixel?.('consent', 'revoke'); } catch {}
  }
  if (value === 'essential') {
    document.cookie = GROWTH_CONTEXT + '=; Max-Age=0' + flags;
    try {
      localStorage.removeItem(VISITOR);
      localStorage.removeItem(TOUCHES);
      sessionStorage.removeItem(SESSION);
    } catch {}
  }
}

export function growthTouch(search: string): GrowthTouch {
  const result: GrowthTouch = extractAllowedUtm(search);
  const params = new URLSearchParams(search);
  for (const key of touchIds) {
    const value = params.get(key);
    if (value && /^\d{4,22}$/.test(value)) result[key] = value;
  }
  return result;
}

function cleanTouch(raw: unknown): GrowthTouch {
  if (!raw || typeof raw !== 'object') return {};
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string') params.set(key, value);
  }
  return growthTouch(params.toString());
}

const landingPath = (path: string) => /^\/(?:ar|en)\/hub\/stores\/?$/.test(path) ? path.replace(/\/$/, '') : '/';
const cleanHost = (value: unknown) => typeof value === 'string' && /^[a-z0-9.-]{1,80}\.[a-z]{2,24}$/i.test(value) ? value.toLowerCase() : null;
const isId = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);

export function growthContextFromCookies(cookies: string): GrowthContext | null {
  const consent = growthConsent(cookies);
  if (consent !== 'analytics' && consent !== 'marketing') return null;
  try {
    const data = JSON.parse(decodeURIComponent(readCookie(cookies, GROWTH_CONTEXT)));
    if (!isId(data?.visitor) || !isId(data?.session)) return null;
    return {
      visitor: data.visitor, session: data.session,
      first: cleanTouch(data.first), last: cleanTouch(data.last),
      referrer: cleanHost(data.referrer), landing: landingPath(String(data.landing || '')),
      device: ['mobile', 'tablet', 'desktop'].includes(data.device) ? data.device : 'other',
      browser: ['facebook', 'instagram', 'whatsapp', 'chrome', 'safari', 'firefox', 'edge'].includes(data.browser) ? data.browser : 'other',
    };
  } catch { return null; }
}

export function captureGrowthContext(): GrowthContext | null {
  if (typeof window === 'undefined') return null;
  const consent = growthConsent(document.cookie);
  if (consent !== 'analytics' && consent !== 'marketing') return null;
  try {
    const previousContext = growthContextFromCookies(document.cookie);
    const now = Date.now();
    let storedVisitor: string | null = null;
    let previous: { id: string; at: number } | null = null;
    let stored: { createdAt: number; first: GrowthTouch; last: GrowthTouch; referrer: string; landing: string } | null = null;
    try { storedVisitor = localStorage.getItem(VISITOR); } catch {}
    try { previous = JSON.parse(sessionStorage.getItem(SESSION) || 'null'); } catch {}
    try { stored = JSON.parse(localStorage.getItem(TOUCHES) || 'null'); } catch {}
    const visitor = isId(storedVisitor) ? storedVisitor : previousContext?.visitor || crypto.randomUUID();
    const session = previous
      ? isId(previous.id) && now - previous.at < SESSION_GAP ? previous.id : crypto.randomUUID()
      : previousContext?.session || crypto.randomUUID();
    try { localStorage.setItem(VISITOR, visitor); } catch {}
    try { sessionStorage.setItem(SESSION, JSON.stringify({ id: session, at: now })); } catch {}
    const saved = stored?.createdAt && now - stored.createdAt < 180*86400000 ? stored : previousContext;
    const current = growthTouch(location.search);
    const ua = navigator.userAgent;
    const socialBrowser = /Instagram/i.test(ua) ? 'instagram' : /FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger/i.test(ua) ? 'facebook' : '';
    if (!Object.keys(current).length && !Object.keys(cleanTouch(saved?.last)).length && socialBrowser) current.utm_source = socialBrowser;
    const last = Object.keys(current).length ? current : cleanTouch(saved?.last);
    let referrer = cleanHost(saved?.referrer);
    if (!referrer && document.referrer) {
      const host = new URL(document.referrer).hostname;
      if (host !== location.hostname) referrer = cleanHost(host);
    }
    const context: GrowthContext = {
      visitor, session, first: saved?.first ? cleanTouch(saved.first) : current, last,
      referrer, landing: saved?.landing || landingPath(location.pathname),
      device: /iPad|Tablet/i.test(ua) ? 'tablet' : /Android|Mobile|iPhone/i.test(ua) ? 'mobile' : 'desktop',
      browser: socialBrowser || (/WhatsApp/i.test(ua) ? 'whatsapp' : /Edg/i.test(ua) ? 'edge' : /Firefox|FxiOS/i.test(ua) ? 'firefox'
        : /Chrome|CriOS/i.test(ua) ? 'chrome' : /Safari/i.test(ua) ? 'safari' : 'other'),
    };
    try { localStorage.setItem(TOUCHES, JSON.stringify({ first: context.first, last, referrer, landing: context.landing, createdAt: stored?.createdAt || now })); } catch {}
    document.cookie = GROWTH_CONTEXT + '=' + encodeURIComponent(JSON.stringify(context)) +
      '; Path=/; SameSite=Lax; Max-Age=1800' + (location.protocol === 'https:' ? '; Secure' : '');
    return context;
  } catch { return null; }
}

export function growthHandoff(url: URL): URL {
  if (typeof window === 'undefined' || url.origin !== location.origin) return url;
  const touch = captureGrowthContext()?.last;
  for (const [key, value] of Object.entries(touch || {})) {
    if (value && !url.searchParams.has(key)) url.searchParams.set(key, value);
  }
  return url;
}
