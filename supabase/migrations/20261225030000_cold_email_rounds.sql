-- A second round of the cold email series to people who already had the first one, and a hold that stops sends while replies are still read.
alter table public.cold_email_sends add column if not exists round int not null default 1;
alter table public.cold_email_settings add column if not exists round int not null default 1;
alter table public.cold_email_settings add column if not exists hold boolean not null default false;
create unique index if not exists cold_email_sends_card_step_round on public.cold_email_sends (card_id, step, round);
alter table public.cold_email_sends drop constraint if exists cold_email_sends_card_id_step_key;

-- The wording report covers the current round only, so new letters are never mixed with an earlier round's.
create or replace function public.cold_email_variant_report(p_plan uuid, p_event uuid default null)
returns table(variant text, people bigint, emails_sent bigint, replies bigint, stops bigint, registered bigint, attended bigint)
language sql stable security definer set search_path to 'public' as $$
  with cur as (
    select coalesce((select round from cold_email_settings where master_plan_id = p_plan), 1) round
  ), em as (
    select s.card_id, min(s.variant) variant, count(*) n, max(lower(s.to_email)) email, min(s.sent_at) since
    from cold_email_sends s, cur
    where s.master_plan_id = p_plan and s.status = 'sent' and s.variant is not null and s.round = cur.round
    group by s.card_id
  ), st as (
    select c.id card_id, g.key stage_key from dm_cards c join dm_stages g on g.id = c.stage_id
  )
  select em.variant,
    count(*),
    coalesce(sum(em.n), 0)::bigint,
    count(*) filter (where exists (select 1 from cold_email_replies r where r.card_id = em.card_id and r.kind = 'reply' and r.received_at >= em.since)),
    count(*) filter (where exists (select 1 from cold_email_replies r where r.card_id = em.card_id and r.kind = 'stop' and r.received_at >= em.since)),
    count(*) filter (where (p_event is not null and exists (select 1 from event_registrations g where g.event_id = p_event and lower(g.email) = em.email))
      or exists (select 1 from st where st.card_id = em.card_id and st.stage_key in ('registered','attended','no_show','booked','client'))),
    count(*) filter (where (p_event is not null and exists (select 1 from event_registrations g where g.event_id = p_event and lower(g.email) = em.email and g.attended))
      or exists (select 1 from st where st.card_id = em.card_id and st.stage_key = 'attended'))
  from em group by em.variant order by em.variant;
$$;
revoke execute on function public.cold_email_variant_report(uuid, uuid) from public, anon, authenticated;
grant execute on function public.cold_email_variant_report(uuid, uuid) to service_role;
