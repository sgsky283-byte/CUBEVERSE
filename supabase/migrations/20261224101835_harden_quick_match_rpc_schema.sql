alter function public.join_quick_match_queue() set schema private;
alter function public.leave_quick_match_queue() set schema private;
alter function public.report_quick_match_result(uuid,uuid) set schema private;

grant usage on schema private to authenticated;
revoke all on function private.join_quick_match_queue() from public,anon,authenticated;
revoke all on function private.leave_quick_match_queue() from public,anon,authenticated;
revoke all on function private.report_quick_match_result(uuid,uuid) from public,anon,authenticated;
grant execute on function private.join_quick_match_queue() to authenticated;
grant execute on function private.leave_quick_match_queue() to authenticated;
grant execute on function private.report_quick_match_result(uuid,uuid) to authenticated;

create or replace function private.report_quick_match_result(p_match_id uuid,p_winner_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid:=auth.uid();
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

alter table public.quick_matches drop constraint if exists quick_matches_second_winner_is_player;
alter table public.quick_matches add constraint quick_matches_second_winner_is_player check (
  second_reported_winner_id is null or second_reported_winner_id in (player_one_id,player_two_id)
);

create or replace function public.join_quick_match_queue()
returns jsonb language sql security invoker set search_path=''
as $function$ select private.join_quick_match_queue(); $function$;
create or replace function public.leave_quick_match_queue()
returns boolean language sql security invoker set search_path=''
as $function$ select private.leave_quick_match_queue(); $function$;
create or replace function public.report_quick_match_result(p_match_id uuid,p_winner_id uuid)
returns jsonb language sql security invoker set search_path=''
as $function$ select private.report_quick_match_result(p_match_id,p_winner_id); $function$;

revoke all on function public.join_quick_match_queue() from public,anon,authenticated;
revoke all on function public.leave_quick_match_queue() from public,anon,authenticated;
revoke all on function public.report_quick_match_result(uuid,uuid) from public,anon,authenticated;
grant execute on function public.join_quick_match_queue() to authenticated;
grant execute on function public.leave_quick_match_queue() to authenticated;
grant execute on function public.report_quick_match_result(uuid,uuid) to authenticated;
