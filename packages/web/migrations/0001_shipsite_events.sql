-- Shipsite first-party events (additive migration).
-- Applies to the D1 binding "DB" (database_name "mcp-cn-events"), used for preview and production.
-- Add-only by design: this file creates the table and its indexes only. It installs
-- no deletion trigger and performs no retention cleanup. Deleting rows older than
-- 90 days requires explicit owner authorization and is never a side effect of an
-- event insert.

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,          -- "evt_" + 16 lowercase hex ("evs_" for Worker-written server events)
  name TEXT NOT NULL,           -- ^[a-z][a-z0-9_]{1,39}$
  path TEXT NOT NULL,           -- same-site page path; never a query string
  props TEXT NOT NULL,          -- JSON object of a few short scalar values
  occurred_at TEXT NOT NULL,    -- the Worker's ISO time
  sid TEXT NOT NULL DEFAULT ''  -- visit id, only in "session" mode after consent; empty otherwise
);

-- Time-range scans for the owner's data view.
CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at
  ON shipsite_events (occurred_at);

-- Per-step funnel counts.
CREATE INDEX IF NOT EXISTS idx_shipsite_events_name_occurred_at
  ON shipsite_events (name, occurred_at);

-- Follow one consented visit through its funnel.
CREATE INDEX IF NOT EXISTS idx_shipsite_events_sid
  ON shipsite_events (sid);
