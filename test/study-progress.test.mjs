import assert from 'node:assert/strict';
import { test } from 'node:test';
import { studyProgress } from '../dist/study-progress.js';

const chapters = Array.from({ length: 6 }, (_, index) => ({ id: 'chapter-' + index }));
const firstCycle = chapters.slice(0, 5);

test('future chapters stay locked until the entire current cycle is mastered', () => {
  const progress = new Map(firstCycle.map(({ id }, index) => [id, { read: true, mastered: index < 4 }]));
  const current = studyProgress(chapters, progress);
  assert.equal(current.canStartLesson, true);
  assert.equal(current.chapters[5].accessible, false);
  progress.set(firstCycle[4].id, { read: true, mastered: true });
  const next = studyProgress(chapters, progress);
  assert.equal(next.activeCycle, 1);
  assert.equal(next.canStartLesson, false);
  assert.ok(next.chapters.every(chapter => chapter.accessible));
});

test('new learners must confirm all five readings before practice', () => {
  const progress = new Map();
  assert.equal(studyProgress(chapters, progress).chapters.filter(chapter => chapter.accessible).length, 5);
  for (const chapter of firstCycle.slice(0, 4)) progress.set(chapter.id, { read: true, mastered: false });
  assert.equal(studyProgress(chapters, progress).canStartLesson, false);
  progress.set(firstCycle[4].id, { read: true, mastered: false });
  assert.equal(studyProgress(chapters, progress).canStartLesson, true);
});
