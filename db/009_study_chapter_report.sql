BEGIN;

ALTER TABLE study.report
  ADD COLUMN IF NOT EXISTS chapter_id text REFERENCES study.chapter(id),
  DROP CONSTRAINT IF EXISTS report_check,
  DROP CONSTRAINT IF EXISTS report_single_target,
  ADD CONSTRAINT report_single_target CHECK (num_nonnulls(event_id, item_id, chapter_id) = 1);

COMMIT;
