import pg from 'pg';

const connectionString = process.env.STUDY_REPORT_DATABASE_URL;
if (!connectionString) throw new Error('Informe STUDY_REPORT_DATABASE_URL.');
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

  const { rows: results } = await db.query(`
    SELECT i.reason, o.difficulty, q.definition->>'format' AS format,
      count(*)::int AS attempts, count(*) FILTER (WHERE a.correct)::int AS correct,
      count(a.active_millis)::int AS timed_attempts,
      round(percentile_cont(0.5) WITHIN GROUP (ORDER BY a.active_millis)::numeric)::int AS median_active_millis
    FROM study.attempt a
    JOIN study.session_item i ON i.id = a.item_id
    JOIN study.objective o ON o.id = i.objective_id
    JOIN study.question q ON (q.id, q.version) = (i.question_id, i.question_version)
    WHERE a.submitted_at >= now() - interval '14 days' AND i.reason IN ('new', 'probe')
    GROUP BY i.reason, o.difficulty, q.definition->>'format'
    ORDER BY i.reason, o.difficulty, format
  `);

  const { rows: workload } = await db.query(`
    SELECT (a.submitted_at AT TIME ZONE 'UTC')::date::text AS utc_day,
      count(DISTINCT a.learner_id)::int AS active_students,
      count(*)::int AS answers,
      count(*) FILTER (WHERE i.reason IN ('due', 'slow', 'probe'))::int AS reviews,
      count(*) FILTER (WHERE i.reason = 'retry')::int AS retries
    FROM study.attempt a JOIN study.session_item i ON i.id = a.item_id
    WHERE a.submitted_at >= now() - interval '14 days'
    GROUP BY utc_day ORDER BY utc_day
  `);

  await db.query('COMMIT');
  console.log(JSON.stringify({ windowDays: 14, sessions, results, workload }, null, 2));
} finally {
  await db.end();
}
