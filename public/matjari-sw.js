const CACHE_VERSION = 'matjari-shell-v2';
const OFFLINE_URL = '/offline-matjari.html';
const STATIC_PRECACHE = [
  OFFLINE_URL,
  '/matjari/icons/icon-192.png',
  '/matjari/icons/icon-512.png',
  '/matjari/store-mark.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(STATIC_PRECACHE).catch(() => undefined))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('matjari-shell-') && key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function isSafeStaticAsset(url) {
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith('/api/')) return false;
  return (
    url.pathname.startsWith('/matjari/assets/') ||
    url.pathname.startsWith('/matjari/icons/') ||
    url.pathname.startsWith('/matjari/landing/') ||
    url.pathname === '/matjari/store-mark.svg' ||
    url.pathname === '/matjari/logo.png' ||
    url.pathname === '/matjari/favicon.png' ||
    url.pathname === OFFLINE_URL
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Security & cross-store isolation: NEVER cache API responses, dynamic store manifests/icons,
  // auth/session payloads, orders, checkout mutations, or admin/private HTML pages.
  if (url.pathname.startsWith('/api/') || url.pathname.endsWith('.webmanifest')) {
    return;
  }

  // Navigation requests: Network-first with clean offline fallback, never caching sensitive admin HTML.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cachedOffline = await caches.match(OFFLINE_URL);
        if (cachedOffline) return cachedOffline;
        return new Response(
          '<!doctype html><html lang="ar" dir="rtl"><body style="font-family:sans-serif;text-align:center;padding:40px"><h1>لا يوجد اتصال بالإنترنت</h1><p>تحقق من الاتصال ثم أعد المحاولة.</p></body></html>',
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      })
    );
    return;
  }

  // Only cache versioned public static Matjari shell assets (JS/CSS/Icons)
  if (isSafeStaticAsset(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_VERSION);
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok && response.type === 'basic') {
              cache.put(request, response.clone()).catch(() => undefined);
            }
            return response;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const fresh = await networkPromise;
        return fresh || new Response('', { status: 504 });
      })()
    );
  }
});
