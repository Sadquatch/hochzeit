ALTER TABLE rsvps
ADD COLUMN invite_type TEXT NOT NULL DEFAULT 'full' CHECK (invite_type IN ('full', 'ceremony'));
