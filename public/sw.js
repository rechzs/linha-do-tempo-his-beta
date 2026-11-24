const cacheName = 'historia-v1';
const paths = ['/', '/timeline.js', '/timeline.css', '/events.json'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(paths)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('historia-') && key !== cacheName)
    .map(key => caches.delete(key)))));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !paths.includes(url.pathname)) return;
  event.respondWith(fetch(event.request).catch(async () => (await caches.open(cacheName)).match(url.pathname)));
});
