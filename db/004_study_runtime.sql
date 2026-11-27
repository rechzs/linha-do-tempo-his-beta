BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'history_timeline_study') THEN
    CREATE ROLE history_timeline_study NOLOGIN;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA study TO history_timeline_study;
GRANT SELECT ON study.chapter, study.objective, study.question TO history_timeline_study;
GRANT SELECT, INSERT, DELETE ON study.learner TO history_timeline_study;
GRANT UPDATE (session_token_hash) ON study.learner TO history_timeline_study;
GRANT SELECT, INSERT ON study.reading, study.session, study.session_item, study.attempt TO history_timeline_study;
GRANT UPDATE (mastered_at) ON study.reading TO history_timeline_study;
GRANT UPDATE (finished_at) ON study.session TO history_timeline_study;
GRANT UPDATE (presented_at) ON study.session_item TO history_timeline_study;
GRANT SELECT, INSERT, UPDATE ON study.memory TO history_timeline_study;

COMMIT;
