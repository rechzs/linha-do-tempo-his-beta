BEGIN;

CREATE SCHEMA IF NOT EXISTS study;
REVOKE ALL ON SCHEMA study FROM PUBLIC;

CREATE TABLE IF NOT EXISTS study.learner (
  id uuid PRIMARY KEY,
  session_token_hash bytea NOT NULL UNIQUE CHECK (octet_length(session_token_hash) = 32),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS study.chapter (
  id text PRIMARY KEY,
  position integer NOT NULL UNIQUE CHECK (position >= 0)
);

CREATE TABLE IF NOT EXISTS study.objective (
  id text PRIMARY KEY,
  chapter_id text NOT NULL REFERENCES study.chapter(id),
  event_ids text[] NOT NULL CHECK (cardinality(event_ids) > 0),
  difficulty text NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard'))
);

CREATE TABLE IF NOT EXISTS study.question (
  id text,
  version integer CHECK (version > 0),
  objective_id text NOT NULL REFERENCES study.objective(id),
  definition jsonb NOT NULL CHECK (jsonb_typeof(definition) = 'object'),
  PRIMARY KEY (id, version),
  UNIQUE (objective_id, id, version)
);

CREATE TABLE IF NOT EXISTS study.reading (
  learner_id uuid REFERENCES study.learner(id) ON DELETE CASCADE,
  chapter_id text REFERENCES study.chapter(id),
  read_at timestamptz NOT NULL DEFAULT now(),
  mastered_at timestamptz CHECK (mastered_at >= read_at),
  PRIMARY KEY (learner_id, chapter_id)
);

CREATE TABLE IF NOT EXISTS study.session (
  id uuid PRIMARY KEY,
  learner_id uuid NOT NULL REFERENCES study.learner(id) ON DELETE CASCADE,
  cycle integer CHECK (cycle >= 0),
  seed uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz CHECK (finished_at >= created_at),
  UNIQUE (id, learner_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS study_one_open_session
  ON study.session (learner_id) WHERE finished_at IS NULL;

CREATE TABLE IF NOT EXISTS study.session_item (
  id uuid PRIMARY KEY,
  session_id uuid NOT NULL,
  learner_id uuid NOT NULL,
  position integer NOT NULL CHECK (position >= 0),
  objective_id text NOT NULL,
  question_id text NOT NULL,
  question_version integer NOT NULL,
  reason text NOT NULL CHECK (reason IN ('new', 'continuation', 'retry', 'slow', 'due', 'probe')),
  presented_at timestamptz,
  FOREIGN KEY (session_id, learner_id) REFERENCES study.session(id, learner_id) ON DELETE CASCADE,
  FOREIGN KEY (objective_id, question_id, question_version) REFERENCES study.question(objective_id, id, version),
  UNIQUE (session_id, position),
  UNIQUE (id, learner_id)
);

CREATE TABLE IF NOT EXISTS study.attempt (
  learner_id uuid,
  submission_id uuid,
  item_id uuid NOT NULL UNIQUE,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  answer jsonb NOT NULL,
  correct boolean NOT NULL,
  active_millis integer CHECK (active_millis BETWEEN 1 AND 900000),
  grade text CHECK (grade IN ('again', 'hard', 'good')),
  policy_version integer NOT NULL CHECK (policy_version > 0),
  scheduler_parameters jsonb,
  result jsonb NOT NULL CHECK (jsonb_typeof(result) = 'object'),
  PRIMARY KEY (learner_id, submission_id),
  FOREIGN KEY (item_id, learner_id) REFERENCES study.session_item(id, learner_id) ON DELETE CASCADE,
  CHECK ((grade IS NULL) = (scheduler_parameters IS NULL))
);

CREATE TABLE IF NOT EXISTS study.memory (
  learner_id uuid REFERENCES study.learner(id) ON DELETE CASCADE,
  objective_id text REFERENCES study.objective(id),
  due_at timestamptz NOT NULL,
  last_review_at timestamptz NOT NULL CHECK (last_review_at <= due_at),
  scheduler_parameters jsonb NOT NULL CHECK (jsonb_typeof(scheduler_parameters) = 'object'),
  card jsonb NOT NULL CHECK (jsonb_typeof(card) = 'object'),
  slow_retake boolean NOT NULL DEFAULT false,
  PRIMARY KEY (learner_id, objective_id)
);

CREATE INDEX IF NOT EXISTS study_due_by_learner ON study.memory (learner_id, due_at);
CREATE INDEX IF NOT EXISTS study_sessions_by_learner ON study.session (learner_id, created_at);
CREATE INDEX IF NOT EXISTS study_items_by_objective ON study.session_item (learner_id, objective_id);
CREATE INDEX IF NOT EXISTS study_attempts_by_time ON study.attempt (learner_id, submitted_at);

COMMIT;
