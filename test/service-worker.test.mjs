import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

test('worker clears the previous World cache and retains offline reading', async () => {
  const worker = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
  const origin = 'https://history.test';
  const handlers = new Map();
  const cachesByName = new Map([
    ['historia-v12', new Map([['/world', new Response('old map')]])],
    ['historia-media-v1', new Map()],
    ['other', new Map()],
  ]);
  let claimed = false;
  runInNewContext(worker, {
    URL, Response,
    self: {
      location: { origin },
      addEventListener: (name, handler) => handlers.set(name, handler),
      clients: { claim: async () => { claimed = true; } },
    },
    caches: {
      open: async name => {
        if (!cachesByName.has(name)) cachesByName.set(name, new Map());
        const entries = cachesByName.get(name);
        return {
          async addAll(paths) {
            for (const path of paths) entries.set(path, new Response(path));
          },
          async match(path) { return entries.get(path)?.clone(); },
        };
      },
      keys: async () => [...cachesByName.keys()],
      delete: async name => cachesByName.delete(name),
    },
    fetch: async () => { throw new TypeError('Network unavailable'); },
  });

  for (const phase of ['install', 'activate']) {
    let work;
    handlers.get(phase)({ waitUntil: promise => { work = promise; } });
    await work;
  }
  assert.equal(claimed, true);
  assert.deepEqual([...cachesByName.keys()], ['historia-media-v1', 'other', 'historia-v16']);

  function request(path) {
    let response;
    handlers.get('fetch')({
      request: new Request(origin + path),
      waitUntil() {},
      respondWith: promise => { response = promise; },
    });
    return response;
  }
  assert.equal(await (await request('/')).text(), '/');
  assert.equal(request('/world?regiao=vale-do-nilo'), undefined);
  assert.equal(request('/world.js'), undefined);
  assert.equal(request('/api/study/chapter/future'), undefined);
});
