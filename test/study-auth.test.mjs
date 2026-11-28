import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { test } from 'node:test';
import { studyBank } from '../dist/study-bank.js';

const database = process.env.STUDY_TEST_AUTH_DATABASE_URL;
const port = process.env.STUDY_TEST_AUTH_PORT ?? '49276';
const base = 'http://localhost:' + port;
const firstChapter = '1-das-origens-humanas-as-primeiras-sociedades-urbanas';
const firstEvent = '1-c-7-milhoes-300-mil-a-c-hominizacao-e-origem-africana';
const sixthChapter = '6-ouro-iluminismo-revolucao-industrial-e-revolucoes-atlanticas';

function browser() {
  const cookies = new Map();
  return async function request(path, payload, expected = 200, scope) {
    const headers = { Cookie: [...cookies].map(([key, value]) => key + '=' + value).join('; ') };
    if (scope) headers['X-Study-Account'] = scope;
    if (payload) Object.assign(headers, { 'Content-Type': 'application/json', Origin: base });
    const response = await fetch(base + '/api/study/' + path, {
      method: payload ? 'POST' : 'GET', headers,
      body: payload ? JSON.stringify(payload) : undefined,
    });
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(';', 1)[0];
      const equal = pair.indexOf('=');
      const name = pair.slice(0, equal);
      const value = pair.slice(equal + 1);
      if (!value || /max-age=0/i.test(cookie)) cookies.delete(name);
      else cookies.set(name, value);
    }
    const result = await response.json();
    assert.equal(response.status, expected, path + ' ' + JSON.stringify(result));
    assert.match(response.headers.get('cache-control'), /no-store/);
    return result;
  };
}

test('Account authentication isolates accounts and restores settings and progress in a new browser', {
  skip: !database && 'set the database URL for an isolated test branch',
  timeout: 120_000,
}, async () => {
  const server = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: port, STUDY_ENABLED: 'true', STUDY_DATABASE_URL: database,
      STUDY_AUTH_ORIGIN: base, STUDY_AUTH_SECRET: randomUUID() + randomUUID() },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  const password = randomUUID().slice(0, 8);
  const newPassword = randomUUID().slice(0, 8);
  const credentials = { name: 'Estudante de teste', email: 'history-study-' + randomUUID() + '@example.com', password };
  const first = browser();
  const second = browser();
  let clean = first;
  try {
    let ready;
    for (let retry = 0; retry < 120 && !ready && server.exitCode === null; retry++) {
      ready = await fetch(base + '/healthz').then(res => res.ok).catch(() => false);
      if (!ready) await setTimeout(125);
    }
    assert.ok(ready, 'study server did not become ready');
    assert.deepEqual(await first('account'), { user: null });
    const report = { reportId: randomUUID(), eventId: firstEvent, category: 'visibility',
      description: 'A imagem do evento não aparece.' };
    const chapterReport = { reportId: randomUUID(), chapterId: sixthChapter, category: 'platform',
      description: 'O capítulo não abre na trilha.' };
    await first('report', report, 401);
    await first('report', chapterReport, 401);
    await first('progress', undefined, 401);
    await first('bootstrap', {}, 401);
    await first('sign-up', { ...credentials, password: '1234567' }, 400);
    const signup = await first('sign-up', credentials);
    assert.equal(signup.user.name, credentials.name);
    assert.ok(signup.user.id);
    assert.deepEqual((await first('account')).user, signup.user);
    assert.equal(signup.progress.soundEnabled, false);
    assert.equal(signup.progress.chapters.filter(chapter => chapter.accessible).length, 5);
    await first('read', { chapterId: firstChapter });
    await first('visit', { eventId: sixthChapter }, 403);
    await first('visit', { eventId: firstEvent });
    assert.deepEqual(await first('report', { ...report, description: 'Um dois três quatro.' }, 400),
      { error: 'Escreva mais um pouco...' });
    await first('report', { ...report, eventId: sixthChapter }, 403);
    await first('report', { ...report, category: 'other' }, 400);
    await first('report', report);
    await first('report', report);
    await first('report', { ...chapterReport, chapterId: 'unknown-chapter' }, 404);
    await first('report', { ...chapterReport, eventId: firstEvent }, 400);
    await first('report', chapterReport);
    await first('report', chapterReport);
    await first('preferences', { soundEnabled: true });
    for (const chapter of signup.progress.chapters.slice(1, 5)) await first('read', { chapterId: chapter.id });
    const reviewedItem = await first('lesson', {});
    const questionReport = { reportId: randomUUID(), itemId: reviewedItem.id, category: 'concept',
      description: 'Este enunciado precisa de mais contexto.' };
    await first('report', questionReport);
    const question = Object.values(studyBank).flatMap(chapter => chapter.flatMap(objective => objective.questions))
      .find(candidate => candidate.id === reviewedItem.question.id);
    await first('answer', { itemId: reviewedItem.id, submissionId: randomUUID(), answer: question.answer });
    const pendingItem = await first('lesson');
    await second('export', undefined, 401);
    const other = { ...credentials, name: 'Outro estudante', email: 'history-other-' + randomUUID() + '@example.com' };
    const { user: otherUser } = await second('sign-up', other);
    try {
      assert.notEqual(otherUser.id, signup.user.id);
      const stale = signup.user.id;
      assert.equal((await second('export', undefined, 409, stale)).code, 'study_account_changed');
      await second('read', { chapterId: firstChapter }, 409, stale);
      await second('visit', { eventId: firstEvent }, 409, stale);
      await second('preferences', { soundEnabled: true }, 409, stale);
      await second('report', chapterReport, 409, stale);
      await second('delete-account', { password }, 409, stale);
      await second('sign-out', {}, 409, stale);
      await second('progress', undefined, 409, 'anonymous');
      assert.equal((await second('progress', undefined, 200, otherUser.id)).soundEnabled, false);
      const otherExport = await second('export');
      assert.equal(otherExport.account.email, other.email);
      assert.equal(otherExport.reading.length, 0);
      assert.equal(otherExport.visit.length, 0);
      assert.equal(otherExport.memory.length, 0);
      assert.deepEqual(otherExport.report, []);
      await second('report', questionReport, 404);
      assert.equal(otherExport.preferences.soundEnabled, false);
      await second('answer', { itemId: pendingItem.id, submissionId: randomUUID(), answer: 0 }, 409);
    } finally {
      await second('delete-account', { password });
    }
    await first('password', { currentPassword: password, newPassword });
    await first('sign-out', {});
    await first('progress', undefined, 401);
    await second('sign-in', { email: credentials.email, password }, 401);
    const restored = await second('sign-in', { email: credentials.email, password: newPassword });
    clean = second;
    assert.equal(restored.progress.soundEnabled, true);
    assert.equal(restored.progress.lastVisitedEventId, firstEvent);
    assert.ok(restored.progress.chapters[0].read);
    assert.equal(restored.progress.metrics.cards.length, 1);
    assert.equal((await second('lesson')).id, pendingItem.id);
    const data = await second('export');
    assert.deepEqual(data.account, { name: credentials.name, email: credentials.email });
    assert.equal(data.reading.length, 5);
    assert.equal(data.visit.length, 1);
    assert.equal(data.report.length, 3);
    assert.ok(data.report.some(row => row.chapter_id === sixthChapter && row.category === 'platform'));
    assert.ok(data.report.some(row => row.event_id === firstEvent && row.description === report.description));
    assert.ok(data.report.some(row => row.item_id === reviewedItem.id && row.category === 'concept'));
    assert.equal(data.preferences.soundEnabled, true);
    await second('delete-account', { password: newPassword });
    clean = null;
    await second('sign-in', { email: credentials.email, password: newPassword }, 401);
  } finally {
    if (clean) {
      try { await clean('delete-account', { password: newPassword }); }
      catch { await clean('delete-account', { password }).catch(() => {}); }
    }
    server.kill();
  }
});
