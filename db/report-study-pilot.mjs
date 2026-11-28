import pg from 'pg';
import { studyBank } from '../dist/study-bank.js';
import { cycleTwoBank } from '../dist/study-bank-cycle-two.js';
import { cycleThreeBank } from '../dist/study-bank-cycle-three.js';
import { cycleFourBank } from '../dist/study-bank-cycle-four.js';
import { minimumProbeDelayHours } from '../study-queue.mjs';

const connectionString = process.env.STUDY_REPORT_DATABASE_URL;
if (!connectionString) throw new Error('Informe STUDY_REPORT_DATABASE_URL.');
const skills = Object.fromEntries(Object.values({ ...studyBank, ...cycleTwoBank, ...cycleThreeBank, ...cycleFourBank }).flat().map(({ id, skill }) => [id, skill]));
const db = new pg.Client({ connectionString, connectionTimeoutMillis: 10_000, statement_timeout: 15_000 });
try {
  await db.connect();
  await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');

  const { rows: [sessions] } = await db.query(`
    WITH recent AS (
      SELECT s.id, s.learner_id, s.finished_at,
        GREATEST(s.created_at, max(i.presented_at), max(a.submitted_at)) AS last_activity
      FROM study.session s
      LEFT JOIN study.session_item i ON i.session_id = s.id
      LEFT JOIN study.attempt a ON a.item_id = i.id
      WHERE s.created_at >= now() - interval '14 days'
      GROUP BY s.id, s.learner_id, s.finished_at, s.created_at
    )
    SELECT count(DISTINCT learner_id)::int AS participants,
      count(*)::int AS started,
      count(*) FILTER (WHERE finished_at IS NOT NULL)::int AS finished,
      count(*) FILTER (WHERE finished_at IS NULL AND last_activity <= now() - interval '48 hours')::int AS idle_48_hours
    FROM recent
  `);

  const { rows: [followUp] } = await db.query(`
    WITH first_exposure AS (
      SELECT a.learner_id, i.objective_id, min(a.submitted_at) AS first_answer
      FROM study.attempt a
      JOIN study.session_item i ON (i.id, i.learner_id) = (a.item_id, a.learner_id)
      WHERE i.reason = 'new'
        AND a.grade IS NOT NULL
        AND a.submitted_at >= now() - interval '14 days'
      GROUP BY a.learner_id, i.objective_id
    ), review_windows AS (
      SELECT first_exposure.learner_id,
        first_answer + make_interval(hours => $1) AS first_answer_at_minimum_age,
        last_answer + make_interval(hours => $1) AS latest_answer_at_minimum_age
      FROM first_exposure
      CROSS JOIN LATERAL (
        SELECT max(a.submitted_at) AS last_answer
        FROM study.session_item i JOIN study.attempt a ON (a.item_id, a.learner_id) = (i.id, i.learner_id)
        WHERE i.learner_id = first_exposure.learner_id AND i.objective_id = first_exposure.objective_id
      ) history
    )
    SELECT count(DISTINCT learner_id)::int AS learners_with_new_cards,
      count(*)::int AS new_cards,
      count(DISTINCT learner_id) FILTER (WHERE first_answer_at_minimum_age <= now())::int
        AS learners_past_minimum_age,
      count(*) FILTER (WHERE first_answer_at_minimum_age <= now())::int AS cards_past_minimum_age,
      min(first_answer_at_minimum_age) FILTER (WHERE first_answer_at_minimum_age > now()) AS next_minimum_age_at,
      count(DISTINCT learner_id) FILTER (WHERE latest_answer_at_minimum_age <= now())::int AS learners_past_latest_answer_gap,
      count(*) FILTER (WHERE latest_answer_at_minimum_age <= now())::int AS cards_past_latest_answer_gap,
      min(latest_answer_at_minimum_age) FILTER (WHERE latest_answer_at_minimum_age > now()) AS next_latest_answer_gap_at
    FROM review_windows
  `, [minimumProbeDelayHours]);

  const { rows: results } = await db.query(`
    WITH observations AS (
      SELECT i.reason, COALESCE($1::jsonb ->> i.objective_id, 'unclassified') AS skill,
        o.difficulty, q.definition->>'format' AS format, q.definition ? 'image' AS has_image,
        q.definition ? 'excerpt' AS has_excerpt,
        i.learner_id, a.correct, a.active_millis, a.predicted_recall,
        a.grade IS NOT NULL AND i.presented_at - history.last_answer >= make_interval(hours => $2) AS delayed
      FROM study.attempt a
      JOIN study.session_item i ON i.id = a.item_id
      JOIN study.objective o ON o.id = i.objective_id
      JOIN study.question q ON (q.id, q.version) = (i.question_id, i.question_version)
      LEFT JOIN LATERAL (
        SELECT max(past.submitted_at) AS last_answer
        FROM study.session_item old JOIN study.attempt past ON old.id = past.item_id
        WHERE old.learner_id = i.learner_id AND old.objective_id = i.objective_id
          AND past.submitted_at < i.presented_at
      ) history ON i.reason IN ('probe', 'due', 'slow')
      WHERE a.submitted_at >= now() - interval '14 days'
        AND i.reason IN ('new', 'probe', 'due', 'slow')
    )
    SELECT reason, skill, difficulty, format, has_image, has_excerpt,
      count(DISTINCT learner_id)::int AS participants,
      count(*)::int AS attempts, count(*) FILTER (WHERE correct)::int AS correct,
      count(*) FILTER (WHERE delayed)::int AS delayed_attempts,
      count(*) FILTER (WHERE delayed AND correct)::int AS delayed_correct,
      count(predicted_recall) FILTER (WHERE delayed)::int AS predictions,
      count(*) FILTER (WHERE delayed AND predicted_recall IS NOT NULL AND correct)::int AS correct_with_prediction,
      avg(predicted_recall) FILTER (WHERE delayed) AS mean_predicted_recall,
      avg(power(predicted_recall - correct::int, 2)) FILTER (WHERE delayed) AS brier_score,
      count(active_millis)::int AS timed_attempts,
      round(percentile_cont(0.5) WITHIN GROUP (ORDER BY active_millis)::numeric)::int AS median_active_millis
    FROM observations
    GROUP BY reason, skill, difficulty, format, has_image, has_excerpt
    ORDER BY reason, skill, difficulty, format, has_image, has_excerpt
  `, [skills, minimumProbeDelayHours]);

  const { rows: workload } = await db.query(`
    SELECT (a.submitted_at AT TIME ZONE 'UTC')::date::text AS utc_day,
      count(DISTINCT a.learner_id)::int AS active_students,
      count(*)::int AS answers,
      count(*) FILTER (WHERE i.reason IN ('due', 'slow', 'probe'))::int AS reviews,
      count(*) FILTER (WHERE i.reason = 'retry')::int AS retries,
      count(a.active_millis)::int AS timed_answers,
      COALESCE(sum(a.active_millis), 0)::float8 AS recorded_active_millis
    FROM study.attempt a JOIN study.session_item i ON i.id = a.item_id
    WHERE a.submitted_at >= now() - interval '14 days'
    GROUP BY utc_day ORDER BY utc_day
  `);

  await db.query('COMMIT');
  console.log(JSON.stringify({ windowDays: 14, delayedMinimumHours: minimumProbeDelayHours, sessions, followUp, results, workload }, null, 2));
} finally {
  await db.end();
}
