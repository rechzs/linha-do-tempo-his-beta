import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { test } from 'node:test';
import pg from 'pg';
import { studyChapterByEvent, timelineEvents } from '../public/catalog-events.js';
import { lessonConstraints } from '../study-queue.mjs';
import { studyBank } from '../dist/study-bank.js';
import { cycleTwoBank } from '../dist/study-bank-cycle-two.js';
import { cycleThreeBank } from '../dist/study-bank-cycle-three.js';
import { cycleFourBank } from '../dist/study-bank-cycle-four.js';

const connection = process.env.STUDY_TEST_DATABASE_URL;
const fullCurriculum = process.env.STUDY_TEST_FULL_CURRICULUM === 'true';
const port = process.env.STUDY_TEST_PORT ?? '49271';
const base = 'http://127.0.0.1:' + port;
const questions = new Map(Object.values({ ...studyBank, ...cycleTwoBank, ...cycleThreeBank, ...cycleFourBank }).flatMap(chapter => chapter.flatMap(
  objective => objective.questions.map(question => [question.id, question]),
)));

test('study API gates reading, resumes a lesson, deduplicates tabs and unlocks the next cycle', {
  skip: !connection && 'set STUDY_TEST_DATABASE_URL to a seeded test database',
  timeout: 180_000,
}, async () => {
  const server = spawn(process.execPath, ['server.mjs'], {
    env: {
      ...process.env, PORT: port, STUDY_ENABLED: 'true', STUDY_DATABASE_URL: connection,
      STUDY_AUTH_ORIGIN: fullCurriculum ? base : '',
      STUDY_AUTH_SECRET: fullCurriculum ? randomUUID() + randomUUID() : '',
    },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  const password = randomUUID().slice(0, 8);
  const deleteAccount = (identity = cookie) => fullCurriculum
    ? request('delete-account', { password }, identity)
    : request('delete', {}, identity);
  const authenticate = async (route = 'sign-up', email = 'study-curriculum-' + randomUUID() + '@example.com') => {
    const result = fullCurriculum
      ? await request(route, { name: 'Estudante de teste', email, password }, '')
      : await request('bootstrap', {}, '');
    assert.equal(result.status, 200, JSON.stringify(result.body));
    assert.match(result.response.headers.get('Cache-Control'), /no-store/);
    const cookies = result.response.headers.getSetCookie();
    assert.ok(cookies.some(header => /HttpOnly/i.test(header) && /SameSite=(Strict|Lax)/i.test(header)));
    return {
      cookie: cookies.map(header => header.split(';', 1)[0]).join('; '),
      progress: fullCurriculum ? result.body.progress : result.body,
      email,
    };
  };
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
    for (let retry = 0; retry < 120 && !ready && server.exitCode === null; retry++) {
      ready = await fetch(base + '/healthz').then(res => res.ok).catch(() => false);
      if (!ready) await setTimeout(125);
    }
    assert.ok(ready, 'study server did not become ready');
    const boot = await authenticate();
    cookie = boot.cookie;
    const sixth = boot.progress.chapters[5].id;
    assert.equal(boot.progress.chapters.filter(chapter => chapter.accessible).length, 5);
    assert.equal((await request('chapter/' + sixth)).status, 403);
    const entries = await fetch(base + '/events.json').then(response => response.json());
    const dated = timelineEvents(entries);
    const chapterIds = studyChapterByEvent(entries, dated);
    const unavailable = new Set(boot.progress.chapters.filter(chapter => !chapter.accessible).map(chapter => chapter.id));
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
    for (const chapter of boot.progress.chapters.slice(0, 5)) {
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
    assert.deepEqual(item.reveal, { answer: first.answer, explanation: first.explanation });
    const wrong = (first.answer + 1) % first.options.length;
    const { cookie: other } = await authenticate();
    try {
      assert.equal((await request('answer', { itemId: item.id, submissionId: randomUUID(), answer: wrong }, other)).status, 409);
    } finally {
      assert.equal((await deleteAccount(other)).status, 200);
    }
    const firstId = item.id;
    const [tabOne, tabTwo] = await Promise.all([
      success('answer', { itemId: firstId, submissionId: randomUUID(), answer: wrong }),
      success('answer', { itemId: firstId, submissionId: randomUUID(), answer: wrong }),
    ]);
    assert.deepEqual(tabOne, tabTwo);
    assert.equal(tabOne.correct, false);
    assert.equal(tabOne.retryQueued, true);

    const prefetched = await success('answer', { itemId: firstId, submissionId: randomUUID(), answer: wrong, prefetch: true });
    assert.ok(prefetched.next);
    assert.equal(prefetched.next.timingEligible, false);
    assert.equal(Object.hasOwn(prefetched.next.question, 'answer'), false);
    assert.equal(Object.hasOwn(prefetched.next.question, 'explanation'), false);
    assert.equal(prefetched.next.total, item.total + 1);
    const premature = questions.get(prefetched.next.question.id);
    assert.equal(prefetched.next.reveal.explanation, premature.explanation);
    assert.deepEqual(prefetched.next.reveal.answer, premature.answer);
    assert.equal((await request('answer', {
      itemId: prefetched.next.id, submissionId: randomUUID(), answer: premature.answer,
    })).status, 409);
    const presented = await success('lesson');
    assert.equal(presented.id, prefetched.next.id);
    assert.equal(presented.timingEligible, true);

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
    const awards = exported.attempt.filter(row => row.result.experience);
    assert.equal(awards.length, exported.session.length);
    assert.equal(awards.reduce((count, row) => count + row.result.experience.scored, 0), 15);
    assert.equal(awards.reduce((count, row) => count + row.result.experience.correct, 0), 14);
    for (const award of awards) {
      const { experience } = award.result;
      assert.equal(experience.total, experience.difficulty + experience.accuracy + experience.speed + experience.stability);
      const replay = await success('answer', {
        itemId: award.item_id, submissionId: award.submission_id, answer: award.answer, prefetch: true,
      });
      assert.deepEqual(replay.experience, experience);
      assert.equal(replay.next, null);
    }
    assert.equal((await success('export')).attempt.length, 16);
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
      const pilotReport = () => JSON.parse(execFileSync(process.execPath, ['db/report-study-pilot.mjs'], {
        env: { ...process.env, STUDY_REPORT_DATABASE_URL: process.env.STUDY_TEST_FIXTURE_DATABASE_URL },
        encoding: 'utf8',
      }));
      const before = pilotReport();
      assert.ok(before.followUp.new_cards >= 15);
      assert.ok(new Date(before.followUp.next_minimum_age_at) > new Date());
      assert.ok(new Date(before.followUp.next_latest_answer_gap_at) >= new Date(before.followUp.next_minimum_age_at));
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
      assert.deepEqual(afterProbe.metrics.delayedReview, { correct: 1, total: 1 });
      assert.equal(afterProbe.probeAvailable, false);
      const loggedProbe = (await success('export')).attempt.find(row => row.item_id === probe.id);
      assert.equal(typeof loggedProbe.predicted_recall, 'number');
      assert.ok(loggedProbe.predicted_recall > 0 && loggedProbe.predicted_recall < 1);
      assert.equal(Object.hasOwn(loggedProbe.result, 'predicted_recall'), false);
      const report = pilotReport();
      assert.equal(report.followUp.new_cards, before.followUp.new_cards);
      assert.equal(report.followUp.learners_past_minimum_age, before.followUp.learners_past_minimum_age + 1);
      assert.equal(report.followUp.cards_past_minimum_age, before.followUp.cards_past_minimum_age + 15);
      assert.equal(report.followUp.cards_past_latest_answer_gap, before.followUp.cards_past_latest_answer_gap + 14);
      assert.ok(new Date(report.followUp.next_latest_answer_gap_at) > new Date());
      assert.ok(report.results.some(row => row.reason === 'probe' && row.predictions >= 1
        && row.correct_with_prediction >= 1 && row.brier_score >= 0 && row.brier_score <= 1));
      assert.equal((await request('lesson', {})).status, 409);
    }
    if (fullCurriculum) {
      const curriculum = [cycleTwoBank, cycleThreeBank, cycleFourBank];
      let covered = Object.values(studyBank).flat().length;
      for (const [index, bank] of curriculum.entries()) {
        const cycle = index + 1;
        const before = await success('progress');
        assert.equal(before.activeCycle, cycle);
        assert.equal(before.chapters.filter(chapter => chapter.accessible).length, (cycle + 1) * 5);
        const current = before.chapters.filter(chapter => chapter.cycle === cycle);
        assert.deepEqual(current.map(chapter => chapter.id), Object.keys(bank));
        assert.ok(current.every(chapter => chapter.hasPractice && !chapter.read));
        const following = before.chapters.find(chapter => chapter.cycle === cycle + 1);
        if (following) assert.equal((await request('chapter/' + following.id)).status, 403);
        for (const chapter of current) {
          const readings = await success('chapter/' + chapter.id);
          assert.ok(readings.some(entry => entry.lines.some(line => line.trim())), chapter.id);
          await success('read', { chapterId: chapter.id });
        }
        const objectives = Object.values(bank).flat();
        const expected = objectives.length;
        const expectedQuestions = new Set(objectives.flatMap(objective => objective.questions.map(question => question.id)));
        const answered = new Set();
        let currentProgress = await success('progress');
        while (currentProgress.activeCycle === cycle) {
          assert.ok(answered.size < expected, 'the cycle should advance after all objectives');
          const pending = (await success('lesson')) ?? await success('lesson', {});
          const question = questions.get(pending.question.id);
          assert.ok(question && expectedQuestions.has(question.id), pending.question.id);
          assert.equal(pending.reason, 'new');
          assert.equal(Object.hasOwn(pending.question, 'answer'), false);
          assert.ok(!answered.has(question.id), question.id);
          let answer = question.answer;
          if (question.equivalentGroups) {
            assert.equal(pending.question.allowsEqualRank, true);
            answer = question.equivalentGroups.flatMap(group => [...group].reverse());
            assert.notDeepEqual(answer, question.answer);
          }
          if (question.image) {
            const media = await fetch(base + pending.question.image.path);
            assert.equal(media.status, 200);
            assert.match(media.headers.get('content-type'), /^image\//);
            await media.arrayBuffer();
          }
          const result = await success('answer', { itemId: pending.id, submissionId: randomUUID(), answer });
          assert.equal(result.correct, true, question.id);
          answered.add(question.id);
          currentProgress = await success('progress');
        }
        covered += expected;
        assert.equal(answered.size, expected);
        assert.equal(currentProgress.metrics.cards.length, covered);
        assert.equal(currentProgress.chapters.filter(chapter => chapter.mastered).length, (cycle + 1) * 5);
      }
      await success('sign-out', {});
      assert.equal((await request('progress')).status, 401);
      const restored = await authenticate('sign-in', boot.email);
      cookie = restored.cookie;
      const complete = restored.progress;
      assert.equal(complete.activeCycle, null);
      assert.equal(complete.canStartLesson, false);
      assert.equal(complete.hasOpenLesson, false);
      assert.equal(complete.metrics.firstAttempt.total, covered);
      assert.ok(new Date(complete.metrics.nextReview) > Date.now());
      console.log('Full curriculum:', complete.chapters.length, 'chapters completed,', covered, 'personal cards and a future review.');
    }
    if (process.env.STUDY_TEST_FIXTURE_DATABASE_URL) {
      const saved = await success('export');
      const testedByProbe = new Set(saved.session_item.filter(item => item.reason === 'probe').map(item => item.objective_id));
      const candidate = saved.session_item.find(item => {
        const question = questions.get(item.question_id);
        return item.reason === 'new' && !testedByProbe.has(item.objective_id) &&
          question.format === 'choice' && !question.excerpt && !question.image &&
          saved.attempt.some(attempt => attempt.item_id === item.id && attempt.grade === 'good') &&
          saved.memory.some(card => card.objective_id === item.objective_id && !card.slow_retake);
      });
      assert.ok(candidate);
      const fixture = new pg.Client({ connectionString: process.env.STUDY_TEST_FIXTURE_DATABASE_URL });
      await fixture.connect();
      try {
        const { rows: [student] } = await fixture.query('SELECT learner_id FROM study.session_item WHERE id = $1', [candidate.id]);
        const { rowCount } = await fixture.query(`
          UPDATE study.attempt a SET active_millis = 1000
          FROM study.session_item i JOIN study.question q
            ON (q.id, q.version) = (i.question_id, i.question_version)
          WHERE a.learner_id = $1 AND i.id = a.item_id AND a.grade IS NOT NULL
            AND q.definition->>'format' = 'choice' AND NOT (q.definition ?| ARRAY['image', 'excerpt'])
        `, [student.learner_id]);
        assert.ok(rowCount >= 5);
        const makeDue = () => fixture.query(`
          UPDATE study.memory SET due_at = clock_timestamp()
          WHERE learner_id = $1 AND objective_id = $2
        `, [student.learner_id, candidate.objective_id]);
        const before = await success('progress');
        await makeDue();
        const review = await success('lesson', {});
        assert.equal(review.reason, 'due');
        await fixture.query("UPDATE study.session_item SET presented_at = clock_timestamp() - interval '60 seconds' WHERE id = $1", [review.id]);
        const slow = await success('answer', {
          itemId: review.id, submissionId: randomUUID(), answer: questions.get(review.question.id).answer, activeMillis: 46_000,
        });
        assert.equal(slow.correct, true);
        assert.equal(slow.spaced, true);
        assert.equal(slow.retryQueued, false);
        const after = await success('export');
        assert.equal(after.session_item.find(item => item.id === review.id).objective_id, candidate.objective_id);
        const memory = after.memory.find(card => card.objective_id === candidate.objective_id);
        assert.equal(after.attempt.find(attempt => attempt.item_id === review.id).grade, 'hard');
        assert.equal(memory.slow_retake, true);
        assert.ok(new Date(memory.due_at) > new Date());
        const afterSlow = await success('progress');
        assert.equal(afterSlow.metrics.delayedReview.total, before.metrics.delayedReview.total + 1);
        assert.equal(afterSlow.metrics.delayedReview.correct, before.metrics.delayedReview.correct + 1);
        assert.equal(afterSlow.activeCycle, before.activeCycle);
        assert.equal(afterSlow.chapters.filter(chapter => chapter.mastered).length,
          before.chapters.filter(chapter => chapter.mastered).length);
        assert.equal((await request('lesson', {})).status, 409);
        await makeDue();
        const retake = await success('lesson', {});
        assert.equal(retake.reason, 'slow');
        await success('answer', {
          itemId: retake.id, submissionId: randomUUID(), answer: questions.get(retake.question.id).answer,
        });
        assert.deepEqual((await success('progress')).metrics.delayedReview, afterSlow.metrics.delayedReview);
        assert.equal((await success('export')).memory.find(card => card.objective_id === candidate.objective_id).slow_retake, false);
        console.log('Slow correct answer: Hard, future review, no immediate retry or mastery rollback.');
      } finally {
        await fixture.end();
      }
    }
    const removed = await deleteAccount();
    assert.equal(removed.status, 200, JSON.stringify(removed.body));
    assert.equal(removed.body.deleted, true);
    assert.equal((await request('progress')).status, 401);
    cookie = undefined;
  } finally {
    if (cookie) await deleteAccount().catch(() => {});
    server.kill();
  }
});
