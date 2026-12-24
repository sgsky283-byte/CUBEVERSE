-- Keep queued players in FIFO order while matchmaking polls for equal-score opponents.
create or replace function private.join_quick_match_queue()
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
  if v_user_id is null then raise exception 'Sign in to enter quick matches'; end if;
  perform pg_catalog.pg_advisory_xact_lock(724501);
  insert into public.quick_match_stats(user_id) values(v_user_id) on conflict(user_id) do nothing;
  select points into v_points from public.quick_match_stats where user_id=v_user_id;

  select * into v_active
  from public.quick_matches
  where (player_one_id=v_user_id or player_two_id=v_user_id)
    and status in ('in_progress','awaiting_confirmation','disputed')
  order by created_at desc
  limit 1
  for update;

  if found then
    return pg_catalog.jsonb_build_object('status',v_active.status,'match_id',v_active.id,'points',v_active.points_at_start);
  end if;

  delete from public.quick_match_queue where queued_at < now()-interval '30 minutes';

  select q.user_id into v_opponent_id
  from public.quick_match_queue q
  where q.points_at_join=v_points and q.user_id<>v_user_id
  order by q.queued_at asc
  limit 1
  for update skip locked;

  if v_opponent_id is null then
    insert into public.quick_match_queue(user_id,points_at_join,queued_at)
    values(v_user_id,v_points,now())
    on conflict(user_id) do update set points_at_join=excluded.points_at_join;
    return pg_catalog.jsonb_build_object('status','waiting','points',v_points);
  end if;

  delete from public.quick_match_queue where user_id in (v_user_id,v_opponent_id);
  insert into public.quick_matches(player_one_id,player_two_id,points_at_start)
  values(v_user_id,v_opponent_id,v_points)
  returning id into v_match_id;
  return pg_catalog.jsonb_build_object('status','matched','match_id',v_match_id,'opponent_id',v_opponent_id,'points',v_points);
end;
$function$;
