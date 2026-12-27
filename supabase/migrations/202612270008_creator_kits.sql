begin;
set local lock_timeout = '5s';

create table public.creator_kits (
  user_id uuid not null references auth.users(id) on delete cascade,
  slot smallint not null check (slot between 1 and 3),
  name text not null check (length(btrim(name)) between 1 and 30),
  brand jsonb not null check (jsonb_typeof(brand) = 'object' and octet_length(brand::text) < 74000),
  locale text not null check (locale in ('en','es','fr','pt','ca')),
  updated_at timestamptz not null default now(),
  primary key (user_id,slot)
);
alter table public.creator_kits enable row level security;
revoke all on public.creator_kits from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.creator_kits to service_role;

-- User clients never receive direct bucket privileges. Restrictive policies
-- also fence this bucket off from preexisting broad access to other assets.
insert into storage.buckets (id,name,public,allowed_mime_types,file_size_limit)
values ('creator-packs','creator-packs',false,array['application/zip'],50000000);
create policy creator_packs_server_only on storage.objects as restrictive
  for all to anon, authenticated
  using (bucket_id <> 'creator-packs') with check (bucket_id <> 'creator-packs');
create policy creator_bucket_server_only on storage.buckets as restrictive
  for all to anon, authenticated
  using (id <> 'creator-packs') with check (id <> 'creator-packs');

commit;
