BEGIN;

CREATE SCHEMA IF NOT EXISTS timeline;

CREATE TABLE IF NOT EXISTS timeline.topic (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  parent_id text REFERENCES timeline.topic(id),
  title text NOT NULL CHECK (length(title) > 0),
  position integer NOT NULL CHECK (position >= 0),
  CHECK (parent_id IS DISTINCT FROM id)
);

CREATE INDEX IF NOT EXISTS topic_order ON timeline.topic (parent_id, position);

CREATE TABLE IF NOT EXISTS timeline.event (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text NOT NULL CHECK (length(title) > 0),
  kind text NOT NULL CHECK (kind IN (
    'event', 'period', 'birth', 'death', 'war', 'treaty', 'law',
    'revolution', 'revolt', 'concept', 'institution', 'culture'
  )),
  date_label text,
  start_year integer,
  end_year integer,
  position integer NOT NULL CHECK (position >= 0),
  CHECK (start_year IS DISTINCT FROM 0 AND end_year IS DISTINCT FROM 0),
  CHECK (end_year IS NULL OR (start_year IS NOT NULL AND end_year >= start_year))
);

CREATE INDEX IF NOT EXISTS event_chronology ON timeline.event (start_year, position);

CREATE TABLE IF NOT EXISTS timeline.event_topic (
  event_id text REFERENCES timeline.event(id) ON DELETE CASCADE,
  topic_id text REFERENCES timeline.topic(id) ON DELETE CASCADE,
  PRIMARY KEY (event_id, topic_id)
);

CREATE INDEX IF NOT EXISTS event_topic_lookup ON timeline.event_topic (topic_id, event_id);

CREATE TABLE IF NOT EXISTS timeline.event_context (
  event_id text REFERENCES timeline.event(id) ON DELETE CASCADE,
  position integer CHECK (position >= 0),
  kind text NOT NULL CHECK (kind IN ('context', 'definition', 'cause', 'effect', 'exercise', 'source')),
  body text NOT NULL CHECK (length(body) > 0),
  source_lines int4range,
  PRIMARY KEY (event_id, position)
);

CREATE TABLE IF NOT EXISTS timeline.event_media (
  event_id text REFERENCES timeline.event(id) ON DELETE CASCADE,
  position integer CHECK (position >= 0),
  asset_path text NOT NULL CHECK (asset_path ~ '^/media/[a-z0-9_-]+[.](avif|webp|png|jpg|jpeg)$'),
  alt text NOT NULL CHECK (length(alt) > 0),
  caption text,
  width integer NOT NULL CHECK (width > 0),
  height integer NOT NULL CHECK (height > 0),
  PRIMARY KEY (event_id, position)
);

COMMIT;
