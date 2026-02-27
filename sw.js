/* ═══════════════════════════════════════════
   ClipVault Service Worker
   Caches everything on first load.
   All subsequent loads = 100% offline.
═══════════════════════════════════════════ */

const CACHE_NAME = 'clipvault-v1';

// Everything the app needs — all self-contained in index.html
const ASSETS = [
  '/',
  '/index.html',
];

/* ── Install: cache all assets immediately ── */
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS);
    })
  );
  // Take over immediately, don't wait for old SW to die
  self.skipWaiting();
});

/* ── Activate: delete old caches ── */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

/* ── Fetch: serve from cache, fall back to network ── */
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      // Not in cache — try network and cache it for next time
      return fetch(event.request).then(response => {
        if (!response || response.status !== 200 || response.type === 'opaque') {
          return response;
        }
        const toCache = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, toCache));
        return response;
      }).catch(() => {
        // Network failed and not in cache — return offline page
        return caches.match('/index.html');
      });
    })
  );
});