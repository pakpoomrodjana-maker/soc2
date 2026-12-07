-- Confirmed scoring settings for SOC 2 assessments.
-- Run this against the existing Supabase project before starting the backend.
-- The backend uses the secret key and is the only client allowed to read these tables.

alter table public.assessments
  add column if not exists max_score integer not null default 0,
  add column if not exists score_percentage numeric(5, 2) not null default 0,
  add column if not exists is_passed boolean not null default false,
  add column if not exists applied_min_overall numeric(5, 2) not null default 50.00,
  add column if not exists applied_min_category numeric(5, 2) not null default 50.00;

alter table public.assessment_answers
  add column if not exists commented_by uuid,
  add column if not exists commented_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'assessments_applied_min_overall_range'
  ) then
    alter table public.assessments
      add constraint assessments_applied_min_overall_range
      check (applied_min_overall between 0 and 100);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'assessments_applied_min_category_range'
  ) then
    alter table public.assessments
      add constraint assessments_applied_min_category_range
      check (applied_min_category between 0 and 100);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'assessments_score_percentage_range'
  ) then
    alter table public.assessments
      add constraint assessments_score_percentage_range
      check (score_percentage between 0 and 100);
  end if;
end
$$;

-- The live project already has this table with an integer singleton id.
-- This block keeps a fresh database consistent with the live one.
create table if not exists public.assessment_settings (
  id integer primary key default 1,
  min_overall_percentage numeric(5, 2) not null default 50.00
    check (min_overall_percentage between 0 and 100),
  min_category_percentage numeric(5, 2) not null default 50.00
    check (min_category_percentage between 0 and 100),
  updated_at timestamptz not null default now(),
  updated_by uuid
);

insert into public.assessment_settings
  (min_overall_percentage, min_category_percentage, updated_at)
select 50.00, 50.00, now()
where not exists (select 1 from public.assessment_settings);

-- One answer per question per assessment.
create unique index if not exists assessment_answers_assessment_question_key
  on public.assessment_answers (assessment_id, question_id);

-- The frontend talks to NestJS only. Direct PostgREST access with the
-- publishable key would otherwise expose correct_option and explanations.
alter table public.profiles enable row level security;
alter table public.questions enable row level security;
alter table public.assessments enable row level security;
alter table public.assessment_answers enable row level security;
alter table public.assessment_settings enable row level security;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.questions from anon, authenticated;
revoke all on table public.assessments from anon, authenticated;
revoke all on table public.assessment_answers from anon, authenticated;
revoke all on table public.assessment_settings from anon, authenticated;

grant all on table public.profiles to service_role;
grant all on table public.questions to service_role;
grant all on table public.assessments to service_role;
grant all on table public.assessment_answers to service_role;
grant all on table public.assessment_settings to service_role;
