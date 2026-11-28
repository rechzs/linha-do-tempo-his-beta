import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lessonConstraints, planLesson, probeSchedule, reviewableObjectives } from '../study-queue.mjs';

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
  assert.deepEqual(planLesson(objectives, progress, 'fixed', now, { limit: 5 }), [
    { id: 'slow', reason: 'slow' }, { id: 'new', reason: 'new' },
    { id: 'continue', reason: 'continuation' }, { id: 'probe', reason: 'probe' },
  ]);
  assert.deepEqual(planLesson(objectives, { ...progress, canStartLesson: false }, 'fixed', now, { limit: 5 }), [
    { id: 'slow', reason: 'slow' }, { id: 'probe', reason: 'probe' },
  ]);
});

test('a review is available only when its chapter and objective can enter the queue', () => {
  const objectives = [
    { id: 'prior', chapter_id: 'previous', due_at: earlier },
    { id: 'covered', chapter_id: 'present', covered: true, due_at: earlier },
    { id: 'uncovered', chapter_id: 'present', covered: false, due_at: earlier },
    { id: 'locked', chapter_id: 'future', due_at: earlier },
    { id: 'not-studied', chapter_id: 'previous' },
  ];
  const withoutReadings = { ...progress, canStartLesson: false };
  assert.deepEqual(reviewableObjectives(objectives, withoutReadings).map(item => item.id), ['prior', 'covered']);
  assert.deepEqual(planLesson(objectives, withoutReadings, 'fixed', now).map(item => item.id).sort(), ['covered', 'prior']);
  assert.deepEqual(reviewableObjectives(objectives, progress).map(item => item.id), ['prior', 'covered', 'uncovered']);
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
  assert.deepEqual(planLesson(objectives, noLesson, 'fixed', now, { allowProbe: false }), []);
});


test('dense objectives split into smaller lessons under the same time budget', () => {
  const objectives = Array.from({ length: 8 }, (_, index) => ({
    id: 'new-' + index, chapter_id: 'present', difficulty: 'hard',
  }));
  const settings = lessonConstraints('8', '110');
  assert.equal(planLesson(objectives, progress, 'fixed', now, settings).length, 2);
  const easier = objectives.map(item => ({ ...item, difficulty: 'easy' }));
  assert.equal(planLesson(easier, progress, 'fixed', now, settings).length, 4);
  assert.throws(() => lessonConstraints('0', '110'), /STUDY_LESSON_LIMIT/);
  assert.throws(() => lessonConstraints('8', '54'), /STUDY_LESSON_SECONDS/);
});

test('preserves room for current material amid overdue reviews', () => {
  const objectives = [
    { id: 'due', chapter_id: 'previous', difficulty: 'hard', due_at: earlier },
    { id: 'new', chapter_id: 'present', difficulty: 'hard' },
  ];
  assert.deepEqual(planLesson(objectives, progress, 'fixed', now, { limit: 4, seconds: 100 }), [
    { id: 'new', reason: 'new' },
  ]);
});

test('practice after the last FSRS review restarts the probe delay', () => {
  const objective = { id: 'old', chapter_id: 'previous', last_review_at: earlier, due_at: later };
  const boundary = new Date(+now - 72 * 3_600_000);
  const queue = lastExposure => planLesson([{ ...objective, last_exposure_at: lastExposure }], progress, 'fixed', now);
  assert.deepEqual(queue(new Date(+boundary + 1)), []);
  assert.deepEqual(queue(boundary), [{ id: 'old', reason: 'probe' }]);
});

test('next probe respects the last exposure, cooldown and next scheduled review', () => {
  const exposure = new Date(+now - 71 * 3_600_000);
  const objective = { id: 'old', chapter_id: 'previous', last_review_at: earlier, last_exposure_at: exposure, due_at: later };
  const expected = new Date(+now + 3_600_000);
  assert.deepEqual(probeSchedule([objective], progress, now, 0), { available: false, next: expected });
  assert.deepEqual(probeSchedule([objective], progress, expected, 0), { available: true, next: null });
  const cooldown = new Date(+now + 24 * 3_600_000);
  assert.deepEqual(probeSchedule([objective], progress, now, +cooldown), { available: false, next: cooldown });
  assert.deepEqual(probeSchedule([{ ...objective, due_at: cooldown }], progress, now, +cooldown),
    { available: false, next: null });
});

test('leaves room for a probe when overdue reviews would fill the lesson', () => {
  const pendingReviews = Array.from({ length: 6 }, (_, index) => ({
    id: 'due-' + index, chapter_id: 'previous', difficulty: 'hard',
    last_review_at: earlier, due_at: new Date(+earlier + index),
  }));
  const current = { id: 'new', chapter_id: 'present', difficulty: 'hard' };
  const probe = { id: 'probe', chapter_id: 'previous', difficulty: 'medium', last_review_at: earlier, due_at: later };
  const objectives = [...pendingReviews, current, probe];
  assert.deepEqual(planLesson(objectives, progress, 'fixed', now, { limit: 3, seconds: 150 }), [
    { id: 'due-0', reason: 'due' }, { id: 'new', reason: 'new' }, { id: 'probe', reason: 'probe' },
  ]);
  assert.deepEqual(planLesson(objectives, progress, 'fixed', now, { limit: 3, seconds: 149 }), [
    { id: 'due-0', reason: 'due' }, { id: 'new', reason: 'new' },
  ]);
  assert.deepEqual(planLesson(objectives, { ...progress, canStartLesson: false }, 'fixed', now, { limit: 2 }), [
    { id: 'due-0', reason: 'due' }, { id: 'probe', reason: 'probe' },
  ]);
});
