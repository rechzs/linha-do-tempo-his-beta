import assert from 'node:assert/strict';
import { test } from 'node:test';
import { currentDensity } from '../public/world-renderer.js';

test('water animation respects quality, renderer capability and reduced motion', () => {
  const levels = ['low', 'medium', 'high', 'ultra', 'auto'];
  assert.deepEqual(levels.map(level => currentDensity(level, true, false)), [0, 3, 7, 12, 7]);
  assert.deepEqual(levels.map(level => currentDensity(level, false, false)), [0, 3, 3, 3, 3]);
  assert.ok(levels.every(level => currentDensity(level, true, true) === 0));
});
