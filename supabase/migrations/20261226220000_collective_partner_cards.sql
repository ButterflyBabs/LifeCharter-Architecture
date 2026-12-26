-- Explore cards can now live on Home or on the Partners page.
alter table public.cm_discover_cards
  add column if not exists placement text not null default 'home' check (placement in ('home', 'partners'));
