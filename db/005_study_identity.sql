BEGIN;

ALTER TABLE study.learner ADD COLUMN IF NOT EXISTS auth_subject text;
ALTER TABLE study.learner ADD COLUMN IF NOT EXISTS sound_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE study.learner ALTER COLUMN session_token_hash DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS study_learner_subject ON study.learner(auth_subject);
GRANT UPDATE (auth_subject, sound_enabled) ON study.learner TO history_timeline_study;

CREATE TABLE IF NOT EXISTS study.visit (
  learner_id uuid REFERENCES study.learner(id) ON DELETE CASCADE,
  event_id text CHECK (length(event_id) BETWEEN 1 AND 220),
  last_viewed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (learner_id, event_id)
);
CREATE INDEX IF NOT EXISTS study_visit_latest ON study.visit (learner_id, last_viewed_at DESC);
GRANT SELECT, INSERT ON study.visit TO history_timeline_study;
GRANT UPDATE (last_viewed_at) ON study.visit TO history_timeline_study;

COMMIT;
