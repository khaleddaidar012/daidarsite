import { cartKey } from './types';
import React, { useState, useEffect, useRef } from 'react';
import { Store, Product, CartItem, User, Subscription } from './types';
import { api } from './services/api';
import { HeroLandingView } from './components/HeroLandingView';
import { Footer } from './components/Footer';
import FloatingWhatsAppButton from '../../shared/FloatingWhatsAppButton';
import { buildDaidarSupportWhatsAppUrl } from '../../shared/whatsapp';
import { useLanguage } from './context/LanguageContext';
import { storefrontUrl, openStorePreview } from './services/storefront-url';
import { syncPwaMetadata, usePwaInstall } from './hooks/usePwaInstall';
import {
  InAppBrowserBanner,
  PwaInstallSheet,
  PwaInstallSuccessToast,
  SmartPwaPromptModal,
} from './components/PwaInstallSheet';
import { NetworkStatusBanner } from './components/NetworkStatusBanner';
import { DEMO_STORE_ID, getDemoProducts, getDemoStore, isDemoStoreId } from '../../shared/demo-store';
import { captureUtmFromSearch } from '../../shared/utm';
import { clearStoreDraft, readStoreDraft, receiveStoreDraftHandoff } from '../../shared/store-draft';
import { trackMatjariEvent } from './services/analytics';

const LoginView = React.lazy(() => import('./components/LoginView').then(module => ({ default: module.LoginView })));
const MerchantLoginView = React.lazy(() => import('./components/MerchantLoginView').then(module => ({ default: module.MerchantLoginView })));
const SuperAdminDashboard = React.lazy(() => import('./components/SuperAdminDashboard').then(module => ({ default: module.SuperAdminDashboard })));
const StoreOwnerDashboard = React.lazy(() => import('./components/StoreOwnerDashboard').then(module => ({ default: module.StoreOwnerDashboard })));
const PublicStorefront = React.lazy(() => import('./components/PublicStorefront').then(module => ({ default: module.PublicStorefront })));
const ExploreStoresView = React.lazy(() => import('./components/ExploreStoresView').then(module => ({ default: module.ExploreStoresView })));
const CartDrawer = React.lazy(() => import('./components/CartDrawer').then(module => ({ default: module.CartDrawer })));

import { DemoQrPrint } from './components/DemoQrPrint';

export type AppView = 'demo_qr' | 'landing' | 'login' | 'merchant_login' | 'super_admin' | 'store_owner' | 'storefront' | 'explore_stores';
const integratedWithHub = import.meta.env.VITE_MATJARI_HUB_INTEGRATED === '1';

const SIMT_STOREFRONT_ID = 'store-55c04c47-a228-4e26-96cd-d6b1f616998e';
const SIMT_DEMO_ID = 'demo-matjari-simt';

async function loadPublicDemo(isArabic: boolean): Promise<{ store: Store; products: Product[] }> {
  if (!integratedWithHub) {
    return { store: getDemoStore(isArabic), products: getDemoProducts(isArabic) };
  }

  const [store, products] = await Promise.all([
    api.getStore(SIMT_STOREFRONT_ID),
    api.getProducts(SIMT_STOREFRONT_ID),
  ]);
  if (!store) throw new Error('SIMT storefront is unavailable');

  return {
    store: { ...store, id: SIMT_DEMO_ID, is_demo: true, whatsapp_number: '' },
    products: products.map(product => ({ ...product, store_id: SIMT_DEMO_ID })),
  };
}

export type StoreOwnerTabId =
  | 'overview'
  | 'products'
  | 'orders'
  | 'promotions'
  | 'abandoned'
  | 'reviews'
  | 'crm'
  | 'booking'
  | 'reports'
  | 'staff'
  | 'settings'
  | 'subscription'
  | 'domains';

const VALID_OWNER_TABS = new Set<string>([
  'overview',
  'products',
  'orders',
  'promotions',
  'abandoned',
  'reviews',
  'crm',
  'booking',
  'reports',
  'staff',
  'settings',
  'subscription',
  'domains',
]);

function resolveOwnerTab(raw: string | null, hasKashierOrder: boolean): StoreOwnerTabId {
  if (hasKashierOrder) return 'subscription';
  if (!raw) return 'overview';
  if (raw === 'abandoned_carts') return 'abandoned';
  return VALID_OWNER_TABS.has(raw) ? (raw as StoreOwnerTabId) : 'overview';
}

export const App: React.FC = () => {
  const { isArabic } = useLanguage();


  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentStore, setCurrentStore] = useState<Store | null>(null);
  const [currentSubscription, setCurrentSubscription] = useState<Subscription | null>(null);
  const [view, setView] = useState<AppView>('landing');
  const [storeOwnerTab, setStoreOwnerTab] = useState<StoreOwnerTabId>('overview');
  const [allStores, setAllStores] = useState<Store[]>([]);

  // Public Storefront State
  const [storefrontStore, setStorefrontStore] = useState<Store | null>(null);
  const [storefrontProducts, setStorefrontProducts] = useState<Product[]>([]);
  const [storefrontPreview, setStorefrontPreview] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [onboardingError, setOnboardingError] = useState('');

  const pwaContextKey =
    view === 'storefront' && storefrontStore && !storefrontPreview && !storefrontStore.is_demo
      ? `store:${storefrontStore.id}`
      : view === 'store_owner' && currentUser
        ? `admin:${currentStore?.id || currentUser.id}`
        : null;

  const pwa = usePwaInstall({
    contextKey: pwaContextKey,
    // M12: Never auto-open PWA install modal on first merchant dashboard visit; keep manual install option available.
    autoPromptEnabled: !isLoading && view === 'storefront' && Boolean(pwaContextKey),
  });

  // Only store-to-store invitations belong in the merchant rewards flow.
  useEffect(() => {
    try {
      const refParam = new URLSearchParams(window.location.search).get('ref')?.trim();
      if (refParam && /^MTR-[A-Za-z0-9_-]{1,24}$/i.test(refParam)) {
        const upper = refParam.toUpperCase();
        try { localStorage.setItem('matjari:ref_code', upper); } catch {}
        document.cookie = `matjari_ref=${encodeURIComponent(upper)}; Path=/; Max-Age=2592000; SameSite=Lax`;
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (view !== 'storefront' || !storefrontStore?.id) return;
    const title = document.title;
    document.title = storefrontStore.name || 'متجر إلكتروني';
    return () => { document.title = title; };
  }, [view, storefrontStore?.id, storefrontStore?.name]);

  // Helper to safely navigate and keep URL synchronized with browser history
  const navigateTo = (newView: AppView, params?: { storeId?: string; tab?: StoreOwnerTabId }) => {
    setView(newView);
    const url = new URL(window.location.href);

    if (newView === 'storefront' && params?.storeId) {
      if (isDemoStoreId(params.storeId)) {
        url.searchParams.set('view', 'demo');
        url.searchParams.delete('store_id');
      } else {
        url.searchParams.set('view', 'storefront');
        url.searchParams.set('store_id', params.storeId);
      }
      url.searchParams.delete('tab');
      window.history.pushState({}, '', url.toString());
    } else if (newView === 'merchant_login') {
      url.searchParams.set('view', 'merchant_login');
      url.searchParams.delete('store_id');
      if (params?.tab && params.tab !== 'overview') url.searchParams.set('tab', params.tab);
      else url.searchParams.delete('tab');
      window.history.pushState({}, '', url.toString());
    } else if (newView === 'landing') {
      url.searchParams.set('view', 'landing');
      url.searchParams.delete('store_id');
      url.searchParams.delete('tab');
      window.history.pushState({}, '', url.toString());
    } else if (newView === 'explore_stores') {
      url.searchParams.set('view', 'explore_stores');
      url.searchParams.delete('store_id');
      url.searchParams.delete('tab');
      window.history.pushState({}, '', url.toString());
    } else if (newView === 'store_owner') {
      url.searchParams.set('view', 'store_owner');
      url.searchParams.delete('store_id');
      if (params?.tab && params.tab !== 'overview') url.searchParams.set('tab', params.tab);
      else url.searchParams.delete('tab');
      window.history.pushState({}, '', url.toString());
    } else if (newView === 'super_admin') {
      url.searchParams.set('view', 'super_admin');
      url.searchParams.delete('store_id');
      url.searchParams.delete('tab');
      window.history.pushState({}, '', url.toString());
    } else {
      url.search = '';
      window.history.replaceState({}, '', url.pathname);
    }
  };

  const openMerchantAccess = (mode: 'login' | 'signup' = 'login') => {
    trackMatjariEvent('auth_started', { meta: { source_cta: mode, locale: isArabic ? 'ar' : 'en' } });
    if (integratedWithHub) {
      const lang = isArabic ? 'ar' : 'en';
      const returnTo = `/${lang}/hub/stores/?view=store_owner${mode === 'signup' ? '&onboarding=1' : ''}`;
      const qs = new URLSearchParams({ via: 'hub', locale: lang, return_to: returnTo });
      if (mode === 'signup') qs.set('mode', 'signup');
      window.location.assign(`/api/store/ecosystem/login?${qs.toString()}`);
      return;
    }
    navigateTo('merchant_login');
  };

  const initialized = useRef(false);
  useEffect(() => {
    if (view !== 'explore_stores') return;
    void api.getStores().then(setAllStores).catch(() => {});
  }, [view]);

  // Initialize App & Routing
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const initApp = async () => {
      try {
        setIsLoading(true);
        // Custom domains resolve the store on the server, never from an editable URL.
        const shortSlug = window.location.pathname.match(/^\/s\/([a-z0-9-]+)\/?$/)?.[1];
        if (shortSlug) {
          const response = await fetch('/api/store/short-link?slug=' + encodeURIComponent(shortSlug), { cache: 'no-store' });
          if (!response.ok) throw new Error('المتجر غير موجود');
          const mapping = await response.json();
          const [store, products, session] = await Promise.all([
            api.getStore(mapping.store_id),
            api.getProducts(mapping.store_id),
            api.session().catch(() => null),
          ]);
          if (session) {
            setCurrentUser(session.user);
            setCurrentStore(session.store);
            setCurrentSubscription(session.subscription);
          }
          setStorefrontStore(store); setStorefrontProducts(products); setStorefrontPreview(false); setView('storefront'); setIsLoading(false); return;
        }
        const isHubStoresPath = /^\/(?:ar|en)\/hub\/stores\/?$/.test(window.location.pathname);
        const isLocalHost = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
        if (!isHubStoresPath && !isLocalHost) {
          const domainResponse = await fetch('/api/store/domain-store', { cache: 'no-store' }).catch(() => null);
          if (domainResponse?.ok) {
            const mapping = await domainResponse.json().catch(() => null);
            if (mapping?.store_id) {
              const [store, products, session] = await Promise.all([
                api.getStore(mapping.store_id),
                api.getProducts(mapping.store_id),
                api.session().catch(() => null),
              ]);
              if (session) {
                setCurrentUser(session.user);
                setCurrentStore(session.store);
                setCurrentSubscription(session.subscription);
              }
              setStorefrontStore(store); setStorefrontProducts(products); setStorefrontPreview(false); setView('storefront'); setIsLoading(false); return;
            }
          }
        }
        const params = new URLSearchParams(window.location.search);
        captureUtmFromSearch(window.location.search);
        const explicitView = params.get('view');
        const legacyStoreId = /^\/(?:ar|en)\/hub\/stores\/?$/.test(window.location.pathname)
          ? params.get('store') : null;
        const linkedStoreId = !explicitView && /^store-[a-z0-9-]{1,96}$/i.test(legacyStoreId || '')
          ? legacyStoreId : null;
        const urlView = explicitView || (linkedStoreId ? 'storefront' : null);
        const urlStoreId = params.get('store_id') || linkedStoreId;
        const kashierOrder = params.get('kashier_order');
        const urlTab = resolveOwnerTab(params.get('tab'), Boolean(kashierOrder));
        setStoreOwnerTab(urlTab);

        if (integratedWithHub && urlView === 'demo-qr') {
          setView('demo_qr');
          return;
        }

        // 00. Direct Public Safe Demo Storefront (?view=demo or ?store_id=demo-matjari-showcase)
        if (urlView === 'demo' || (urlView === 'storefront' && isDemoStoreId(urlStoreId))) {
          const demoLangIsAr = !window.location.pathname.startsWith('/en/');
          setStorefrontPreview(false);
          const demo = await loadPublicDemo(demoLangIsAr);
          setStorefrontStore(demo.store);
          setStorefrontProducts(demo.products);
          trackMatjariEvent('demo_opened', { meta: { locale: demoLangIsAr ? 'ar' : 'en', source_cta: 'direct_demo' } });
          setView('storefront');
          setIsLoading(false);
          return;
        }

        // 0. Public Landing Page View (?view=landing or default marketing root): render IMMEDIATELY without blocking on session check!
        if (urlView === 'landing' || (!urlView && !urlStoreId && !params.get('ecosystem_resume'))) {
          try { localStorage.removeItem('my_store_user'); } catch {}
          setView('landing');
          setIsLoading(false);
          void api.session().then((bgSession) => {
            if (bgSession) {
              setCurrentUser(bgSession.user);
              setCurrentStore(bgSession.store);
              setCurrentSubscription(bgSession.subscription);
            }
          }).catch(() => {});
          return;
        }

        // Restore identity only from the server's HttpOnly session cookie.
        try { localStorage.removeItem('my_store_user'); } catch {}
        const session = await api.session().catch(() => null);
        if (session && params.get('ecosystem_resume')) { window.location.assign('/api/store/ecosystem/continue'); return }
        if (session) {
          setCurrentUser(session.user);
          setCurrentStore(session.store);
          setCurrentSubscription(session.subscription);
        }

        // 1. Direct Public Storefront View (?view=storefront&store_id=...)
        if (urlView === 'storefront' && urlStoreId) {
          setStorefrontPreview(params.get('preview') === '1' && Boolean(session));
          const store = await api.getStore(urlStoreId);
          if (store) {
            setStorefrontStore(store);
            const prods = await api.getProducts(store.id);
            setStorefrontProducts(prods);
            setView('storefront');
            setIsLoading(false);
            return;
          }
        }

        // 2. Direct Explore Stores View (?view=explore_stores) - Strictly Super Admin Only
        if (urlView === 'explore_stores') {
          const isSuperAdmin = session?.user.role === 'super_admin';
          if (isSuperAdmin) {
            setView('explore_stores');
          } else {
            setView('landing');
          }
          setIsLoading(false);
          return;
        }

        const urlLang = window.location.pathname.startsWith('/en/') ? 'en' : 'ar';
        const unifiedAdminUrl = `/${urlLang}/hub/admin/stores`;
        const onboarding = integratedWithHub && params.get('onboarding') === '1';
        let handoffDraft = null;
        if (onboarding && (params.has('draft_name') || params.has('draft_slug'))) {
          const cleanUrl = new URL(window.location.href);
          handoffDraft = receiveStoreDraftHandoff(cleanUrl);
          window.history.replaceState({}, '', cleanUrl);
        }
        const storeOwnerUrl = `/${urlLang}/hub/stores/?view=store_owner`;

        // Hub-hosted Matjari always starts from the shared Hub identity. A
        // conflict callback is the one exception: it asks for one-time proof
        // of ownership of the pre-existing Store account.
        if (urlView === 'merchant_login') {
          if (session?.user.role === 'super_admin' && integratedWithHub) {
            window.location.replace(unifiedAdminUrl);
            return;
          }
          if (session) setView(session.user.role === 'super_admin' ? 'super_admin' : 'store_owner');
          else if (integratedWithHub && !params.has('ecosystem_link') && !params.has('ecosystem_resume')) {
            window.location.assign('/api/store/ecosystem/login?via=hub');
            return;
          } else setView('merchant_login');
          setIsLoading(false);
          return;
        }

        // 3. Direct Store Owner Dashboard (?view=store_owner)
        if (urlView === 'store_owner') {
          if (session?.user.role === 'super_admin') {
            if (integratedWithHub) {
              window.location.replace(unifiedAdminUrl);
              return;
            }
            setView('super_admin');
          } else if (session) {
            if (onboarding && !session.store && session.user.role === 'merchant') {
              const draft = handoffDraft || readStoreDraft();
              if (draft?.name) {
                try {
                  await api.createStore({ name: draft.name, slug: draft.slug, client_request_id: String(draft.updatedAt) });
                  clearStoreDraft();
                  const createdSession = await api.session();
                  if (createdSession) {
                    setCurrentUser(createdSession.user);
                    setCurrentStore(createdSession.store);
                    setCurrentSubscription(createdSession.subscription);
                  }
                } catch (error) {
                  setOnboardingError(error instanceof Error ? error.message : '');
                }
              }
            }
            if (onboarding) {
              if (session.store) clearStoreDraft();
              const cleanUrl = new URL(window.location.href);
              cleanUrl.searchParams.delete('onboarding');
              window.history.replaceState({}, '', cleanUrl);
            }
            setView('store_owner');
          } else if (integratedWithHub) {
            const kashierSuffix = kashierOrder ? `&kashier_order=${encodeURIComponent(kashierOrder)}` : '';
            const returnTo = storeOwnerUrl + (onboarding ? '&onboarding=1' : urlTab !== 'overview' ? `&tab=${encodeURIComponent(urlTab)}` + kashierSuffix : '');
            const authQuery = new URLSearchParams({via:'hub', locale:urlLang, return_to:returnTo});
            if (onboarding) authQuery.set('mode', 'signup');
            window.location.assign('/api/store/ecosystem/login?' + authQuery);
            return;
          } else {
            setView('merchant_login');
          }
          setIsLoading(false);
          return;
        }

        if (urlView === 'super_admin' || urlView === 'admin_login' || urlView === 'login') {
          if (integratedWithHub) {
            window.location.replace(unifiedAdminUrl);
            return;
          }
          setView(session?.user.role === 'super_admin' ? 'super_admin' : 'login');
          setIsLoading(false);
          return;
        }

        // 6. DEFAULT ENTRY: The Main Page (landing) — never hijack Hub /stores into legacy SuperAdminDashboard
        if (session?.user.role === 'super_admin' && !integratedWithHub) navigateTo('super_admin');
        else setView('landing');
      } catch (err) {
        console.error('Initialization error:', err);
        setView('landing');
      } finally {
        setIsLoading(false);
      }
    };

    initApp();
  }, []);

  // Handle Login Success
  const handleLoginSuccess = (user: User, store: Store | null, subscription: Subscription | null) => {
    setCurrentUser(user);
    setCurrentStore(store);
    setCurrentSubscription(subscription);
    const params = new URLSearchParams(window.location.search);
    if (params.has('ecosystem_resume')) { window.location.assign('/api/store/ecosystem/continue'); return }
    const desiredTab = params.get('tab') === 'subscription' ? 'subscription' : storeOwnerTab;
    setStoreOwnerTab(desiredTab);
    navigateTo(user.role === 'super_admin' ? 'super_admin' : 'store_owner', user.role === 'super_admin' ? undefined : { tab: desiredTab });
  };

  const handleStorefrontUpgrade = () => {
    const lang = isArabic ? 'ar' : 'en';
    const targetPath = `/${lang}/hub/stores/?view=store_owner&tab=subscription`;
    const host = window.location.hostname;
    const isPrimaryHost = ['daidarsoluations.com', 'www.daidarsoluations.com', 'daidarsite2.pages.dev', 'localhost', '127.0.0.1'].includes(host) || host.endsWith('.daidarsite2.pages.dev') || host.endsWith('.pages.dev');
    if (!isPrimaryHost) {
      window.location.assign(`https://daidarsoluations.com${targetPath}`);
      return;
    }
    if (currentUser?.role === 'merchant') {
      setStoreOwnerTab('subscription');
      navigateTo('store_owner', { tab: 'subscription' });
      return;
    }
    if (integratedWithHub) {
      window.location.assign(targetPath);
      return;
    }
    setStoreOwnerTab('subscription');
    navigateTo(currentUser ? 'store_owner' : 'merchant_login', { tab: 'subscription' });
  };

  // Handle Logout — always clear BOTH Matjari and unified Hub sessions so refresh never re-logs in.
  const handleLogout = async (targetView: AppView = 'merchant_login') => {
    try { await api.logout(); } catch (error) { window.alert(error instanceof Error ? error.message : 'تعذر تسجيل الخروج'); return; }
    if (integratedWithHub) {
      await api.logoutHubSession().catch(() => {});
    }
    setCurrentUser(null);
    setCurrentStore(null);
    setCurrentSubscription(null);
    try { localStorage.removeItem('my_store_user'); } catch {}
    if (integratedWithHub) {
      const lang = isArabic ? 'ar' : 'en';
      window.location.assign(`/${lang}/hub/stores/?view=landing`);
      return;
    }
    navigateTo(targetView);
  };

  const handleStoreOwnerLogout = async () => {
    try { await api.logout(); } catch (error) { window.alert(error instanceof Error ? error.message : 'تعذر تسجيل الخروج'); return; }
    try { await api.logoutHubSession(); } catch (error) { window.alert(error instanceof Error ? error.message : 'تعذر تسجيل الخروج من دعيدر هب'); return; }
    try { localStorage.removeItem('my_store_user'); } catch {}
    const lang = isArabic ? 'ar' : 'en';
    window.location.assign(`/${lang}/hub`);
  };

  // Preview Store in Public Storefront (Opens in new tab)
  const handlePreviewStore = async (storeId: string) => {
    try{await openStorePreview(storeId)}catch(error){window.alert(error instanceof Error?error.message:'تعذر استعراض المتجر')};
  };

  // Open safe public demo storefront (no login, no real orders/reports)
  const handleOpenDemo = async (source = 'direct_demo') => {
    setIsLoading(true);
    try {
      const demo = await loadPublicDemo(isArabic);
      setStorefrontPreview(false);
      setStorefrontStore(demo.store);
      setStorefrontProducts(demo.products);
      navigateTo('storefront', { storeId: DEMO_STORE_ID });
      trackMatjariEvent('demo_opened', { meta: { locale: isArabic ? 'ar' : 'en', source_cta: source } });
    } catch {
      window.alert(isArabic ? 'متجر سِمت التجريبي غير متاح حاليًا. جرّب مرة أخرى.' : 'The SIMT demo store is currently unavailable. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!integratedWithHub && view === 'storefront' && storefrontStore?.is_demo) {
      setStorefrontStore(getDemoStore(isArabic));
      setStorefrontProducts(getDemoProducts(isArabic));
    }
  }, [isArabic, view, storefrontStore?.is_demo]);

  // Open storefront inline (from landing page card clicks)
  const handleOpenStorefront = async (storeId?: string) => {
    if (!storeId) return;
    if (isDemoStoreId(storeId)) {
      handleOpenDemo();
      return;
    }
    try {
      const store = await api.getStore(storeId);
      if (store) {
        setStorefrontStore(store);
        const prods = await api.getProducts(store.id);
        setStorefrontProducts(prods);
        navigateTo('storefront', { storeId });
      }
    } catch (err) {
      console.error('Error opening storefront:', err);
    }
  };

  // Keep PWA manifest, theme-color, and apple-touch-icon synchronized per store or admin
  useEffect(() => {
    if (isLoading) return;
    if (view === 'storefront' && storefrontStore) {
      syncPwaMetadata({ mode: 'storefront', store: storefrontStore, isArabic });
    } else {
      syncPwaMetadata({ mode: 'admin', store: currentStore, isArabic });
    }
  }, [isLoading, view, storefrontStore, currentStore, isArabic]);

  // Strict per-store cart isolation (never leak Store A cart into Store B)
  useEffect(() => {
    const storeId = storefrontStore?.id;
    if (view !== 'storefront' || !storeId) {
      setCart([]);
      return;
    }
    try {
      const saved = localStorage.getItem(`matjari:cart:${storeId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCart(parsed.filter((item: any) => item?.product?.id && item.product.store_id === storeId && Number(item.quantity) > 0));
          return;
        }
      }
    } catch {
      // ignore corrupted storage
    }
    setCart([]);
  }, [view, storefrontStore?.id]);

  useEffect(() => {
    const storeId = storefrontStore?.id;
    if (view !== 'storefront' || !storeId) return;
    try {
      if (cart.length === 0) {
        localStorage.removeItem(`matjari:cart:${storeId}`);
      } else {
        localStorage.setItem(`matjari:cart:${storeId}`, JSON.stringify(cart));
      }
    } catch {
      // ignore storage quota errors
    }
  }, [cart, view, storefrontStore?.id]);

  // Cart operations
  const handleAddToCart = (product: Product, quantityToAdd = 1) => {
    const qty = Math.max(1, Math.floor(quantityToAdd));
    setCart((prev) => {
      const existing = prev.find((item) => cartKey(item.product) === cartKey(product));
      if (existing) {
        return prev.map((item) =>
          cartKey(item.product) === cartKey(product) ? { ...item, quantity: item.quantity + qty } : item
        );
      }
      return [...prev, { product, quantity: qty }];
    });
  };

  const handleUpdateCartQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (cartKey(item.product) === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => cartKey(item.product) !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  // Loading State
  if (isLoading) {
    const publicStoreRequest = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('view') === 'storefront';
    return (
      <div className="min-h-screen bg-[#f7fafe] dark:bg-slate-950 flex items-center justify-center p-4 font-cairo">
        <div role="status" className="text-center space-y-4">
          <img src={`${import.meta.env.BASE_URL}store-mark.svg`} alt={isArabic ? 'متجر' : 'Store'} className="mx-auto h-20 w-20 animate-pulse drop-shadow-sm" />
          <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
            {isArabic ? publicStoreRequest ? 'جارٍ تحميل المتجر…' : 'جارٍ تجهيز متجرك…' : publicStoreRequest ? 'Loading the store…' : 'Preparing your store…'}
          </p>
        </div>
      </div>
    );
  }

  // ─── VIEW ROUTING ────────────────────────────────────────

  // 1. PUBLIC STOREFRONT (Customer view for individual store)
  if (view === 'demo_qr') return <DemoQrPrint isArabic={isArabic} />;

  if (view === 'storefront' && storefrontStore) {
    // Strictly server-verified ownership check: NEVER shown to customers or other merchants
    const isVerifiedStoreOwner = Boolean(
      currentUser &&
      currentUser.role === 'merchant' &&
      (currentStore?.id === storefrontStore.id || currentUser.store_id === storefrontStore.id)
    );
    const isAdminPreview = Boolean(storefrontPreview && currentUser?.role === 'super_admin');

    return (
      <>
        <InAppBrowserBanner
          visible={pwa.showInAppBanner}
          isArabic={isArabic}
          isAndroid={pwa.isAndroid}
          isIOS={pwa.isIOS}
          appName={isArabic ? pwa.inAppBrowser.appNameAr : pwa.inAppBrowser.appNameEn}
          externalChromeUrl={pwa.externalChromeUrl}
          onDismiss={pwa.dismissInAppBanner}
        />
        <NetworkStatusBanner
          isOnline={pwa.isOnline}
          hasUpdate={pwa.hasUpdate}
          onApplyUpdate={pwa.applyUpdate}
          isArabic={isArabic}
        />
        <PublicStorefront
          store={storefrontStore}
          previewMode={isAdminPreview}
          demoMode={Boolean(storefrontStore.is_demo)}
          isStoreOwner={isVerifiedStoreOwner}
          onStartStore={() => openMerchantAccess('signup')}
          products={storefrontProducts}
          cart={cart}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={handleUpdateCartQuantity}
          onOpenCart={() => setIsCartOpen(true)}
          onUpgradeClick={handleStorefrontUpgrade}
          pwaInstall={{
            isInstalled: pwa.isInstalled,
            isMobile: pwa.isMobile,
            onInstall: () => void pwa.triggerInstall(),
          }}
          onBackToDashboard={() => {
            const lang = isArabic ? 'ar' : 'en';
            const dashboardPath = `/${lang}/hub/stores/?view=store_owner`;
            if (currentUser?.role === 'super_admin') {
              navigateTo('super_admin');
            } else if (isVerifiedStoreOwner) {
              if (window.location.pathname.startsWith('/s/')) {
                setView('store_owner');
                window.history.pushState({}, '', dashboardPath);
              } else if (window.location.pathname.includes('/hub/stores')) {
                navigateTo('store_owner');
              } else {
                // Custom domain -> redirect cleanly back to the main Hub dashboard origin
                window.location.assign(`https://daidarsoluations.com${dashboardPath}`);
              }
            } else {
              navigateTo('landing');
            }
          }}
        />
        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          cart={cart}
          onUpdateQuantity={handleUpdateCartQuantity}
          onRemoveItem={handleRemoveFromCart}
          onClearCart={handleClearCart}
          store={storefrontStore}
          isOnline={pwa.isOnline}
          demoMode={Boolean(storefrontStore.is_demo)}
          isStoreOwner={isVerifiedStoreOwner}
          onStartStore={() => openMerchantAccess('signup')}
        />
        <SmartPwaPromptModal
          isOpen={pwa.showFirstVisitModal}
          onInstall={() => void pwa.triggerInstall()}
          onDismiss={pwa.dismissFirstVisitModal}
          isArabic={isArabic}
          appName={storefrontStore.name}
          appIcon={storefrontStore.logo_data || `/api/store/icon?store_id=${encodeURIComponent(storefrontStore.id)}`}
          canPromptNatively={pwa.canPromptNatively}
          isAndroid={pwa.isAndroid}
          isInAppBrowser={pwa.inAppBrowser.isInApp}
          inAppName={isArabic ? pwa.inAppBrowser.appNameAr : pwa.inAppBrowser.appNameEn}
          externalChromeUrl={pwa.externalChromeUrl}
        />
        <PwaInstallSheet
          isOpen={pwa.showGuideModal}
          onClose={() => pwa.setShowGuideModal(false)}
          isArabic={isArabic}
          isIOS={pwa.isIOS}
          isAndroid={pwa.isAndroid}
          isMobile={pwa.isMobile}
          isInAppBrowser={pwa.inAppBrowser.isInApp}
          inAppName={isArabic ? pwa.inAppBrowser.appNameAr : pwa.inAppBrowser.appNameEn}
          canPromptNatively={pwa.canPromptNatively}
          externalChromeUrl={pwa.externalChromeUrl}
          onDirectInstall={() => void pwa.triggerInstall()}
          appName={storefrontStore.name}
          appIcon={storefrontStore.logo_data || `/api/store/icon?store_id=${encodeURIComponent(storefrontStore.id)}`}
        />
        <PwaInstallSuccessToast
          visible={pwa.justInstalled}
          onDismiss={pwa.dismissJustInstalled}
          isArabic={isArabic}
        />
      </>
    );
  }

  // 2. SUPER ADMIN DASHBOARD (Deprecated on Hub-integrated site — redirects to unified Admin V2)
  if (view === 'super_admin' && currentUser?.role === 'super_admin') {
    if (integratedWithHub) {
      const lang = isArabic ? 'ar' : 'en';
      window.location.replace(`/${lang}/hub/admin/stores`);
      return null;
    }
    return (
      <>
        <InAppBrowserBanner
          visible={pwa.showInAppBanner}
          isArabic={isArabic}
          isAndroid={pwa.isAndroid}
          isIOS={pwa.isIOS}
          appName={isArabic ? pwa.inAppBrowser.appNameAr : pwa.inAppBrowser.appNameEn}
          externalChromeUrl={pwa.externalChromeUrl}
          onDismiss={pwa.dismissInAppBanner}
        />
        <NetworkStatusBanner
          isOnline={pwa.isOnline}
          hasUpdate={pwa.hasUpdate}
          onApplyUpdate={pwa.applyUpdate}
          isArabic={isArabic}
        />
        <SuperAdminDashboard
          onLogout={() => handleLogout('login')}
          onPreviewStore={handlePreviewStore}
          onExploreStores={() => navigateTo('explore_stores')}
        />
      </>
    );
  }

  // 3. STORE OWNER DASHBOARD
  if (view === 'store_owner' && currentUser) {
    return (
      <>
        <InAppBrowserBanner
          visible={pwa.showInAppBanner}
          isArabic={isArabic}
          isAndroid={pwa.isAndroid}
          isIOS={pwa.isIOS}
          appName={isArabic ? pwa.inAppBrowser.appNameAr : pwa.inAppBrowser.appNameEn}
          externalChromeUrl={pwa.externalChromeUrl}
          onDismiss={pwa.dismissInAppBanner}
        />
        <NetworkStatusBanner
          isOnline={pwa.isOnline}
          hasUpdate={pwa.hasUpdate}
          onApplyUpdate={pwa.applyUpdate}
          isArabic={isArabic}
        />
        {onboardingError && <p role="alert" className="mx-auto my-3 max-w-3xl rounded-xl bg-amber-100 px-4 py-3 text-amber-950">{onboardingError}</p>}
        <StoreOwnerDashboard
          user={currentUser}
          initialStore={currentStore}
          subscription={currentSubscription}
          initialTab={storeOwnerTab}
          onLogout={handleStoreOwnerLogout}
          onPreviewStore={handlePreviewStore}
          onBackToHome={() => navigateTo('landing')}
          pwaInstall={{
            isInstalled: pwa.isInstalled,
            isMobile: pwa.isMobile,
            isOnline: pwa.isOnline,
            onInstall: () => void pwa.triggerInstall(),
          }}
        />
        <SmartPwaPromptModal
          isOpen={pwa.showFirstVisitModal}
          onInstall={() => void pwa.triggerInstall()}
          onDismiss={pwa.dismissFirstVisitModal}
          isArabic={isArabic}
          appName={currentStore?.name || (isArabic ? 'دعيدر | منصة متجري' : 'Daidar Matjari')}
          appIcon={currentStore?.logo_data || '/matjari/icons/icon-192.png'}
          canPromptNatively={pwa.canPromptNatively}
          isAndroid={pwa.isAndroid}
          isInAppBrowser={pwa.inAppBrowser.isInApp}
          inAppName={isArabic ? pwa.inAppBrowser.appNameAr : pwa.inAppBrowser.appNameEn}
          externalChromeUrl={pwa.externalChromeUrl}
        />
        <PwaInstallSheet
          isOpen={pwa.showGuideModal}
          onClose={() => pwa.setShowGuideModal(false)}
          isArabic={isArabic}
          isIOS={pwa.isIOS}
          isAndroid={pwa.isAndroid}
          isMobile={pwa.isMobile}
          isInAppBrowser={pwa.inAppBrowser.isInApp}
          inAppName={isArabic ? pwa.inAppBrowser.appNameAr : pwa.inAppBrowser.appNameEn}
          canPromptNatively={pwa.canPromptNatively}
          externalChromeUrl={pwa.externalChromeUrl}
          onDirectInstall={() => void pwa.triggerInstall()}
          appName={currentStore?.name || (isArabic ? 'دعيدر | منصة متجري' : 'Daidar Matjari')}
          appIcon={currentStore?.logo_data || '/matjari/icons/icon-192.png'}
        />
        <PwaInstallSuccessToast
          visible={pwa.justInstalled}
          onDismiss={pwa.dismissJustInstalled}
          isArabic={isArabic}
        />
      </>
    );
  }

  // 4. MERCHANT LOGIN VIEW (Dedicated External Portal for Store Owners)
  if (view === 'merchant_login') {
    return (
      <>
        <InAppBrowserBanner
          visible={pwa.showInAppBanner}
          isArabic={isArabic}
          isAndroid={pwa.isAndroid}
          isIOS={pwa.isIOS}
          appName={isArabic ? pwa.inAppBrowser.appNameAr : pwa.inAppBrowser.appNameEn}
          externalChromeUrl={pwa.externalChromeUrl}
          onDismiss={pwa.dismissInAppBanner}
        />
        <MerchantLoginView
          onLoginSuccess={handleLoginSuccess}
          onBackToHome={() => navigateTo('landing')}
        />
      </>
    );
  }

  // 5. SUPER ADMIN LOGIN VIEW (Deprecated on Hub-integrated site — redirects to unified Hub)
  if (view === 'login') {
    if (integratedWithHub) {
      const lang = isArabic ? 'ar' : 'en';
      window.location.replace(`/${lang}/hub`);
      return null;
    }
    return (
      <>
        <LoginView
          onLoginSuccess={handleLoginSuccess}
          onBackToHome={() => navigateTo('landing')}
          onGoToMerchantLogin={() => openMerchantAccess('login')}
        />
        <FloatingWhatsAppButton
          scope="hub"
          ar={isArabic}
          href={buildDaidarSupportWhatsAppUrl(isArabic ? 'مرحبًا، أحتاج مساعدة في دعيدر هب' : 'Hello, I need help with Daidar Hub')}
        />
      </>
    );
  }

  // 6. EXPLORE STORES VIEW (Super Admin Only per user request)
  if (view === 'explore_stores') {
    if (currentUser?.role !== 'super_admin') {
      navigateTo('landing');
      return null;
    }

    return (
      <ExploreStoresView
        stores={allStores}
        onSelectStore={(st) => handleOpenStorefront(st.id)}
        onManageStore={() => navigateTo('super_admin')}
        onCreateStore={() => navigateTo('super_admin')}
        onBackToHome={() => navigateTo('super_admin')}
      />
    );
  }

  // 7. LANDING PAGE
  return (
    <>
      <HeroLandingView
        currentUser={currentUser}
        hasStore={Boolean(currentStore)}
        signInFirst={integratedWithHub}
        onOpenDemo={handleOpenDemo}
        onOpenDashboard={() => {
          const lang = isArabic ? 'ar' : 'en';
          if (currentUser?.role === 'super_admin') {
            if (integratedWithHub) window.location.assign(`/${lang}/hub/admin/stores`);
            else navigateTo('super_admin');
          } else if (currentUser?.role === 'merchant') {
            navigateTo('store_owner');
          } else {
            openMerchantAccess();
          }
        }}
        onOpenMerchantLogin={() => {
          const lang = isArabic ? 'ar' : 'en';
          if (currentUser?.role === 'super_admin' && integratedWithHub) {
            window.location.assign(`/${lang}/hub/admin/stores`);
          } else if (currentUser) {
            navigateTo(currentUser.role === 'super_admin' ? 'super_admin' : 'store_owner');
          } else {
            openMerchantAccess();
          }
        }}
        onOpenSetup={() => {
          const lang = isArabic ? 'ar' : 'en';
          if (integratedWithHub && currentUser?.role === 'merchant' && !currentStore) {
            window.location.assign(`/${lang}/hub/stores/?view=store_owner&onboarding=1`);
          } else if (currentUser?.role === 'merchant') {
            navigateTo('store_owner');
          } else if (currentUser?.role === 'super_admin') {
            if (integratedWithHub) window.location.assign(`/${lang}/hub/admin/stores`);
            else navigateTo('super_admin');
          } else {
            openMerchantAccess('signup');
          }
        }}
        onLogout={() => handleLogout('landing')}
        pwaInstall={{
          isInstalled: pwa.isInstalled,
          isMobile: pwa.isMobile,
          onInstall: () => void pwa.triggerInstall(),
        }}
      />
      <PwaInstallSheet
        isOpen={pwa.showGuideModal}
        onClose={() => pwa.setShowGuideModal(false)}
        isArabic={isArabic}
        isIOS={pwa.isIOS}
        isAndroid={pwa.isAndroid}
        isMobile={pwa.isMobile}
        isInAppBrowser={pwa.inAppBrowser.isInApp}
        inAppName={isArabic ? pwa.inAppBrowser.appNameAr : pwa.inAppBrowser.appNameEn}
        canPromptNatively={pwa.canPromptNatively}
        externalChromeUrl={pwa.externalChromeUrl}
        onDirectInstall={() => void pwa.triggerInstall()}
        appName={isArabic ? 'متجري من دعيدر — إدارة المتاجر' : 'Matjari by Daidar — Store Manager'}
        appIcon="/matjari/icons/icon-192.png"
      />
      <PwaInstallSuccessToast
        visible={pwa.justInstalled}
        onDismiss={pwa.dismissJustInstalled}
        isArabic={isArabic}
      />
      <Footer />
    </>
  );
};

export default App;
