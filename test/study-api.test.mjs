import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { test } from 'node:test';
import pg from 'pg';
import { studyChapterByEvent, timelineEvents } from '../public/catalog-events.js';
import { lessonConstraints } from '../study-queue.mjs';
import { studyBank } from '../dist/study-bank.js';

const connection = process.env.STUDY_TEST_DATABASE_URL;
const port = process.env.STUDY_TEST_PORT ?? '49271';
const base = 'http://127.0.0.1:' + port;
const questions = new Map(Object.values(studyBank).flatMap(chapter => chapter.flatMap(
  objective => objective.questions.map(question => [question.id, question]),
)));

test('study API gates reading, resumes a lesson, deduplicates tabs and unlocks the next cycle', {
  skip: !connection && 'set STUDY_TEST_DATABASE_URL to a seeded test database',
  timeout: 180_000,
}, async () => {
  const server = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: port, STUDY_ENABLED: 'true', STUDY_DATABASE_URL: connection },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  let cookie;
  const request = async (path, data, identity = cookie) => {
    const headers = identity ? { Cookie: identity } : {};
    if (data) headers['Content-Type'] = 'application/json';
    const response = await fetch(base + '/api/study/' + path, {
      method: data ? 'POST' : 'GET', headers, body: data ? JSON.stringify(data) : undefined,
    });
    return { status: response.status, body: await response.json(), response };
  };
  const success = async (path, data) => {
    const result = await request(path, data);
    assert.equal(result.status, 200, JSON.stringify(result.body));
    return result.body;
  };
  try {
    let ready;
    for (let retry = 0; retry < 40 && !ready; retry++) {
      ready = await fetch(base + '/healthz').then(res => res.ok).catch(() => false);
      if (!ready) await setTimeout(125);
    }
    assert.ok(ready);
    const boot = await request('bootstrap', {});
    assert.equal(boot.status, 200, JSON.stringify(boot.body));
    assert.match(boot.response.headers.get('Cache-Control'), /no-store/);
    assert.match(boot.response.headers.get('Set-Cookie'), /HttpOnly; SameSite=Strict/);
    cookie = boot.response.headers.get('Set-Cookie').split(';', 1)[0];
    const sixth = boot.body.chapters[5].id;
    assert.equal(boot.body.chapters.filter(chapter => chapter.accessible).length, 5);
    assert.equal((await request('chapter/' + sixth)).status, 403);
    const entries = await fetch(base + '/events.json').then(response => response.json());
    const dated = timelineEvents(entries);
    const chapterIds = studyChapterByEvent(entries, dated);
    const unavailable = new Set(boot.body.chapters.filter(chapter => !chapter.accessible).map(chapter => chapter.id));
    const protectedEntries = [...entries, ...dated].filter(entry => unavailable.has(chapterIds.get(entry.id)));
    assert.ok(protectedEntries.length > 100);
    assert.ok(protectedEntries.some(entry => entry.inline));
    assert.ok(protectedEntries.every(entry => entry.restricted && !entry.lines.length && !entry.media));
    for (const asset of ['explanations', 'illustrations']) {
      const visible = await fetch(base + '/' + asset + '.json').then(response => response.json());
      assert.ok(Object.keys(visible).every(id => !unavailable.has(chapterIds.get(id))));
    }
    assert.equal(new Set(dated.map(entry => entry.id)).size, dated.length);
    assert.equal((await request('read', { chapterId: sixth })).status, 403);
    assert.equal((await request('lesson', {})).status, 409);
    for (const chapter of boot.body.chapters.slice(0, 5)) {
      await success('chapter/' + chapter.id);
      await success('read', { chapterId: chapter.id });
    }
    let item = await success('lesson', {});
    assert.equal(Object.hasOwn(item.question, 'answer'), false);
    assert.equal(item.timingEligible, true);
    const resumed = await success('lesson');
    assert.equal(resumed.id, item.id);
    assert.equal(resumed.timingEligible, false);
    const first = questions.get(item.question.id);
    assert.equal(first.format, 'choice');
    const wrong = (first.answer + 1) % first.options.length;
    const other = (await request('bootstrap', {}, '')).response.headers.get('Set-Cookie').split(';', 1)[0];
    try {
      assert.equal((await request('answer', { itemId: item.id, submissionId: randomUUID(), answer: wrong }, other)).status, 409);
    } finally {
      assert.equal((await request('delete', {}, other)).status, 200);
    }
    const firstId = item.id;
    const [tabOne, tabTwo] = await Promise.all([
      success('answer', { itemId: firstId, submissionId: randomUUID(), answer: wrong }),
      success('answer', { itemId: firstId, submissionId: randomUUID(), answer: wrong }),
    ]);
    assert.deepEqual(tabOne, tabTwo);
    assert.equal(tabOne.correct, false);
    assert.equal(tabOne.retryQueued, true);

    let retrySeen = false;
    const formatsSeen = new Set();
    let answered = 0;
    for (let count = 0; count < 24; count++) {
      item = await success('lesson');
      if (!item) {
        const progress = await success('progress');
        if (progress.activeCycle === 1) break;
        item = await success('lesson', {});
      }
      if (item.reason === 'retry') retrySeen = true;
      const question = questions.get(item.question.id);
      formatsSeen.add(question.format);
      assert.equal(Object.hasOwn(item.question, 'alternatives'), false);
      await success('answer', { itemId: item.id, submissionId: randomUUID(), answer: question.answer, activeMillis: 1 });
      answered++;
    }
    assert.equal(answered, 15);
    assert.equal(retrySeen, true);
    assert.deepEqual([...formatsSeen].sort(), ['choice', 'chronology', 'multiple', 'short']);
    const progress = await success('progress');
    assert.equal(progress.activeCycle, 1);
    assert.equal(progress.metrics.firstAttempt.correct, 14);
    assert.equal(progress.metrics.firstAttempt.total, 15);
    assert.equal(progress.metrics.cards.length, 15);
    const released = await request('chapter/' + sixth);
    assert.equal(released.status, 200);
    assert.match(released.response.headers.get('Cache-Control'), /private, no-store/);
    assert.ok(released.body.some(entry => entry.lines.some(line => line.includes('Iluminismo'))));
    const exported = await success('export');
    assert.equal(exported.attempt.length, 16);
    const { limit } = lessonConstraints(process.env.STUDY_LESSON_LIMIT, process.env.STUDY_LESSON_SECONDS);
    for (const session of exported.session) {
      const items = exported.session_item.filter(entry => entry.session_id === session.id);
      assert.ok(items.filter(item => item.reason !== 'retry').length <= limit);
    }
    assert.equal(exported.attempt.filter(row => row.grade === null).length, 1);
    assert.ok(exported.attempt.every(row => row.predicted_recall === null));
    assert.equal(exported.attempt.some(row => row.active_millis === 1), true);
    const missedMemory = exported.memory.find(row => row.card.reps === 1 &&
      row.card.dueAt !== new Date(row.due_at).toISOString());
    assert.ok(missedMemory);
    assert.ok(new Date(missedMemory.due_at) - new Date(missedMemory.last_review_at) >= 86_400_000);
    if (process.env.STUDY_TEST_FIXTURE_DATABASE_URL) {
      const fixture = new pg.Client({ connectionString: process.env.STUDY_TEST_FIXTURE_DATABASE_URL });
      await fixture.connect();
      try {
        const sessionId = exported.session[0].id;
        const { rowCount } = await fixture.query(`
          UPDATE study.memory m
          SET last_review_at = clock_timestamp() - interval '4 days',
            card = jsonb_set(card, '{lastReviewAt}', to_jsonb(clock_timestamp() - interval '4 days'))
          FROM study.session s
          WHERE s.id = $1 AND s.learner_id = m.learner_id
            AND (m.card->>'difficulty')::float < 5
        `, [sessionId]);
        assert.ok(rowCount > 1);
        assert.equal((await success('progress')).probeAvailable, false);
        await fixture.query(`
          UPDATE study.session_item i SET presented_at = i.presented_at - interval '4 days'
          FROM study.session s WHERE s.id = $1 AND s.learner_id = i.learner_id
        `, [sessionId]);
        await fixture.query(`
          UPDATE study.attempt a SET submitted_at = a.submitted_at - interval '4 days'
          FROM study.session s WHERE s.id = $1 AND s.learner_id = a.learner_id
        `, [sessionId]);
      } finally {
        await fixture.end();
      }
      assert.equal((await success('progress')).probeAvailable, true);
      const probe = await success('lesson', {});
      assert.equal(probe.reason, 'probe');
      const answer = questions.get(probe.question.id).answer;
      const payload = { itemId: probe.id, submissionId: randomUUID(), answer };
      assert.equal((await success('answer', payload)).finished, true);
      assert.equal((await success('answer', payload)).correct, true);
      const afterProbe = await success('progress');
      assert.deepEqual(afterProbe.metrics.delayedProbe, { correct: 1, total: 1 });
      assert.equal(afterProbe.probeAvailable, false);
      const loggedProbe = (await success('export')).attempt.find(row => row.item_id === probe.id);
      assert.equal(typeof loggedProbe.predicted_recall, 'number');
      assert.ok(loggedProbe.predicted_recall > 0 && loggedProbe.predicted_recall < 1);
      assert.equal(Object.hasOwn(loggedProbe.result, 'predicted_recall'), false);
      const report = JSON.parse(execFileSync(process.execPath, ['db/report-study-pilot.mjs'], {
        env: { ...process.env, STUDY_REPORT_DATABASE_URL: process.env.STUDY_TEST_FIXTURE_DATABASE_URL },
        encoding: 'utf8',
      }));
      assert.ok(report.results.some(row => row.reason === 'probe' && row.predictions >= 1
        && row.correct_with_prediction >= 1 && row.brier_score >= 0 && row.brier_score <= 1));
      assert.equal((await request('lesson', {})).status, 409);
    }
    assert.equal((await success('delete', {})).deleted, true);
    assert.equal((await request('progress')).status, 401);
    cookie = undefined;
  } finally {
    if (cookie) await request('delete', {}).catch(() => {});
    server.kill();
  }
});
