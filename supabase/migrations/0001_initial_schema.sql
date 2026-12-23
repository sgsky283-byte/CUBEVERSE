-- CUBEVERSE initial schema. Apply in a new Supabase project's SQL Editor.
create extension if not exists pgcrypto;

create type public.profile_role as enum ('member','moderator','admin');
create type public.record_source as enum ('wca','cubeverse','practice');
create type public.review_status as enum ('pending','needs_human_review','approved','rejected');
create type public.competition_status as enum ('draft','registration_open','in_progress','completed','cancelled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 24),
  display_name text not null default '',
  country_code char(3),
  city text,
  role public.profile_role not null default 'member',
  avatar_url text,
  bio text,
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  description text not null default '',
  event_code text not null,
  starts_at timestamptz,
  ends_at timestamptz,
  location text,
  is_online boolean not null default false,
  status public.competition_status not null default 'draft',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.record_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_code text not null,
  source public.record_source not null default 'cubeverse',
  single_seconds numeric(8,3) check (single_seconds > 0),
  average_seconds numeric(8,3) check (average_seconds > 0),
  evidence_url text not null,
  status public.review_status not null default 'pending',
  reviewer_id uuid references public.profiles(id),
  review_note text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table public.competition_registrations (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  registered_at timestamptz not null default now(),
  unique (competition_id,user_id)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.record_submissions(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id),
  decision public.review_status not null,
  notes text,
  created_at timestamptz not null default now()
);

create index record_submissions_rank_idx on public.record_submissions(event_code,average_seconds) where status='approved';
create index record_submissions_user_idx on public.record_submissions(user_id,submitted_at desc);
create index events_status_start_idx on public.events(status,starts_at);

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.record_submissions enable row level security;
alter table public.competition_registrations enable row level security;
alter table public.reviews enable row level security;

create policy "Profiles are publicly readable" on public.profiles for select using (true);
create policy "Users create own profile" on public.profiles for insert with check (auth.uid()=id);
create policy "Users update own profile" on public.profiles for update using (auth.uid()=id) with check (auth.uid()=id);
create policy "Published events are readable" on public.events for select using (status <> 'draft');
create policy "Signed-in users register events" on public.competition_registrations for insert to authenticated with check (auth.uid()=user_id);
create policy "Users read own registrations" on public.competition_registrations for select to authenticated using (auth.uid()=user_id);
create policy "Approved records are public" on public.record_submissions for select using (status='approved');
create policy "Users read own submissions" on public.record_submissions for select to authenticated using (auth.uid()=user_id);
create policy "Users submit own records" on public.record_submissions for insert to authenticated with check (auth.uid()=user_id and status='pending' and reviewer_id is null);
create policy "Users cannot alter review decisions" on public.record_submissions for update to authenticated using (false);
create policy "Reviews are private to reviewer" on public.reviews for select to authenticated using (auth.uid()=reviewer_id);

-- IMPORTANT: reviewer/admin writes must be implemented via trusted server-side functions
-- using the service role key. Never expose SUPABASE_SERVICE_ROLE_KEY in browser code.
-- Keep official WCA results labelled with source='wca'; CUBEVERSE submissions are independent.