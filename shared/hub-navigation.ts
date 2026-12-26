export const hubServiceSections = [
  'stores',
  'systems',
  'tools',
  'partners',
  'academy',
  'marketing',
  'analytics',
  'crm',
  'social',
  'ads',
  'inbox',
  'shipping',
  'payments',
  'ai',
  'booking',
  'community',
] as const;

export const hubSections = [
  'services',
  'dashboard',
  'my-services',
  'subscriptions',
  'account',
  'other-services',
  'login',
  'admin',
  ...hubServiceSections,
] as const;

export const hubAdminSubroutes = [
  'customers',
  'stores',
  'domains',
  'systems',
  'releases',
  'licenses',
  'services',
  'subscriptions',
  'payments',
  'requests',
  'pricing',
  'partners',
  'settings',
  'audit-logs',
  'analytics',
] as const;

export type HubServiceSection = (typeof hubServiceSections)[number];
export type HubSection = (typeof hubSections)[number] | 'home';
export type HubAdminSubroute = (typeof hubAdminSubroutes)[number];

const SAFE_STORE_QUERY_KEYS = new Set([
  'view',
  'tab',
  'onboarding',
  'store_id',
  'return_service',
  'ref',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'fbclid',
  'gclid',
]);

const SAFE_SERVICE_QUERY_KEYS = new Set([
  'store_id',
  'tab',
  'highlight',
  'category',
  'interest',
]);

const SAFE_STORE_TABS = new Set([
  'overview',
  'products',
  'orders',
  'reviews',
  'promotions',
  'settings',
  'subscription',
  'domains',
  'crm',
  'booking',
  'reports',
  'staff',
  'abandoned_carts',
]);

export function safeHubReturn(value: unknown, _locale = 'ar') {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    value.includes('%') ||
    value.includes('#')
  ) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(value, 'https://daidarsoluations.com');
  } catch {
    return null;
  }
  if (parsed.origin !== 'https://daidarsoluations.com') return null;

  const cleanPath =
    parsed.pathname.length > 1 && parsed.pathname.endsWith('/')
      ? parsed.pathname.slice(0, -1)
      : parsed.pathname;

  const allowedPaths = new Set([
    ...['ar', 'en'].flatMap((lang) =>
      ['', ...hubSections].map((section) => `/${lang}/hub${section ? '/' + section : ''}`)
    ),
    ...['ar', 'en'].flatMap((lang) =>
      hubAdminSubroutes.map((sub) => `/${lang}/hub/admin/${sub}`)
    ),
    '/ar/tools',
    '/en/tools',
  ]);
  if (!allowedPaths.has(cleanPath) || cleanPath.endsWith('/hub/login') ||
      /[\u0000-\u001f\u007f]/.test(value) || value.length > 2048 || parsed.pathname !== value.split('?')[0]) return null;

  if (!parsed.search) return value;
  if (/^\/(ar|en)\/hub$/.test(cleanPath) && /^\?flow_code=[A-F0-9]{10}$/.test(parsed.search)) return value;

  // Store route query validation (strictly preserves legacy security tests)
  if (/^\/(ar|en)\/hub\/stores$/.test(cleanPath)) {
    const view = parsed.searchParams.get('view');
    if (view && !['store_owner', 'landing', 'storefront'].includes(view)) return null;
    const tab = parsed.searchParams.get('tab');
    if (tab && !SAFE_STORE_TABS.has(tab)) return null;
    for (const key of parsed.searchParams.keys()) {
      if (!SAFE_STORE_QUERY_KEYS.has(key)) return null;
    }
    return value;
  }

  // Independent service route safe query params
  if (/^\/(ar|en)\/hub\/[a-z-]+$/.test(cleanPath)) {
    const tab = parsed.searchParams.get('tab');
    if (tab && !/^[a-z0-9_-]{1,32}$/i.test(tab)) return null;
    for (const key of parsed.searchParams.keys()) {
      if (!SAFE_SERVICE_QUERY_KEYS.has(key)) return null;
    }
    return value;
  }

  return null;
}

export function storeOwnerLoginUrl(locale = 'ar') {
  const lang = locale === 'en' ? 'en' : 'ar';
  return (
    '/' +
    lang +
    '/hub/login?' +
    new URLSearchParams({ return_to: '/' + lang + '/hub/stores?view=store_owner' }).toString()
  );
}
