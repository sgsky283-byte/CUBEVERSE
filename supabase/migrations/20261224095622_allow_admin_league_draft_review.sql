drop policy if exists "Published leagues are public" on public.leagues;
create policy "Published leagues are public" on public.leagues
for select to anon,authenticated
using (status <> 'draft' or exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));