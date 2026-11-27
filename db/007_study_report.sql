BEGIN;

CREATE TABLE IF NOT EXISTS study.report (
  learner_id uuid REFERENCES study.learner(id) ON DELETE CASCADE,
  id uuid,
  event_id text,
  item_id uuid,
  category text NOT NULL CHECK (category IN ('platform', 'concept', 'visibility')),
  description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (learner_id, id),
  FOREIGN KEY (item_id, learner_id) REFERENCES study.session_item(id, learner_id) ON DELETE CASCADE,
  CHECK ((event_id IS NULL) <> (item_id IS NULL))
);

GRANT SELECT, INSERT ON study.report TO history_timeline_study;

COMMIT;
