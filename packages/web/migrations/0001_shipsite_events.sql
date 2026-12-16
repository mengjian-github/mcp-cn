CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL DEFAULT '{}',
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS shipsite_events_occurred_at_idx
  ON shipsite_events (occurred_at);

CREATE INDEX IF NOT EXISTS shipsite_events_name_occurred_at_idx
  ON shipsite_events (name, occurred_at);
