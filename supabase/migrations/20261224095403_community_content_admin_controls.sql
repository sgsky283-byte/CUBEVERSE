grant insert, update, delete on public.tutorials to authenticated;
grant insert, update, delete on public.announcements to authenticated;

drop policy if exists "Admins manage tutorials" on public.tutorials;
create policy "Admins manage tutorials" on public.tutorials
for all to authenticated
using (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));

drop policy if exists "Admins manage announcements" on public.announcements;
create policy "Admins manage announcements" on public.announcements
for all to authenticated
using (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));

drop policy if exists "Moderators read all community posts" on public.community_posts;
create policy "Moderators read all community posts" on public.community_posts
for select to authenticated
using (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role in ('admin','moderator')));

drop policy if exists "Moderators review community posts" on public.community_posts;
create policy "Moderators review community posts" on public.community_posts
for update to authenticated
using (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role in ('admin','moderator')))
with check (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role in ('admin','moderator')));

drop policy if exists "Moderators remove community posts" on public.community_posts;
create policy "Moderators remove community posts" on public.community_posts
for delete to authenticated
using (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role in ('admin','moderator')));

create index if not exists community_posts_pending_idx
on public.community_posts(status, created_at desc)
where status in ('pending','hidden');