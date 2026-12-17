CREATE TABLE shipsite_events (
  id TEXT PRIMARY KEY NOT NULL
    CHECK (length(id) = 20 AND substr(id, 1, 4) IN ('evt_', 'evs_')
      AND substr(id, 5) NOT GLOB '*[^0-9a-f]*'),
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL DEFAULT '{}',
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL DEFAULT '',
  CHECK (name NOT IN ('purchase', 'refund', 'paid_task', 'checkout_started', 'checkout_completed', 'checkout_error')
    OR substr(id, 1, 4) = 'evs_')
);

CREATE INDEX shipsite_events_occurred_at_idx ON shipsite_events (occurred_at);
CREATE INDEX shipsite_events_name_occurred_at_idx ON shipsite_events (name, occurred_at);
