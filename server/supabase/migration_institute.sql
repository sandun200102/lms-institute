begin;

alter table users add column if not exists "entryLevel" text
  check ("entryLevel" in ('G01','G02','G03','G04','G05','G06','G07','G08','G09','G10','G11','OL','AL'));
update users set "entryLevel" = 'AL'
where role = 'student' and "entryLevel" is null and "alYear" is not null;

alter table schedules add column if not exists "entryLevel" text
  check ("entryLevel" in ('G01','G02','G03','G04','G05','G06','G07','G08','G09','G10','G11','OL','AL'));

create table if not exists teaching_assignments (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  subject text not null check (length(trim(subject)) between 1 and 120),
  level text not null check (level in ('G01','G02','G03','G04','G05','G06','G07','G08','G09','G10','G11','OL','AL')),
  image text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
alter table teaching_assignments enable row level security;

commit;
