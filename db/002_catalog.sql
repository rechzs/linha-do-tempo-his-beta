CREATE TABLE IF NOT EXISTS timeline.catalog_entry (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  parent_id text REFERENCES timeline.catalog_entry(id),
  position integer NOT NULL UNIQUE,
  title text NOT NULL,
  level integer NOT NULL CHECK (level BETWEEN 1 AND 6),
  source_line integer NOT NULL CHECK (source_line > 0),
  lines text[] NOT NULL,
  CHECK (parent_id IS DISTINCT FROM id)
);
