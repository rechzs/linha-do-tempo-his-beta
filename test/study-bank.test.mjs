import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { studyBank } from '../dist/study-bank.js';
import { cycleTwoBank } from '../dist/study-bank-cycle-two.js';
import { cycleThreeBank } from '../dist/study-bank-cycle-three.js';
import { cycleFourBank } from '../dist/study-bank-cycle-four.js';
import { gradeAttempt, publicQuestion } from '../dist/study-attempt.js';
import { studyChapterByEvent } from '../public/catalog-events.js';

const catalog = JSON.parse(readFileSync(new URL('../public/events.json', import.meta.url)));
const chapters = catalog.filter(event => event.level === 1 && /^\d+\./.test(event.title));
const eventsById = new Map(catalog.map(event => [event.id, event]));
const chapterByEvent = studyChapterByEvent(catalog, []);

test('the study banks cover their assigned chapters at all three levels', () => {
  assert.deepEqual(Object.keys(studyBank), chapters.slice(0, 5).map(chapter => chapter.id));
  assert.deepEqual(Object.keys(cycleTwoBank), chapters.slice(5, 10).map(chapter => chapter.id));
  assert.deepEqual(Object.keys(cycleThreeBank), chapters.slice(10, 15).map(chapter => chapter.id));
  assert.deepEqual(Object.keys(cycleFourBank), chapters.slice(15).map(chapter => chapter.id));
  for (const [chapterId, objectives] of Object.entries({ ...studyBank, ...cycleTwoBank, ...cycleThreeBank, ...cycleFourBank })) {
    assert.deepEqual(new Set(objectives.map(objective => objective.difficulty)), new Set(['easy', 'medium', 'hard']));
    for (const objective of objectives) {
      assert.ok(objective.eventIds.length > 0, objective.id);
      for (const eventId of objective.eventIds) {
        assert.equal(chapterByEvent.get(eventId), chapterId, eventId);
        assert.ok(eventsById.get(eventId).lines.some(line => line.trim()), eventId);
      }
    }
  }
});

test('study questions have unique identities and scoreable answers', () => {
  const objectives = Object.values({ ...studyBank, ...cycleTwoBank, ...cycleThreeBank, ...cycleFourBank }).flat();
  const questions = objectives.flatMap(objective => objective.questions);
  assert.equal(new Set(objectives.map(objective => objective.id)).size, objectives.length);
  assert.equal(new Set(questions.map(question => question.id)).size, questions.length);
  const untimed = { activeMillis: null, elapsedMillis: 0, validObservations: 0 };
  for (const question of questions) {
    assert.ok(question.prompt && question.explanation, question.id);
    assert.ok(Number.isSafeInteger(question.version) && question.version > 0, question.id);
    assert.equal(gradeAttempt(question, question.answer, untimed, false)?.correct, true, question.id);
    assert.equal(Object.hasOwn(publicQuestion(question), 'answer'), false, question.id);
    if (question.format === 'short') {
      assert.equal(typeof question.answer, 'string', question.id);
      assert.ok(question.answer.trim() && question.alternatives.every(value => value.trim()), question.id);
      continue;
    }
    assert.equal(new Set(question.options).size, question.options.length, question.id);
    if (question.format === 'chronology') {
      assert.deepEqual([...question.answer].sort((a, b) => a - b), question.options.map((_, index) => index), question.id);
      if (question.equivalentGroups) {
        assert.ok(question.equivalentGroups.every(group => group.length) &&
          question.equivalentGroups.some(group => group.length > 1), question.id);
        assert.deepEqual(question.equivalentGroups.flat(), [...question.answer], question.id);
      }
    } else if (question.format === 'multiple') {
      assert.ok(question.answer.length > 1 && question.answer.length < question.options.length, question.id);
      assert.equal(new Set(question.answer).size, question.answer.length, question.id);
      assert.ok(question.answer.every(index => Number.isInteger(index) && typeof question.options[index] === 'string'), question.id);
    } else {
      assert.equal(question.format, 'choice', question.id);
      assert.equal(typeof question.options[question.answer], 'string', question.id);
    }
  }
});
