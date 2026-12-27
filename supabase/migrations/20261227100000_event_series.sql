-- A series is a run of live events people sign up for once (In Command: Live from the Sacred Middle, 2026-12-27).
-- Each session stays its own event, so reminders and attendance work per date; join_url holds the person's own Zoom link.
alter table public.events add column if not exists series text;
alter table public.event_registrations add column if not exists join_url text;
create index if not exists events_series_idx on public.events (series, starts_at) where series is not null;
