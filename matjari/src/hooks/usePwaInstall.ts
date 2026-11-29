import { useCallback, useEffect, useState } from 'react';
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

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(cachedDeferredPrompt);
  const [isInstalled, setIsInstalled] = useState<boolean>(detectStandalone);
  const [isIOS] = useState<boolean>(detectIOS);
  const [isMobile, setIsMobile] = useState<boolean>(detectMobile);
  const [isOnline, setIsOnline] = useState<boolean>(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    const onPromptChange = (ev: BeforeInstallPromptEvent | null) => setDeferredPrompt(ev);
    promptListeners.add(onPromptChange);

    const media = window.matchMedia('(display-mode: standalone)');
    const onDisplayChange = () => setIsInstalled(detectStandalone());
    media.addEventListener?.('change', onDisplayChange);

    const onInstalled = () => {
      setIsInstalled(true);
      setShowGuideModal(false);
    };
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
  }, []);

  // Register Matjari Service Worker & listen for version updates
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const isSecure = window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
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

  const triggerInstall = useCallback(async () => {
    if (isInstalled) return 'already_installed' as const;
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          notifyPromptListeners(null);
          return 'accepted' as const;
        }
        return 'dismissed' as const;
      } catch {
        setShowGuideModal(true);
        return 'guide' as const;
      }
    }
    setShowGuideModal(true);
    return 'guide' as const;
  }, [deferredPrompt, isInstalled]);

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
    showGuideModal,
    setShowGuideModal,
    triggerInstall,
    applyUpdate,
  };
}
