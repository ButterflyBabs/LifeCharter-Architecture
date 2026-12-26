-- The Collective: a member's saved (bookmarked) posts. Private to the member.
create table if not exists public.cm_saved_posts (
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.cm_posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index if not exists cm_saved_posts_post_idx on public.cm_saved_posts (post_id);
alter table public.cm_saved_posts enable row level security;
create policy cm_saved_posts_select on public.cm_saved_posts for select to authenticated
  using (user_id = (select auth.uid()));
-- The subquery runs under cm_posts' own rules, so a member can only save a post they can read.
create policy cm_saved_posts_insert on public.cm_saved_posts for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.cm_posts p where p.id = post_id));
create policy cm_saved_posts_delete on public.cm_saved_posts for delete to authenticated
  using (user_id = (select auth.uid()));
