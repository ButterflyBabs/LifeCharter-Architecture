-- The Collective's live room: the host goes live from Zoom into Cloudflare
-- Stream, members watch and comment in the Collective, and each broadcast is
-- kept as a replay. No secret keys are stored: only the public player address.
create table if not exists public.cm_live_room (
  id int primary key default 1 check (id = 1),
  player_host text,
  input_id text,
  title text,
  updated_at timestamptz not null default now()
);

create table if not exists public.cm_live_sessions (
  id uuid primary key default gen_random_uuid(),
  video_uid text not null unique,
  player_host text not null,
  title text not null default 'Live session',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  hidden boolean not null default false
);

create table if not exists public.cm_live_comments (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.cm_live_sessions(id) on delete cascade,
  user_id uuid not null references public.cm_profiles(user_id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists cm_live_comments_session_idx on public.cm_live_comments (session_id, created_at);

alter table public.cm_live_room enable row level security;
alter table public.cm_live_sessions enable row level security;
alter table public.cm_live_comments enable row level security;

create policy cm_live_room_admin on public.cm_live_room for all to authenticated using (cm_is_admin()) with check (cm_is_admin());
create policy cm_live_sessions_select on public.cm_live_sessions for select to authenticated using (cm_in_collective());
create policy cm_live_sessions_update on public.cm_live_sessions for update to authenticated using (cm_is_admin()) with check (cm_is_admin());
create policy cm_live_comments_select on public.cm_live_comments for select to authenticated using (cm_in_collective());
create policy cm_live_comments_insert on public.cm_live_comments for insert to authenticated with check (user_id = auth.uid() and cm_in_collective());
create policy cm_live_comments_delete on public.cm_live_comments for delete to authenticated using (user_id = auth.uid() or cm_is_admin());

alter publication supabase_realtime add table public.cm_live_comments;
