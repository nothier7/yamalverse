begin;
create table if not exists public.engagement_daily (
  day date not null,
  surface text not null check (surface in ('big-games','opponents','matches','yamal-vs-messi','top-right-lamine','support','other')),
  action text not null check (action in ('filter','compare','preview','copy_link','copy_image','download','share','arrival','match_open','support_click')),
  total bigint not null default 1 check (total > 0),
  primary key (day, surface, action)
);
alter table public.engagement_daily enable row level security;
revoke all on public.engagement_daily from public, anon, authenticated;
grant select, insert, update on public.engagement_daily to service_role;
create or replace function public.record_engagement(p_surface text, p_action text)
returns void language sql security invoker set search_path = ''
as $$
  insert into public.engagement_daily as d (day, surface, action)
  values ((now() at time zone 'UTC')::date, p_surface, p_action)
  on conflict (day, surface, action) do update set total = d.total + 1;
$$;
revoke all on function public.record_engagement(text, text) from public, anon, authenticated;
grant execute on function public.record_engagement(text, text) to service_role;
commit;
