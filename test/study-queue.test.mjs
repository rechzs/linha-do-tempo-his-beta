import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planLesson } from '../study-queue.mjs';

const now = new Date('2026-02-06T12:00:00Z');
const earlier = new Date('2026-02-01T12:00:00Z');
const later = new Date('2026-02-10T12:00:00Z');
const progress = {
  activeCycle: 1,
  canStartLesson: true,
  chapters: [
    { id: 'previous', cycle: 0, mastered: true },
    { id: 'present', cycle: 1, mastered: false },
    { id: 'future', cycle: 2, mastered: false },
  ],
};

test('mixes current and overdue goals with a seeded independent probe', () => {
  const objectives = [
    { id: 'locked', chapter_id: 'future', due_at: earlier },
    { id: 'new', chapter_id: 'present' },
    { id: 'continue', chapter_id: 'present', last_review_at: earlier, due_at: later },
    { id: 'slow', chapter_id: 'previous', last_review_at: earlier, due_at: earlier, slow_retake: true },
    { id: 'probe', chapter_id: 'previous', last_review_at: earlier, due_at: later },
  ];
  assert.deepEqual(planLesson(objectives, progress, 'fixed', now, 5), [
    { id: 'slow', reason: 'slow' }, { id: 'new', reason: 'new' },
    { id: 'continue', reason: 'continuation' }, { id: 'probe', reason: 'probe' },
  ]);
  assert.deepEqual(planLesson(objectives, { ...progress, canStartLesson: false }, 'fixed', now, 5), [
    { id: 'slow', reason: 'slow' }, { id: 'probe', reason: 'probe' },
  ]);
});

test('uses current content when history is empty and caps each session', () => {
  const objectives = Array.from({ length: 15 }, (_, index) => ({ id: 'new-' + index, chapter_id: 'present' }));
  const queue = planLesson(objectives, progress, 'fixed', now);
  assert.equal(queue.length, 12);
  assert.ok(queue.every(item => item.reason === 'new'));
  assert.equal(new Set(queue.map(item => item.id)).size, 12);
});

test('can offer a single delayed probe with no new or overdue cards', () => {
  const objectives = [
    { id: 'eligible', chapter_id: 'previous', last_review_at: earlier, due_at: later },
    { id: 'slow', chapter_id: 'previous', last_review_at: earlier, due_at: later, slow_retake: true },
    { id: 'recent', chapter_id: 'previous', last_review_at: now, due_at: later },
  ];
  const noLesson = { ...progress, canStartLesson: false };
  assert.deepEqual(planLesson(objectives, noLesson, 'fixed', now), [{ id: 'eligible', reason: 'probe' }]);
  assert.deepEqual(planLesson(objectives, noLesson, 'fixed', now, 12, false), []);
});
