begin;
set local lock_timeout = '5s';

create table if not exists public.creator_waitlist (
  email text primary key check (
    email = lower(btrim(email)) and octet_length(email) between 6 and 254
    and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
  ),
  consented_at timestamptz not null default now()
);
comment on table public.creator_waitlist is
  'Opt-ins for Creator Studio launch updates only. No automatic mailing or verified address status.';

alter table public.creator_waitlist enable row level security;
revoke all on public.creator_waitlist from public, anon, authenticated, service_role;
grant select, insert on public.creator_waitlist to service_role;

commit;
