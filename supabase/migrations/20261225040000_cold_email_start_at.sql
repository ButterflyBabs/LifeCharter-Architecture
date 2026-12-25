-- Nothing in the series is sent before this moment (null = no start time).
alter table public.cold_email_settings add column if not exists start_at timestamptz;
