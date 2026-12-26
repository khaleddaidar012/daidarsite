import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import type { Store, StoreThemeId } from '../types';
import { resolveStoreThemeId } from '../../../shared/store-themes';
import {
  buildAndroidChromeIntentUrl,
  detectInAppBrowser,
  stripPwaInstallParam,
  type InAppBrowserInfo,
} from '../lib/pwa-browser';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __MATJARI_DEFERRED_PROMPT__?: BeforeInstallPromptEvent | null;
    __MATJARI_APP_INSTALLED__?: boolean;
    __MATJARI_INITIAL_REFERRER__?: string;
  }
}

const THEME_META_COLORS: Record<StoreThemeId, string> = {
  classic: '#0084d6',
  minimal: '#18181b',
  boutique: '#8c2f13',
  tech: '#070b14',
  catalog: '#059669',
};

let cachedDeferredPrompt: BeforeInstallPromptEvent | null =
  typeof window !== 'undefined' ? window.__MATJARI_DEFERRED_PROMPT__ || null : null;
const promptListeners = new Set<(ev: BeforeInstallPromptEvent | null) => void>();

function notifyPromptListeners(ev: BeforeInstallPromptEvent | null) {
  cachedDeferredPrompt = ev;
  if (typeof window !== 'undefined') {
    window.__MATJARI_DEFERRED_PROMPT__ = ev;
  }
  promptListeners.forEach((fn) => fn(ev));
}

if (typeof window !== 'undefined') {
  if (window.__MATJARI_DEFERRED_PROMPT__) {
    cachedDeferredPrompt = window.__MATJARI_DEFERRED_PROMPT__;
  }
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    notifyPromptListeners(event as BeforeInstallPromptEvent);
  });
  window.addEventListener('matjari:deferred-prompt', () => {
    if (window.__MATJARI_DEFERRED_PROMPT__) {
      notifyPromptListeners(window.__MATJARI_DEFERRED_PROMPT__);
    }
  });
  window.addEventListener('appinstalled', () => {
    window.__MATJARI_APP_INSTALLED__ = true;
    notifyPromptListeners(null);
  });
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    nav.standalone === true ||
    window.__MATJARI_APP_INSTALLED__ === true
  );
}

function detectIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function detectAndroid(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /\bAndroid\b/i.test(navigator.userAgent || '');
}

function detectMobile(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || window.innerWidth < 768;
}

function readInAppBrowser(): InAppBrowserInfo {
  if (typeof window === 'undefined') {
    return { isInApp: false, source: null, appNameAr: '', appNameEn: '' };
  }
  let storedRef = '';
  try {
    storedRef = sessionStorage.getItem('matjari:inapp-referrer') || '';
  } catch {
    storedRef = '';
  }
  const currentRef = document.referrer || window.__MATJARI_INITIAL_REFERRER__ || '';
  if (currentRef && /^android-app:\/\//i.test(currentRef)) {
    try {
      sessionStorage.setItem('matjari:inapp-referrer', currentRef);
    } catch {
      // ignore storage errors
    }
  }
  return detectInAppBrowser({
    userAgent: navigator.userAgent || '',
    referrer: currentRef,
    storedReferrer: storedRef,
  });
}

function firstVisitStorageKey(contextKey: string): string {
  return `matjari:pwa-first-prompt:${contextKey}`;
}

export function hasSeenFirstVisitPrompt(contextKey: string): boolean {
  if (typeof window === 'undefined' || !contextKey) return true;
  try {
    return localStorage.getItem(firstVisitStorageKey(contextKey)) === '1';
  } catch {
    return false;
  }
}

export function markFirstVisitPromptSeen(contextKey: string): void {
  if (typeof window === 'undefined' || !contextKey) return;
  try {
    localStorage.setItem(firstVisitStorageKey(contextKey), '1');
  } catch {
    // ignore storage restrictions
  }
}

function computeClientLogoVersion(store?: Store | null): string {
  if (!store) return '0';
  const logo = store.logo_data || '';
  const sig = `${logo.length}:${logo.slice(-24)}:${store.updated_at || ''}:${(store.name || '').slice(0, 16)}`;
  let hash = 2166136261;
  for (let i = 0; i < sig.length; i++) {
    hash ^= sig.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function isCustomStoreDomainHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  if (
    host === 'daidarsoluations.com' ||
    host === 'www.daidarsoluations.com' ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === 'daidarsite2.pages.dev' ||
    host.endsWith('.daidarsite2.pages.dev')
  ) {
    return false;
  }
  return true;
}

export function syncPwaMetadata(options: {
  mode: 'admin' | 'storefront';
  store?: Store | null;
  isArabic: boolean;
}) {
  if (typeof document === 'undefined') return;
  const { mode, store, isArabic } = options;
  const lang = isArabic ? 'ar' : 'en';
  const isStorefront = mode === 'storefront' && Boolean(store?.id);
  const ver = isStorefront ? computeClientLogoVersion(store) : '';
  const customDomainParam = isStorefront && isCustomStoreDomainHost() ? '&custom_domain=1' : '';

  // Preserve static /matjari.webmanifest on Arabic admin view so Chrome does not
  // re-fetch the manifest and discard an already-fired beforeinstallprompt event.
  const manifestUrl =
    isStorefront && store?.id
      ? `/api/store/manifest?store_id=${encodeURIComponent(store.id)}&lang=${lang}${customDomainParam}&v=${encodeURIComponent(ver)}`
      : isArabic
        ? '/matjari.webmanifest'
        : `/api/store/manifest?mode=admin&lang=${lang}`;

  let manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (!manifestLink) {
    manifestLink = document.createElement('link');
    manifestLink.rel = 'manifest';
    document.head.appendChild(manifestLink);
  }
  if (manifestLink.getAttribute('href') !== manifestUrl) {
    manifestLink.setAttribute('href', manifestUrl);
  }

  const themeColor =
    isStorefront && store
      ? THEME_META_COLORS[resolveStoreThemeId(store.theme_id)]
      : '#0084d6';
  let themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!themeMeta) {
    themeMeta = document.createElement('meta');
    themeMeta.name = 'theme-color';
    document.head.appendChild(themeMeta);
  }
  themeMeta.content = themeColor;

  const resolvedTitle =
    isStorefront && store?.name
      ? store.name
      : isArabic
        ? 'متجري'
        : 'Matjari';

  let titleMeta = document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-title"]');
  if (!titleMeta) {
    titleMeta = document.createElement('meta');
    titleMeta.name = 'apple-mobile-web-app-title';
    document.head.appendChild(titleMeta);
  }
  titleMeta.content = resolvedTitle;
  if (isStorefront && store?.name) {
    document.title = store.name;
  }

  // Task 82: Storefront always uses its own branded/generic store icon endpoint (never Daidar platform icon)
  const storeIconHref =
    isStorefront && store?.id
      ? `/api/store/icon?store_id=${encodeURIComponent(store.id)}&v=${encodeURIComponent(ver)}`
      : '/matjari/icons/apple-touch-icon.png';

  let touchLink = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
  if (!touchLink) {
    touchLink = document.createElement('link');
    touchLink.rel = 'apple-touch-icon';
    document.head.appendChild(touchLink);
  }
  touchLink.href = storeIconHref;

  let favLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!favLink) {
    favLink = document.createElement('link');
    favLink.rel = 'icon';
    document.head.appendChild(favLink);
  }
  favLink.href = isStorefront ? storeIconHref : '/matjari/daidar-mark.svg';
}

function celebrateInstall() {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  try {
    confetti({
      particleCount: 65,
      spread: 68,
      origin: { y: 0.72 },
      colors: ['#FFD700', '#FFF1A6', '#E5A100', '#B8860B', '#0099DC'],
    });
  } catch {
    // ignore if canvas unavailable
  }
}

export function usePwaInstall(options?: {
  /** Unique scope for first-visit auto-prompt (e.g. 'admin' or 'store:<id>'), null disables auto-prompt */
  contextKey?: string | null;
  /** Disable auto-prompt (e.g., while loading or in preview mode) */
  autoPromptEnabled?: boolean;
}) {
  const contextKey = options?.contextKey || null;
  const autoPromptEnabled = options?.autoPromptEnabled ?? false;

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => cachedDeferredPrompt || (typeof window !== 'undefined' ? window.__MATJARI_DEFERRED_PROMPT__ || null : null)
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(detectStandalone);
  const [isIOS] = useState<boolean>(detectIOS);
  const [isAndroid] = useState<boolean>(detectAndroid);
  const [isMobile, setIsMobile] = useState<boolean>(detectMobile);
  const [inAppBrowser] = useState<InAppBrowserInfo>(readInAppBrowser);
  const [inAppBannerDismissed, setInAppBannerDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return sessionStorage.getItem('matjari:inapp-banner-dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [isOnline, setIsOnline] = useState<boolean>(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [showFirstVisitModal, setShowFirstVisitModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);
  const [returnedFromHandoff] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('pwa_install') === '1';
  });
  const handoffHandledRef = useRef(false);
  const installedToastTimerRef = useRef<number | null>(null);
  const externalFallbackTimerRef = useRef<number | null>(null);

  const isDesktop = !isMobile && !isIOS && !isAndroid;

  const externalChromeUrl =
    typeof window !== 'undefined' ? buildAndroidChromeIntentUrl(window.location.href, true) : '';

  const handleInstallSuccess = useCallback(() => {
    setIsInstalled(true);
    setShowFirstVisitModal(false);
    setShowGuideModal(false);
    setJustInstalled(true);
    if (contextKey) markFirstVisitPromptSeen(contextKey);
    celebrateInstall();
    if (installedToastTimerRef.current) window.clearTimeout(installedToastTimerRef.current);
    installedToastTimerRef.current = window.setTimeout(() => setJustInstalled(false), 6500);
  }, [contextKey]);

  useEffect(() => {
    // Pick up any prompt captured before React mounted
    if (window.__MATJARI_DEFERRED_PROMPT__ && !cachedDeferredPrompt) {
      cachedDeferredPrompt = window.__MATJARI_DEFERRED_PROMPT__;
      setDeferredPrompt(window.__MATJARI_DEFERRED_PROMPT__);
    }

    const onPromptChange = (ev: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(ev);
      // Uninstall recovery: if browser fires beforeinstallprompt again and we are NOT in standalone mode,
      // the app is no longer installed -> re-show the golden install button!
      if (ev && !detectStandalone()) {
        setIsInstalled(false);
      }
    };
    promptListeners.add(onPromptChange);

    // Check browser's getInstalledRelatedApps if supported (never rely solely on localStorage)
    const navWithApps = navigator as Navigator & {
      getInstalledRelatedApps?: () => Promise<Array<{ id?: string; platform?: string }>>;
    };
    if (!detectStandalone() && typeof navWithApps.getInstalledRelatedApps === 'function') {
      navWithApps
        .getInstalledRelatedApps()
        .then((apps) => {
          if (Array.isArray(apps) && apps.length > 0 && !cachedDeferredPrompt) {
            setIsInstalled(true);
          }
        })
        .catch(() => {});
    }

    const media = window.matchMedia('(display-mode: standalone)');
    const onDisplayChange = () => setIsInstalled(detectStandalone());
    media.addEventListener?.('change', onDisplayChange);

    const onInstalled = () => handleInstallSuccess();
    const onResize = () => setIsMobile(detectMobile());
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('resize', onResize);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      promptListeners.delete(onPromptChange);
      media.removeEventListener?.('change', onDisplayChange);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      if (externalFallbackTimerRef.current) {
        window.clearTimeout(externalFallbackTimerRef.current);
      }
    };
  }, [handleInstallSuccess]);

  // If the user just handed off from WhatsApp / in-app browser via ?pwa_install=1,
  // clean the URL and immediately open the 1-tap install modal once the view is ready.
  useEffect(() => {
    if (!returnedFromHandoff || handoffHandledRef.current || !autoPromptEnabled || !contextKey) return;
    handoffHandledRef.current = true;
    try {
      const cleaned = stripPwaInstallParam(window.location.href);
      window.history.replaceState({}, '', cleaned);
    } catch {
      // ignore history errors
    }
    if (!detectStandalone() && !isInstalled) {
      setShowFirstVisitModal(true);
    }
  }, [returnedFromHandoff, autoPromptEnabled, contextKey, isInstalled]);

  // First-visit Smart Install Modal after 3 seconds (per app/store scope)
  useEffect(() => {
    if (!autoPromptEnabled || !contextKey || isInstalled) {
      setShowFirstVisitModal(false);
      return;
    }
    if (returnedFromHandoff) return;
    if (hasSeenFirstVisitPrompt(contextKey)) return;

    const timer = window.setTimeout(() => {
      if (!detectStandalone() && !hasSeenFirstVisitPrompt(contextKey)) {
        setShowFirstVisitModal(true);
      }
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [autoPromptEnabled, contextKey, isInstalled, returnedFromHandoff]);

  // Register Matjari Service Worker & listen for version updates
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const isSecure =
      window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!isSecure) return;

    // M12: Never force-reload first-time visitors when the service worker claims initial control.
    // Only reload when replacing a previously active controller after an explicit update.
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;
    const onControllerChange = () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    navigator.serviceWorker
      .register('/matjari-sw.js', { scope: '/' })
      .then((registration) => {
        if (registration.waiting) {
          setWaitingWorker(registration.waiting);
        }
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              setWaitingWorker(installing);
            }
          });
        });
      })
      .catch(() => {
        // Ignore SW errors in restricted environments
      });

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  const dismissFirstVisitModal = useCallback(() => {
    if (contextKey) markFirstVisitPromptSeen(contextKey);
    setShowFirstVisitModal(false);
  }, [contextKey]);

  const dismissInAppBanner = useCallback(() => {
    setInAppBannerDismissed(true);
    try {
      sessionStorage.setItem('matjari:inapp-banner-dismissed', '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  const openInExternalBrowser = useCallback(() => {
    if (typeof window === 'undefined') return;
    const intentUrl = buildAndroidChromeIntentUrl(window.location.href, true);
    if (isAndroid && intentUrl) {
      window.location.href = intentUrl;
      if (externalFallbackTimerRef.current) {
        window.clearTimeout(externalFallbackTimerRef.current);
      }
      // If the in-app WebView blocked intent:// or Chrome isn't installed, show the helper sheet.
      externalFallbackTimerRef.current = window.setTimeout(() => {
        if (document.visibilityState === 'visible') {
          setShowGuideModal(true);
        }
      }, 950);
      return;
    }
    setShowGuideModal(true);
  }, [isAndroid]);

  const triggerInstall = useCallback(async () => {
    if (isInstalled) return 'already_installed' as const;
    if (contextKey) markFirstVisitPromptSeen(contextKey);
    setShowFirstVisitModal(false);

    const activePrompt =
      deferredPrompt ||
      cachedDeferredPrompt ||
      (typeof window !== 'undefined' ? window.__MATJARI_DEFERRED_PROMPT__ || null : null);

    if (activePrompt) {
      try {
        await activePrompt.prompt();
        const choice = await activePrompt.userChoice;
        if (choice.outcome === 'accepted') {
          notifyPromptListeners(null);
          handleInstallSuccess();
          return 'accepted' as const;
        }
        // User cancelled: keep golden button visible, NEVER fake success
        return 'dismissed' as const;
      } catch {
        setShowGuideModal(true);
        return 'guide' as const;
      }
    }

    // Inside Android WhatsApp / Social in-app browsers, native install never fires:
    // hand off directly to Google Chrome with ?pwa_install=1!
    if (isAndroid && inAppBrowser.isInApp) {
      openInExternalBrowser();
      return 'external_browser' as const;
    }

    setShowGuideModal(true);
    return 'guide' as const;
  }, [deferredPrompt, isInstalled, contextKey, handleInstallSuccess, isAndroid, inAppBrowser.isInApp, openInExternalBrowser]);

  const applyUpdate = useCallback(() => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  }, [waitingWorker]);

  return {
    isInstalled,
    isIOS,
    isAndroid,
    isMobile,
    isDesktop,
    isOnline,
    inAppBrowser,
    showInAppBanner: inAppBrowser.isInApp && !isInstalled && !inAppBannerDismissed,
    dismissInAppBanner,
    externalChromeUrl,
    openInExternalBrowser,
    canPromptNatively: !!deferredPrompt,
    hasUpdate: !!waitingWorker,
    showFirstVisitModal,
    dismissFirstVisitModal,
    showGuideModal,
    setShowGuideModal,
    justInstalled,
    dismissJustInstalled: () => setJustInstalled(false),
    triggerInstall,
    applyUpdate,
  };
}
