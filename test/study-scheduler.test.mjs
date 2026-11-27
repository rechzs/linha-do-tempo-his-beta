import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DefaultScheduler, Rating } from 'ts-fsrs';
import { createStudyScheduler } from '../dist/study-scheduler.js';

const id = 'romano-assassinato-de-cesar';
const dates = ['2026-02-01T12:00:00Z', '2026-02-06T12:00:00Z', '2026-02-08T12:00:00Z'].map(value => new Date(value));

test('application grades produce the same card and logs as upstream FSRS-7', async () => {
  const adapter = await createStudyScheduler();
  const upstream = await DefaultScheduler({ version: 'FSRS-7', desiredRetention: 0.9, enableShortTerm: false, enableFuzz: false });
  let actual = null;
  let expected = upstream.newCard({ now: dates[0], cardId: id });
  for (const [index, [grade, upstreamGrade]] of [['good', Rating.Good], ['again', Rating.Again], ['hard', Rating.Hard]].entries()) {
    const output = adapter.review(actual, grade, dates[index], id);
    const reference = upstream.review({ card: expected, grade: upstreamGrade, now: dates[index] });
    assert.deepEqual(output, reference);
    actual = output.card;
    expected = reference.card;
  }
});

test('new cards have unknown memory and modeled recall is evaluated at query time', async () => {
  const adapter = await createStudyScheduler(0.85);
  assert.equal(adapter.parameters.desiredRetention, 0.85);
  assert.equal(adapter.memory(null, dates[0]), null);
  const { card } = adapter.review(null, 'good', dates[0], id);
  const earlier = adapter.memory(card, dates[1]);
  const later = adapter.memory(card, dates[2]);
  assert.ok(later.recallProbability < earlier.recallProbability);
  assert.equal(later.stabilityDays, earlier.stabilityDays);
  assert.throws(() => adapter.review(card, 'good', dates[1], 'outro-cartao'), /match/);
});
