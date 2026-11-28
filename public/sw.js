const cacheName = 'historia-v23';
const mediaCacheName = 'historia-media-v1';
const audioPaths = [
  ...['button1', 'button2', 'error', 'missioncomplete', 'sf6', 'start'].map(name => '/audio/' + name + '.m4a'),
  '/audio/xp.wav', '/audio/acerto.wav', '/audio/errou.wav',
];
const paths = ['/', '/timeline.js', '/study.js', '/study-attempt.js', '/study.css', '/study-ui.js', '/study-ui.css', '/historical-content.js', '/historical-core.js', '/catalog-events.js', '/illustrations.json', '/explanations.json', '/campaign.js', '/timeline.css', '/events.json'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...paths, ...audioPaths])));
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
  if (url.pathname.startsWith('/api/study/')) return;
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
  if (audioPaths.includes(url.pathname)) {
    event.respondWith(fetch(event.request).catch(async () => {
      const saved = await (await caches.open(cacheName)).match(url.pathname);
      if (!saved) return Response.error();
      const range = /^bytes=(\d+)-(\d*)$/.exec(event.request.headers.get('Range') ?? '');
      if (!range) return saved;
      const file = await saved.blob();
      const start = Number(range[1]);
      const end = range[2] ? Math.min(Number(range[2]), file.size - 1) : file.size - 1;
      if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + file.size } });
      return new Response(file.slice(start, end + 1), {
        status: 206,
        headers: {
          'Content-Type': file.type, 'Content-Length': String(end - start + 1),
          'Content-Range': 'bytes ' + start + '-' + end + '/' + file.size,
        },
      });
    }));
    return;
  }
  if (!paths.includes(url.pathname) && url.pathname !== '/phaser.js') return;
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
    return saved ?? response ?? new Response('Conteúdo indisponível offline.', { status: 503 });
  })());
});
