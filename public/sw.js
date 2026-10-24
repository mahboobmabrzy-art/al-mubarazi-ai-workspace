/**
 * Service Worker - المبرزي للبصريات والسمعيات
 * Self-healing cache purge & safe offline sync
 */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(keys.map((key) => caches.delete(key)));
    }).then(() => {
      return self.registration.unregister();
    })
  );
  self.clients.claim();
});

// Pass-through to network to prevent stale module chunk caching
self.addEventListener('fetch', () => {});
