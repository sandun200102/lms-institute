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
