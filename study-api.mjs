import { createHash, randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import { accountFields, authError, createStudyIdentity, validPassword } from './study-auth.mjs';
import { gradeAttempt, publicQuestion } from './dist/study-attempt.js';
import { lessonExperience } from './dist/study-experience.js';
import { studyProgress } from './dist/study-progress.js';
import { createStudyScheduler } from './dist/study-scheduler.js';
import { lessonConstraints, minimumProbeDelayHours, planLesson, probeSchedule, reviewableObjectives } from './study-queue.mjs';

const uuidPattern = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const day = 86_400_000;
const cookieName = 'history_study';
const unlockCookieName = 'history_study_unlock';
const normalizeEmail = email => email?.trim().toLowerCase();
const tokenHash = token => createHash('sha256').update(token).digest();

class StudyError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sessionCookie(token, secure) {
  return `${cookieName}=${token}; Path=/api/study/; HttpOnly; SameSite=Strict; Max-Age=${token ? 31_536_000 : 0}${secure ? '; Secure' : ''}`;
}

async function body(request) {
  if (request.headers['content-type']?.split(';', 1)[0] !== 'application/json') {
    throw new StudyError(415, 'Envie o corpo em JSON.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 4096) throw new StudyError(413, 'Resposta grande demais.');
    chunks.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks));
    if (!data || Array.isArray(data) || typeof data !== 'object') throw new Error();
    return data;
  } catch {
    throw new StudyError(400, 'Dados inválidos.');
  }
}

async function progressFor(db, learnerId) {
  const { rows } = await db.query(`
    SELECT c.id, r.read_at, r.mastered_at, EXISTS (
      SELECT 1 FROM study.objective o WHERE o.chapter_id = c.id
    ) AS has_practice
    FROM study.chapter c LEFT JOIN study.reading r ON r.chapter_id = c.id AND r.learner_id = $1
    ORDER BY c.position
  `, [learnerId]);
  if (!rows.length) throw new StudyError(503, 'O catálogo de estudo está indisponível.');
  const progress = studyProgress(rows, new Map(rows.map(row => [row.id, { read: !!row.read_at, mastered: !!row.mastered_at }])));
  const available = new Map(rows.map(row => [row.id, row.has_practice]));
  for (const chapter of progress.chapters) chapter.hasPractice = available.get(chapter.id);
  progress.canStartLesson &&= progress.chapters.filter(chapter => chapter.cycle === progress.activeCycle)
    .every(chapter => chapter.hasPractice);
  return progress;
}

function readableChapter(progress, id, unlockCards) {
  const chapter = progress.chapters.find(row => row.id === id);
  if (!chapter) throw new StudyError(404, 'Capítulo indisponível.');
  if (!chapter.accessible && !unlockCards) throw new StudyError(403, 'Conclua o ciclo atual para abrir este capítulo.');
  return chapter;
}

async function objectivesFor(db, learnerId) {
  const { rows } = await db.query(`
    SELECT o.id, o.chapter_id, o.difficulty, m.due_at, m.last_review_at, m.slow_retake,
      (
        SELECT max(a.submitted_at) FROM study.session_item i JOIN study.attempt a ON a.item_id = i.id
        WHERE i.learner_id = $1 AND i.objective_id = o.id
          AND m.last_review_at IS NOT NULL AND a.submitted_at > m.last_review_at
      ) AS last_exposure_at,
      EXISTS (
        SELECT 1 FROM study.session_item i JOIN study.attempt a ON a.item_id = i.id
        JOIN study.session s ON s.id = i.session_id
        JOIN study.chapter c ON c.id = o.chapter_id
        WHERE i.learner_id = $1 AND i.objective_id = o.id AND a.correct
          AND s.cycle = c.position / 5
      ) AS covered
    FROM study.objective o LEFT JOIN study.memory m ON m.objective_id = o.id AND m.learner_id = $1
    JOIN study.chapter c ON c.id = o.chapter_id
    ORDER BY c.position, o.id
  `, [learnerId]);
  return rows;
}

async function nextProbeWindow(db, learnerId) {
  const { rows: [window] } = await db.query(`
    SELECT max(a.submitted_at) AS last_probe
    FROM study.attempt a JOIN study.session_item i ON i.id = a.item_id
    WHERE a.learner_id = $1 AND i.reason = 'probe'
  `, [learnerId]);
  return window.last_probe ? +window.last_probe + day : 0;
}

async function appendItem(db, sessionId, learnerId, objectiveId, reason, excluded = null) {
  await db.query(`
    INSERT INTO study.session_item (id, session_id, learner_id, position, objective_id, question_id, question_version, reason)
    SELECT $1, $2, $3, COALESCE((SELECT max(position) + 1 FROM study.session_item WHERE session_id = $2), 0),
      q.objective_id, q.id, q.version, $5
    FROM study.question q WHERE q.objective_id = $4
    ORDER BY q.id = $6, (
      SELECT max(i.presented_at) FROM study.session_item i
      WHERE i.learner_id = $3 AND i.objective_id = q.objective_id AND i.question_id = q.id
    ) NULLS FIRST, q.id, q.version DESC LIMIT 1
  `, [randomUUID(), sessionId, learnerId, objectiveId, reason, excluded]);
}

async function nextItem(db, learnerId, present = true) {
  const { rows: [item] } = await db.query(`
    SELECT i.id, i.session_id, i.reason, i.position, i.presented_at, o.difficulty, q.definition,
      (SELECT count(*)::int FROM study.session_item WHERE session_id = i.session_id) AS total
    FROM study.session s JOIN study.session_item i ON i.session_id = s.id
    JOIN study.question q ON (q.id, q.version) = (i.question_id, i.question_version)
    JOIN study.objective o ON o.id = i.objective_id
    LEFT JOIN study.attempt a ON a.item_id = i.id
    WHERE s.learner_id = $1 AND s.finished_at IS NULL AND a.item_id IS NULL
    ORDER BY i.position LIMIT 1
  `, [learnerId]);
  if (!item) return null;
  const firstPresentation = present && !item.presented_at;
  if (firstPresentation) {
    await db.query('UPDATE study.session_item SET presented_at = clock_timestamp() WHERE id = $1', [item.id]);
  }
  const { answer, explanation, alternatives, equivalentGroups } = item.definition;
  return {
    id: item.id, sessionId: item.session_id, reason: item.reason, position: item.position + 1,
    total: item.total, timingEligible: firstPresentation, difficulty: item.difficulty, question: publicQuestion(item.definition),
    reveal: { answer, explanation, alternatives, equivalentGroups },
  };
}

async function startLesson(db, learnerId, progress, constraints) {
  const resumed = await nextItem(db, learnerId);
  if (resumed) return resumed;
  const seed = randomUUID();
  const now = new Date();
  const items = planLesson(await objectivesFor(db, learnerId), progress, seed, now, {
    ...constraints, allowProbe: await nextProbeWindow(db, learnerId) <= +now,
  });
  if (!items.length) throw new StudyError(409, 'Leia o ciclo atual ou aguarde as próximas revisões.');
  const id = randomUUID();
  const cycle = progress.canStartLesson ? progress.activeCycle : null;
  await db.query('INSERT INTO study.session (id, learner_id, cycle, seed) VALUES ($1, $2, $3, $4)', [id, learnerId, cycle, seed]);
  for (const item of items) await appendItem(db, id, learnerId, item.id, item.reason);
  return nextItem(db, learnerId);
}

async function submitAnswer(db, learnerId, data, scheduler) {
  if (typeof data.itemId !== 'string' || typeof data.submissionId !== 'string' ||
      !uuidPattern.test(data.itemId) || !uuidPattern.test(data.submissionId)) {
    throw new StudyError(400, 'Identificador de resposta inválido.');
  }
  const previous = await db.query(`
    SELECT item_id, result FROM study.attempt WHERE learner_id = $1 AND (item_id = $2 OR submission_id = $3)
    ORDER BY (submission_id = $3) DESC LIMIT 1
  `, [learnerId, data.itemId, data.submissionId]);
  if (previous.rowCount) {
    if (previous.rows[0].item_id !== data.itemId.toLowerCase()) throw new StudyError(409, 'Identificador já utilizado.');
    return previous.rows[0].result;
  }
  const { rows: [item] } = await db.query(`
    SELECT i.*, q.definition, o.event_ids, o.difficulty, m.card, m.last_review_at,
      clock_timestamp() AS now,
      (SELECT count(*)::int FROM (
        SELECT 1 FROM study.attempt a JOIN study.session_item old ON old.id = a.item_id
        JOIN study.question def ON (def.id, def.version) = (old.question_id, old.question_version)
        WHERE a.learner_id = $1 AND a.active_millis IS NOT NULL AND a.grade IS NOT NULL
          AND def.definition->>'format' = q.definition->>'format'
          AND NOT (def.definition ?| ARRAY['image', 'excerpt'])
        LIMIT 5
      ) valid) AS timing_history
    FROM study.session_item i JOIN study.question q ON (q.id, q.version) = (i.question_id, i.question_version)
    JOIN study.objective o ON o.id = i.objective_id
    LEFT JOIN study.memory m ON m.objective_id = o.id AND m.learner_id = $1
    WHERE i.id = $2 AND i.learner_id = $1 AND i.presented_at IS NOT NULL
      AND i.id = (
        SELECT pending.id FROM study.session active
        JOIN study.session_item pending ON pending.session_id = active.id
        LEFT JOIN study.attempt answered ON answered.item_id = pending.id
        WHERE active.learner_id = $1 AND active.finished_at IS NULL AND answered.item_id IS NULL
        ORDER BY pending.position LIMIT 1
      )
  `, [learnerId, data.itemId]);
  if (!item) throw new StudyError(409, 'Esta questão não está em andamento.');
  const exposed = item.reason === 'retry' || item.reason === 'continuation' && item.now - item.last_review_at < day;
  const score = gradeAttempt(item.definition, data.answer, {
    activeMillis: data.activeMillis,
    elapsedMillis: item.now - item.presented_at,
    validObservations: item.timing_history,
  }, exposed);
  if (!score) throw new StudyError(400, 'Formato de resposta inválido.');

  const stored = item.card && {
    ...item.card, dueAt: new Date(item.card.dueAt), lastReviewAt: new Date(item.card.lastReviewAt),
  };
  const predictedRecall = score.grade
    ? scheduler.memory(stored, item.presented_at)?.recallProbability ?? null
    : null;

  let reviewedStability = null;
  if (score.grade) {
    const { card } = scheduler.review(stored, score.grade, item.now, item.objective_id);
    reviewedStability = card.stability;
    // FSRS-7 can schedule Again in seconds. The in-lesson drill handles that
    // exposure; only offer an independent graded recovery on the next day.
    const due = score.grade === 'again' ? new Date(Math.max(+card.dueAt, +item.now + day)) : card.dueAt;
    await db.query(`
      INSERT INTO study.memory (learner_id, objective_id, due_at, last_review_at, scheduler_parameters, card, slow_retake)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (learner_id, objective_id) DO UPDATE SET due_at = excluded.due_at,
        last_review_at = excluded.last_review_at, scheduler_parameters = excluded.scheduler_parameters,
        card = excluded.card, slow_retake = excluded.slow_retake
    `, [learnerId, item.objective_id, due, card.lastReviewAt, scheduler.parameters, card, score.retake === 'spaced']);
  }

  let retryQueued = false;
  if (!score.correct && item.reason !== 'retry') {
    const { rows: [counts] } = await db.query(`
      SELECT count(*) FILTER (WHERE reason <> 'retry')::int AS initial_items,
        count(*) FILTER (WHERE reason = 'retry')::int AS retry_items,
        bool_or(objective_id = $2 AND reason = 'retry') AS already_retried
      FROM study.session_item WHERE session_id = $1
    `, [item.session_id, item.objective_id]);
    if (counts.retry_items < counts.initial_items && !counts.already_retried) {
      await appendItem(db, item.session_id, learnerId, item.objective_id, 'retry', item.question_id);
      retryQueued = true;
    }
  }
  const { rows: [remaining] } = await db.query(`
    SELECT EXISTS (
      SELECT 1 FROM study.session_item i LEFT JOIN study.attempt a ON a.item_id=i.id
      WHERE i.session_id=$1 AND i.id<>$2 AND a.item_id IS NULL
    ) AS pending
  `, [item.session_id, item.id]);
  const result = {
    correct: score.correct, answer: item.definition.answer, explanation: item.definition.explanation,
    ...(item.definition.format === 'chronology' && item.definition.equivalentGroups
      ? { chronologyGroups: item.definition.equivalentGroups } : {}),
    eventIds: item.event_ids, retryQueued, spaced: score.grade === 'hard', finished: !remaining.pending,
  };
  if (result.finished) {
    // Store the award with the final attempt so replays return the same amount.
    const { rows: scored } = await db.query(`
      SELECT o.difficulty, q.definition->>'format' AS format, a.correct,
        a.active_millis AS "activeMillis", (q.definition ?| ARRAY['image', 'excerpt']) AS "usesSource",
        (m.card->>'stability')::double precision AS stability
      FROM study.session_item i JOIN study.attempt a ON a.item_id=i.id AND a.learner_id=i.learner_id
      JOIN study.question q ON (q.id, q.version) = (i.question_id, i.question_version)
      JOIN study.objective o ON o.id=i.objective_id
      LEFT JOIN study.memory m ON (m.learner_id, m.objective_id)=(i.learner_id, i.objective_id)
      WHERE i.session_id=$1 AND i.learner_id=$2 AND a.grade IS NOT NULL
    `, [item.session_id, learnerId]);
    if (score.grade) {
      scored.push({
        difficulty: item.difficulty, format: item.definition.format, correct: score.correct,
        activeMillis: score.activeMillis, usesSource: Boolean(item.definition.image || item.definition.excerpt),
        stability: reviewedStability,
      });
    }
    result.experience = lessonExperience(scored);
  }
  await db.query(`
    INSERT INTO study.attempt
      (learner_id, submission_id, item_id, submitted_at, answer, correct, active_millis, grade,
        policy_version, scheduler_parameters, result, predicted_recall)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
  `, [learnerId, data.submissionId, item.id, item.now, JSON.stringify(data.answer), score.correct, score.activeMillis,
    score.grade, score.policyVersion, score.grade ? scheduler.parameters : null, result, predictedRecall]);
  if (result.finished) {
    await db.query('UPDATE study.session SET finished_at = clock_timestamp() WHERE id = $1', [item.session_id]);
    await db.query(`
      UPDATE study.reading r SET mastered_at=clock_timestamp()
      FROM study.chapter c JOIN study.session s ON c.position / 5 = s.cycle
      WHERE s.id = $2 AND r.chapter_id=c.id AND r.learner_id=$1 AND r.mastered_at IS NULL
        AND EXISTS (SELECT 1 FROM study.objective o WHERE o.chapter_id=c.id)
        AND NOT EXISTS (
          SELECT 1 FROM study.objective o WHERE o.chapter_id=c.id AND NOT EXISTS (
            SELECT 1 FROM study.session_item i JOIN study.attempt a ON a.item_id=i.id
            JOIN study.session prior ON prior.id=i.session_id
            WHERE i.learner_id=$1 AND prior.cycle=s.cycle AND i.objective_id=o.id AND a.correct
          )
        )
    `, [learnerId, item.session_id]);
  }
  return result;
}

async function overview(db, learnerId, scheduler, user, cardAccess) {
  const { rows: [counts] } = await db.query(`
    SELECT count(*) FILTER (WHERE reason = 'new')::int AS first_total,
      count(*) FILTER (WHERE reason = 'new' AND a.correct)::int AS first_correct,
      count(*) FILTER (WHERE reason = 'probe')::int AS probe_total,
      count(*) FILTER (WHERE reason = 'probe' AND a.correct)::int AS probe_correct,
      count(*) FILTER (WHERE delayed)::int AS delayed_total,
      count(*) FILTER (WHERE delayed AND a.correct)::int AS delayed_correct
    FROM study.attempt a JOIN study.session_item i ON a.item_id = i.id
    LEFT JOIN LATERAL (
      SELECT i.presented_at - max(past.submitted_at) >= make_interval(hours => $2) AS delayed
      FROM study.session_item old JOIN study.attempt past ON past.item_id = old.id
      WHERE old.learner_id = i.learner_id AND old.objective_id = i.objective_id
        AND past.submitted_at < i.presented_at
    ) history ON i.reason IN ('probe', 'due', 'slow') AND a.grade IS NOT NULL
    WHERE a.learner_id = $1
  `, [learnerId, minimumProbeDelayHours]);
  const { rows: memories } = await db.query('SELECT card FROM study.memory WHERE learner_id = $1 ORDER BY due_at', [learnerId]);
  const { rows: [session] } = await db.query(`
    SELECT EXISTS (SELECT 1 FROM study.session WHERE learner_id=$1 AND finished_at IS NULL) AS open
  `, [learnerId]);
  const now = new Date();
  const progress = await progressFor(db, learnerId);
  const objectives = await objectivesFor(db, learnerId);
  const probe = probeSchedule(objectives, progress, now, await nextProbeWindow(db, learnerId));
  const reviews = reviewableObjectives(objectives, progress);
  const scheduledReview = reviews.reduce((next, item) => {
    const due = item.due_at;
    return due > now && (!next || due < next) ? due : next;
  }, null);
  const nextReview = probe.next && (!scheduledReview || probe.next < scheduledReview) ? probe.next : scheduledReview;
  const visits = user ? (await db.query(`
    SELECT event_id FROM study.visit WHERE learner_id=$1 ORDER BY last_viewed_at DESC, event_id
  `, [learnerId])).rows : [];
  const preferences = user ? (await db.query('SELECT sound_enabled FROM study.learner WHERE id=$1', [learnerId])).rows[0] : null;
  return {
    ...progress,
    ...(cardAccess ? { cardAccess } : {}),
    chapters: cardAccess?.enabled ? progress.chapters.map(chapter => ({ ...chapter, accessible: true })) : progress.chapters,
    soundEnabled: preferences?.sound_enabled ?? false,
    lastVisitedEventId: visits[0]?.event_id ?? null,
    visitedEventIds: visits.map(entry => entry.event_id),
    hasOpenLesson: session.open,
    probeAvailable: probe.available,
    metrics: {
      firstAttempt: { correct: counts.first_correct, total: counts.first_total },
      delayedProbe: { correct: counts.probe_correct, total: counts.probe_total },
      delayedReview: { correct: counts.delayed_correct, total: counts.delayed_total },
      reviewsDue: reviews.filter(item => item.due_at <= now).length,
      nextReview,
      cards: memories.map(({ card }) => ({ objectiveId: card.cardId, ...scheduler.memory({
        ...card, lastReviewAt: new Date(card.lastReviewAt),
      }, now) })),
    },
  };
}

async function exportProgress(db, learnerId, user) {
  const exportData = {};
  const tables = ['reading', 'session', 'session_item', 'attempt', 'memory'];
  if (user) {
    tables.push('visit', 'report');
    exportData.account = { name: user.name, email: user.email };
    const { rows: [prefs] } = await db.query('SELECT sound_enabled FROM study.learner WHERE id=$1', [learnerId]);
    exportData.preferences = { soundEnabled: prefs.sound_enabled };
  }
  for (const table of tables) {
    const { rows } = await db.query(`SELECT to_jsonb(t) - 'learner_id' AS entry FROM study.${table} t WHERE learner_id=$1`, [learnerId]);
    exportData[table] = rows.map(row => row.entry);
  }
  return exportData;
}

const studyRoutes = new Set([
  'POST /api/study/bootstrap', 'GET /api/study/progress', 'POST /api/study/read',
  'GET /api/study/lesson', 'POST /api/study/lesson', 'POST /api/study/answer',
  'GET /api/study/export', 'POST /api/study/delete', 'POST /api/study/visit',
  'POST /api/study/report',
]);

const accountRoutes = new Set([
  'GET /api/study/account', 'POST /api/study/sign-up', 'POST /api/study/sign-in',
  'POST /api/study/sign-out', 'POST /api/study/password', 'POST /api/study/delete-account',
  'POST /api/study/preferences', 'POST /api/study/unlock-cards',
]);

function checkAuth(result) {
  if (!result.error) return result.data;
  const failure = authError(result.error);
  throw new StudyError(failure.status, failure.message);
}

async function learnerForSubject(db, subject, guestToken) {
  await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['study-account:' + subject]);
  const existing = await db.query('SELECT id FROM study.learner WHERE auth_subject=$1 FOR UPDATE', [subject]);
  if (existing.rowCount) return existing.rows[0].id;
  if (/^[A-Za-z0-9_-]{43}$/.test(guestToken ?? '')) {
    const claimed = await db.query(`
      UPDATE study.learner SET auth_subject=$1, session_token_hash=NULL
      WHERE session_token_hash=$2 AND auth_subject IS NULL RETURNING id
    `, [subject, tokenHash(guestToken)]);
    if (claimed.rowCount) return claimed.rows[0].id;
  }
  const id = randomUUID();
  await db.query('INSERT INTO study.learner (id, auth_subject) VALUES ($1,$2)', [id, subject]);
  return id;
}

export async function createStudyApi({ connectionString, readChapter, desiredRetention, identity, chapterForEvent, maxQuestions, estimatedDuration, unlockEmail }) {
  const authorizedEmail = normalizeEmail(unlockEmail);
  const constraints = lessonConstraints(maxQuestions, estimatedDuration);
  const scheduler = await createStudyScheduler(desiredRetention);
  const pool = new pg.Pool({ connectionString, max: 5, connectionTimeoutMillis: 5_000, statement_timeout: 7_000 });
  const identify = identity && createStudyIdentity({ ...identity, database: pool });
  pool.on('error', error => console.error('Study pool:', error.code ?? error.name));
  return async function studyApi(request, response, path) {
    const send = (status, data) => {
      response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' });
      response.end(JSON.stringify(data));
    };
    let db;
    try {
      const route = request.method + ' ' + path;
      const chapterRequest = request.method === 'GET' && path.startsWith('/api/study/chapter/');
      if (!chapterRequest && !studyRoutes.has(route) && !(identity && accountRoutes.has(route))) throw new StudyError(404, 'Ação indisponível.');
      const fetchSite = request.headers['sec-fetch-site'];
      if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
        throw new StudyError(403, 'Origem indisponível.');
      }
      const data = request.method === 'POST' ? await body(request) : {};
      const secure = Boolean(request.socket.encrypted || request.headers['x-forwarded-proto'] === 'https');
      if (!secure && !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(request.headers.host ?? '')) {
        throw new StudyError(403, 'Use HTTPS para abrir o estudo.');
      }
      const origin = (secure ? 'https://' : 'http://') + request.headers.host;
      if (request.headers.origin && request.headers.origin !== origin) throw new StudyError(403, 'Origem indisponível.');
      const token = request.headers.cookie?.split(/;\s*/).find(cookie => cookie.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
      let user;
      let sessionToken;
      let auth;
      if (identity) {
        const context = identify(request, response);
        auth = context.auth;
        const signup = route === 'POST /api/study/sign-up';
        const signin = route === 'POST /api/study/sign-in';
        if (signup || signin) {
          const fields = accountFields(data, signup);
          if (!fields) throw new StudyError(400, 'Informe nome, e-mail válido e senha de pelo menos 8 caracteres.');
          if (signup && fields.email === authorizedEmail) throw new StudyError(403, 'Entre na conta existente.');
          const result = checkAuth(await (signup ? auth.signUp.email(fields) : auth.signIn.email(fields)));
          user = result?.user;
          if (!user || !result.token) throw new StudyError(403, 'Confirme o e-mail para entrar.');
        } else if (context.hasSession) {
          const result = await auth.getSession();
          if (result.error?.status >= 500) checkAuth(result);
          user = result.data?.user;
          sessionToken = result.data?.session?.token;
        }
        if (route === 'GET /api/study/account') {
          return send(200, { user: user ? { id: user.id, name: user.name, email: user.email } : null });
        }
        const accountScope = request.headers['x-study-account'];
        if (!signup && !signin && accountScope !== undefined && accountScope !== (user?.id ?? 'anonymous')) {
          return send(409, { code: 'study_account_changed', error: 'A conta ativa mudou. Atualize a página.' });
        }
        if (route === 'POST /api/study/sign-out') {
          checkAuth(await auth.signOut());
          return send(200, { signedOut: true });
        }
        if (!user) throw new StudyError(401, 'Entre na sua conta para salvar seu estudo.');
        // Better Auth deletes its user and the Postgres trigger cascades the learner
        // in the same transaction, without taking a separate learner lock first.
        if (route === 'POST /api/study/delete-account') {
          if (!validPassword(data.password)) throw new StudyError(400, 'Confirme a senha da conta.');
          if (!checkAuth(await auth.deleteUser({ password: data.password }))?.success) {
            throw new StudyError(503, 'A exclusão da conta não foi confirmada.');
          }
          return send(200, { deleted: true });
        }
        if (route === 'POST /api/study/password') {
          if (!validPassword(data.currentPassword) || !validPassword(data.newPassword)) {
            throw new StudyError(400, 'Informe as senhas com pelo menos 8 caracteres.');
          }
          checkAuth(await auth.changePassword({
            currentPassword: data.currentPassword, newPassword: data.newPassword, revokeOtherSessions: true,
          }));
          return send(200, { changed: true });
        }
      }
      // Bind the switch to the authenticated session and recheck the allowlist for every request.
      const canUnlockCards = Boolean(user && authorizedEmail && normalizeEmail(user.email) === authorizedEmail);
      const marker = canUnlockCards && sessionToken ? tokenHash(sessionToken).toString('base64url') : null;
      const cardAccess = canUnlockCards ? {
        enabled: Boolean(marker && request.headers.cookie?.split(/;\s*/).includes(unlockCookieName + '=' + marker)),
      } : undefined;
      const unlockCards = cardAccess?.enabled ?? false;
      const changingCardAccess = route === 'POST /api/study/unlock-cards';
      if (changingCardAccess) {
        if (!marker) throw new StudyError(403, 'Opção indisponível para esta conta.');
        if (typeof data.enabled !== 'boolean') throw new StudyError(400, 'Preferência inválida.');
        cardAccess.enabled = data.enabled;
      }
      db = await pool.connect();
      await db.query('BEGIN');
      let id = user ? await learnerForSubject(db, user.id, token) : undefined;
      if (!identity && /^[A-Za-z0-9_-]{43}$/.test(token ?? '')) {
        const { rows } = await db.query('SELECT id FROM study.learner WHERE session_token_hash=$1 FOR UPDATE', [tokenHash(token)]);
        id = rows[0]?.id;
      }
      let newToken = identity && token ? '' : undefined;
      if (!id) {
        if (route !== 'POST /api/study/bootstrap') throw new StudyError(401, 'Abra o estudo para continuar.');
        id = randomUUID();
        newToken = randomBytes(32).toString('base64url');
        await db.query('INSERT INTO study.learner (id, session_token_hash) VALUES ($1,$2)', [id, tokenHash(newToken)]);
      }
      let result;
      switch (route) {
        case 'POST /api/study/sign-up':
        case 'POST /api/study/sign-in':
          result = { user: { id: user.id, name: user.name, email: user.email }, progress: await overview(db, id, scheduler, user, cardAccess) };
          break;
        case 'POST /api/study/preferences':
          if (typeof data.soundEnabled !== 'boolean') throw new StudyError(400, 'Preferência inválida.');
          await db.query('UPDATE study.learner SET sound_enabled=$2 WHERE id=$1', [id, data.soundEnabled]);
          result = { soundEnabled: data.soundEnabled };
          break;
        case 'POST /api/study/bootstrap':
        case 'GET /api/study/progress':
        case 'POST /api/study/unlock-cards':
          result = await overview(db, id, scheduler, user, cardAccess);
          break;
        case 'POST /api/study/read': {
          readableChapter(await progressFor(db, id), data.chapterId, unlockCards);
          await db.query('INSERT INTO study.reading (learner_id, chapter_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [id, data.chapterId]);
          result = await overview(db, id, scheduler, user, cardAccess);
          break;
        }
        case 'POST /api/study/visit': {
          if (!user) throw new StudyError(404, 'Visitas indisponíveis.');
          const chapterId = chapterForEvent(data.eventId);
          readableChapter(await progressFor(db, id), chapterId, unlockCards);
          await db.query(`
            INSERT INTO study.visit (learner_id, event_id) VALUES ($1,$2)
            ON CONFLICT (learner_id,event_id) DO UPDATE SET last_viewed_at=clock_timestamp()
          `, [id, data.eventId]);
          result = { saved: true };
          break;
        }
        case 'GET /api/study/lesson':
          result = await nextItem(db, id);
          break;
        case 'POST /api/study/lesson':
          result = await startLesson(db, id, await progressFor(db, id), constraints);
          break;
        case 'POST /api/study/answer':
          result = await submitAnswer(db, id, data, scheduler);
          if (data.prefetch === true) {
            result = { ...result, next: result.finished ? null : await nextItem(db, id, false) };
          }
          break;
        case 'POST /api/study/report': {
          if (!user) throw new StudyError(401, 'Entre na sua conta para enviar um relato.');
          const { reportId, itemId, eventId, chapterId, category } = data;
          const description = typeof data.description === 'string' ? data.description.trim() : '';
          if (typeof reportId !== 'string' || !uuidPattern.test(reportId) ||
              !['platform', 'concept', 'visibility'].includes(category) ||
              [itemId, eventId, chapterId].filter(target => target !== undefined).length !== 1) {
            throw new StudyError(400, 'Escolha uma categoria para relatar o problema.');
          }
          if ((description.match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu)?.length ?? 0) < 5) {
            throw new StudyError(400, 'Escreva mais um pouco...');
          }
          if (description.length > 1000 || description.includes('\0')) throw new StudyError(400, 'Use até 1.000 caracteres.');
          if (chapterId !== undefined) {
            if (typeof chapterId !== 'string' || chapterId.length > 220 || chapterId.includes('\0')) {
              throw new StudyError(404, 'Capítulo indisponível.');
            }
            const { rowCount } = await db.query('SELECT 1 FROM study.chapter WHERE id=$1', [chapterId]);
            if (!rowCount) throw new StudyError(404, 'Capítulo indisponível.');
          } else if (eventId !== undefined) {
            if (typeof eventId !== 'string') throw new StudyError(404, 'Leitura indisponível.');
            readableChapter(await progressFor(db, id), chapterForEvent(eventId), unlockCards);
          } else {
            if (typeof itemId !== 'string' || !uuidPattern.test(itemId)) throw new StudyError(404, 'Questão indisponível.');
            const { rowCount } = await db.query(`
              SELECT 1 FROM study.session_item WHERE id=$1 AND learner_id=$2 AND presented_at IS NOT NULL
            `, [itemId, id]);
            if (!rowCount) throw new StudyError(404, 'Questão indisponível.');
          }
          await db.query(`
            INSERT INTO study.report (learner_id, id, event_id, item_id, category, description, chapter_id)
            VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (learner_id,id) DO NOTHING
          `, [id, reportId, eventId ?? null, itemId ?? null, category, description, chapterId ?? null]);
          result = { saved: true };
          break;
        }
        case 'GET /api/study/export':
          result = await exportProgress(db, id, user);
          break;
        case 'POST /api/study/delete':
          await db.query('DELETE FROM study.learner WHERE id=$1', [id]);
          newToken = '';
          result = { deleted: true };
          break;
        default: {
          const { id: chapterId } = readableChapter(await progressFor(db, id), path.slice('/api/study/chapter/'.length), unlockCards);
          result = readChapter(chapterId);
          if (!result) throw new StudyError(404, 'Leitura indisponível.');
        }
      }
      await db.query('COMMIT');
      if (newToken !== undefined) response.appendHeader('Set-Cookie', sessionCookie(newToken, secure));
      if (changingCardAccess) {
        const value = cardAccess.enabled ? marker : '';
        response.appendHeader('Set-Cookie', `${unlockCookieName}=${value}; Path=/api/study/; HttpOnly; SameSite=Strict${value ? '' : '; Max-Age=0'}${secure ? '; Secure' : ''}`);
      }
      send(200, result);
    } catch (error) {
      if (db) await db.query('ROLLBACK').catch(() => {});
      if (error instanceof StudyError) return send(error.status, { error: error.message });
      console.error('Study API:', error.code ?? error.name);
      send(503, { error: 'Estudo temporariamente indisponível.' });
    } finally {
      db?.release();
    }
  };
}
