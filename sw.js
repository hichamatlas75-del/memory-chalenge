/**
 * MEMORY CHALLENGE V2 — Service Worker (Offline complet & gestion propre des mises à jour)
 */

const CACHE_NAME = 'memory-challenge-v2';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/config.js',
  './js/prng.js',
  './js/storage.js',
  './js/engine.js',
  './js/audio.js',
  './js/pwa.js',
  './src/app.js',
  './src/utils/random.js',
  './src/audio/audio.js',
  './src/core/disciplines.js',
  './src/core/achievements.js',
  './src/core/progression.js',
  './src/core/statistics.js',
  './src/core/daily-challenge.js',
  './src/core/complete-test.js',
  './src/storage/migration.js',
  './src/storage/storage.js',
  './src/games/mental-math/engine.js',
  './src/games/number-memory/engine.js',
  './src/games/color-memory/engine.js',
  './src/games/word-memory/engine.js',
  './src/games/logic/engine.js',
  './src/games/attention/engine.js',
  './src/games/auditory-memory/engine.js',
  './src/ui/render-views.js',
  './src/ui/game-runners.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => cached || caches.match('./index.html'));

      return cached || networkFetch;
    })
  );
});
