import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import type { Store, StoreThemeId } from '../types';
import { resolveStoreThemeId } from '../../../shared/store-themes';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const THEME_META_COLORS: Record<StoreThemeId, string> = {
  classic: '#0084d6',
  minimal: '#18181b',
  boutique: '#8c2f13',
  tech: '#070b14',
  catalog: '#059669',
};

let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<(ev: BeforeInstallPromptEvent | null) => void>();

function notifyPromptListeners(ev: BeforeInstallPromptEvent | null) {
  cachedDeferredPrompt = ev;
  promptListeners.forEach((fn) => fn(ev));
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    notifyPromptListeners(event as BeforeInstallPromptEvent);
  });
  window.addEventListener('appinstalled', () => {
    notifyPromptListeners(null);
  });
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    nav.standalone === true
  );
}

function detectIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function detectMobile(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || window.innerWidth < 768;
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

export function syncPwaMetadata(options: {
  mode: 'admin' | 'storefront';
  store?: Store | null;
  isArabic: boolean;
}) {
  if (typeof document === 'undefined') return;
  const { mode, store, isArabic } = options;
  const lang = isArabic ? 'ar' : 'en';

  const manifestUrl =
    mode === 'storefront' && store?.id
      ? `/api/store/manifest?store_id=${encodeURIComponent(store.id)}&lang=${lang}`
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
    mode === 'storefront' && store
      ? THEME_META_COLORS[resolveStoreThemeId(store.theme_id)]
      : '#0084d6';
  let themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!themeMeta) {
    themeMeta = document.createElement('meta');
    themeMeta.name = 'theme-color';
    document.head.appendChild(themeMeta);
  }
  themeMeta.content = themeColor;

  let titleMeta = document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-title"]');
  if (!titleMeta) {
    titleMeta = document.createElement('meta');
    titleMeta.name = 'apple-mobile-web-app-title';
    document.head.appendChild(titleMeta);
  }
  titleMeta.content =
    mode === 'storefront' && store?.name
      ? store.name
      : isArabic
        ? 'متجري'
        : 'Matjari';

  const touchHref =
    mode === 'storefront' && store?.id && store.logo_data
      ? `/api/store/icon?store_id=${encodeURIComponent(store.id)}`
      : '/matjari/icons/apple-touch-icon.png';
  let touchLink = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
  if (!touchLink) {
    touchLink = document.createElement('link');
    touchLink.rel = 'apple-touch-icon';
    document.head.appendChild(touchLink);
  }
  touchLink.href = touchHref;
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

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(cachedDeferredPrompt);
  const [isInstalled, setIsInstalled] = useState<boolean>(detectStandalone);
  const [isIOS] = useState<boolean>(detectIOS);
  const [isMobile, setIsMobile] = useState<boolean>(detectMobile);
  const [isOnline, setIsOnline] = useState<boolean>(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [showFirstVisitModal, setShowFirstVisitModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);
  const installedToastTimerRef = useRef<number | null>(null);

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
    };
  }, [handleInstallSuccess]);

  // First-visit Smart Install Modal after 3 seconds (per app/store scope)
  useEffect(() => {
    if (!autoPromptEnabled || !contextKey || isInstalled) {
      setShowFirstVisitModal(false);
      return;
    }
    if (hasSeenFirstVisitPrompt(contextKey)) return;

    const timer = window.setTimeout(() => {
      if (!detectStandalone() && !hasSeenFirstVisitPrompt(contextKey)) {
        setShowFirstVisitModal(true);
      }
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [autoPromptEnabled, contextKey, isInstalled]);

  // Register Matjari Service Worker & listen for version updates
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const isSecure =
      window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!isSecure) return;

    let refreshing = false;
    const onControllerChange = () => {
      if (refreshing) return;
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

  const triggerInstall = useCallback(async () => {
    if (isInstalled) return 'already_installed' as const;
    if (contextKey) markFirstVisitPromptSeen(contextKey);
    setShowFirstVisitModal(false);

    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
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
    setShowGuideModal(true);
    return 'guide' as const;
  }, [deferredPrompt, isInstalled, contextKey, handleInstallSuccess]);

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
    isMobile,
    isOnline,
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
