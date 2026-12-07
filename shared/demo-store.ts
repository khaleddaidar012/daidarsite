import type { StoreThemeId } from './store-themes';

export const DEMO_STORE_ID = 'demo-matjari-showcase';

export function isDemoStoreId(value: unknown): boolean {
  return typeof value === 'string' && value.trim() === DEMO_STORE_ID;
}

function makeProductSvg(opts: {
  bg1: string;
  bg2: string;
  accent: string;
  badge: string;
  shape: 'watch' | 'audio' | 'wallet' | 'perfume' | 'mug' | 'bag';
}) {
  const shapes: Record<typeof opts.shape, string> = {
    watch: `<rect x="174" y="66" width="52" height="58" rx="14" fill="#0e1f38"/><rect x="174" y="276" width="52" height="58" rx="14" fill="#0e1f38"/><circle cx="200" cy="200" r="82" fill="#ffffff" stroke="#0e1f38" stroke-width="14"/><circle cx="200" cy="200" r="64" fill="#f0f7ff"/><line x1="200" y1="200" x2="200" y2="156" stroke="#0e1f38" stroke-width="8" stroke-linecap="round"/><line x1="200" y1="200" x2="234" y2="216" stroke="${opts.accent}" stroke-width="7" stroke-linecap="round"/><circle cx="200" cy="200" r="8" fill="#0e1f38"/>`,
    audio: `<path d="M116 210a84 84 0 0 1 168 0" fill="none" stroke="#0e1f38" stroke-width="16" stroke-linecap="round"/><rect x="96" y="198" width="42" height="84" rx="20" fill="${opts.accent}" stroke="#0e1f38" stroke-width="8"/><rect x="262" y="198" width="42" height="84" rx="20" fill="${opts.accent}" stroke="#0e1f38" stroke-width="8"/><circle cx="200" cy="238" r="24" fill="#ffffff" opacity="0.5"/>`,
    wallet: `<rect x="92" y="128" width="216" height="148" rx="26" fill="#0e1f38"/><rect x="108" y="144" width="184" height="116" rx="18" fill="${opts.accent}" opacity="0.22"/><rect x="228" y="176" width="84" height="52" rx="16" fill="${opts.accent}" stroke="#ffffff" stroke-width="6"/><circle cx="256" cy="202" r="9" fill="#ffffff"/>`,
    perfume: `<rect x="176" y="80" width="48" height="34" rx="8" fill="#0e1f38"/><rect x="186" y="114" width="28" height="22" fill="${opts.accent}"/><rect x="128" y="136" width="144" height="186" rx="28" fill="#ffffff" stroke="#0e1f38" stroke-width="10"/><rect x="148" y="176" width="104" height="114" rx="14" fill="${opts.accent}" opacity="0.22"/><rect x="162" y="198" width="76" height="44" rx="8" fill="#0e1f38"/>`,
    mug: `<path d="M138 118h112l-12 198a18 18 0 0 1-18 17h-52a18 18 0 0 1-18-17z" fill="#0e1f38"/><rect x="130" y="96" width="128" height="28" rx="10" fill="${opts.accent}"/><path d="M250 156h24a24 24 0 0 1 0 48h-26" fill="none" stroke="#0e1f38" stroke-width="14" stroke-linecap="round"/><rect x="158" y="172" width="72" height="56" rx="12" fill="#ffffff" opacity="0.16"/>`,
    bag: `<path d="M164 134v-20a36 36 0 0 1 72 0v20" fill="none" stroke="#0e1f38" stroke-width="14" stroke-linecap="round"/><rect x="92" y="134" width="216" height="176" rx="26" fill="#0e1f38"/><rect x="114" y="156" width="172" height="52" rx="14" fill="${opts.accent}"/><rect x="180" y="196" width="40" height="24" rx="8" fill="#ffffff"/>`,
  };

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${opts.bg1}"/><stop offset="100%" stop-color="${opts.bg2}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="330" cy="70" r="90" fill="${opts.accent}" opacity="0.10"/><circle cx="70" cy="340" r="100" fill="#0e1f38" opacity="0.06"/>${shapes[opts.shape]}<rect x="20" y="20" width="114" height="32" rx="16" fill="#0e1f38" opacity="0.88"/><text x="77" y="41" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#ffffff">${opts.badge}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export interface DemoStoreRecord {
  id: string;
  name: string;
  activity_type: string;
  whatsapp_number: string;
  currency: string;
  bio: string;
  facebook_url: string;
  logo_data: string;
  is_active: number;
  is_demo: true;
  effective_status: 'active';
  is_paid_subscription: true;
  needs_upgrade: false;
  plan_name: string;
  theme_id: StoreThemeId;
}

export interface DemoProductRecord {
  id: string;
  store_id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image_data: string;
  is_available: number;
}

export function getDemoStore(isArabic = true, themeId: StoreThemeId = 'classic'): DemoStoreRecord {
  return {
    id: DEMO_STORE_ID,
    name: isArabic ? 'متجر النخبة التجريبي' : 'Al-Nokhba Demo Store',
    activity_type: isArabic ? 'عرض توضيحي لمتجري من دعيدر' : 'Matjari by Daidar Showcase',
    whatsapp_number: '',
    currency: isArabic ? 'ج.م' : 'EGP',
    bio: isArabic
      ? 'متجر تجريبي رسمي لتجربة التصفح والتصنيفات وتفاصيل المنتج والسلة دون تسجيل أو إرسال طلبات حقيقية.'
      : 'Official demo store to preview browsing, categories, product details, and cart without sign-up or real orders.',
    facebook_url: '',
    logo_data: '/matjari/store-mark.svg',
    is_active: 1,
    is_demo: true,
    effective_status: 'active',
    is_paid_subscription: true,
    needs_upgrade: false,
    plan_name: isArabic ? 'متجر تجريبي' : 'Demo Store',
    theme_id: themeId,
  };
}

export function getDemoProducts(isArabic = true): DemoProductRecord[] {
  return [
    {
      id: 'demo-prod-watch',
      store_id: DEMO_STORE_ID,
      name: isArabic ? 'ساعة ستانلس كلاسيك (منتج تجريبي)' : 'Classic Steel Watch (Demo)',
      description: isArabic
        ? 'منتج تجريبي للعرض فقط — تصميم معدني أنيق مقاوم للماء للاستخدام اليومي، يوضّح عرض السعر والتفاصيل في متجرك.'
        : 'Sample demo product — refined daily stainless steel watch demonstrating product specs and pricing.',
      price: 1450,
      category: isArabic ? 'ساعات' : 'Watches',
      image_data: makeProductSvg({ bg1: '#eaf5fe', bg2: '#d5ebfb', accent: '#0084d6', badge: isArabic ? 'منتج تجريبي' : 'Demo Item', shape: 'watch' }),
      is_available: 1,
    },
    {
      id: 'demo-prod-audio',
      store_id: DEMO_STORE_ID,
      name: isArabic ? 'سماعة لاسلكية برو (منتج تجريبي)' : 'Wireless Pro Headphones (Demo)',
      description: isArabic
        ? 'منتج تجريبي للعرض فقط — صوت نقي مع عزل ضوضاء وبطارية طويلة، مثالي لتجربة الإضافة للسلة.'
        : 'Sample demo product — crisp wireless audio with noise isolation to test cart interactions.',
      price: 890,
      category: isArabic ? 'إلكترونيات' : 'Electronics',
      image_data: makeProductSvg({ bg1: '#ecfeff', bg2: '#cffafe', accent: '#0284c7', badge: isArabic ? 'منتج تجريبي' : 'Demo Item', shape: 'audio' }),
      is_available: 1,
    },
    {
      id: 'demo-prod-wallet',
      store_id: DEMO_STORE_ID,
      name: isArabic ? 'محفظة جلد طبيعي (منتج تجريبي)' : 'Leather Card Wallet (Demo)',
      description: isArabic
        ? 'منتج تجريبي للعرض فقط — محفظة عملية متعددة الجيوب بتشطيب متقن للاستخدام اليومي.'
        : 'Sample demo product — compact multi-slot leather wallet crafted for everyday use.',
      price: 420,
      category: isArabic ? 'إكسسوارات' : 'Accessories',
      image_data: makeProductSvg({ bg1: '#f0f9ff', bg2: '#e0f2fe', accent: '#0369a1', badge: isArabic ? 'منتج تجريبي' : 'Demo Item', shape: 'wallet' }),
      is_available: 1,
    },
    {
      id: 'demo-prod-perfume',
      store_id: DEMO_STORE_ID,
      name: isArabic ? 'عطر مسك وعود 100مل (منتج تجريبي)' : 'Musk & Oud 100ml (Demo)',
      description: isArabic
        ? 'منتج تجريبي للعرض فقط — تركيبة عطرية ثابتة بتغليف أنيق لتوضيح عرض منتجات العطور والهدايا.'
        : 'Sample demo product — long-lasting fragrance showcasing perfume and gift catalog layout.',
      price: 650,
      category: isArabic ? 'عطور' : 'Fragrances',
      image_data: makeProductSvg({ bg1: '#eef2ff', bg2: '#e0e7ff', accent: '#0084d6', badge: isArabic ? 'منتج تجريبي' : 'Demo Item', shape: 'perfume' }),
      is_available: 1,
    },
    {
      id: 'demo-prod-mug',
      store_id: DEMO_STORE_ID,
      name: isArabic ? 'مج حراري ستانلس (منتج تجريبي)' : 'Insulated Travel Mug (Demo)',
      description: isArabic
        ? 'منتج تجريبي للعرض فقط — يحفظ حرارة المشروبات لساعات طويلة مع غطاء محكم للعمل والسفر.'
        : 'Sample demo product — thermal stainless mug designed for office and commute.',
      price: 310,
      category: isArabic ? 'إكسسوارات' : 'Accessories',
      image_data: makeProductSvg({ bg1: '#f0fdf4', bg2: '#dcfce7', accent: '#0084d6', badge: isArabic ? 'منتج تجريبي' : 'Demo Item', shape: 'mug' }),
      is_available: 1,
    },
    {
      id: 'demo-prod-bag',
      store_id: DEMO_STORE_ID,
      name: isArabic ? 'حقيبة لابتوب مبطنة (منتج تجريبي)' : 'Padded Laptop Bag (Demo)',
      description: isArabic
        ? 'منتج تجريبي للعرض فقط — حماية مبطنة لأجهزة حتى 15.6 بوصة مع جيوب منظمة للشاحن والإكسسوارات.'
        : 'Sample demo product — padded protection for laptops up to 15.6" with organizer pockets.',
      price: 780,
      category: isArabic ? 'إلكترونيات' : 'Electronics',
      image_data: makeProductSvg({ bg1: '#f1f5f9', bg2: '#e2e8f0', accent: '#0084d6', badge: isArabic ? 'منتج تجريبي' : 'Demo Item', shape: 'bag' }),
      is_available: 1,
    },
  ];
}
