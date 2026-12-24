-- The owner's private Telegram bot (Eloise): which one Telegram account may talk to the assistant, and which
-- Telegram updates were already handled (Telegram repeats an update when it is unsure we got it).
-- Service role only (RLS on, no policies). The bot token is NOT here: it is the TELEGRAM_BOT_TOKEN setting in Vercel.
create table if not exists public.telegram_links (
  master_plan_id uuid primary key references public.client_master_plans(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  bot_name text not null,
  bot_username text not null,
  telegram_user_id bigint unique,
  link_code_hash text,
  link_code_expires_at timestamptz,
  linked_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.telegram_links enable row level security;

create table if not exists public.telegram_updates (
  update_id bigint primary key,
  created_at timestamptz not null default now()
);
create index if not exists telegram_updates_created_idx on public.telegram_updates (created_at);
alter table public.telegram_updates enable row level security;
