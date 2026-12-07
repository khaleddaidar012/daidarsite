import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Store, Product, User } from '../types';
import {
  Menu,
  X,
  Globe,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  Home,
  MessageCircle,
  CheckCircle2,
  Clock,
  Store as StoreIcon,
  LogOut,
  LogIn,
  Layers,
  BadgePercent,
  ArrowLeft,
  ArrowRight,
  SlidersHorizontal,
  Eye,
  Pause,
  Play,
  ShieldCheck,
  Smartphone,
  ChevronDown,
  Download,
  Monitor,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import MotaryCleanBackground from './MotaryCleanBackground';
import { StoreDraftModal } from './StoreDraftModal';
import FloatingWhatsAppButton from '../../../shared/FloatingWhatsAppButton';
import { DAIDAR_SUPPORT_WHATSAPP, buildDaidarSupportWhatsAppUrl } from '../../../shared/whatsapp';
import { trackMatjariEvent } from '../services/analytics';

interface HeroLandingViewProps {
  store: Store | null;
  products: Product[];
  currentUser?: User | null;
  onOpenDashboard: () => void;
  onOpenStorefront: (storeId?: string) => void;
  onOpenDemo?: () => void;
  onOpenSetup: () => void;
  onExploreStores?: () => void;
  onOpenMerchantLogin: () => void;
  onLogout?: () => void;
  pwaInstall?: {
    isInstalled: boolean;
    isMobile: boolean;
    onInstall: () => void;
  };
}

interface DemoSlide {
  id: string;
  badge: string;
  title: string;
  description: string;
  detailTag: string;
  image: string;
  imageAlt: string;
  Icon: typeof StoreIcon;
  accentBg: string;
  accentText: string;
}

const SLIDE_INTERVAL_MS = 5000;

export const HeroLandingView: React.FC<HeroLandingViewProps> = ({
  store,
  currentUser,
  onOpenDashboard,
  onOpenDemo,
  onOpenSetup,
  onOpenMerchantLogin,
  onLogout,
  pwaInstall,
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDraftModalOpen, setIsDraftModalOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const { isDark } = useTheme();
  const { t, toggleLang, isArabic } = useLanguage();
  const whatsappNumber = DAIDAR_SUPPORT_WHATSAPP;
  const displayPhone = '+20 10 61532875';
  const logoSrc = isDark
    ? `${import.meta.env.BASE_URL}logo-dark.png`
    : `${import.meta.env.BASE_URL}logo.png`;

  const whatsappMessage = isArabic
    ? 'مرحبًا دعيدر للحلول البرمجية، أود الاستفسار عن منصة متجري (من 200 جنيه شهريًا).'
    : 'Hello Daidar Solutions, I would like to inquire about Matjari stores (starting from 200 EGP/month).';
  const whatsappHref = buildDaidarSupportWhatsAppUrl(whatsappMessage);

  const demoSlides: DemoSlide[] = [
    {
      id: 'demo-catalog',
      badge: isArabic ? 'لقطة من المتجر التجريبي' : 'Live Demo Store Preview',
      title: isArabic ? 'واجهة متجر منظمة بتصنيفات وأسعار واضحة' : 'Organized storefront with clear categories & pricing',
      description: isArabic
        ? 'عميلك يفتح رابط متجرك من الموبايل أو الكمبيوتر، يبحث ويتصفح المنتجات بالتصنيفات والصور دون أي تطبيق.'
        : 'Customers open your store link on mobile or desktop to browse products, categories, and prices instantly.',
      detailTag: isArabic ? '5 تصميمات احترافية قابلة للتبديل' : '5 curated themes ready to switch anytime',
      image: `${import.meta.env.BASE_URL}landing/demo-storefront-catalog.png`,
      imageAlt: isArabic
        ? 'لقطة حقيقية من واجهة متجر النخبة التجريبي تعرض المنتجات والتصنيفات والأسعار'
        : 'Real screenshot of the Matjari demo storefront showing categorized products and prices',
      Icon: StoreIcon,
      accentBg: 'bg-sky-50 dark:bg-sky-950/70',
      accentText: 'text-[#0084d6] dark:text-sky-400',
    },
    {
      id: 'demo-product',
      badge: isArabic ? 'تفاصيل المنتج والشراء' : 'Product Details View',
      title: isArabic ? 'صفحة منتج واضحة تشجع على الطلب المباشر' : 'Clear product view built for direct ordering',
      description: isArabic
        ? 'صورة واضحة، وصف مختصر، سعر صريح، واختيار الكمية بضغطة واحدة بدل تكرار الأسئلة في الرسائل.'
        : 'Clean photo, concise description, upfront price, and one-tap quantity selection instead of repetitive chats.',
      detailTag: isArabic ? 'بدون عمولة على الطلبات (0%)' : 'Zero commission on orders (0%)',
      image: `${import.meta.env.BASE_URL}landing/demo-storefront-product.png`,
      imageAlt: isArabic
        ? 'لقطة حقيقية لنافذة تفاصيل منتج داخل المتجر التجريبي مع اختيار الكمية والإضافة للسلة'
        : 'Real screenshot of the product detail modal inside the Matjari demo store',
      Icon: Layers,
      accentBg: 'bg-sky-50 dark:bg-sky-950/70',
      accentText: 'text-[#0084d6] dark:text-sky-400',
    },
    {
      id: 'demo-mobile-cart',
      badge: isArabic ? 'معاينة الموبايل والسلة' : 'Mobile & Cart Experience',
      title: isArabic ? 'تجربة موبايل سريعة وسلة طلبات واضحة' : 'Fast mobile browsing & effortless cart checkout',
      description: isArabic
        ? 'مُصمم أولًا لشاشات الهاتف ليراجع العميل سلته ويسجّل طلبه بسهولة، وتصلك كل التفاصيل في لوحة التحكم.'
        : 'Designed mobile-first so shoppers review their cart and place orders smoothly straight to your dashboard.',
      detailTag: isArabic ? 'متوافق مع الموبايل + رابط قصير + QR' : 'Mobile-ready + short link + QR code',
      image: `${import.meta.env.BASE_URL}landing/demo-storefront-cart.png`,
      imageAlt: isArabic
        ? 'لقطة حقيقية لمعاينة الهاتف وسلة المشتريات داخل المتجر التجريبي'
        : 'Real mobile screenshot of the demo store shopping cart drawer',
      Icon: Smartphone,
      accentBg: 'bg-sky-50 dark:bg-sky-950/70',
      accentText: 'text-[#0084d6] dark:text-sky-400',
    },
  ];

  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(media.matches);
    sync();
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  }, []);

  const autoPlayActive = !isPaused && !isInteracting && !prefersReducedMotion;

  useEffect(() => {
    if (!autoPlayActive) return;
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % demoSlides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [autoPlayActive, demoSlides.length]);

  const goPrev = useCallback(() => {
    setActiveSlide((current) => (current - 1 + demoSlides.length) % demoSlides.length);
  }, [demoSlides.length]);

  const goNext = useCallback(() => {
    setActiveSlide((current) => (current + 1) % demoSlides.length);
  }, [demoSlides.length]);

  const PrimaryArrow = isArabic ? ArrowLeft : ArrowRight;

  useEffect(() => {
    trackMatjariEvent('campaign_visit', { meta: { locale: isArabic ? 'ar' : 'en' } });
  }, [isArabic]);

  const handlePrimaryAuthAction = () => {
    trackMatjariEvent('start_clicked', { meta: { locale: isArabic ? 'ar' : 'en', source_cta: 'hero_primary' } });
    if (currentUser) {
      onOpenDashboard();
    } else {
      setIsDraftModalOpen(true);
    }
  };

  const handleOpenDemoWithTracking = () => {
    trackMatjariEvent('demo_opened', { isDemo: true, meta: { locale: isArabic ? 'ar' : 'en', source_cta: 'hero_demo' } });
    onOpenDemo?.();
  };

  const faqItems = isArabic
    ? [
      {
        q: 'ماذا يشمل اشتراك 200 جنيه شهريًا؟',
        a: 'يشمل متجرك الإلكتروني الكامل على منصة متجري، 5 تصميمات احترافية قابلة للتبديل، رابطًا قصيرًا قابلًا للمشاركة، كود QR، ولوحة تحكم لإدارة المنتجات والتصنيفات والطلبات — بدون أي عمولة على المبيعات.',
      },
      {
        q: 'هل توجد أي عمولة على الطلبات؟',
        a: 'لا. العمولة على الطلبات 0% — كل طلبات عملائك تُسجل مباشرة في لوحة التحكم الخاصة بك دون خصم أي نسبة من مبيعاتك.',
      },
      {
        q: 'هل الدومين المخصص مشمول في الـ 200 جنيه؟',
        a: 'لا، متجرك يعمل برابط قصير جاهز ضمن الباقة الأساسية. أما الدومين المخصص (مثل yourbrand.com) فهو اختياري وتُعرض تكلفته الفعلية منفصلة من قسم الدومين داخل لوحة التحكم.',
      },
      {
        q: 'هل توجد إضافات اختيارية أخرى؟',
        a: 'نعم، يمكنك اختياريًا إضافة «باقة الحماية والمتابعة» (نسخ احتياطي وإشعارات) بتكلفة 100 جنيه شهريًا، أو الاكتفاء بالباقة الأساسية بـ 200 جنيه شهريًا.',
      },
      {
        q: 'كيف تعمل التجربة المجانية لمدة 14 يومًا؟',
        a: 'اضغط «ابدأ مجانًا» لإنشاء حسابك في دعيدر هب وتجهيز بيانات متجرك وأول منتج، ثم اضغط «نشر المتجر وبدء التجربة (14 يومًا مجانًا)». لا يُطلب أي دفع مقدم ولا يتم تجديد أو خصم تلقائي بعد انتهاء الـ 14 يومًا؛ وبعدها يمكنك الاشتراك في الباقة الأساسية بـ 200 جنيه شهريًا.',
      },
    ]
    : [
      {
        q: 'What is included in the 200 EGP/month Basic plan?',
        a: 'Your complete Matjari storefront, 5 switchable themes, shareable short link, QR code, and full dashboard for products, categories, and orders—with 0% commission.',
      },
      {
        q: 'Do you charge any commission on orders?',
        a: 'No. Order commission is 0%—every order goes directly to your store dashboard without platform sales cuts.',
      },
      {
        q: 'Is a custom domain included in the 200 EGP plan?',
        a: 'No. Your store includes a ready shareable short link. A custom domain (e.g. yourbrand.com) is optional and quoted separately at actual Cloudflare registration cost inside your dashboard.',
      },
      {
        q: 'Are there optional add-ons?',
        a: 'Yes. You can optionally add the Protection & Alerts bundle (backups and notifications) for 100 EGP/month, or stay on the 200 EGP/month Basic plan.',
      },
      {
        q: 'How does the 14-day free trial work?',
        a: 'Click "Start free" to create your Daidar Hub account, set up your store details and first product, then publish to start 14 full days free. No upfront payment and no automatic billing—after the trial, continue with the 200 EGP/month Basic plan.',
      },
    ];

  const currentSlide = demoSlides[activeSlide];
  const CurrentSlideIcon = currentSlide.Icon;

  return (
    <div
      dir={isArabic ? 'rtl' : 'ltr'}
      className="relative min-h-screen bg-[#f7fafe] dark:bg-slate-950 text-[#0e1f38] dark:text-slate-100 flex flex-col justify-between selection:bg-sky-100 selection:text-sky-900 overflow-x-hidden transition-colors font-cairo"
    >
      <MotaryCleanBackground />

      {/* 1. TOP NAVBAR */}
      <header className="w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 sticky top-0 z-40 px-3 sm:px-6 lg:px-8 py-3 transition-colors shadow-2xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label={isArabic ? 'فتح القائمة الجانبية' : 'Open navigation menu'}
              className="px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl bg-white dark:bg-slate-800 hover:bg-[#e6f4fe] dark:hover:bg-sky-950/60 border border-slate-200 dark:border-slate-700 text-[#0e1f38] dark:text-white hover:text-[#0084d6] font-black text-xs sm:text-sm shadow-2xs flex items-center gap-2 transition-all cursor-pointer active:scale-95 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084d6]"
            >
              <Menu className="w-5 h-5 text-[#0084d6]" aria-hidden="true" />
              <span className="hidden xs:inline sm:inline">{isArabic ? 'القائمة' : 'Menu'}</span>
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={logoSrc}
                alt={isArabic ? 'متجري من دعيدر' : 'Matjari by Daidar'}
                className="w-9 h-9 sm:w-10 sm:h-10 object-contain rounded-xl shadow-xs shrink-0 bg-white dark:bg-[#0b1628] border border-slate-100 dark:border-slate-800 p-0.5"
              />
              <div className="min-w-0">
                <span className="font-black text-[#0e1f38] dark:text-white text-sm sm:text-base tracking-tight block truncate">
                  {isArabic ? 'متجري من دعيدر' : 'Matjari by Daidar'}
                </span>
                <span className="text-[10px] sm:text-[11px] text-[#0084d6] dark:text-sky-400 font-bold block -mt-0.5 truncate">
                  {isArabic ? 'ضمن حساب دعيدر هب الموحد' : 'Powered by Daidar Hub'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {pwaInstall && !pwaInstall.isInstalled && (
              <button
                type="button"
                onClick={pwaInstall.onInstall}
                className="btn-gold-install btn-install-pulse hidden md:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl font-black text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-900/70 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#1f1500]" />
                </span>
                <Download className="w-4 h-4 text-[#1f1500] gold-icon-bob shrink-0" aria-hidden="true" />
                <span>{isArabic ? 'ثبّت تطبيق متجري' : 'Install Matjari App'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleLang}
              className="px-2.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084d6]"
            >
              <Globe className="w-3.5 h-3.5 text-[#0084d6]" aria-hidden="true" />
              <span>{t('lang_switch')}</span>
            </button>

            {currentUser ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="px-3 sm:px-4 py-2 rounded-xl sm:rounded-2xl bg-[#0e1f38] dark:bg-sky-950/80 hover:bg-[#152a4a] text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084d6]"
                >
                  <StoreIcon className="w-3.5 h-3.5 text-[#38D5FF]" aria-hidden="true" />
                  <span className="max-w-[100px] sm:max-w-[140px] truncate">
                    {store?.name || currentUser.username}
                  </span>
                </button>
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    aria-label={isArabic ? 'تسجيل الخروج' : 'Sign out'}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                    title={isArabic ? 'تسجيل الخروج' : 'Sign out'}
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={handlePrimaryAuthAction}
                className="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-[#0084d6] hover:bg-[#0074bd] active:scale-95 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-sky-600/20 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0084d6]"
              >
                <LogIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                <span>{isArabic ? 'ابدأ مجانًا' : 'Start free'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 2. SIDEBAR DRAWER (Visitor-safe — no admin portal exposure) */}
      <div
        dir={isArabic ? 'rtl' : 'ltr'}
        aria-hidden={!isSidebarOpen}
        className={`fixed inset-0 z-50 overflow-hidden font-cairo transition-all duration-300 ease-in-out ${isSidebarOpen ? 'opacity-100 pointer-events-auto visible' : 'opacity-0 pointer-events-none invisible delay-200'
          }`}
      >
        <div
          className={`fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity duration-300 ease-in-out cursor-pointer ${isSidebarOpen ? 'opacity-100' : 'opacity-0'
            }`}
          onClick={() => setIsSidebarOpen(false)}
        />

        <div className="fixed inset-y-0 right-0 max-w-full flex">
          <div
            className={`w-screen max-w-xs sm:max-w-sm bg-white dark:bg-[#0b1329] text-slate-800 dark:text-slate-100 shadow-2xl flex flex-col justify-between overflow-y-auto border-s border-slate-200/80 dark:border-slate-800 transform transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'
              }`}
          >
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={logoSrc}
                  alt={isArabic ? 'متجري من دعيدر' : 'Matjari by Daidar'}
                  className="w-8 h-8 object-contain rounded-xl bg-white dark:bg-[#0b1628] border border-slate-200/80 dark:border-slate-800 p-0.5 shrink-0"
                />
                <span className="font-extrabold text-[#0e1f38] dark:text-white text-sm sm:text-base truncate">
                  {isArabic ? 'متجري من دعيدر' : 'Matjari by Daidar'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsSidebarOpen(false)}
                aria-label={isArabic ? 'إغلاق القائمة' : 'Close menu'}
                className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-3 sm:p-4 space-y-1 flex-1 overflow-y-auto">
              {currentUser && (
                <div className="p-3 mb-2 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900/60 flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#0084d6] text-white flex items-center justify-center font-bold text-xs shrink-0">
                      {currentUser.username.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <span className="block font-black text-xs text-[#0e1f38] dark:text-white truncate">
                        {store?.name || currentUser.username}
                      </span>
                      <span className="block text-[10px] font-bold text-[#0084d6] dark:text-sky-400">
                        {isArabic ? 'حساب دعيدر هب' : 'Daidar Hub Account'}
                      </span>
                    </div>
                  </div>
                  {onLogout && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsSidebarOpen(false);
                        onLogout();
                      }}
                      aria-label={isArabic ? 'تسجيل الخروج' : 'Sign out'}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}

              <a
                href={`/${isArabic ? 'ar' : 'en'}`}
                className="w-full text-start px-3.5 py-3 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-[#e6f4fe] dark:hover:bg-sky-950/60 hover:text-[#0084d6] font-bold text-sm flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Home className="w-5 h-5 text-slate-400" aria-hidden="true" />
                  <span>{isArabic ? 'موقع دعيدر الرئيسي' : 'Daidar Main Site'}</span>
                </div>
                <span className="text-xs text-slate-300">{isArabic ? '←' : '→'}</span>
              </a>

              {onOpenDemo && (
                <button
                  type="button"
                  onClick={() => {
                    setIsSidebarOpen(false);
                    onOpenDemo();
                  }}
                  className="w-full text-start px-3.5 py-3 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-[#e6f4fe] dark:hover:bg-sky-950/60 hover:text-[#0084d6] font-bold text-sm flex items-center justify-between transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Eye className="w-5 h-5 text-[#0084d6]" aria-hidden="true" />
                    <span>{isArabic ? 'شوف متجر تجريبي' : 'View demo store'}</span>
                  </div>
                  <span className="text-xs text-slate-300">{isArabic ? '←' : '→'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsSidebarOpen(false);
                  if (currentUser) onOpenDashboard();
                  else onOpenMerchantLogin();
                }}
                className="w-full text-start px-3.5 py-3 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-[#e6f4fe] dark:hover:bg-sky-950/60 hover:text-[#0084d6] font-bold text-sm flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <ShoppingBag className="w-5 h-5 text-slate-400" aria-hidden="true" />
                  <span>
                    {currentUser
                      ? currentUser.role === 'super_admin'
                        ? isArabic
                          ? 'لوحة الإدارة الموحدة'
                          : 'Unified Admin Panel'
                        : isArabic
                          ? 'لوحة تحكم متجري'
                          : 'My Store Dashboard'
                      : isArabic
                        ? 'دخول أصحاب المتاجر (دعيدر هب)'
                        : 'Merchant Sign In (Daidar Hub)'}
                  </span>
                </div>
                <span className="text-xs text-slate-300">{isArabic ? '←' : '→'}</span>
              </button>

              <a
                href={`/${isArabic ? 'ar' : 'en'}/hub`}
                className="w-full text-start px-3.5 py-3 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-[#e6f4fe] dark:hover:bg-sky-950/60 hover:text-[#0084d6] font-bold text-sm flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-slate-400" aria-hidden="true" />
                  <span>{isArabic ? 'حسابي في دعيدر هب' : 'My Daidar Hub Account'}</span>
                </div>
                <span className="text-xs text-slate-300">{isArabic ? '←' : '→'}</span>
              </a>

              {pwaInstall && !pwaInstall.isInstalled && (
                <button
                  type="button"
                  onClick={() => {
                    setIsSidebarOpen(false);
                    pwaInstall.onInstall();
                  }}
                  className="btn-gold-install btn-install-pulse w-full text-start px-3.5 py-3 rounded-xl font-black text-sm flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Download className="w-5 h-5 text-[#1f1500] gold-icon-bob shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="block truncate text-[#1f1500]">{isArabic ? 'ثبّت تطبيق متجري' : 'Install Matjari App'}</span>
                      <span className="block text-[11px] font-bold text-[#3f2c00] truncate">
                        {isArabic ? 'للموبايل والتابلت والكمبيوتر' : 'Phone, tablet & desktop'}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-black text-[#1f1500]">{isArabic ? '←' : '→'}</span>
                </button>
              )}

              <div className="my-2 border-t border-slate-100 dark:border-slate-800/80" />

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full text-start px-3.5 py-3 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-600 font-bold text-sm flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-3">
                  <MessageCircle className="w-5 h-5 text-emerald-500" aria-hidden="true" />
                  <span>{isArabic ? 'تواصل مع دعم دعيدر' : 'Contact Daidar Support'}</span>
                </div>
                <span className="text-xs text-slate-300">↗</span>
              </a>
            </div>

            <div className="p-3.5 sm:p-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={toggleLang}
                className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-[#e6f4fe] hover:text-[#0084d6] flex items-center gap-1 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-[#0084d6]" aria-hidden="true" />
                <span>{t('lang_switch')}</span>
              </button>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold">
                © {new Date().getFullYear()} {isArabic ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. HERO SECTION (Mobile: Copy+CTA first; Desktop RTL: Visual Showcase RIGHT, Copy+CTA LEFT) */}
      <main className="relative z-10 w-full flex-1 pb-24 sm:pb-16">
        <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10 sm:pt-12 sm:pb-14 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12">
            {/* Copy & Offer Column: First on Mobile (order-1), Left on Desktop RTL (lg:order-2) */}
            <div className="order-1 lg:order-2 lg:col-span-6 text-start space-y-5">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-sky-200 bg-white/95 dark:border-sky-800/70 dark:bg-slate-900/90 px-3.5 py-1.5 shadow-2xs">
                <span className="inline-flex h-2 w-2 rounded-full bg-[#0084d6]" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-black text-[#0084d6] dark:text-sky-400">
                  {isArabic ? 'متجرك الإلكتروني مع دعيدر' : 'Your Online Store with Daidar'}
                </span>
              </div>

              <div className="space-y-2.5">
                <h1 className="text-[1.95rem] sm:text-4xl lg:text-[2.75rem] font-black text-[#071B33] dark:text-white tracking-tight leading-[1.35]">
                  {isArabic
                    ? 'ابدأ مجانًا. وخلّي شغلك أونلاين.'
                    : 'Start free. Take your business online.'}
                </h1>

                <p className="inline-flex flex-wrap items-center gap-2 rounded-2xl bg-[#e6f4fe] dark:bg-sky-950/70 border border-sky-200/90 dark:border-sky-800 px-4 py-2 text-sm sm:text-base font-black text-[#071B33] dark:text-sky-200">
                  <span>
                    {isArabic
                      ? '14 يوم مجانًا • بدون دفع مقدم'
                      : '14 days free • No upfront payment'}
                  </span>
                </p>
              </div>

              <p className="text-sm sm:text-base lg:text-[17px] text-slate-600 dark:text-slate-300 font-medium leading-relaxed max-w-xl">
                {isArabic
                  ? 'متجر إلكتروني واضح وسريع لمنتجاتك على الموبايل والكمبيوتر مع 5 تصميمات احترافية، ولوحة تحكم بسيطة لإدارة المنتجات والطلبات وحالاتها دون تعقيد.'
                  : 'A fast, clear storefront for your products on mobile and desktop with 5 curated themes and a straightforward dashboard for products and orders.'}
              </p>

              {/* Primary + Secondary CTAs (Fixed hierarchy, zero layout shift) */}
              <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={handlePrimaryAuthAction}
                  className="min-h-[52px] w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-[#0084d6] hover:bg-[#0074bd] active:scale-[0.98] text-white font-black text-sm sm:text-base shadow-xl shadow-sky-600/25 flex items-center justify-center gap-2.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-300"
                >
                  <StoreIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    {currentUser
                      ? currentUser.role === 'super_admin'
                        ? isArabic
                          ? 'فتح لوحة الإدارة الموحدة'
                          : 'Open Unified Admin'
                        : isArabic
                          ? 'الانتقال إلى مساحة متجري'
                          : 'Open my store workspace'
                      : isArabic
                        ? 'ابدأ مجانًا'
                        : 'Start free'}
                  </span>
                  <PrimaryArrow className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                {onOpenDemo && (
                  <button
                    type="button"
                    onClick={handleOpenDemoWithTracking}
                    className="min-h-[52px] w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white dark:bg-slate-900 hover:bg-[#e6f4fe] dark:hover:bg-sky-950/60 text-[#071B33] dark:text-white border-2 border-[#071B33]/15 dark:border-slate-700 hover:border-[#0084d6] font-black text-sm sm:text-base shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-200"
                  >
                    <Eye className="w-5 h-5 text-[#0084d6] shrink-0" aria-hidden="true" />
                    <span>{isArabic ? 'شوف متجر تجريبي' : 'View demo store'}</span>
                  </button>
                )}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 font-medium leading-6 max-w-xl">
                {isArabic
                  ? 'بعد انتهاء التجربة (14 يومًا مجانًا بدون دفع مقدم أو خصم تلقائي): الباقة الأساسية 200 جنيه شهريًا بدون عمولة على الطلبات. الدومين المخصص وباقة الحماية والمتابعة اختياريان.'
                  : 'After your 14-day free trial (no upfront payment or auto-charge): Basic plan is 200 EGP/month with 0% order commission. Custom domain and Protection bundle are optional.'}
              </p>

              {/* Quick verified highlights */}
              <div className="pt-1 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-bold text-[#071B33] dark:text-slate-200">
                {[
                  isArabic ? '0% عمولة على الطلبات' : '0% order commission',
                  isArabic ? '5 تصميمات احترافية' : '5 curated themes',
                  isArabic ? 'رابط قصير + QR جاهز' : 'Short link + QR ready',
                ].map((label) => (
                  <div
                    key={label}
                    className="flex items-center gap-2 rounded-xl bg-white/90 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-800 px-3 py-2.5 min-h-[44px]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#0084d6] shrink-0" aria-hidden="true" />
                    <span className="leading-snug">{label}</span>
                  </div>
                ))}
              </div>

              {/* Merchant Multi-Device App Install Card (Phone · Tablet · Laptop · Desktop — manual click, hides when installed) */}
              {pwaInstall && !pwaInstall.isInstalled && (
                <div className="install-card-pulse rounded-2xl border border-amber-300/60 bg-gradient-to-l from-[#071B33] via-[#0b2647] to-[#103862] text-white p-4 sm:p-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-400/20 border border-amber-300/50 text-amber-300">
                      <Monitor className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black text-white leading-snug">
                        {isArabic
                          ? 'إدارة متجرك في لمسة واحدة — ثبّت متجري على جهازك'
                          : 'Manage your store in one tap — Install Matjari'}
                      </p>
                      <p className="mt-0.5 text-[11px] sm:text-xs font-medium text-sky-100/90 leading-relaxed">
                        {isArabic
                          ? 'يعمل كتطبيق سريع على الموبايل والتابلت واللابتوب والكمبيوتر لمتابعة طلباتك ومنتجاتك فورًا.'
                          : 'Fast app experience on phone, tablet, laptop & desktop for instant access to orders and products.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={pwaInstall.onInstall}
                    className="btn-gold-install btn-install-pulse min-h-[46px] px-5 py-2.5 rounded-xl font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-950/70 opacity-80" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#1f1500]" />
                    </span>
                    <Download className="w-4 h-4 text-[#1f1500] gold-icon-bob shrink-0" aria-hidden="true" />
                    <span>{isArabic ? 'ثبّت تطبيق متجري' : 'Install Matjari'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Real M04 Demo Store Slider Column: Second on Mobile (order-2), Right on Desktop RTL (lg:order-1) */}
            <div className="order-2 lg:order-1 lg:col-span-6 w-full flex justify-center lg:justify-start">
              <div
                ref={containerRef}
                role="region"
                aria-roledescription="carousel"
                aria-label={isArabic ? 'لقطات حقيقية من المتجر التجريبي' : 'Real demo storefront previews'}
                onMouseEnter={() => setIsInteracting(true)}
                onMouseLeave={() => setIsInteracting(false)}
                onFocusCapture={() => setIsInteracting(true)}
                onBlurCapture={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setIsInteracting(false);
                  }
                }}
                className="w-full max-w-[35rem]"
              >
                <article className="rounded-[1.75rem] border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-[0_22px_54px_-16px_rgba(7,27,51,0.16)]">
                  {/* Fixed aspect-ratio stage for zero layout shift */}
                  <div className="relative w-full aspect-[16/10] bg-[#071B33] overflow-hidden">
                    <img
                      src={currentSlide.image}
                      alt={currentSlide.imageAlt}
                      width={960}
                      height={600}
                      loading="eager"
                      decoding="async"
                      className="w-full h-full object-cover object-top transition-opacity duration-300 motion-reduce:transition-none"
                    />
                    <span
                      className={`absolute top-3 ${isArabic ? 'right-3' : 'left-3'} inline-flex items-center gap-1.5 rounded-full bg-[#071B33]/90 text-white px-3 py-1.5 text-[11px] font-black shadow-md backdrop-blur-sm`}
                    >
                      <CurrentSlideIcon className="w-3.5 h-3.5 text-[#38D5FF]" aria-hidden="true" />
                      <span>{currentSlide.badge}</span>
                    </span>
                  </div>

                  {/* Fixed-height caption area so switching slides never jumps the page */}
                  <div className="p-5 sm:p-6 min-h-[172px] flex flex-col justify-between gap-3">
                    <div>
                      <h2 className="text-base sm:text-lg font-black text-[#071B33] dark:text-white leading-snug">
                        {currentSlide.title}
                      </h2>
                      <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                        {currentSlide.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#f4f9fe] dark:bg-slate-800/80 border border-sky-100 dark:border-slate-700 px-3 py-1.5 text-[11px] font-bold text-[#0084d6] dark:text-sky-400">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{currentSlide.detailTag}</span>
                      </span>

                      {onOpenDemo && (
                        <button
                          type="button"
                          onClick={onOpenDemo}
                          className="inline-flex items-center gap-1.5 text-xs font-black text-[#071B33] dark:text-sky-300 hover:text-[#0084d6] transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#0084d6]" aria-hidden="true" />
                          <span>{isArabic ? 'افتح المتجر التجريبي' : 'Open demo store'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>

                {/* Accessible Slider Controls (Prev / Dots / Next / Explicit Pause-Play) */}
                <div className="mt-3.5 flex items-center justify-between gap-3 px-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label={isArabic ? 'الشريحة السابقة' : 'Previous slide'}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#071B33] dark:text-slate-200 hover:border-[#0084d6] hover:text-[#0084d6] transition-colors shadow-2xs cursor-pointer"
                    >
                      {isArabic ? <ChevronRight className="w-4 h-4" aria-hidden="true" /> : <ChevronLeft className="w-4 h-4" aria-hidden="true" />}
                    </button>

                    <button
                      type="button"
                      onClick={goNext}
                      aria-label={isArabic ? 'الشريحة التالية' : 'Next slide'}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#071B33] dark:text-slate-200 hover:border-[#0084d6] hover:text-[#0084d6] transition-colors shadow-2xs cursor-pointer"
                    >
                      {isArabic ? <ChevronLeft className="w-4 h-4" aria-hidden="true" /> : <ChevronRight className="w-4 h-4" aria-hidden="true" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsPaused((p) => !p)}
                      aria-pressed={isPaused || prefersReducedMotion}
                      aria-label={
                        isPaused || prefersReducedMotion
                          ? isArabic
                            ? 'تشغيل التبديل التلقائي'
                            : 'Resume slideshow'
                          : isArabic
                            ? 'إيقاف التبديل التلقائي'
                            : 'Pause slideshow'
                      }
                      className="inline-flex h-9 px-3 items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#071B33] dark:text-slate-200 hover:border-[#0084d6] hover:text-[#0084d6] transition-colors shadow-2xs cursor-pointer"
                    >
                      {isPaused || prefersReducedMotion ? (
                        <>
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isArabic ? 'تشغيل' : 'Play'}</span>
                        </>
                      ) : (
                        <>
                          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isArabic ? 'إيقاف الحركة' : 'Pause'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2" role="tablist" aria-label={isArabic ? 'شرائح المعاينة' : 'Preview slides'}>
                    {demoSlides.map((slide, idx) => {
                      const isCurrent = idx === activeSlide;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          role="tab"
                          aria-selected={isCurrent}
                          aria-label={slide.title}
                          onClick={() => setActiveSlide(idx)}
                          className={`h-2.5 rounded-full transition-all cursor-pointer ${isCurrent
                            ? 'w-7 bg-[#0084d6]'
                            : 'w-2.5 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                            }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. FEATURES SECTION */}
        <section
          id="features"
          aria-labelledby="matjari-features-heading"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12"
        >
          <div className="text-center max-w-2xl mx-auto mb-8 space-y-2">
            <span className="text-xs font-black text-[#0084d6] dark:text-sky-400">
              {isArabic ? 'لماذا متجري من دعيدر؟' : 'Why Matjari by Daidar?'}
            </span>
            <h2 id="matjari-features-heading" className="text-2xl sm:text-3xl font-black text-[#071B33] dark:text-white">
              {isArabic ? 'كل ما تحتاجه للبيع أونلاين بوضوح' : 'Everything you need to sell online clearly'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                Icon: BadgePercent,
                title: isArabic ? 'بدون عمولة على الطلبات' : 'Zero order commissions',
                detail: isArabic
                  ? 'اشتراك شهري واضح يبدأ من 200 جنيه فقط — 0% عمولة على مبيعاتك وطلباتك.'
                  : 'Clear monthly pricing starting at 200 EGP—0% platform commission on your sales.',
              },
              {
                Icon: Clock,
                title: isArabic ? 'متجرك متاح طوال اليوم' : 'Always-on storefront',
                detail: isArabic
                  ? 'يتصفح العملاء منتجاتك بالتصنيفات والأسعار في أي وقت من الموبايل أو الكمبيوتر.'
                  : 'Customers browse your categorized products and prices anytime from mobile or desktop.',
              },
              {
                Icon: ShoppingBag,
                title: isArabic ? 'طلبات منظمة في لوحة واحدة' : 'Organized orders in one place',
                detail: isArabic
                  ? 'العميل يختار منتجاته ويسجّل طلبه على متجرك، وتتابع أنت تفاصيل الطلب وحالته من لوحتك.'
                  : 'Customers submit orders directly on your store while you track statuses from your dashboard.',
              },
              {
                Icon: SlidersHorizontal,
                title: isArabic ? 'إدارة سهلة ومظهر احترافي' : 'Simple management & 5 themes',
                detail: isArabic
                  ? 'عدّل منتجاتك وأسعارك وشعار متجرك وبدّل بين 5 تصميمات جاهزة بسهولة.'
                  : 'Update products, prices, store logo, and switch between 5 curated themes anytime.',
              },
            ].map(({ Icon, title, detail }) => (
              <article
                key={title}
                className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs hover:border-sky-300 dark:hover:border-sky-700 hover:shadow-md transition-all"
              >
                <span className="mb-4 grid h-11 w-11 place-items-center rounded-2xl bg-[#e6f4fe] text-[#0084d6] dark:bg-sky-950/70 dark:text-sky-400">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <h3 className="text-base font-black text-[#071B33] dark:text-white">{title}</h3>
                <p className="mt-2 text-xs sm:text-sm leading-7 text-slate-600 dark:text-slate-400 font-medium">
                  {detail}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* 5. TRANSPARENT PRICING & SCOPE SECTION */}
        <section
          id="pricing"
          aria-labelledby="matjari-pricing-heading"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12"
        >
          <div className="text-center max-w-2xl mx-auto mb-8 space-y-2">
            <span className="text-xs font-black text-[#0084d6] dark:text-sky-400">
              {isArabic ? 'الأسعار بشفافية كاملة' : 'Transparent pricing'}
            </span>
            <h2 id="matjari-pricing-heading" className="text-2xl sm:text-3xl font-black text-[#071B33] dark:text-white">
              {isArabic ? 'باقة واضحة بدون تكاليف مخفية' : 'Clear plan with no hidden fees'}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Basic Plan Card (Verified 200 EGP/month) */}
            <article className="lg:col-span-7 rounded-3xl border-2 border-[#0084d6] bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-lg shadow-sky-900/5 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <span className="inline-block rounded-full bg-[#e6f4fe] dark:bg-sky-950 text-[#0084d6] dark:text-sky-300 px-3 py-1 text-xs font-black">
                      {isArabic ? 'الباقة الأساسية · متجري' : 'Basic Plan · Matjari'}
                    </span>
                    <h3 className="mt-2 text-xl sm:text-2xl font-black text-[#071B33] dark:text-white">
                      {isArabic ? 'المتجر الإلكتروني المتكامل' : 'Complete Online Store'}
                    </h3>
                  </div>
                  <div className="text-start sm:text-end">
                    <div className="text-3xl sm:text-4xl font-black text-[#0084d6]">
                      {isArabic ? '200 ج.م' : '200 EGP'}
                    </div>
                    <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      {isArabic ? 'شهريًا · بدون عمولة على الطلبات' : 'per month · 0% order commission'}
                    </div>
                  </div>
                </div>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm font-bold text-[#071B33] dark:text-slate-200 my-6">
                  {(isArabic
                    ? [
                      'واجهة متجر سريعة للموبايل والكمبيوتر',
                      '5 تصميمات احترافية قابلة للتبديل',
                      'إدارة المنتجات والصور والتصنيفات',
                      'استقبال الطلبات ومتابعة حالتها',
                      'رابط قصير جاهز للمشاركة + كود QR',
                      'بدون أي عمولة على المبيعات (0%)',
                    ]
                    : [
                      'Fast mobile & desktop storefront',
                      '5 switchable curated themes',
                      'Product, image, and category management',
                      'Direct order intake & status tracking',
                      'Shareable short link + printable QR',
                      '0% commission on sales',
                    ]
                  ).map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0084d6] shrink-0 mt-1" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={handlePrimaryAuthAction}
                  className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#0084d6] hover:bg-[#0074bd] text-white font-black text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{isArabic ? 'ابدأ مجانًا (14 يومًا)' : 'Start free (14 days)'}</span>
                  <PrimaryArrow className="w-4 h-4" aria-hidden="true" />
                </button>
                {onOpenDemo && (
                  <button
                    type="button"
                    onClick={onOpenDemo}
                    className="min-h-[48px] px-5 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 text-[#071B33] dark:text-white hover:border-[#0084d6] font-extrabold text-sm transition-colors cursor-pointer"
                  >
                    {isArabic ? 'شوف متجر تجريبي' : 'View demo store'}
                  </button>
                )}
              </div>
            </article>

            {/* Optional Add-ons & Separate Costs Clarity Card */}
            <article className="lg:col-span-5 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-[#071B33] text-white p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <span className="inline-block rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-black text-[#38D5FF]">
                  {isArabic ? 'إضافات اختيارية منفصلة' : 'Separate optional add-ons'}
                </span>
                <h3 className="text-xl font-black">
                  {isArabic ? 'ما لا يدخل ضمن الـ 200 جنيه' : 'What is billed separately'}
                </h3>

                <div className="space-y-3">
                  <div className="rounded-2xl bg-white/8 border border-white/10 p-4">
                    <div className="flex items-center justify-between gap-2 font-black text-sm">
                      <span>{isArabic ? 'باقة الحماية والمتابعة' : 'Protection & Alerts Bundle'}</span>
                      <span className="text-[#38D5FF]">{isArabic ? '+100 ج.م/شهر' : '+100 EGP/mo'}</span>
                    </div>
                    <p className="mt-1 text-xs text-sky-100/85 leading-relaxed">
                      {isArabic
                        ? 'إضافة اختيارية للنسخ الاحتياطي والإشعارات عند رغبتك بها.'
                        : 'Optional add-on for automated backups and notifications.'}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white/8 border border-white/10 p-4">
                    <div className="flex items-center justify-between gap-2 font-black text-sm">
                      <span>{isArabic ? 'الدومين المخصص (اسم نطاق خاص)' : 'Custom Domain'}</span>
                      <span className="text-[#38D5FF]">{isArabic ? 'تسعير سنوي منفصل' : 'Separate annual quote'}</span>
                    </div>
                    <p className="mt-1 text-xs text-sky-100/85 leading-relaxed">
                      {isArabic
                        ? 'متجرك يعمل فورًا برابط قصير مجاني؛ وإذا أردت دومين خاصًا مثل yourbrand.com يُحسب بسعر التسجيل الفعلي من داخل لوحة التحكم.'
                        : 'Your store includes a short link; custom domains like yourbrand.com are quoted separately at actual registration cost.'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white/5 border border-white/10 p-4 text-xs text-sky-100 leading-relaxed flex flex-wrap items-center justify-between gap-2">
                <span>
                  {isArabic
                    ? 'دعم ومساعدة مباشرة من فريق دعيدر عبر واتساب:'
                    : 'Direct onboarding help from Daidar via WhatsApp:'}
                </span>
                <a
                  href={`tel:${whatsappNumber}`}
                  dir="ltr"
                  className="font-mono font-black text-[#38D5FF] hover:underline"
                >
                  {displayPhone}
                </a>
              </div>
            </article>
          </div>
        </section>

        {/* 6. HOW IT WORKS IN 3 STEPS */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 text-center space-y-8">
          <div className="space-y-2 max-w-2xl mx-auto">
            <span className="text-xs font-black text-[#0084d6] dark:text-sky-400">
              {isArabic ? 'كيف يعمل متجري؟' : 'How Matjari works'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#071B33] dark:text-white">
              {isArabic ? '3 خطوات بسيطة لإطلاق متجرك' : '3 simple steps to launch your store'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                num: isArabic ? '١' : '1',
                bg: 'bg-[#0084d6]',
                title: isArabic ? 'أنشئ حسابك الموحد في دعيدر هب' : 'Create your Daidar Hub account',
                desc: isArabic
                  ? 'سجّل دخولك أو أنشئ حسابك وأضف اسم متجرك ورقم التواصل والنشاط.'
                  : 'Sign in or register on Daidar Hub and enter your store name, contact, and category.',
              },
              {
                num: isArabic ? '٢' : '2',
                bg: 'bg-[#071B33]',
                title: isArabic ? 'أضف منتجاتك واختر تصميم متجرك' : 'Add products & pick a theme',
                desc: isArabic
                  ? 'ارفع صور منتجاتك وأسعارها وتصنيفاتها واختر التصميم الأنسب من 5 ثيمات جاهزة.'
                  : 'Upload product photos, prices, and categories, and choose from 5 ready themes.',
              },
              {
                num: isArabic ? '٣' : '3',
                bg: 'bg-[#0284c7]',
                title: isArabic ? 'انشر متجرك وابدأ التجربة 14 يومًا مجانًا' : 'Publish & start your 14-day free trial',
                desc: isArabic
                  ? 'اضغط نشر المتجر لتبدأ 14 يومًا مجانًا بدون دفع مقدم، وشارك رابط متجرك القصير مع عملائك فورًا.'
                  : 'Click publish to start 14 days free with no upfront payment and share your store link right away.',
              },
            ].map((step) => (
              <article
                key={step.num}
                className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3 text-start"
              >
                <div className={`w-11 h-11 rounded-2xl ${step.bg} text-white flex items-center justify-center font-black text-lg shadow-sm`}>
                  {step.num}
                </div>
                <h3 className="text-lg font-black text-[#071B33] dark:text-white">{step.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
                  {step.desc}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* 7. CONCISE FAQ SECTION */}
        <section
          id="faq"
          aria-labelledby="matjari-faq-heading"
          className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12"
        >
          <div className="text-center mb-7 space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#0084d6] dark:text-sky-400">
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isArabic ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}</span>
            </span>
            <h2 id="matjari-faq-heading" className="text-2xl sm:text-3xl font-black text-[#071B33] dark:text-white">
              {isArabic ? 'إجابات واضحة قبل أن تبدأ' : 'Clear answers before you start'}
            </h2>
          </div>

          <div className="space-y-3">
            {faqItems.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-start flex items-center justify-between gap-3 font-black text-sm sm:text-base text-[#071B33] dark:text-white cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#0084d6] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium border-t border-slate-100 dark:border-slate-800 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 8. BOTTOM CONVERSION CTA BANNER */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
          <div className="p-7 sm:p-11 rounded-[2rem] bg-gradient-to-l from-[#0084d6] via-[#0264a8] to-[#071B33] text-white shadow-2xl shadow-sky-900/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
            <div className="space-y-2.5 text-start z-10 max-w-xl">
              <span className="px-3 py-1 rounded-full bg-white/15 text-white font-extrabold text-xs inline-flex items-center gap-1.5">
                <span>{isArabic ? 'متجري من دعيدر · من 200 جنيه شهريًا · 0% عمولة' : 'Matjari by Daidar · From 200 EGP/mo · 0% commission'}</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-black leading-tight">
                {isArabic ? 'جرّب المتجر التجريبي أو ابدأ تجهيز متجرك الآن' : 'Explore the demo store or start setting up yours'}
              </h2>
              <p className="text-sky-100 text-xs sm:text-sm font-medium leading-relaxed">
                {isArabic
                  ? 'كل خطواتك محفوظة ضمن حساب دعيدر هب الموحد، ويمكنك التواصل معنا عبر واتساب لأي استفسار قبل التفعيل.'
                  : 'Manage everything under your unified Daidar Hub account, or message us on WhatsApp with any questions.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto z-10 shrink-0">
              <button
                type="button"
                onClick={handlePrimaryAuthAction}
                className="min-h-[52px] w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-white text-[#071B33] hover:bg-sky-50 active:scale-[0.98] font-black text-sm sm:text-base shadow-xl transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <StoreIcon className="w-4 h-4 text-[#0084d6] shrink-0" aria-hidden="true" />
                <span>
                  {currentUser
                    ? isArabic
                      ? 'الانتقال إلى مساحة متجري'
                      : 'Open my store workspace'
                    : isArabic
                      ? 'ابدأ تجهيز متجرك'
                      : 'Start setting up your store'}
                </span>
              </button>

              {onOpenDemo && (
                <button
                  type="button"
                  onClick={onOpenDemo}
                  className="min-h-[52px] w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 active:scale-[0.98] text-white font-black text-sm sm:text-base border border-white/25 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isArabic ? 'شوف متجر تجريبي' : 'View demo store'}</span>
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* PRE-SIGNUP SHORT STORE DRAFT MODAL (M05) */}
      <StoreDraftModal
        isOpen={isDraftModalOpen}
        isArabic={isArabic}
        onClose={() => setIsDraftModalOpen(false)}
        onContinueToSignup={() => {
          setIsDraftModalOpen(false);
          onOpenSetup();
        }}
        onGoToExistingLogin={() => {
          setIsDraftModalOpen(false);
          onOpenMerchantLogin();
        }}
      />

      {/* FLOATING WHATSAPP SUPPORT BUTTON */}
      <FloatingWhatsAppButton
        scope="hub"
        ar={isArabic}
        href={whatsappHref}
        tooltip={isArabic ? 'تواصل مع دعم دعيدر عبر واتساب' : 'Ask Daidar support on WhatsApp'}
        label={isArabic ? 'تواصل مع دعم دعيدر عبر واتساب' : 'Contact Daidar support on WhatsApp'}
      />
    </div>
  );
};
