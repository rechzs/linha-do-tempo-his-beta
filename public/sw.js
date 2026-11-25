const cacheName = 'historia-v4';
const mediaCacheName = 'historia-media-v1';
const paths = ['/', '/timeline.js', '/campaign.js', '/phaser.js', '/timeline.css', '/events.json'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(paths)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('historia-') && key !== cacheName && key !== mediaCacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (/^\/media\/[a-f0-9]{64}\.(avif|webp|png|jpe?g)$/.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(mediaCacheName);
      const saved = await cache.match(url.pathname);
      if (saved) return saved;
      const response = await fetch(event.request);
      if (response.ok) {
        const copy = response.clone();
        const update = cache.put(url.pathname, copy).then(async () => {
          const keys = await cache.keys();
          await Promise.all(keys.slice(0, Math.max(0, keys.length - 24)).map(key => cache.delete(key)));
        }).catch(() => {});
        await update;
      }
      return response;
    })());
    return;
  }
  if (!paths.includes(url.pathname)) return;
  const network = fetch(event.request);
  const update = network.then(response => {
    if (!response.ok) return;
    const copy = response.clone();
    return caches.open(cacheName).then(cache => cache.put(url.pathname, copy));
  }).catch(() => {});
  event.waitUntil(update);
  event.respondWith((async () => {
    const response = await network.catch(() => null);
    if (response?.ok) return response;
    const saved = await (await caches.open(cacheName)).match(url.pathname);
    return saved ?? response ?? new Response('Cronologia indisponível offline.', { status: 503 });
  })());
});
