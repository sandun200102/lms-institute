-- Run this ONCE in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run
-- (Requires Postgres 15+, which every new Supabase project has.)

create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  role text not null default 'student' check (role in ('student','admin')),
  name text, email text unique, phone text,
  "alYear" integer, province text, district text, school text, image text, gender text,
  password text,
  "indexNumber" text unique,
  verified boolean not null default false,
  code text, "codePurpose" text, "codeExpires" timestamptz,
  blocked boolean not null default false,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists counters (id text primary key, seq integer not null default 0);

create table if not exists options (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('year','province','district')),
  value text not null, parent text,
  unique nulls not distinct (type, value, parent)
);

create table if not exists categories (
  id uuid primary key default gen_random_uuid(), name text not null,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists papers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  level text not null default 'al',
  category uuid references categories(id) on delete set null,
  "alYear" integer, description text, file text, "appliedFile" text, "pureFile" text, "markingScheme" text, "appliedMarkingScheme" text, "pureMarkingScheme" text,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists materials (
  id uuid primary key default gen_random_uuid(),
  title text not null, kind text not null default 'note' check (kind in ('note','material')),
  "alYear" integer, description text, file text not null,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  title text not null, level text not null default 'al', description text, image text,
  "isFree" boolean not null default true, price text, duration text, "alYear" integer,
  materials jsonb not null default '[]',
  videos jsonb not null default '[]',
  enrolled uuid[] not null default '{}',
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists course_progress (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references users(id) on delete cascade,
  "courseId" uuid not null references courses(id) on delete cascade,
  videos jsonb not null default '[]',
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now(),
  unique ("userId","courseId")
);

create table if not exists slides (
  id uuid primary key default gen_random_uuid(),
  title text, subtitle text, image text, video text, "order" integer not null default 0,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists mobile_slides (
  id uuid primary key default gen_random_uuid(),
  image text, video text, title text, subtitle text, "order" integer not null default 0,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists promos (
  id uuid primary key default gen_random_uuid(),
  image text not null, title text, link text, "order" integer not null default 0,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null, url text not null, label text, "order" integer not null default 0,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists site_settings (
  id text primary key, name text, tagline text, logo text, phone text, whatsapp text, email text, address text, "whatsappGroups" jsonb not null default '{}',
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists rank_settings (
  id text primary key,
  theory double precision not null default 0 check (theory between 0 and 100),
  revision double precision not null default 0 check (revision between 0 and 100),
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists teachers (
  id text primary key,
  name text, title text, tagline text, image text, bio text, experience text, students text,
  qualifications text[] not null default '{}', achievements text[] not null default '{}',
  phone text, whatsapp text, email text, facebook text, youtube text,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists schedules (
  id uuid primary key default gen_random_uuid(),
  title text not null, description text, image text, "alYear" integer,
  date timestamptz, time text, "zoomLink" text, "recordingLink" text, text text,
  attachments jsonb not null default '[]',
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists access (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('student','year','all')),
  "userId" uuid references users(id) on delete cascade,
  "alYear" integer, month text,
  "expiresAt" timestamptz not null, "grantedBy" text,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists logs (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid references users(id) on delete set null,
  "userName" text, action text, entity text, detail text,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  name text, email text, phone text, message text,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists written_papers (
  id uuid primary key default gen_random_uuid(),
  title text not null, kind text not null default 'theory' check (kind in ('theory','revision')),
  description text, "alYear" integer,
  applied jsonb, pure jsonb,
  "publishAt" timestamptz not null,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now()
);

create table if not exists submissions (
  id uuid primary key default gen_random_uuid(),
  paper uuid not null references written_papers(id) on delete cascade,
  student uuid not null references users(id) on delete cascade,
  part text not null check (part in ('applied','pure')),
  "startedAt" timestamptz not null,
  files text[] not null default '{}',
  "submittedAt" timestamptz, late boolean not null default false,
  marks double precision, "markedAt" timestamptz,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz not null default now(),
  unique (paper, student, part)
);

create index if not exists idx_users_role on users(role);
create index if not exists idx_submissions_student on submissions(student);
create index if not exists idx_access_expires on access("expiresAt");

-- The Express server talks to Postgres with the service credentials, which bypass RLS.
-- Turn RLS on so the public anon key can NEVER read these tables directly (passwords etc.).
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Storage bucket for every uploaded file (public read, so the website can show images/PDFs by URL)
insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', true)
on conflict (id) do update set public = true;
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
begin;

alter table users drop constraint if exists users_role_check;
alter table users add constraint users_role_check check (role in ('student','admin','teacher'));
alter table users add column if not exists bio text;
alter table users add column if not exists "teacherModules" text[] not null default '{}';
alter table site_settings add column if not exists "aboutInstitute" text;

alter table teaching_assignments add column if not exists "teacherId" uuid references users(id);
create unique index if not exists teaching_assignment_owner_level
  on teaching_assignments (id, "teacherId", level);
create index if not exists teaching_assignment_teacher on teaching_assignments ("teacherId");
alter table schedules add column if not exists "teacherId" uuid;
alter table schedules add column if not exists "assignmentId" uuid;
alter table materials add column if not exists "entryLevel" text;
alter table materials add column if not exists "teacherId" uuid;
alter table materials add column if not exists "assignmentId" uuid;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'schedules'::regclass and conname = 'schedule_assignment_scope') then
    alter table schedules add constraint schedule_assignment_scope
      foreign key ("assignmentId", "teacherId", "entryLevel")
      references teaching_assignments (id, "teacherId", level);
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'materials'::regclass and conname = 'material_assignment_scope') then
    alter table materials add constraint material_assignment_scope
      foreign key ("assignmentId", "teacherId", "entryLevel")
      references teaching_assignments (id, "teacherId", level);
  end if;
end $$;

commit;
