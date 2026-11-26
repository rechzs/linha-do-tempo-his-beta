import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const worker = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');

test('offline cache serves the visited landscape without precaching other regions', async () => {
  const origin = 'https://history.test';
  const handlers = new Map();
  const entries = new Map();
  let online = true;
  const cache = {
    async addAll(paths) {
      for (const path of paths) entries.set(path, new Response(path));
    },
    async match(path) { return entries.get(path)?.clone(); },
    async put(path, response) { entries.set(path, response); },
  };

  runInNewContext(worker, {
    URL, Response,
    self: { location: { origin }, addEventListener: (name, handler) => handlers.set(name, handler) },
    caches: { open: async () => cache },
    fetch: async request => {
      if (!online) throw new TypeError('Network unavailable');
      return new Response(new URL(request.url).pathname);
    },
  });

  let installation;
  handlers.get('install')({ waitUntil: promise => { installation = promise; } });
  await installation;
  assert.ok(entries.has('/'));
  assert.ok(!entries.has('/phaser.js'));
  assert.ok(!entries.has('/nile-landscape.js'));

  async function request(path) {
    const waits = [];
    let response;
    handlers.get('fetch')({
      request: new Request(origin + path),
      waitUntil: promise => waits.push(promise),
      respondWith: promise => { response = promise; },
    });
    await Promise.all(waits);
    return response;
  }

  for (const path of ['/world', '/world.css', '/world.js', '/world-stages.js', '/world-renderer.js',
    '/phaser.js', '/nile-landscape.js']) {
    assert.equal((await request(path)).status, 200);
  }
  online = false;
  assert.equal(await (await request('/world?regiao=vale-do-nilo')).text(), '/world');
  assert.equal(await (await request('/nile-landscape.js')).text(), '/nile-landscape.js');
  assert.equal((await request('/fertile-crescent-landscape.js')).status, 503);
});
