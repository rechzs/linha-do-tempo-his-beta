import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lessonExperience } from '../dist/study-experience.js';

const answer = {
  difficulty: 'medium', format: 'choice', correct: true, activeMillis: 4_500,
  usesSource: false, stability: 14,
};

test('lesson XP rewards difficulty and accuracy, with capped pace and stability bonuses', () => {
  const strong = lessonExperience([answer, { ...answer, difficulty: 'hard' }]);
  const mixed = lessonExperience([answer, { ...answer, difficulty: 'hard', correct: false }]);
  const slow = lessonExperience([{ ...answer, activeMillis: 90_000, stability: 0.5 }]);
  assert.equal(strong.difficulty, 35);
  assert.equal(strong.accuracy, 5);
  assert.equal(strong.speed, 3);
  assert.equal(strong.stability, 5);
  assert.equal(strong.total, 48);
  assert.equal(mixed.difficulty, 15);
  assert.equal(mixed.accuracy, 1);
  assert.equal(slow.speed, 0);
  assert.equal(slow.difficulty, 15);
  assert.equal(slow.stability, 0);
});

test('missing timings and reading sources leave pace unscored without removing points', () => {
  const result = lessonExperience([
    { ...answer, activeMillis: null },
    { ...answer, usesSource: true },
  ]);
  assert.equal(result.timed, 0);
  assert.equal(result.activeMillis, null);
  assert.equal(result.speed, 0);
  assert.equal(result.difficulty, 30);
  assert.equal(lessonExperience([{ ...answer, correct: false }]).total, 0);
  assert.equal(lessonExperience([]).total, 0);
});
