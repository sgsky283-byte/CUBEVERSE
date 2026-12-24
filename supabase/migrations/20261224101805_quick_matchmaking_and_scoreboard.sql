create table if not exists public.quick_match_stats (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  points integer not null default 0 check (points >= 0),
  wins integer not null default 0 check (wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  matches_played integer not null default 0 check (matches_played >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.quick_match_queue (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  points_at_join integer not null check (points_at_join >= 0),
  queued_at timestamptz not null default now()
);

create table if not exists public.quick_matches (
  id uuid primary key default gen_random_uuid(),
  player_one_id uuid not null references public.profiles(id) on delete cascade,
  player_two_id uuid not null references public.profiles(id) on delete cascade,
  points_at_start integer not null check (points_at_start >= 0),
  status text not null default 'in_progress'
    check (status in ('in_progress','awaiting_confirmation','disputed','completed')),
  first_reported_winner_id uuid references public.profiles(id) on delete set null,
  first_reported_by uuid references public.profiles(id) on delete set null,
  second_reported_winner_id uuid references public.profiles(id) on delete set null,
  second_reported_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint quick_matches_distinct_players check (player_one_id <> player_two_id),
  constraint quick_matches_winner_is_player check (
    first_reported_winner_id is null or first_reported_winner_id in (player_one_id,player_two_id)
  )
);

create index if not exists quick_match_stats_leaderboard_idx
  on public.quick_match_stats(points desc, wins desc, losses asc, updated_at asc);
create index if not exists quick_matches_player_one_history_idx
  on public.quick_matches(player_one_id, created_at desc);
create index if not exists quick_matches_player_two_history_idx
  on public.quick_matches(player_two_id, created_at desc);
create index if not exists quick_match_queue_points_time_idx
  on public.quick_match_queue(points_at_join, queued_at);

alter table public.quick_match_stats enable row level security;
alter table public.quick_match_queue enable row level security;
alter table public.quick_matches enable row level security;

revoke all on table public.quick_match_stats from anon, authenticated;
revoke all on table public.quick_match_queue from anon, authenticated;
revoke all on table public.quick_matches from anon, authenticated;
grant select on table public.quick_match_stats to anon, authenticated;
grant select on table public.quick_match_queue to authenticated;
grant select on table public.quick_matches to authenticated;

drop policy if exists "Quick match leaderboard is public" on public.quick_match_stats;
create policy "Quick match leaderboard is public"
  on public.quick_match_stats for select to anon, authenticated using (true);

drop policy if exists "Players read own quick match queue row" on public.quick_match_queue;
create policy "Players read own quick match queue row"
  on public.quick_match_queue for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Players read their own quick matches" on public.quick_matches;
create policy "Players read their own quick matches"
  on public.quick_matches for select to authenticated
  using ((select auth.uid()) in (player_one_id, player_two_id));

create or replace function public.join_quick_match_queue()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_points integer;
  v_opponent_id uuid;
  v_match_id uuid;
  v_active public.quick_matches%rowtype;
begin
  if v_user_id is null then
    raise exception 'Sign in to enter quick matches';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(724501);

  insert into public.quick_match_stats(user_id)
  values (v_user_id)
  on conflict (user_id) do nothing;

  select points into v_points
  from public.quick_match_stats
  where user_id = v_user_id;

  select * into v_active
  from public.quick_matches
  where (player_one_id = v_user_id or player_two_id = v_user_id)
    and status in ('in_progress','awaiting_confirmation','disputed')
  order by created_at desc
  limit 1
  for update;

  if found then
    return pg_catalog.jsonb_build_object(
      'status', v_active.status,
      'match_id', v_active.id,
      'points', v_active.points_at_start
    );
  end if;

  delete from public.quick_match_queue
  where queued_at < now() - interval '30 minutes';

  delete from public.quick_match_queue where user_id = v_user_id;

  select q.user_id into v_opponent_id
  from public.quick_match_queue q
  where q.points_at_join = v_points
    and q.user_id <> v_user_id
  order by q.queued_at asc
  limit 1
  for update skip locked;

  if v_opponent_id is null then
    insert into public.quick_match_queue(user_id, points_at_join, queued_at)
    values (v_user_id, v_points, now())
    on conflict (user_id) do update
      set points_at_join = excluded.points_at_join, queued_at = excluded.queued_at;

    return pg_catalog.jsonb_build_object('status', 'waiting', 'points', v_points);
  end if;

  delete from public.quick_match_queue where user_id in (v_user_id, v_opponent_id);

  insert into public.quick_matches(player_one_id, player_two_id, points_at_start)
  values (v_user_id, v_opponent_id, v_points)
  returning id into v_match_id;

  return pg_catalog.jsonb_build_object(
    'status', 'matched',
    'match_id', v_match_id,
    'opponent_id', v_opponent_id,
    'points', v_points
  );
end;
$function$;

create or replace function public.leave_quick_match_queue()
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Sign in to leave the queue';
  end if;
  delete from public.quick_match_queue where user_id = v_user_id;
  return found;
end;
$function$;

create or replace function public.report_quick_match_result(p_match_id uuid,p_winner_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_match public.quick_matches%rowtype;
  v_loser_id uuid;
begin
  if v_user_id is null then raise exception 'Sign in to report a result'; end if;
  if p_match_id is null or p_winner_id is null then raise exception 'Match and winner are required'; end if;

  select * into v_match from public.quick_matches where id=p_match_id for update;
  if not found then raise exception 'Match not found'; end if;
  if v_user_id not in (v_match.player_one_id,v_match.player_two_id) then raise exception 'You are not a player in this match'; end if;
  if p_winner_id not in (v_match.player_one_id,v_match.player_two_id) then raise exception 'Winner must be one of the two players'; end if;
  if v_match.status in ('completed','disputed') then raise exception 'This match is already closed or disputed'; end if;

  if v_match.first_reported_by is null then
    update public.quick_matches set first_reported_winner_id=p_winner_id,first_reported_by=v_user_id,status='awaiting_confirmation' where id=p_match_id;
    return pg_catalog.jsonb_build_object('status','awaiting_confirmation');
  end if;

  if v_match.first_reported_by=v_user_id then raise exception 'Wait for the other player to confirm the result'; end if;

  if v_match.first_reported_winner_id<>p_winner_id then
    update public.quick_matches set second_reported_winner_id=p_winner_id,second_reported_by=v_user_id,status='disputed' where id=p_match_id;
    return pg_catalog.jsonb_build_object('status','disputed');
  end if;

  v_loser_id:=case when p_winner_id=v_match.player_one_id then v_match.player_two_id else v_match.player_one_id end;
  update public.quick_matches set second_reported_winner_id=p_winner_id,second_reported_by=v_user_id,status='completed',completed_at=now() where id=p_match_id;
  insert into public.quick_match_stats(user_id) values(v_match.player_one_id),(v_match.player_two_id) on conflict(user_id) do nothing;
  update public.quick_match_stats set points=points+10,wins=wins+1,matches_played=matches_played+1,updated_at=now() where user_id=p_winner_id;
  update public.quick_match_stats set losses=losses+1,matches_played=matches_played+1,updated_at=now() where user_id=v_loser_id;
  return pg_catalog.jsonb_build_object('status','completed','winner_id',p_winner_id,'points_awarded',10);
end;
$function$;

revoke all on function public.join_quick_match_queue() from public,anon,authenticated;
revoke all on function public.leave_quick_match_queue() from public,anon,authenticated;
revoke all on function public.report_quick_match_result(uuid,uuid) from public,anon,authenticated;
grant execute on function public.join_quick_match_queue() to authenticated;
grant execute on function public.leave_quick_match_queue() to authenticated;
grant execute on function public.report_quick_match_result(uuid,uuid) to authenticated;
