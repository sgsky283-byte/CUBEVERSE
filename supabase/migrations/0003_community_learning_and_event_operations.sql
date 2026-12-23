-- CUBEVERSE phase 2: community, learning, notifications, and event rounds.
-- All exposed tables use RLS and explicit least-privilege grants.

create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  description text not null default '',
  country_code char(3),
  city text,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.club_members (
  club_id uuid not null references public.clubs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_role text not null default 'member' check (member_role in ('member','organizer')),
  joined_at timestamptz not null default now(),
  primary key (club_id, user_id)
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  description text not null default '',
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.team_members (
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_role text not null default 'member' check (member_role in ('member','captain')),
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

create table public.tutorials (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 140),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,100}$'),
  summary text not null default '',
  event_code text,
  difficulty text not null default 'beginner' check (difficulty in ('beginner','intermediate','advanced')),
  content_url text,
  published boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 160),
  body text not null,
  category text not null default 'general' check (category in ('general','competition','maintenance','community')),
  published_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 3000),
  status text not null default 'pending' check (status in ('pending','published','hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1200),
  created_at timestamptz not null default now()
);

create table public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '',
  category text not null default 'general',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.event_rounds (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  round_number smallint not null check (round_number > 0),
  name text not null,
  event_code text not null,
  status text not null default 'scheduled' check (status in ('scheduled','in_progress','completed')),
  starts_at timestamptz,
  created_at timestamptz not null default now(),
  unique (event_id, round_number)
);

create index club_members_user_idx on public.club_members(user_id, joined_at desc);
create index team_members_user_idx on public.team_members(user_id, joined_at desc);
create index tutorials_published_idx on public.tutorials(published, difficulty, created_at desc);
create index announcements_published_idx on public.announcements(published_at desc) where published_at is not null;
create index community_posts_feed_idx on public.community_posts(status, created_at desc);
create index post_comments_post_idx on public.post_comments(post_id, created_at);
create index notifications_user_idx on public.user_notifications(user_id, created_at desc);
create index event_rounds_event_idx on public.event_rounds(event_id, round_number);

alter table public.clubs enable row level security;
alter table public.club_members enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.tutorials enable row level security;
alter table public.announcements enable row level security;
alter table public.community_posts enable row level security;
alter table public.post_comments enable row level security;
alter table public.user_notifications enable row level security;
alter table public.event_rounds enable row level security;

revoke all on public.clubs, public.club_members, public.teams, public.team_members,
  public.tutorials, public.announcements, public.community_posts, public.post_comments,
  public.user_notifications, public.event_rounds from anon, authenticated;

grant select on public.clubs, public.teams, public.tutorials, public.announcements,
  public.community_posts, public.post_comments, public.event_rounds to anon, authenticated;
grant insert, update, delete on public.clubs, public.teams to authenticated;
grant select, insert, delete on public.club_members, public.team_members to authenticated;
grant insert, update on public.community_posts to authenticated;
grant insert, delete on public.post_comments to authenticated;
grant select, update (read_at) on public.user_notifications to authenticated;
grant insert, update, delete on public.event_rounds to authenticated;

create policy "Clubs are public" on public.clubs
for select to anon, authenticated using (true);
create policy "Signed-in users create clubs as themselves" on public.clubs
for insert to authenticated with check ((select auth.uid()) = created_by);
create policy "Club creators update their clubs" on public.clubs
for update to authenticated using ((select auth.uid()) = created_by)
with check ((select auth.uid()) = created_by);
create policy "Club creators delete their clubs" on public.clubs
for delete to authenticated using ((select auth.uid()) = created_by);

create policy "Club members are visible to members and club creators" on public.club_members
for select to authenticated using (
  (select auth.uid()) = user_id or exists (
    select 1 from public.clubs c where c.id = club_id and c.created_by = (select auth.uid())
  )
);
create policy "Users join clubs as ordinary members" on public.club_members
for insert to authenticated with check (
  (select auth.uid()) = user_id and member_role = 'member'
);
create policy "Users leave clubs or creators remove members" on public.club_members
for delete to authenticated using (
  (select auth.uid()) = user_id or exists (
    select 1 from public.clubs c where c.id = club_id and c.created_by = (select auth.uid())
  )
);

create policy "Teams are public" on public.teams
for select to anon, authenticated using (true);
create policy "Signed-in users create teams as themselves" on public.teams
for insert to authenticated with check ((select auth.uid()) = created_by);
create policy "Team creators update their teams" on public.teams
for update to authenticated using ((select auth.uid()) = created_by)
with check ((select auth.uid()) = created_by);
create policy "Team creators delete their teams" on public.teams
for delete to authenticated using ((select auth.uid()) = created_by);

create policy "Team membership visible to member or team creator" on public.team_members
for select to authenticated using (
  (select auth.uid()) = user_id or exists (
    select 1 from public.teams t where t.id = team_id and t.created_by = (select auth.uid())
  )
);
create policy "Users join teams as ordinary members" on public.team_members
for insert to authenticated with check (
  (select auth.uid()) = user_id and member_role = 'member'
);
create policy "Users leave teams or creators remove members" on public.team_members
for delete to authenticated using (
  (select auth.uid()) = user_id or exists (
    select 1 from public.teams t where t.id = team_id and t.created_by = (select auth.uid())
  )
);

create policy "Published tutorials are public" on public.tutorials
for select to anon, authenticated using (published = true);

create policy "Published announcements are public" on public.announcements
for select to anon, authenticated using (published_at is not null and published_at <= now());

create policy "Published posts and own posts are readable" on public.community_posts
for select to anon, authenticated using (
  status = 'published' or (select auth.uid()) = user_id
);
create policy "Users submit posts for moderation" on public.community_posts
for insert to authenticated with check (
  (select auth.uid()) = user_id and status = 'pending'
);
create policy "Users edit only their pending posts" on public.community_posts
for update to authenticated using (
  (select auth.uid()) = user_id and status = 'pending'
) with check (
  (select auth.uid()) = user_id and status = 'pending'
);

create policy "Comments visible on public or own posts" on public.post_comments
for select to anon, authenticated using (
  exists (
    select 1 from public.community_posts p
    where p.id = post_id and (
      p.status = 'published' or p.user_id = (select auth.uid())
    )
  )
);
create policy "Users comment as themselves on published posts" on public.post_comments
for insert to authenticated with check (
  (select auth.uid()) = user_id and exists (
    select 1 from public.community_posts p
    where p.id = post_id and p.status = 'published'
  )
);
create policy "Users delete their own comments" on public.post_comments
for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read their own notifications" on public.user_notifications
for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users mark their own notifications read" on public.user_notifications
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Rounds of published events are public" on public.event_rounds
for select to anon, authenticated using (
  exists (select 1 from public.events e where e.id = event_id and e.status <> 'draft')
);
create policy "Event creators manage rounds" on public.event_rounds
for insert to authenticated with check (
  exists (select 1 from public.events e where e.id = event_id and e.created_by = (select auth.uid()))
);
create policy "Event creators update rounds" on public.event_rounds
for update to authenticated using (
  exists (select 1 from public.events e where e.id = event_id and e.created_by = (select auth.uid()))
) with check (
  exists (select 1 from public.events e where e.id = event_id and e.created_by = (select auth.uid()))
);
create policy "Event creators delete rounds" on public.event_rounds
for delete to authenticated using (
  exists (select 1 from public.events e where e.id = event_id and e.created_by = (select auth.uid()))
);
