import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { test } from 'node:test';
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
    assert.equal((await request('read', { chapterId: sixth })).status, 403);
    assert.equal((await request('lesson', {})).status, 409);
    for (const chapter of boot.body.chapters.slice(0, 5)) {
      await success('chapter/' + chapter.id);
      await success('read', { chapterId: chapter.id });
    }
    let item = await success('lesson', {});
    assert.equal(Object.hasOwn(item.question, 'answer'), false);
    assert.equal((await success('lesson')).id, item.id);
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
      await success('answer', { itemId: item.id, submissionId: randomUUID(), answer: question.answer, activeMillis: 1 });
      answered++;
    }
    assert.equal(answered, 15);
    assert.equal(retrySeen, true);
    const progress = await success('progress');
    assert.equal(progress.activeCycle, 1);
    assert.equal(progress.metrics.firstAttempt.correct, 14);
    assert.equal(progress.metrics.firstAttempt.total, 15);
    assert.equal(progress.metrics.cards.length, 15);
    assert.equal((await request('chapter/' + sixth)).status, 200);
    const exported = await success('export');
    assert.equal(exported.attempt.length, 16);
    assert.equal(exported.attempt.filter(row => row.grade === null).length, 1);
    assert.equal(exported.attempt.some(row => row.active_millis === 1), true);
    const missedMemory = exported.memory.find(row => row.card.reps === 1 &&
      row.card.dueAt !== new Date(row.due_at).toISOString());
    assert.ok(missedMemory);
    assert.ok(new Date(missedMemory.due_at) - new Date(missedMemory.last_review_at) >= 86_400_000);
    assert.equal((await success('delete', {})).deleted, true);
    assert.equal((await request('progress')).status, 401);
    cookie = undefined;
  } finally {
    if (cookie) await request('delete', {}).catch(() => {});
    server.kill();
  }
});
