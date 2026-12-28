begin;
set local lock_timeout = '5s';

-- No initial row: only a verified export can attest to both published seasons.
create table if not exists public.yamal_pitch_revision (
  singleton boolean primary key default true check (singleton),
  digest text not null check (digest ~ '^[0-9a-f]{64}$'),
  checked bigint not null check (checked between 1000000000000 and 9999999999999)
);
alter table public.yamal_pitch_revision enable row level security;
revoke all on public.yamal_pitch_revision from public, anon, authenticated, service_role;
grant select on public.yamal_pitch_revision to anon, authenticated;
grant select, insert, update on public.yamal_pitch_revision to service_role;

drop policy if exists read_pitch_revision on public.yamal_pitch_revision;
create policy read_pitch_revision on public.yamal_pitch_revision
  for select to anon, authenticated, service_role using (true);
drop policy if exists insert_pitch_revision on public.yamal_pitch_revision;
create policy insert_pitch_revision on public.yamal_pitch_revision
  for insert to service_role with check (true);
drop policy if exists update_pitch_revision on public.yamal_pitch_revision;
create policy update_pitch_revision on public.yamal_pitch_revision
  for update to service_role using (true) with check (true);

-- Compare under the row lock, including ON CONFLICT UPDATE. A retry may
-- repeat the exact proof; two different digests cannot share a check time.
create schema if not exists yv_internal;
revoke all on schema yv_internal from public, anon, authenticated, service_role;
create or replace function yv_internal.guard_pitch_revision()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if new.checked < old.checked or (new.checked = old.checked and new.digest <> old.digest) then
    raise exception 'Out-of-order Top Right revision' using errcode = '22023';
  end if;
  return new;
end;
$$;
revoke all on function yv_internal.guard_pitch_revision() from public, anon, authenticated, service_role;
drop trigger if exists guard_pitch_revision on public.yamal_pitch_revision;
create trigger guard_pitch_revision before update on public.yamal_pitch_revision
  for each row execute function yv_internal.guard_pitch_revision();
commit;
