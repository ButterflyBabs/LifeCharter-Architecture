-- The LCCS Feature Directory, moved inside the Command Suite (Babs, 2026-12-24). Private to the Alignment Architect.
-- Service role only (RLS on, no policies).
create table if not exists public.feature_directory (
  id uuid primary key default gen_random_uuid(),
  master_plan_id uuid not null references public.client_master_plans(id) on delete cascade,
  name text not null,
  area text not null,
  location text not null default '',
  what text not null default '',
  ai text not null default 'No' check (ai in ('Yes', 'Partial', 'No')),
  ai_note text not null default '',
  updated_by text not null default 'Babs',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists feature_directory_name_idx on public.feature_directory (master_plan_id, lower(name));
alter table public.feature_directory enable row level security;
comment on table public.feature_directory is 'RULE (Babs, 2026-12-24): only Babs, or Eloise with Babs''s approval, changes these rows. Never write here from a script or another assistant, and never from an individual client''s account.';
