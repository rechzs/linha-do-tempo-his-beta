import assert from 'node:assert/strict';
import { test } from 'node:test';
import { currentDensity } from '../dist/world-renderer.js';

test('water animation respects quality, renderer capability and reduced motion', () => {
  const levels = ['low', 'medium', 'high', 'ultra', 'auto'];
  assert.deepEqual(levels.map(level => currentDensity(level, true, false)), [0, 3, 7, 12, 7]);
  assert.deepEqual(levels.map(level => currentDensity(level, false, false)), [0, 3, 3, 3, 3]);
  assert.ok(levels.every(level => currentDensity(level, true, true) === 0));
});

test('frame diagnostics derive FPS and the 95th percentile from frame intervals', async () => {
  const { summarizeFrames } = await import('../dist/world-renderer.js');
  assert.equal(summarizeFrames([]), undefined);
  const samples = Array.from({ length: 20 }, (_, index) => index === 0 ? 80 : 20);
  assert.deepEqual(summarizeFrames(samples), { fps: 1000 / 23, p95: 20 });
  assert.equal(samples[0], 80);
});

test('automatic density can step down through medium to static water', async () => {
  const { reduceCurrentDensity } = await import('../dist/world-renderer.js');
  assert.equal(reduceCurrentDensity(7), 3);
  assert.equal(reduceCurrentDensity(3), 0);
  assert.equal(reduceCurrentDensity(0), 0);
});

test('individual landscape details are enabled only at close camera scales', async () => {
  const { showsLandscapeDetail } = await import('../dist/world-renderer.js');
  assert.equal(showsLandscapeDetail(1), false);
  assert.equal(showsLandscapeDetail(1.59), false);
  assert.equal(showsLandscapeDetail(1.6), true);
  assert.equal(showsLandscapeDetail(3), true);
});

test('atmospheric motion requires a high effect budget', async () => {
  const { showsAtmosphere } = await import('../dist/world-renderer.js');
  assert.equal(showsAtmosphere(currentDensity('high', true, false)), true);
  assert.equal(showsAtmosphere(currentDensity('ultra', false, false)), false);
  assert.equal(showsAtmosphere(currentDensity('auto', true, true)), false);
});

test('a scene creation failure rejects readiness and allows cleanup exactly once', async t => {
  const { mountWorld } = await import('../dist/world-renderer.js');
  const { region } = await import('../dist/world-stages.js');
  const { landscape } = await region.loadLandscape();
  const motion = new EventTarget();
  const page = new EventTarget();
  const motionCleanup = t.mock.method(motion, 'removeEventListener');
  const pageCleanup = t.mock.method(page, 'removeEventListener');
  Object.defineProperties(globalThis, {
    matchMedia: { configurable: true, value: () => motion },
    document: { configurable: true, value: page },
  });
  t.after(() => {
    delete globalThis.matchMedia;
    delete globalThis.document;
  });

  const failure = new Error('Graphics unavailable');
  let destroyCalls = 0;
  let wakeCalls = 0;
  class Game {
    isRunning = true;
    loop = { wake() { wakeCalls++; } };
    constructor(config) {
      queueMicrotask(() => config.scene.create.call({
        add: { graphics() { throw failure; } },
      }));
    }
    destroy(removeCanvas) {
      assert.equal(removeCanvas, true);
      destroyCalls++;
    }
  }

  const renderer = mountWorld({ Game, Scale: {} }, {}, region.points, landscape, () => {});
  await assert.rejects(renderer.ready, error => error === failure);
  renderer.destroy();
  renderer.destroy();
  renderer.resume();
  assert.equal(destroyCalls, 1);
  assert.equal(wakeCalls, 1);
  assert.equal(motionCleanup.mock.callCount(), 1);
  assert.equal(pageCleanup.mock.callCount(), 1);
});

test('zoom keeps the same world coordinate under stationary and moving anchors', async () => {
  const { anchoredScrollDelta } = await import('../dist/world-renderer.js');
  const center = 480;
  const scroll = 53;
  for (const [from, to, before, after] of [[650, 650, 1.5, 2], [210, 240, 2, 3], [410, 530, 3, 3]]) {
    const worldBefore = scroll + center + (from - center) / before;
    const newScroll = scroll + anchoredScrollDelta(from, to, center, before, after);
    const worldAfter = newScroll + center + (to - center) / after;
    assert.ok(Math.abs(worldBefore - worldAfter) < 1e-9);
  }
});
