-- Durable OTP registration pinning and pending-account isolation.
-- Validate in a disposable/staging Supabase project before any production use.
-- This migration has not been applied to any remote database.

create table if not exists public.team_invite_registrations (
  invite_id uuid primary key references public.team_invites(id) on delete cascade,
  reservation_id uuid not null unique,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  email text not null unique,
  project_id uuid not null references public.projects(id),
  role text not null check (role in ('developer','administrador','parceiro','membro')),
  display_name text not null,
  state text not null default 'pending' check (state in ('pending', 'committed')),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

alter table public.team_invite_registrations enable row level security;
revoke all on table public.team_invite_registrations from public, anon, authenticated;
grant select, insert, update, delete on table public.team_invite_registrations to service_role;

-- Evaluate the invite state from trusted JWT app_metadata under a definer context.
-- This prevents direct Supabase Auth sessions from bypassing the Edge Function gate.
create or replace function public.jwt_invite_is_committed()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_metadata jsonb := coalesce(auth.jwt() -> 'app_metadata', '{}'::jsonb);
  v_flow text := v_metadata ->> 'registration_flow';
  v_invite_id text := v_metadata ->> 'invite_id';
  v_reservation_id text := v_metadata ->> 'invite_reservation_id';
begin
  if v_flow is null or v_flow not in ('juicy-auth-otp-v9', 'juicy-auth-otp-v10') then
    return true;
  end if;
  if v_invite_id is null or v_reservation_id is null then
    return false;
  end if;

  -- v10 must bind the committed invitation to this exact Auth user.
  if v_flow = 'juicy-auth-otp-v10' then
    return exists (
      select 1
        from public.team_invites i
        join public.team_invite_registrations r on r.invite_id = i.id
       where i.id::text = v_invite_id
         and i.used_at is not null
         and i.consumed_by::text = v_reservation_id
         and r.reservation_id::text = v_reservation_id
         and r.user_id = (select auth.uid())
         and r.state = 'committed'
    );
  end if;

  -- v9 accounts predate the durable registration table. Preserve their
  -- compatibility path while still requiring the exact consumed reservation.
  return exists (
    select 1 from public.team_invites i
     where i.id::text = v_invite_id
       and i.used_at is not null
       and i.consumed_by::text = v_reservation_id
  );
end;
$function$;

revoke all on function public.jwt_invite_is_committed() from public, anon;
grant execute on function public.jwt_invite_is_committed() to authenticated, service_role;

-- Project and profile access require an active profile and a committed invite.
drop policy if exists "Project members can read their project" on public.projects;
create policy "Project members can read their project" on public.projects
  for select to authenticated
  using (active = true
    and id = nullif(((auth.jwt() -> 'app_metadata') ->> 'project_id'), '')::uuid
    and public.jwt_invite_is_committed()
    and exists (select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.project_id = projects.id and p.active = true));

drop policy if exists "Members can read profiles in their project" on public.profiles;
create policy "Members can read profiles in their project" on public.profiles
  for select to authenticated
  using (active = true
    and project_id = nullif(((auth.jwt() -> 'app_metadata') ->> 'project_id'), '')::uuid
    and public.jwt_invite_is_committed());

drop policy if exists "Members can update their own display name" on public.profiles;
create policy "Members can update their own display name" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) and active = true
    and project_id = nullif(((auth.jwt() -> 'app_metadata') ->> 'project_id'), '')::uuid
    and public.jwt_invite_is_committed())
  with check (id = (select auth.uid()) and active = true
    and project_id = nullif(((auth.jwt() -> 'app_metadata') ->> 'project_id'), '')::uuid
    and public.jwt_invite_is_committed());


-- RLS policies restrict rows, not columns. Keep profile self-service writes
-- limited to the one field named by the policy; service_role retains its own grants.
revoke insert, update, delete on table public.profiles from public, anon, authenticated;

-- Also remove any pre-existing column-level INSERT/UPDATE grants. A table-level
-- REVOKE does not cancel column-level privileges that may have been granted earlier.
do $block$
declare
  v_columns text;
begin
  select pg_catalog.string_agg(pg_catalog.format('%I', column_name), ', ')
    into v_columns
    from information_schema.columns
   where table_schema = 'public' and table_name = 'profiles';
  if v_columns is not null then
    execute pg_catalog.format(
      'revoke insert (%1$s), update (%1$s) on table public.profiles from public, anon, authenticated',
      v_columns
    );
  end if;
end;
$block$;

grant update (display_name) on table public.profiles to authenticated;

-- Restrictive guards are intentional: permissive PostgreSQL policies are OR-combined.
-- Replacing only a known policy name is not sufficient if another permissive policy
-- also grants access. These guards AND the invite/profile condition with every
-- applicable authenticated policy while preserving the repository's existing grants.
drop policy if exists "OTP committed invite guard projects" on public.projects;
create policy "OTP committed invite guard projects" on public.projects
  as restrictive for select to authenticated
  using (active = true
    and id = nullif(((auth.jwt() -> 'app_metadata') ->> 'project_id'), '')::uuid
    and public.jwt_invite_is_committed()
    and exists (select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.project_id = projects.id and p.active = true));

-- SECURITY DEFINER avoids recursive evaluation of profiles RLS while checking
-- the caller's live membership state (not merely the target row's state).
create or replace function public.jwt_active_profile_matches_project()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.profiles p
     where p.id = (select auth.uid())
       and p.active = true
       and p.project_id = nullif(((auth.jwt() -> 'app_metadata') ->> 'project_id'), '')::uuid
  );
$function$;
revoke all on function public.jwt_active_profile_matches_project() from public, anon;
grant execute on function public.jwt_active_profile_matches_project() to authenticated, service_role;

drop policy if exists "OTP committed invite guard profiles select" on public.profiles;
create policy "OTP committed invite guard profiles select" on public.profiles
  as restrictive for select to authenticated
  using (active = true
    and project_id = nullif(((auth.jwt() -> 'app_metadata') ->> 'project_id'), '')::uuid
    and public.jwt_invite_is_committed()
    and public.jwt_active_profile_matches_project());

drop policy if exists "OTP committed invite guard profiles update" on public.profiles;
create policy "OTP committed invite guard profiles update" on public.profiles
  as restrictive for update to authenticated
  using (id = (select auth.uid()) and active = true
    and project_id = nullif(((auth.jwt() -> 'app_metadata') ->> 'project_id'), '')::uuid
    and public.jwt_invite_is_committed())
  with check (id = (select auth.uid()) and active = true
    and project_id = nullif(((auth.jwt() -> 'app_metadata') ->> 'project_id'), '')::uuid
    and public.jwt_invite_is_committed());

create or replace function public.pin_team_invite_registration(
  p_invite_id uuid, p_reservation_id uuid, p_user_id uuid, p_email text,
  p_project_id uuid, p_role text, p_display_name text
) returns boolean
language plpgsql security definer set search_path = ''
as $function$
begin
  if p_invite_id is null or p_reservation_id is null or p_user_id is null
     or p_email is null or pg_catalog.length(pg_catalog.btrim(p_email)) = 0
     or p_project_id is null or p_role is null or p_role not in ('developer','administrador','parceiro','membro')
     or p_display_name is null or pg_catalog.length(pg_catalog.btrim(p_display_name)) < 2 then
    return false;
  end if;

  -- Lock the same invite row as reserve_team_invite to serialize pin vs takeover.
  perform 1 from public.team_invites i
   where i.id = p_invite_id and i.project_id = p_project_id and i.role = p_role
     and ((i.reservation_id = p_reservation_id and i.used_at is null
           and i.expires_at > pg_catalog.now())
       or (i.used_at is not null and i.consumed_by = p_reservation_id))
     and exists (select 1 from public.projects p where p.id = p_project_id and p.active = true)
     and exists (select 1 from auth.users u
       where u.id = p_user_id
         and pg_catalog.lower(u.email) = pg_catalog.lower(pg_catalog.btrim(p_email))
         and u.raw_app_meta_data ->> 'invite_id' = p_invite_id::text
         and u.raw_app_meta_data ->> 'invite_reservation_id' = p_reservation_id::text
         and u.raw_app_meta_data ->> 'registration_flow' in ('juicy-auth-otp-v9','juicy-auth-otp-v10'))
   for update;
  if not found then return false; end if;

  insert into public.team_invite_registrations(invite_id, reservation_id, user_id, email, project_id, role, display_name)
  values (p_invite_id, p_reservation_id, p_user_id, pg_catalog.lower(pg_catalog.btrim(p_email)),
          p_project_id, p_role, pg_catalog.btrim(p_display_name))
  on conflict (invite_id) do nothing;

  return exists (select 1 from public.team_invite_registrations r
    where r.invite_id = p_invite_id and r.reservation_id = p_reservation_id
      and r.user_id = p_user_id and r.email = pg_catalog.lower(pg_catalog.btrim(p_email))
      and r.project_id = p_project_id and r.role = p_role
      and r.display_name = pg_catalog.btrim(p_display_name));
end;
$function$;

-- Reconcile an Auth account created successfully when the client received an
-- ambiguous createUser response and the durable registration pin was not written.
-- This lookup is server-only; it returns no password, token, or user-editable claims.
create or replace function public.find_otp_registration_by_email(p_email text)
returns table(user_id uuid, invite_id text, reservation_id text)
language sql
stable
security definer
set search_path = ''
as $function$
  select u.id,
         u.raw_app_meta_data ->> 'invite_id',
         u.raw_app_meta_data ->> 'invite_reservation_id'
    from auth.users u
   where pg_catalog.lower(u.email) = pg_catalog.lower(pg_catalog.btrim(p_email))
     and u.raw_app_meta_data ->> 'registration_flow' = 'juicy-auth-otp-v10'
     and u.raw_app_meta_data ->> 'invite_id' is not null
     and u.raw_app_meta_data ->> 'invite_reservation_id' is not null
   limit 1;
$function$;

revoke all on function public.find_otp_registration_by_email(text) from public, anon, authenticated;
grant execute on function public.find_otp_registration_by_email(text) to service_role;

create or replace function public.reserve_team_invite(
  p_code_hash text, p_reservation_id uuid
) returns table(invite_id uuid, project_id uuid, role text)
language plpgsql security definer set search_path = ''
as $function$
declare v_invite public.team_invites%rowtype;
begin
  if p_reservation_id is null or p_code_hash is null or pg_catalog.length(p_code_hash) <> 64 then return; end if;
  select i.* into v_invite from public.team_invites i
   where i.code_hash = p_code_hash order by i.created_at desc limit 1 for update;
  if not found then return; end if;
  if v_invite.used_at is not null or v_invite.expires_at <= pg_catalog.now()
     or exists (select 1 from public.team_invite_registrations r where r.invite_id = v_invite.id)
     or not (v_invite.reservation_id = p_reservation_id or v_invite.reservation_id is null
       or v_invite.reserved_at < pg_catalog.now() - interval '2 minutes') then return; end if;
  update public.team_invites i set reservation_id = p_reservation_id, reserved_at = pg_catalog.now()
   where i.id = v_invite.id;
  invite_id := v_invite.id; project_id := v_invite.project_id; role := v_invite.role;
  return next;
end;
$function$;

create or replace function public.commit_team_invite(
  p_invite_id uuid, p_reservation_id uuid
) returns boolean
language plpgsql security definer set search_path = ''
as $function$
declare v_rows integer;
begin
  if p_invite_id is null or p_reservation_id is null then return false; end if;
  if exists (select 1 from public.team_invites i where i.id = p_invite_id
       and i.used_at is not null and i.consumed_by = p_reservation_id)
     and exists (select 1 from public.team_invite_registrations r
       where r.invite_id = p_invite_id and r.reservation_id = p_reservation_id) then
    update public.team_invite_registrations set state = 'committed', updated_at = pg_catalog.now()
     where invite_id = p_invite_id and reservation_id = p_reservation_id;
    return true;
  end if;
  update public.team_invites i
     set used_at = pg_catalog.now(), consumed_by = p_reservation_id, reservation_id = null, reserved_at = null
   where i.id = p_invite_id and i.reservation_id = p_reservation_id and i.used_at is null
     and exists (select 1 from public.team_invite_registrations r
       where r.invite_id = i.id and r.reservation_id = p_reservation_id);
  get diagnostics v_rows = row_count;
  if v_rows = 1 then
    update public.team_invite_registrations set state = 'committed', updated_at = pg_catalog.now()
     where invite_id = p_invite_id and reservation_id = p_reservation_id;
  end if;
  return v_rows = 1;
end;
$function$;

-- Serialize orphan-account cleanup with pinning on the same invite row.
-- A true result is a durable authorization to delete only this unpinned orphan.
create or replace function public.may_delete_unpinned_otp_user(
  p_invite_id uuid, p_reservation_id uuid, p_user_id uuid
) returns boolean
language plpgsql security definer set search_path = ''
as $function$
declare v_invite public.team_invites%rowtype;
begin
  select i.* into v_invite from public.team_invites i
   where i.id = p_invite_id
   for update;
  if not found then return false; end if;
  if exists (select 1 from public.team_invite_registrations r
      where r.invite_id = p_invite_id or r.user_id = p_user_id) then
    return false;
  end if;
  -- A still-live reservation belongs to this attempt; an expired/reassigned
  -- reservation cannot be pinned after this lock is released.
  -- Deletable only when no live reservation holds the invite. A reservation that
  -- is expired or stale is released even if it still carries this attempt's
  -- reservation_id; a live one (ours or another attempt's) blocks deletion.
  return v_invite.used_at is null
     and (v_invite.reservation_id is null
       or v_invite.reserved_at < pg_catalog.now() - interval '2 minutes'
       or v_invite.expires_at <= pg_catalog.now());
end;
$function$;

revoke all on function public.may_delete_unpinned_otp_user(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.may_delete_unpinned_otp_user(uuid, uuid, uuid) to service_role;

create or replace function public.release_team_invite(
  p_invite_id uuid, p_reservation_id uuid
) returns boolean
language plpgsql security definer set search_path = ''
as $function$
declare v_rows integer;
begin
  update public.team_invites i set reservation_id = null, reserved_at = null
   where i.id = p_invite_id and i.reservation_id = p_reservation_id and i.used_at is null
     and not exists (select 1 from public.team_invite_registrations r where r.invite_id = i.id);
  get diagnostics v_rows = row_count;
  return v_rows = 1;
end;
$function$;

revoke all on function public.pin_team_invite_registration(uuid, uuid, uuid, text, uuid, text, text) from public, anon, authenticated;
revoke all on function public.reserve_team_invite(text, uuid) from public, anon, authenticated;
revoke all on function public.commit_team_invite(uuid, uuid) from public, anon, authenticated;
revoke all on function public.release_team_invite(uuid, uuid) from public, anon, authenticated;
grant execute on function public.pin_team_invite_registration(uuid, uuid, uuid, text, uuid, text, text) to service_role;
grant execute on function public.reserve_team_invite(text, uuid) to service_role;
grant execute on function public.commit_team_invite(uuid, uuid) to service_role;
grant execute on function public.release_team_invite(uuid, uuid) to service_role;

-- This migration changes RLS to check committed invite state even for direct Auth sessions. Review and test
-- these data/policy effects in staging; production application requires explicit approval.
-- Legacy v9 accounts whose reservation was already reassigned need manual reconciliation.
