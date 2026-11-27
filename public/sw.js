// Service Worker self-cleanup: claims active clients, deletes all stale caches,
// passes fetches directly to network, and unregisters itself immediately.

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
      .then(() => self.registration.unregister())
      .catch(() => undefined)
  );
});
