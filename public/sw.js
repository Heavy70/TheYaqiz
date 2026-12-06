/* The website is no longer an installable app. This worker only clears the old offline cache and unregisters itself, so earlier visitors get the live site. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    try { for (const k of await caches.keys()) await caches.delete(k); } catch (err) {}
    try { await self.registration.unregister(); } catch (err) {}
    try { for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url); } catch (err) {}
  })());
});
