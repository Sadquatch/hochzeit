CREATE TABLE rsvps_new (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  attendance TEXT NOT NULL CHECK (attendance IN ('yes', 'no')),
  dietary_needs TEXT,
  message TEXT,
  travel_mode TEXT NOT NULL DEFAULT '' CHECK (travel_mode IN ('', 'oev', 'auto')),
  meal_preference TEXT NOT NULL DEFAULT '' CHECK (meal_preference IN ('', 'meat', 'vegetarian', 'vegan')),
  source TEXT NOT NULL DEFAULT 'web'
);

INSERT INTO rsvps_new (
  id,
  created_at,
  first_name,
  last_name,
  attendance,
  dietary_needs,
  message,
  travel_mode,
  meal_preference,
  source
)
SELECT
  id,
  created_at,
  first_name,
  last_name,
  attendance,
  COALESCE(NULLIF(TRIM(dietary_needs), ''), NULLIF(TRIM(allergies), '')),
  message,
  travel_mode,
  meal_preference,
  source
FROM rsvps;

DROP TABLE rsvps;
ALTER TABLE rsvps_new RENAME TO rsvps;
CREATE INDEX IF NOT EXISTS idx_rsvps_created_at ON rsvps(created_at);
