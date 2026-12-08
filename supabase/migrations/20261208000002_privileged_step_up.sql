-- Ordinary workspace admission is distinct from the assurance required to
-- administer the app. Account designation always comes from the database.
create function private.is_schedule_superuser(actor uuid, org uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.platform_operators where user_id=actor and active and role='superadmin')
 or exists(select 1 from public.organization_memberships m join public.organizations o on o.id=m.organization_id
   where m.user_id=actor and m.status='active' and m.role='owner' and o.deleted_at is null
   and (org is null or o.id=org));
$$;
revoke all on function private.is_schedule_superuser(uuid,uuid) from public,anon,authenticated,service_role;

create or replace function private.account_requires_mfa(actor uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select not private.is_schedule_superuser(actor,null)
 and exists(select 1 from auth.mfa_factors where user_id=actor and status='verified');
$$;

create or replace function private.organization_requires_mfa(actor uuid,org uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select not private.is_schedule_superuser(actor,org) and (
   exists(select 1 from auth.mfa_factors where user_id=actor and status='verified') or exists(
    select 1 from public.organization_memberships m join private.organization_mfa_policy p on p.organization_id=m.organization_id
    where m.user_id=actor and m.organization_id=org and m.status='active'
    and (m.role::text=any(p.required_roles) or exists(
     select 1 from public.production_memberships pm join public.productions pr on pr.id=pm.production_id
     where pm.organization_id=org and pm.user_id=actor and pm.status='active' and pr.deleted_at is null and pm.role::text=any(p.required_roles)))));
$$;

create or replace function public.get_my_mfa_status() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 perform public.require_active_schedule_session();
 return jsonb_build_object('required',private.account_requires_mfa(auth.uid()),
  'platform_admin',exists(select 1 from private.platform_operators where user_id=auth.uid() and active and role='superadmin'),
  'enrolled',exists(select 1 from auth.mfa_factors where user_id=auth.uid() and status='verified'),
  'aal',coalesce(auth.jwt()->>'aal','aal1'));
end;$$;

-- Preserve each deployed RPC's tenant, permission, session, lifecycle and
-- revision checks. Install the additional check in the routine itself so it
-- also applies when called by another routine or outside PostgREST.
do $migration$
declare routine regprocedure; original text; guarded text;
begin
 foreach routine in array array[
  'public.assign_production_role(uuid,uuid,text)'::regprocedure,
  'public.set_schedule_restriction(uuid,uuid,uuid,uuid,text,uuid,text[],bigint)'::regprocedure,
  'public.save_organization_presentation(uuid,uuid,bigint,jsonb)'::regprocedure,
  'public.save_snapshot_policy(uuid,uuid,bigint,integer,text)'::regprocedure,
  -- The production database retired these two trial APIs in November.
  -- Older installations that still expose them must enforce step-up.
  to_regprocedure('public.read_trial_sync_status(uuid)'),
  to_regprocedure('public.read_trial_sync_review(uuid)')
 ] loop
  if routine is null then continue; end if;
  original:=pg_get_functiondef(routine);
  guarded:=regexp_replace(original,'(\mbegin\M)',E'\\1\n if auth.jwt()->>''aal'' is distinct from ''aal2'' then raise sqlstate ''PT403'' using message=''mfa_step_up_required''; end if;', 'i');
  if guarded=original then raise exception 'Missing entry guard for %',routine; end if;
  execute guarded;
 end loop;
end;$migration$;

create policy organization_settings_step_up on public.organizations as restrictive
 for update to authenticated using ((select auth.jwt()->>'aal')='aal2') with check ((select auth.jwt()->>'aal')='aal2');

notify pgrst,'reload schema';
