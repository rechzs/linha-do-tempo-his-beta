import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gradeAttempt, publicQuestion } from '../dist/study-attempt.js';
import { studyBank } from '../dist/study-bank.js';

const questions = Object.values(studyBank).flatMap(chapter => chapter.flatMap(objective => objective.questions));
const choice = questions.find(question => question.id === 'cesar-evento-para-ano');
const chronology = questions.find(question => question.id === 'roma-ordenar-transicao');
const timing = { activeMillis: 50_000, elapsedMillis: 60_000, validObservations: 5 };

test('public question omits answer and explanation', () => {
  assert.deepEqual(Object.keys(publicQuestion(choice)), ['id', 'version', 'format', 'prompt', 'options']);
});

test('the server distinguishes invalid input, wrong answers and same-lesson drills', () => {
  assert.equal(gradeAttempt(choice, '1', timing, false), null);
  assert.equal(gradeAttempt(choice, 3, timing, false), null);
  assert.equal(gradeAttempt(chronology, [1, 1, 0], timing, false), null);
  assert.equal(gradeAttempt(chronology, [1, 2, 0], timing, false).correct, true);
  const missed = gradeAttempt(chronology, [0, 1, 2], timing, false);
  assert.equal(missed.grade, 'again');
  assert.equal(missed.retake, 'lesson-end');
  const drill = gradeAttempt(chronology, [1, 2, 0], timing, true);
  assert.equal(drill.grade, null);
  assert.equal(drill.retake, null);
});

test('only a valid, slow measurement with sufficient history schedules a slow retake', () => {
  const slow = gradeAttempt(choice, 1, timing, false);
  assert.equal(slow.grade, 'hard');
  assert.equal(slow.retake, 'spaced');
  const first = gradeAttempt(choice, 1, { ...timing, validObservations: 0 }, false);
  assert.equal(first.grade, 'good');
  assert.equal(first.retake, null);
  const invalid = gradeAttempt(choice, 1, { ...timing, elapsedMillis: 30_000 }, false);
  assert.equal(invalid.activeMillis, null);
  assert.equal(invalid.grade, 'good');
});

test('short answers accept listed variants with accents, articles or spacing and keep the rubric private', () => {
  const question = questions.find(item => item.id === 'origem-africana-digitada');
  assert.deepEqual(Object.keys(publicQuestion(question)), ['id', 'version', 'format', 'prompt']);
  for (const response of ['AFRICA', '  a África. ', 'Continente   africano']) {
    assert.equal(gradeAttempt(question, response, timing, false).correct, true);
  }
  assert.equal(gradeAttempt(question, 'África ou Ásia', timing, false).correct, false);
  assert.equal(gradeAttempt(question, '   ', timing, false), null);
  assert.equal(gradeAttempt(question, 'x'.repeat(101), timing, false), null);
});

test('multiple selection accepts the exact set in any order', () => {
  const question = questions.find(item => item.id === 'persia-articulacao');
  assert.equal(gradeAttempt(question, [3, 0, 1], timing, false).correct, true);
  assert.equal(gradeAttempt(question, [0, 1], timing, false).correct, false);
  assert.equal(gradeAttempt(question, [0, 1, 2, 3], timing, false).correct, false);
  for (const invalid of [[], [0, 1, 1], [0, 1, 9], [0, 1, '3']]) {
    assert.equal(gradeAttempt(question, invalid, timing, false), null);
  }
});
