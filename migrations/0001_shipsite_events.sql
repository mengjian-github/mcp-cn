-- Shipsite first-party measurement events (additive migration).
-- Applies to the D1 database the site's Worker binds as DB, in preview and
-- production. Table and indexes only: no deletion trigger and no automatic
-- cleanup; deleting rows older than 90 days requires explicit owner
-- authorization and is never a side effect of an event insert.

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '/',
  props TEXT NOT NULL DEFAULT '{}',
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at
  ON shipsite_events (occurred_at);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_name_occurred_at
  ON shipsite_events (name, occurred_at);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_sid
  ON shipsite_events (sid);
