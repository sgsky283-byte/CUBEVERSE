-- Prevent self-assigned league scores during registration.
-- Members may provide only the foreign keys; score fields remain database defaults
-- and can be changed only by the admin-authorized update policy.
revoke insert on table public.league_members from public, anon, authenticated;
revoke insert (points, wins, joined_at) on table public.league_members from public, anon, authenticated;
grant insert (league_id, user_id) on table public.league_members to authenticated;
