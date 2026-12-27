begin;
set local lock_timeout = '5s';

create table if not exists public.creator_billing (
  user_id uuid not null references auth.users(id) on delete restrict,
  livemode boolean not null,
  customer_id text not null check (customer_id ~ '^cus_[A-Za-z0-9_]+$'),
  revision uuid not null default gen_random_uuid(),
  last_event_id text not null default '',
  verified_price text,
  verified_until bigint not null default 0,
  primary key (user_id, livemode),
  unique (customer_id, livemode),
  check ((verified_until = 0 and verified_price is null) or
         (verified_until > 0 and verified_price is not null))
);
comment on table public.creator_billing is
  'Studio customer ownership and short-lived paid grant (Unix seconds). Reconcile Stripe before account deletion.';

alter table public.creator_billing enable row level security;
revoke all on public.creator_billing from public, anon, authenticated, service_role;
grant select, insert (user_id, livemode, customer_id),
  update (revision, last_event_id, verified_price, verified_until)
  on public.creator_billing to service_role;

commit;
