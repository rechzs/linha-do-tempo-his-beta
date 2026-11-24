const cacheName = 'historia-v2';
const paths = ['/', '/timeline.js', '/timeline.css', '/events.json'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(paths)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('historia-') && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !paths.includes(url.pathname)) return;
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
