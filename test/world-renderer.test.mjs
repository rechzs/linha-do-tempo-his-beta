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
