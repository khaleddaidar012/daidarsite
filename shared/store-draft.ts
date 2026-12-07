// Safe pre-signup store draft & slug utilities.
// SECURITY: Never store phone numbers, emails, passwords, tokens, or PII in the draft.

export const STORE_DRAFT_STORAGE_KEY = 'matjari:store-draft:v1';
export const STORE_DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export const RESERVED_STORE_SLUGS = new Set([
  'admin',
  'api',
  'app',
  'articles',
  'auth',
  'billing',
  'cart',
  'checkout',
  'coming-soon',
  'daidar',
  'dashboard',
  'demo',
  'demo-matjari-showcase',
  'docs',
  'domain',
  'domains',
  'employee',
  'en',
  'ar',
  'help',
  'home',
  'hub',
  'inventory',
  'login',
  'logout',
  'matjari',
  'merchant',
  'new',
  'onboarding',
  'order',
  'orders',
  'owner',
  'portfolio',
  'preview',
  'pricing',
  'product',
  'products',
  'register',
  'request',
  's',
  'settings',
  'share',
  'shop',
  'signup',
  'static',
  'store',
  'store-login',
  'stores',
  'subscription',
  'subscriptions',
  'support',
  'system',
  'systems',
  'terms',
  'track',
  'trial',
  'www',
]);

const ARABIC_TO_LATIN: Record<string, string> = {
  أ: 'a',
  إ: 'e',
  آ: 'a',
  ا: 'a',
  ب: 'b',
  ت: 't',
  ث: 'th',
  ج: 'g',
  ح: 'h',
  خ: 'kh',
  د: 'd',
  ذ: 'z',
  ر: 'r',
  ز: 'z',
  س: 's',
  ش: 'sh',
  ص: 's',
  ض: 'd',
  ط: 't',
  ظ: 'z',
  ع: 'a',
  غ: 'gh',
  ف: 'f',
  ق: 'q',
  ك: 'k',
  ل: 'l',
  م: 'm',
  ن: 'n',
  ه: 'h',
  ة: 'a',
  و: 'w',
  ؤ: 'o',
  ي: 'y',
  ى: 'a',
  ئ: 'e',
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

export function normalizeSlugInput(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function suggestSlugFromStoreName(name: string): string {
  const raw = String(name || '').trim();
  if (!raw) return '';
  let transliterated = '';
  for (const ch of raw) {
    if (ARABIC_TO_LATIN[ch]) {
      transliterated += ARABIC_TO_LATIN[ch];
    } else if (/[a-zA-Z0-9\s-]/.test(ch)) {
      transliterated += ch.toLowerCase();
    } else if (/[\u064B-\u065F\u0670]/.test(ch)) {
      // ignore Arabic diacritics
    } else {
      transliterated += ' ';
    }
  }
  let candidate = normalizeSlugInput(transliterated.replace(/\s+/g, '-'));
  if (candidate.length > 0 && candidate.length < 3) {
    candidate = `${candidate}-store`;
  }
  if (/^shop-\d+$/.test(candidate) || RESERVED_STORE_SLUGS.has(candidate)) {
    candidate = `${candidate}-hub`.slice(0, 48);
  }
  return candidate;
}

export interface SlugValidationResult {
  valid: boolean;
  slug: string;
  errorAr?: string;
  errorEn?: string;
}

export function validateStoreSlug(raw: unknown): SlugValidationResult {
  if (typeof raw !== 'string') {
    return {
      valid: false,
      slug: '',
      errorAr: 'أدخل رابطًا مقروءًا لمتجرك (3 إلى 48 حرفًا إنجليزيًا أو أرقامًا).',
      errorEn: 'Enter a readable store link (3 to 48 lowercase letters, numbers, or hyphens).',
    };
  }
  const slug = raw.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$/.test(slug) || slug.includes('--')) {
    return {
      valid: false,
      slug,
      errorAr: 'استخدم من 3 إلى 48 حرفًا إنجليزيًا صغيرًا أو أرقامًا أو شرطة واحدة بين الكلمات.',
      errorEn: 'Use 3 to 48 lowercase letters, numbers, or single hyphens between words.',
    };
  }
  if (/^shop-\d+$/.test(slug)) {
    return {
      valid: false,
      slug,
      errorAr: 'اختر اسمًا مميزًا لمتجرك بدل الأرقام التسلسلية.',
      errorEn: 'Choose a memorable store name instead of a sequential shop number.',
    };
  }
  if (RESERVED_STORE_SLUGS.has(slug)) {
    return {
      valid: false,
      slug,
      errorAr: 'هذا الاسم محجوز للنظام؛ اختر رابطًا آخر لمتجرك.',
      errorEn: 'This link name is reserved by the platform; please pick another.',
    };
  }
  return { valid: true, slug };
}

export interface StoreDraft {
  name: string;
  slug: string;
  updatedAt: number;
}

export function sanitizeStoreDraft(input: { name?: unknown; slug?: unknown }): StoreDraft | null {
  const name = typeof input.name === 'string' ? input.name.trim().slice(0, 120) : '';
  const rawSlug = typeof input.slug === 'string' ? normalizeSlugInput(input.slug) : '';
  const slug = rawSlug || suggestSlugFromStoreName(name);
  if (!name && !slug) return null;
  // Strictly return ONLY name, slug, and timestamp (never phone, email, or secrets).
  return { name, slug, updatedAt: Date.now() };
}

export function saveStoreDraft(input: { name: string; slug: string }): StoreDraft | null {
  const clean = sanitizeStoreDraft(input);
  if (typeof window === 'undefined') return clean;
  try {
    if (!clean) {
      window.localStorage.removeItem(STORE_DRAFT_STORAGE_KEY);
      return null;
    }
    window.localStorage.setItem(STORE_DRAFT_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota/privacy mode failures
  }
  return clean;
}

export function readStoreDraft(now = Date.now()): StoreDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORE_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoreDraft>;
    if (!parsed || typeof parsed !== 'object') return null;
    const updatedAt = Number(parsed.updatedAt) || 0;
    if (updatedAt > 0 && now - updatedAt > STORE_DRAFT_MAX_AGE_MS) {
      window.localStorage.removeItem(STORE_DRAFT_STORAGE_KEY);
      return null;
    }
    const clean = sanitizeStoreDraft({ name: parsed.name, slug: parsed.slug });
    return clean ? { ...clean, updatedAt: updatedAt || now } : null;
  } catch {
    return null;
  }
}

export function clearStoreDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORE_DRAFT_STORAGE_KEY);
  } catch {
    // ignore
  }
}
