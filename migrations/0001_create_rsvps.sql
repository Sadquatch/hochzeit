CREATE TABLE IF NOT EXISTS rsvps (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  attendance TEXT NOT NULL CHECK (attendance IN ('yes', 'no')),
  plus_one_name TEXT,
  allergies TEXT,
  dietary_needs TEXT,
  message TEXT,
  deadline_date TEXT NOT NULL DEFAULT '2027-02-12',
  source TEXT NOT NULL DEFAULT 'web'
);

CREATE INDEX IF NOT EXISTS idx_rsvps_created_at ON rsvps(created_at);
