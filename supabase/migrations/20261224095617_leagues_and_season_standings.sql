create table if not exists public.leagues (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(name) between 3 and 120),
 slug text not null unique check (slug ~ '^[a-z0-9-]{3,100}$'),
 season text not null default 'Open season',
 description text not null default '',
 status text not null default 'draft' check (status in ('draft','registration_open','active','completed')),
 starts_at timestamptz,
 ends_at timestamptz,
 created_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(),
 check (ends_at is null or starts_at is null or ends_at >= starts_at)
);
create table if not exists public.league_members (
 league_id uuid not null references public.leagues(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 points integer not null default 0 check (points >= 0),
 wins integer not null default 0 check (wins >= 0),
 joined_at timestamptz not null default now(),
 primary key (league_id,user_id)
);
alter table public.leagues enable row level security;
alter table public.league_members enable row level security;
revoke all on public.leagues,public.league_members from anon,authenticated;
grant select on public.leagues,public.league_members to anon,authenticated;
grant insert,update,delete on public.leagues to authenticated;
grant insert,update,delete on public.league_members to authenticated;
create policy "Published leagues are public" on public.leagues for select to anon,authenticated using (status <> 'draft');
create policy "Admins create leagues" on public.leagues for insert to authenticated with check (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy "Admins update leagues" on public.leagues for update to authenticated using (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy "Admins delete leagues" on public.leagues for delete to authenticated using (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy "League standings are public" on public.league_members for select to anon,authenticated using (true);
create policy "Users join open leagues as themselves" on public.league_members for insert to authenticated with check ((select auth.uid())=user_id and exists(select 1 from public.leagues l where l.id=league_id and l.status in ('registration_open','active')));
create policy "Users leave leagues or admins remove members" on public.league_members for delete to authenticated using ((select auth.uid())=user_id or exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy "Admins update league scores" on public.league_members for update to authenticated using (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create index if not exists league_members_standings_idx on public.league_members(league_id,points desc,wins desc,joined_at);