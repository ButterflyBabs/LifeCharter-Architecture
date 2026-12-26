-- "Go live" from inside the Collective: the host's own browser broadcasts to
-- Cloudflare Stream and records the replay in short parts as it goes, because
-- Cloudflare does not record broadcasts sent this way.
alter table public.cm_live_sessions alter column video_uid drop not null;
alter table public.cm_live_sessions add column if not exists kind text not null default 'stream' check (kind in ('stream', 'browser'));
alter table public.cm_live_sessions add column if not exists heartbeat_at timestamptz;

create table if not exists public.cm_live_parts (
  session_id uuid not null references public.cm_live_sessions(id) on delete cascade,
  seq int not null,
  path text not null,
  seconds numeric not null default 0,
  bytes bigint,
  created_at timestamptz not null default now(),
  primary key (session_id, seq)
);

-- The private go-live link. Row security is on with no policy: only the server reads it.
create table if not exists public.cm_live_secrets (
  id int primary key default 1 check (id = 1),
  publish_url text,
  updated_at timestamptz not null default now()
);

alter table public.cm_live_parts enable row level security;
alter table public.cm_live_secrets enable row level security;

create policy cm_live_parts_select on public.cm_live_parts for select to authenticated using (cm_in_collective());
create policy cm_live_parts_insert on public.cm_live_parts for insert to authenticated with check (cm_is_admin());
create policy cm_live_parts_update on public.cm_live_parts for update to authenticated using (cm_is_admin()) with check (cm_is_admin());
create policy cm_live_parts_delete on public.cm_live_parts for delete to authenticated using (cm_is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('live-replays', 'live-replays', false, 52428800, array['video/mp4', 'video/webm'])
on conflict (id) do nothing;

create policy "cm live replays read" on storage.objects for select to authenticated using (bucket_id = 'live-replays' and public.cm_in_collective());
create policy "cm live replays add" on storage.objects for insert to authenticated with check (bucket_id = 'live-replays' and public.cm_is_admin());
create policy "cm live replays change" on storage.objects for update to authenticated using (bucket_id = 'live-replays' and public.cm_is_admin()) with check (bucket_id = 'live-replays' and public.cm_is_admin());
create policy "cm live replays delete" on storage.objects for delete to authenticated using (bucket_id = 'live-replays' and public.cm_is_admin());
