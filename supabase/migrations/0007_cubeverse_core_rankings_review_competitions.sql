-- CUBEVERSE core systems: independently verified geography, rankings and competition operations.
alter table public.record_submissions
  add column if not exists country_code char(3),
  add column if not exists province text,
  add column if not exists city text,
  add column if not exists location_status text not null default 'pending',
  add column if not exists location_review_note text,
  add column if not exists location_reviewed_by uuid references public.profiles(id),
  add column if not exists location_reviewed_at timestamptz;

alter table public.record_submissions
  drop constraint if exists record_submissions_location_status_check;
alter table public.record_submissions
  add constraint record_submissions_location_status_check
  check (location_status in ('pending','verified','rejected'));
alter table public.record_submissions
  drop constraint if exists record_submissions_location_fields_check;
alter table public.record_submissions
  add constraint record_submissions_location_fields_check
  check (
    (country_code is null and province is null and city is null)
    or
    (country_code is not null and char_length(trim(country_code)) between 2 and 3
      and nullif(trim(province),'') is not null
      and nullif(trim(city),'') is not null)
  );

-- Users may submit claimed location only as unverified. Only moderators can verify it.
drop policy if exists "Users submit own records" on public.record_submissions;
create policy "Users submit own records"
on public.record_submissions for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and status = 'pending'
  and reviewer_id is null
  and location_status = 'pending'
  and location_reviewed_by is null
  and location_reviewed_at is null
);

alter table public.events
  add column if not exists registration_capacity integer,
  add column if not exists registration_deadline timestamptz,
  add column if not exists rules text not null default '',
  add column if not exists competition_format text not null default 'in_person';

alter table public.events
  drop constraint if exists events_registration_capacity_check;
alter table public.events
  add constraint events_registration_capacity_check
  check (registration_capacity is null or registration_capacity > 0);
alter table public.events
  drop constraint if exists events_competition_format_check;
alter table public.events
  add constraint events_competition_format_check
  check (competition_format in ('in_person','online','hybrid'));

create unique index if not exists event_rounds_event_round_unique
  on public.event_rounds(event_id, round_number);
create index if not exists record_submissions_geo_rank_idx
  on public.record_submissions(event_code, country_code, province, city, average_seconds)
  where status = 'approved' and location_status = 'verified' and source = 'cubeverse';
create index if not exists events_registration_window_idx
  on public.events(status, registration_deadline, starts_at);

grant select on public.events to anon, authenticated;
grant select on public.event_rounds to anon, authenticated;
grant insert, update, delete on public.events to authenticated;
grant insert, update, delete on public.event_rounds to authenticated;
