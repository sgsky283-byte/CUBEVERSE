drop function if exists public.get_competition_registration_count(uuid);
drop function if exists public.register_for_competition(uuid);

create table if not exists public.competition_stats (
  event_id uuid primary key references public.events(id) on delete cascade,
  registration_count integer not null default 0 check (registration_count >= 0),
  updated_at timestamptz not null default now()
);
alter table public.competition_stats enable row level security;
revoke all on public.competition_stats from anon, authenticated;
grant select on public.competition_stats to anon, authenticated;
drop policy if exists "Public can read published competition counts" on public.competition_stats;
create policy "Public can read published competition counts"
on public.competition_stats for select to anon, authenticated
using (exists(select 1 from public.events e where e.id=event_id and e.status <> 'draft'));

insert into public.competition_stats(event_id,registration_count)
select e.id,count(cr.id)::integer from public.events e
left join public.competition_registrations cr on cr.competition_id=e.id
group by e.id
on conflict(event_id) do update set registration_count=excluded.registration_count,updated_at=now();

create or replace function private.guard_and_count_competition_registration()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_event public.events%rowtype; v_count integer;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null or auth.uid() <> new.user_id then raise exception 'You can only register your own account'; end if;
    select * into v_event from public.events where id=new.competition_id for update;
    if not found or v_event.status <> 'registration_open' then raise exception 'Registration is not open'; end if;
    if v_event.registration_deadline is not null and v_event.registration_deadline <= now() then raise exception 'Registration deadline has passed'; end if;
    select count(*)::integer into v_count from public.competition_registrations where competition_id=new.competition_id;
    if v_event.registration_capacity is not null and v_count > v_event.registration_capacity then raise exception 'This competition is full'; end if;
    insert into public.competition_stats(event_id,registration_count,updated_at) values(new.competition_id,v_count,now())
    on conflict(event_id) do update set registration_count=excluded.registration_count,updated_at=now();
    return new;
  elsif tg_op = 'DELETE' then
    select count(*)::integer into v_count from public.competition_registrations where competition_id=old.competition_id;
    insert into public.competition_stats(event_id,registration_count,updated_at) values(old.competition_id,v_count,now())
    on conflict(event_id) do update set registration_count=excluded.registration_count,updated_at=now();
    return old;
  end if;
  return null;
end;
$$;
revoke all on function private.guard_and_count_competition_registration() from public, anon, authenticated;
drop trigger if exists guard_and_count_competition_registration on public.competition_registrations;
create trigger guard_and_count_competition_registration after insert or delete on public.competition_registrations
for each row execute function private.guard_and_count_competition_registration();