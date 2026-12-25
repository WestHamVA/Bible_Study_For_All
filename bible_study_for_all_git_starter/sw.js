const CACHE_NAME = 'bsfa-v0-1-10';
const CORE_ASSETS = [
  './', './index.html', './assets/styles.css', './assets/css/tokens.css', './assets/css/shell.css', './assets/css/reader.css',
  './assets/js/core.js', './assets/js/motion.js', './assets/js/pwa-release.js', './assets/js/qt.js',
  './assets/js/bible.js', './assets/js/notes.js', './assets/js/shell-sync.js',
  './assets/js/audio.js', './assets/js/worship-search.js', './assets/js/boot.js',
  './assets/js/shell-router.js', './assets/js/telemetry.js',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_ASSETS.map((a) => cache.add(a).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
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

  if (url.pathname.endsWith('/data/release.json') || url.pathname.endsWith('release.json')) {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).catch(() => new Response('{}', { status: 503, headers: { 'Content-Type': 'application/json' } }))
    );
    return;
  }

  const isAppShellOrManifest =
    req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html') ||
    url.pathname.includes('/assets/') || url.pathname.includes('/data/hymns/') ||
    url.pathname.endsWith('.css') || url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.webmanifest') || url.pathname.endsWith('manifest.json') ||
    url.pathname.endsWith('manifest_km.json') || url.pathname.endsWith('manifest_em.json') ||
    url.pathname.endsWith('living_life.json') || url.pathname.endsWith('maeil_bible.json');

  if (isAppShellOrManifest) {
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
