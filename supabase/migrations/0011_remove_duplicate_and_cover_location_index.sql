drop index if exists public.event_rounds_event_round_unique;
create index if not exists record_submissions_location_reviewed_by_idx on public.record_submissions(location_reviewed_by);
