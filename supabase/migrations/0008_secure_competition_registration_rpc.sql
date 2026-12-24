create or replace function public.register_for_competition(p_competition_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_event public.events%rowtype;
  v_registered integer;
begin
  if v_user_id is null then
    raise exception 'Sign in is required';
  end if;
  select * into v_event from public.events where id = p_competition_id for update;
  if not found then raise exception 'Competition not found'; end if;
  if v_event.status <> 'registration_open' then raise exception 'Registration is not open'; end if;
  if v_event.registration_deadline is not null and v_event.registration_deadline <= now() then
    raise exception 'Registration deadline has passed';
  end if;
  if exists (select 1 from public.competition_registrations where competition_id=p_competition_id and user_id=v_user_id) then
    raise exception 'You are already registered';
  end if;
  if v_event.registration_capacity is not null then
    select count(*) into v_registered from public.competition_registrations where competition_id=p_competition_id;
    if v_registered >= v_event.registration_capacity then raise exception 'This competition is full'; end if;
  end if;
  insert into public.competition_registrations(competition_id,user_id) values (p_competition_id,v_user_id);
end;
$$;
revoke all on function public.register_for_competition(uuid) from public, anon;
grant execute on function public.register_for_competition(uuid) to authenticated;
