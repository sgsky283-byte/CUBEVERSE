-- CUBEVERSE policy optimization and registration guard.
drop policy if exists "Users create own profile" on public.profiles;
create policy "Users create own profile" on public.profiles
for insert to authenticated
with check ((select auth.uid()) = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

drop policy if exists "Signed-in users register events" on public.competition_registrations;
create policy "Signed-in users register events" on public.competition_registrations
for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.events e
    where e.id = competition_id
      and e.status = 'registration_open'
  )
);

drop policy if exists "Users read own registrations" on public.competition_registrations;
create policy "Users read own registrations" on public.competition_registrations
for select to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users read own submissions" on public.record_submissions;
create policy "Users read own submissions" on public.record_submissions
for select to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users submit own records" on public.record_submissions;
create policy "Users submit own records" on public.record_submissions
for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and status = 'pending'
  and reviewer_id is null
);

drop policy if exists "Reviews are private to reviewer" on public.reviews;
create policy "Reviews are private to reviewer" on public.reviews
for select to authenticated
using ((select auth.uid()) = reviewer_id);

drop policy if exists "Approved records are public" on public.record_submissions;
drop policy if exists "Users read own submissions" on public.record_submissions;
create policy "Approved records and own submissions are readable"
on public.record_submissions for select to anon, authenticated
using (status = 'approved' or (select auth.uid()) = user_id);
