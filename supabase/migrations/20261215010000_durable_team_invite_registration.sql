-- Durable OTP registration pinning.
-- Apply only after validating this migration in a disposable/staging Supabase project.
-- This file is intentionally not applied to any remote database by this change.

create table if not exists public.team_invite_registrations (
  invite_id uuid primary key references public.team_invites(id) on delete cascade,
  reservation_id uuid not null unique,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  email text not null unique,
  state text not null default 'pending'
    check (state in ('pending', 'committed')),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

alter table public.team_invite_registrations enable row level security;
revoke all on table public.team_invite_registrations from public, anon, authenticated;
grant select, insert, update, delete on table public.team_invite_registrations to service_role;

-- Preserve recoverable v9 registrations whose reservation is still current or
-- whose invitation was already consumed by that exact reservation.
insert into public.team_invite_registrations(invite_id, reservation_id, user_id, email, state)
select
  i.id,
  (u.raw_app_meta_data ->> 'invite_reservation_id')::uuid,
  u.id,
  pg_catalog.lower(u.email),
  case when i.used_at is not null then 'committed' else 'pending' end
from auth.users u
join public.team_invites i
  on i.id = (u.raw_app_meta_data ->> 'invite_id')::uuid
where u.email is not null
  and u.raw_app_meta_data ->> 'registration_flow' = 'juicy-auth-otp-v9'
  and (u.raw_app_meta_data ->> 'invite_id') ~* '^[0-9a-f-]{36}create or replace function public.pin_team_invite_registration(
  p_invite_id uuid,
  p_reservation_id uuid,
  p_user_id uuid,
  p_email text
) returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_invite_id is null or p_reservation_id is null or p_user_id is null
     or p_email is null or pg_catalog.length(pg_catalog.trim(p_email)) = 0 then
    return false;
  end if;

  -- Serialize pinning with reservation takeover by locking the invite row first.
  perform 1 from public.team_invites i
   where i.id = p_invite_id
     and (
       (i.reservation_id = p_reservation_id and i.used_at is null)
       or (i.used_at is not null and i.consumed_by = p_reservation_id)
     )
   for update;
  if not found then
    return false;
  end if;

  insert into public.team_invite_registrations(invite_id, reservation_id, user_id, email)
  values (p_invite_id, p_reservation_id, p_user_id, pg_catalog.lower(pg_catalog.trim(p_email)))
  on conflict (invite_id) do nothing;

  return exists (
    select 1
      from public.team_invite_registrations r
     where r.invite_id = p_invite_id
       and r.reservation_id = p_reservation_id
       and r.user_id = p_user_id
       and r.email = pg_catalog.lower(pg_catalog.trim(p_email))
  );
end;
$function$;

create or replace function public.reserve_team_invite(
  p_code_hash text,
  p_reservation_id uuid
) returns table(invite_id uuid, project_id uuid, role text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_invite public.team_invites%rowtype;
begin
  if p_reservation_id is null or p_code_hash is null or pg_catalog.length(p_code_hash) <> 64 then
    return;
  end if;

  -- Lock first, then inspect the durable pin in a fresh statement snapshot.
  select i.* into v_invite
    from public.team_invites i
   where i.code_hash = p_code_hash
   for update;

  if not found then
    return;
  end if;

  if v_invite.used_at is not null
     or v_invite.expires_at <= pg_catalog.now()
     or exists (
       select 1 from public.team_invite_registrations r
        where r.invite_id = v_invite.id
     )
     or not (
       v_invite.reservation_id = p_reservation_id
       or v_invite.reservation_id is null
       or v_invite.reserved_at < pg_catalog.now() - interval '2 minutes'
     ) then
    return;
  end if;

  update public.team_invites i
     set reservation_id = p_reservation_id,
         reserved_at = pg_catalog.now()
   where i.id = v_invite.id;

  invite_id := v_invite.id;
  project_id := v_invite.project_id;
  role := v_invite.role;
  return next;
end;
$function$;

create or replace function public.commit_team_invite(
  p_invite_id uuid,
  p_reservation_id uuid
) returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_rows integer;
begin
  if p_invite_id is null or p_reservation_id is null then
    return false;
  end if;

  if exists (
    select 1 from public.team_invites i
     where i.id = p_invite_id
       and i.used_at is not null
       and i.consumed_by = p_reservation_id
  ) and exists (
    select 1 from public.team_invite_registrations r
     where r.invite_id = p_invite_id
       and r.reservation_id = p_reservation_id
  ) then
    update public.team_invite_registrations
       set state = 'committed', updated_at = pg_catalog.now()
     where invite_id = p_invite_id and reservation_id = p_reservation_id;
    return true;
  end if;

  update public.team_invites i
     set used_at = pg_catalog.now(),
         consumed_by = p_reservation_id,
         reservation_id = null,
         reserved_at = null
   where i.id = p_invite_id
     and i.reservation_id = p_reservation_id
     and i.used_at is null
     and exists (
       select 1 from public.team_invite_registrations r
        where r.invite_id = i.id
          and r.reservation_id = p_reservation_id
     );

  get diagnostics v_rows = row_count;
  if v_rows = 1 then
    update public.team_invite_registrations
       set state = 'committed', updated_at = pg_catalog.now()
     where invite_id = p_invite_id and reservation_id = p_reservation_id;
  end if;
  return v_rows = 1;
end;
$function$;

create or replace function public.release_team_invite(
  p_invite_id uuid,
  p_reservation_id uuid
) returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_rows integer;
begin
  update public.team_invites i
     set reservation_id = null,
         reserved_at = null
   where i.id = p_invite_id
     and i.reservation_id = p_reservation_id
     and i.used_at is null
     and not exists (
       select 1 from public.team_invite_registrations r
        where r.invite_id = i.id
     );

  get diagnostics v_rows = row_count;
  return v_rows = 1;
end;
$function$;

revoke all on function public.pin_team_invite_registration(uuid, uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.reserve_team_invite(text, uuid) from public, anon, authenticated;
revoke all on function public.commit_team_invite(uuid, uuid) from public, anon, authenticated;
revoke all on function public.release_team_invite(uuid, uuid) from public, anon, authenticated;

grant execute on function public.pin_team_invite_registration(uuid, uuid, uuid, text) to service_role;
grant execute on function public.reserve_team_invite(text, uuid) to service_role;
grant execute on function public.commit_team_invite(uuid, uuid) to service_role;
grant execute on function public.release_team_invite(uuid, uuid) to service_role;

  and (u.raw_app_meta_data ->> 'invite_reservation_id') ~* '^[0-9a-f-]{36}create or replace function public.pin_team_invite_registration(
  p_invite_id uuid,
  p_reservation_id uuid,
  p_user_id uuid,
  p_email text
) returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_invite_id is null or p_reservation_id is null or p_user_id is null
     or p_email is null or pg_catalog.length(pg_catalog.trim(p_email)) = 0 then
    return false;
  end if;

  -- Serialize pinning with reservation takeover by locking the invite row first.
  perform 1 from public.team_invites i
   where i.id = p_invite_id
     and (
       (i.reservation_id = p_reservation_id and i.used_at is null)
       or (i.used_at is not null and i.consumed_by = p_reservation_id)
     )
   for update;
  if not found then
    return false;
  end if;

  insert into public.team_invite_registrations(invite_id, reservation_id, user_id, email)
  values (p_invite_id, p_reservation_id, p_user_id, pg_catalog.lower(pg_catalog.trim(p_email)))
  on conflict (invite_id) do nothing;

  return exists (
    select 1
      from public.team_invite_registrations r
     where r.invite_id = p_invite_id
       and r.reservation_id = p_reservation_id
       and r.user_id = p_user_id
       and r.email = pg_catalog.lower(pg_catalog.trim(p_email))
  );
end;
$function$;

create or replace function public.reserve_team_invite(
  p_code_hash text,
  p_reservation_id uuid
) returns table(invite_id uuid, project_id uuid, role text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_invite public.team_invites%rowtype;
begin
  if p_reservation_id is null or p_code_hash is null or pg_catalog.length(p_code_hash) <> 64 then
    return;
  end if;

  -- Lock first, then inspect the durable pin in a fresh statement snapshot.
  select i.* into v_invite
    from public.team_invites i
   where i.code_hash = p_code_hash
   for update;

  if not found or v_invite.used_at is not null
     or v_invite.expires_at <= pg_catalog.now()
     or exists (
       select 1 from public.team_invite_registrations r
        where r.invite_id = v_invite.id
     )
     or not (
       v_invite.reservation_id = p_reservation_id
       or v_invite.reservation_id is null
       or v_invite.reserved_at < pg_catalog.now() - interval '2 minutes'
     ) then
    return;
  end if;

  update public.team_invites i
     set reservation_id = p_reservation_id,
         reserved_at = pg_catalog.now()
   where i.id = v_invite.id;

  invite_id := v_invite.id;
  project_id := v_invite.project_id;
  role := v_invite.role;
  return next;
end;
$function$;

create or replace function public.commit_team_invite(
  p_invite_id uuid,
  p_reservation_id uuid
) returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_rows integer;
begin
  if p_invite_id is null or p_reservation_id is null then
    return false;
  end if;

  if exists (
    select 1 from public.team_invites i
     where i.id = p_invite_id
       and i.used_at is not null
       and i.consumed_by = p_reservation_id
  ) and exists (
    select 1 from public.team_invite_registrations r
     where r.invite_id = p_invite_id
       and r.reservation_id = p_reservation_id
  ) then
    update public.team_invite_registrations
       set state = 'committed', updated_at = pg_catalog.now()
     where invite_id = p_invite_id and reservation_id = p_reservation_id;
    return true;
  end if;

  update public.team_invites i
     set used_at = pg_catalog.now(),
         consumed_by = p_reservation_id,
         reservation_id = null,
         reserved_at = null
   where i.id = p_invite_id
     and i.reservation_id = p_reservation_id
     and i.used_at is null
     and exists (
       select 1 from public.team_invite_registrations r
        where r.invite_id = i.id
          and r.reservation_id = p_reservation_id
     );

  get diagnostics v_rows = row_count;
  if v_rows = 1 then
    update public.team_invite_registrations
       set state = 'committed', updated_at = pg_catalog.now()
     where invite_id = p_invite_id and reservation_id = p_reservation_id;
  end if;
  return v_rows = 1;
end;
$function$;

create or replace function public.release_team_invite(
  p_invite_id uuid,
  p_reservation_id uuid
) returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_rows integer;
begin
  update public.team_invites i
     set reservation_id = null,
         reserved_at = null
   where i.id = p_invite_id
     and i.reservation_id = p_reservation_id
     and i.used_at is null
     and not exists (
       select 1 from public.team_invite_registrations r
        where r.invite_id = i.id
     );

  get diagnostics v_rows = row_count;
  return v_rows = 1;
end;
$function$;

revoke all on function public.pin_team_invite_registration(uuid, uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.reserve_team_invite(text, uuid) from public, anon, authenticated;
revoke all on function public.commit_team_invite(uuid, uuid) from public, anon, authenticated;
revoke all on function public.release_team_invite(uuid, uuid) from public, anon, authenticated;

grant execute on function public.pin_team_invite_registration(uuid, uuid, uuid, text) to service_role;
grant execute on function public.reserve_team_invite(text, uuid) to service_role;
grant execute on function public.commit_team_invite(uuid, uuid) to service_role;
grant execute on function public.release_team_invite(uuid, uuid) to service_role;

  and (
    (i.used_at is null and i.reservation_id = (u.raw_app_meta_data ->> 'invite_reservation_id')::uuid)
    or (i.used_at is not null and i.consumed_by = (u.raw_app_meta_data ->> 'invite_reservation_id')::uuid)
  )
on conflict do nothing;

create or replace function public.pin_team_invite_registration(
  p_invite_id uuid,
  p_reservation_id uuid,
  p_user_id uuid,
  p_email text
) returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_invite_id is null or p_reservation_id is null or p_user_id is null
     or p_email is null or pg_catalog.length(pg_catalog.trim(p_email)) = 0 then
    return false;
  end if;

  -- Serialize pinning with reservation takeover by locking the invite row first.
  perform 1 from public.team_invites i
   where i.id = p_invite_id
     and (
       (i.reservation_id = p_reservation_id and i.used_at is null)
       or (i.used_at is not null and i.consumed_by = p_reservation_id)
     )
   for update;
  if not found then
    return false;
  end if;

  insert into public.team_invite_registrations(invite_id, reservation_id, user_id, email)
  values (p_invite_id, p_reservation_id, p_user_id, pg_catalog.lower(pg_catalog.trim(p_email)))
  on conflict (invite_id) do nothing;

  return exists (
    select 1
      from public.team_invite_registrations r
     where r.invite_id = p_invite_id
       and r.reservation_id = p_reservation_id
       and r.user_id = p_user_id
       and r.email = pg_catalog.lower(pg_catalog.trim(p_email))
  );
end;
$function$;

create or replace function public.reserve_team_invite(
  p_code_hash text,
  p_reservation_id uuid
) returns table(invite_id uuid, project_id uuid, role text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_invite public.team_invites%rowtype;
begin
  if p_reservation_id is null or p_code_hash is null or pg_catalog.length(p_code_hash) <> 64 then
    return;
  end if;

  -- Lock first, then inspect the durable pin in a fresh statement snapshot.
  select i.* into v_invite
    from public.team_invites i
   where i.code_hash = p_code_hash
   for update;

  if not found or v_invite.used_at is not null
     or v_invite.expires_at <= pg_catalog.now()
     or exists (
       select 1 from public.team_invite_registrations r
        where r.invite_id = v_invite.id
     )
     or not (
       v_invite.reservation_id = p_reservation_id
       or v_invite.reservation_id is null
       or v_invite.reserved_at < pg_catalog.now() - interval '2 minutes'
     ) then
    return;
  end if;

  update public.team_invites i
     set reservation_id = p_reservation_id,
         reserved_at = pg_catalog.now()
   where i.id = v_invite.id;

  invite_id := v_invite.id;
  project_id := v_invite.project_id;
  role := v_invite.role;
  return next;
end;
$function$;

create or replace function public.commit_team_invite(
  p_invite_id uuid,
  p_reservation_id uuid
) returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_rows integer;
begin
  if p_invite_id is null or p_reservation_id is null then
    return false;
  end if;

  if exists (
    select 1 from public.team_invites i
     where i.id = p_invite_id
       and i.used_at is not null
       and i.consumed_by = p_reservation_id
  ) and exists (
    select 1 from public.team_invite_registrations r
     where r.invite_id = p_invite_id
       and r.reservation_id = p_reservation_id
  ) then
    update public.team_invite_registrations
       set state = 'committed', updated_at = pg_catalog.now()
     where invite_id = p_invite_id and reservation_id = p_reservation_id;
    return true;
  end if;

  update public.team_invites i
     set used_at = pg_catalog.now(),
         consumed_by = p_reservation_id,
         reservation_id = null,
         reserved_at = null
   where i.id = p_invite_id
     and i.reservation_id = p_reservation_id
     and i.used_at is null
     and exists (
       select 1 from public.team_invite_registrations r
        where r.invite_id = i.id
          and r.reservation_id = p_reservation_id
     );

  get diagnostics v_rows = row_count;
  if v_rows = 1 then
    update public.team_invite_registrations
       set state = 'committed', updated_at = pg_catalog.now()
     where invite_id = p_invite_id and reservation_id = p_reservation_id;
  end if;
  return v_rows = 1;
end;
$function$;

create or replace function public.release_team_invite(
  p_invite_id uuid,
  p_reservation_id uuid
) returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_rows integer;
begin
  update public.team_invites i
     set reservation_id = null,
         reserved_at = null
   where i.id = p_invite_id
     and i.reservation_id = p_reservation_id
     and i.used_at is null
     and not exists (
       select 1 from public.team_invite_registrations r
        where r.invite_id = i.id
     );

  get diagnostics v_rows = row_count;
  return v_rows = 1;
end;
$function$;

revoke all on function public.pin_team_invite_registration(uuid, uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.reserve_team_invite(text, uuid) from public, anon, authenticated;
revoke all on function public.commit_team_invite(uuid, uuid) from public, anon, authenticated;
revoke all on function public.release_team_invite(uuid, uuid) from public, anon, authenticated;

grant execute on function public.pin_team_invite_registration(uuid, uuid, uuid, text) to service_role;
grant execute on function public.reserve_team_invite(text, uuid) to service_role;
grant execute on function public.commit_team_invite(uuid, uuid) to service_role;
grant execute on function public.release_team_invite(uuid, uuid) to service_role;
