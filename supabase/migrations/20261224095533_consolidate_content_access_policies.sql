drop policy if exists "Admins manage tutorials" on public.tutorials;
drop policy if exists "Published tutorials are public" on public.tutorials;
create policy "Published tutorials or admin can read" on public.tutorials
for select to anon, authenticated
using (published = true or exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy "Admins insert tutorials" on public.tutorials
for insert to authenticated with check (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy "Admins update tutorials" on public.tutorials
for update to authenticated using (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy "Admins delete tutorials" on public.tutorials
for delete to authenticated using (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));

drop policy if exists "Admins manage announcements" on public.announcements;
drop policy if exists "Published announcements are public" on public.announcements;
create policy "Published announcements or admin can read" on public.announcements
for select to anon, authenticated
using ((published_at is not null and published_at <= now()) or exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy "Admins insert announcements" on public.announcements
for insert to authenticated with check (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy "Admins update announcements" on public.announcements
for update to authenticated using (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
create policy "Admins delete announcements" on public.announcements
for delete to authenticated using (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));

drop policy if exists "Moderators read all community posts" on public.community_posts;
drop policy if exists "Moderators review community posts" on public.community_posts;
drop policy if exists "Published posts and own posts are readable" on public.community_posts;
create policy "Published own or moderator posts are readable" on public.community_posts
for select to anon, authenticated
using (status='published' or (select auth.uid())=user_id or exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role in ('admin','moderator')));
drop policy if exists "Users edit only their pending posts" on public.community_posts;
create policy "Owners edit pending posts and moderators review" on public.community_posts
for update to authenticated
using (((select auth.uid())=user_id and status='pending') or exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role in ('admin','moderator')))
with check (((select auth.uid())=user_id and status='pending') or exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role in ('admin','moderator')));
revoke update on public.community_posts from authenticated;
grant update (body, updated_at, status) on public.community_posts to authenticated;