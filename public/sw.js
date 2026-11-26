// Service Worker disabled: clears any legacy caches and unregisters itself
// so the browser always loads /src/main.tsx and app bundles directly without cache conflicts.

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.registration.unregister())
      .catch(() => undefined)
  );
});
