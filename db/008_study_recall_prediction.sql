BEGIN;

ALTER TABLE study.attempt ADD COLUMN IF NOT EXISTS predicted_recall double precision
  CHECK (predicted_recall BETWEEN 0 AND 1);

COMMIT;
