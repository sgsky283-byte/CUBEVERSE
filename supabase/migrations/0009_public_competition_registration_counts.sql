create or replace function public.get_competition_registration_count(p_competition_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not exists (
    select 1 from public.events
    where id = p_competition_id and status <> 'draft'
  ) then
    raise exception 'Competition not found';
  end if;
  select count(*)::integer into v_count
  from public.competition_registrations
  where competition_id = p_competition_id;
  return coalesce(v_count,0);
end;
$$;
revoke all on function public.get_competition_registration_count(uuid) from public;
grant execute on function public.get_competition_registration_count(uuid) to anon, authenticated;