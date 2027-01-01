const CACHE_NAME = 'bsfa-v0-5-0';
const CORE_ASSETS = [
  './', './index.html',
  './assets/styles.css?v=0.5.0', './assets/css/tokens.css?v=0.5.0', './assets/css/shell.css?v=0.5.0', './assets/css/reader.css?v=0.5.0',
  './assets/js/store.js?v=0.5.0', './assets/js/icons.js?v=0.5.0', './assets/js/adapters.js?v=0.5.0',
  './assets/js/core.js?v=0.5.0', './assets/js/motion.js?v=0.5.0', './assets/js/pwa-release.js?v=0.5.0', './assets/js/qt.js?v=0.5.0',
  './assets/js/bible.js?v=0.5.0', './assets/js/notes.js?v=0.5.0', './assets/js/shell-sync.js?v=0.5.0',
  './assets/js/audio.js?v=0.5.0', './assets/js/worship-search.js?v=0.5.0', './assets/js/boot.js?v=0.5.0',
  './assets/js/shell-router.js?v=0.5.0', './assets/js/telemetry.js?v=0.5.0',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_ASSETS.map((a) => cache.add(new Request(a, { cache: 'reload' })).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (event.data.type === 'PRECACHE_URLS' && Array.isArray(event.data.urls)) {
    const safeUrls = event.data.urls
      .filter((u) => typeof u === 'string' && u.startsWith('./') && !u.includes('..') && !u.includes('/data/bible/km/'))
      .slice(0, 12);
    if (!safeUrls.length) return;
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) =>
        Promise.allSettled(
          safeUrls.map((u) =>
            cache.match(u).then((hit) =>
              hit || fetch(u, { cache: 'no-cache' })
                .then((res) => (res && res.status === 200 ? cache.put(u, res) : null))
                .catch(() => null)
            )
          )
        )
      )
    );
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.includes('/v1/bible/esv')) return;
  if (url.origin !== self.location.origin) return;

  // Release metadata must always stay fresh (no-store)
  if (url.pathname.endsWith('/data/release.json') || url.pathname.endsWith('release.json')) {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).catch(() => new Response('{}', { status: 503, headers: { 'Content-Type': 'application/json' } }))
    );
    return;
  }

  // Stale-While-Revalidate for static shell assets (instant warm launch + background refresh)
  const isStaticShellAsset =
    url.pathname.includes('/assets/css/') ||
    url.pathname.includes('/assets/js/') ||
    url.pathname.endsWith('/assets/styles.css') ||
    url.pathname.includes('/icons/') ||
    url.pathname.endsWith('.webmanifest');

  if (isStaticShellAsset) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          const networkPromise = fetch(req)
            .then((res) => {
              if (res && res.status === 200) {
                cache.put(req, res.clone());
              }
              return res;
            })
            .catch(() => cached);
          return cached || networkPromise;
        })
      )
    );
    return;
  }

  // Network-First with cache fallback for navigations and dynamic manifests/data
  const isNavOrManifest =
    req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html') ||
    url.pathname.includes('/data/hymns/') ||
    url.pathname.endsWith('manifest.json') ||
    url.pathname.endsWith('manifest_km.json') || url.pathname.endsWith('manifest_em.json') ||
    url.pathname.endsWith('living_life.json') || url.pathname.endsWith('maeil_bible.json');

  if (isNavOrManifest) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) return c.focus();
      }
      if (clients.openWindow) return clients.openWindow('./');
    })
  );
});
// v0.4.3-sync-fix-1
// v0.4.3-revamp-2
// v0.5.0-android-google-fix-1
