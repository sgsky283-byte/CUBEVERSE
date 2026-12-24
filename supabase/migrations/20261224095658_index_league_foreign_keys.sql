create index if not exists league_members_user_idx on public.league_members(user_id);
create index if not exists leagues_created_by_idx on public.leagues(created_by) where created_by is not null;