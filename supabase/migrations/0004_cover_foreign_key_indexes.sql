-- Cover foreign-key lookup paths flagged by the database linter.
create index if not exists announcements_created_by_idx on public.announcements(created_by);
create index if not exists clubs_created_by_idx on public.clubs(created_by);
create index if not exists community_posts_user_idx on public.community_posts(user_id, created_at desc);
create index if not exists competition_registrations_user_idx on public.competition_registrations(user_id);
create index if not exists events_created_by_idx on public.events(created_by);
create index if not exists post_comments_user_idx on public.post_comments(user_id);
create index if not exists record_submissions_reviewer_idx on public.record_submissions(reviewer_id);
create index if not exists reviews_reviewer_idx on public.reviews(reviewer_id);
create index if not exists reviews_submission_idx on public.reviews(submission_id);
create index if not exists teams_created_by_idx on public.teams(created_by);
create index if not exists tutorials_created_by_idx on public.tutorials(created_by);
