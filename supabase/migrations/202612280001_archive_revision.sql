begin;
set local lock_timeout = '5s';

-- Only a public change marker. Never store the rows, API keys or private
-- metadata here. Each successful statement rotates the same singleton.
create table if not exists public.yamal_archive_revision (
  singleton boolean primary key default true check (singleton),
  revision uuid not null default gen_random_uuid()
);
alter table public.yamal_archive_revision enable row level security;
revoke all on public.yamal_archive_revision from public, anon, authenticated, service_role;
grant select on public.yamal_archive_revision to anon, authenticated;
drop policy if exists read_archive_revision on public.yamal_archive_revision;
create policy read_archive_revision on public.yamal_archive_revision
  for select to anon, authenticated using (true);

-- Keep the elevated function out of the API schemas. No user input, no
-- dynamic SQL and no execute grant needed by match writers.
create schema if not exists yv_internal;
revoke all on schema yv_internal from public, anon, authenticated, service_role;
create or replace function yv_internal.bump_archive_revision()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.yamal_archive_revision set revision = pg_catalog.gen_random_uuid()
    where singleton;
  return null;
end;
$$;
revoke all on function yv_internal.bump_archive_revision() from public, anon, authenticated, service_role;

drop trigger if exists yamal_archive_changed on public.yamal_matches;
create trigger yamal_archive_changed
  after insert or update or delete or truncate on public.yamal_matches
  for each statement execute function yv_internal.bump_archive_revision();

-- Also rotate when reinstalling, since trigger coverage may have lapsed.
insert into public.yamal_archive_revision (singleton) values (true)
  on conflict (singleton) do update set revision = excluded.revision;
commit;
