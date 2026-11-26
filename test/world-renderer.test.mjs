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
