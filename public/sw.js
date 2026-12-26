const CACHE_NAME = 'sxnos-shell-v4';
const PRECACHE_URLS = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg'];
const STATIC_ASSET_RE = /\.(?:js|css|svg|png|webp|ico|woff2?|ttf|webmanifest)$/i;
const FONT_ORIGINS = new Set(['https://fonts.googleapis.com', 'https://fonts.gstatic.com']);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function cacheFirst(request, allowOpaque) {
  return caches.match(request).then((cached) => {
    if (cached) {
      return cached;
    }
    return fetch(request)
      .then((response) => {
        const cacheable =
          response.ok && (response.type === 'basic' || (allowOpaque && response.type === 'cors'));
        const opaqueCacheable = allowOpaque && response.type === 'opaque';
        if (cacheable || opaqueCacheable) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => cached || Response.error());
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Cache-first Google Fonts for offline Thai/Latin typography
  if (FONT_ORIGINS.has(url.origin)) {
    event.respondWith(cacheFirst(request, true));
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first with cached shell fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('/index.html').then((cached) => cached || Response.error()))
    );
    return;
  }

  // Hashed Vite chunks (/assets/*), fonts, icons & manifest: strict cache-first
  if (url.pathname.startsWith('/assets/') || STATIC_ASSET_RE.test(url.pathname)) {
    event.respondWith(cacheFirst(request, false));
    return;
  }

  // Default same-origin GET: cache-first with safe network fallback
  event.respondWith(cacheFirst(request, false));
});
