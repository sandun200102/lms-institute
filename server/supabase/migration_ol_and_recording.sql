-- Run ONCE in Supabase Dashboard -> SQL Editor (safe to run again).
-- Existing databases need this; fresh installs already get it from schema.sql.

-- O/L Maths: "al" (default, everything that exists today) or "ol"
alter table papers  add column if not exists level text not null default 'al';
alter table courses add column if not exists level text not null default 'al';

-- Class schedule: recording link shown to students
alter table schedules add column if not exists "recordingLink" text;
