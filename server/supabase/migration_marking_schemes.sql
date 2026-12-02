-- Run once in Supabase SQL Editor before starting the updated server.
alter table papers add column if not exists "markingScheme" text;
alter table papers add column if not exists "appliedMarkingScheme" text;
alter table papers add column if not exists "pureMarkingScheme" text;
alter table schedules add column if not exists "recordingLink" text;
-- Written paper marking schemes are stored inside existing applied/pure JSONB columns.
