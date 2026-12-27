-- Consent-based, short-lived member location sharing with scoped administrative access.
-- No silent/background collection is implemented. A member must explicitly enable
-- sharing and choose approximate or precise visibility for each time window.

create table if not exists private.platform_privileged_principals (
  user_id uuid primary key references auth.users(id) on delete cascade,
  principal_type text not null check (principal_type in ('owner','creator')),
  recorded_at timestamptz not null default now()
);
create unique index if not exists platform_privileged_principal_type_unique
  on private.platform_privileged_principals(principal_type);
revoke all on private.platform_privileged_principals from public,anon,authenticated;
grant select,insert,update,delete on private.platform_privileged_principals to service_role;

create or replace function private.is_location_protected_user(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.user_profiles p
    where p.id=p_user_id and p.role='super_administrator'
  ) or exists (
    select 1 from private.platform_privileged_principals x
    where x.user_id=p_user_id
  )
$function$;
revoke all on function private.is_location_protected_user(uuid) from public,anon;
grant execute on function private.is_location_protected_user(uuid) to authenticated,service_role;

create table if not exists public.member_location_shares (
  user_id uuid primary key references auth.users(id) on delete cascade,
  precision_level text not null check (precision_level in ('approximate','precise')),
  latitude numeric(10,7) not null check (latitude between -90 and 90),
  longitude numeric(10,7) not null check (longitude between -180 and 180),
  accuracy_m numeric(10,2) check (accuracy_m is null or accuracy_m between 0 and 100000),
  consent_version text not null,
  consented_at timestamptz not null,
  captured_at timestamptz not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint member_location_share_expiry check (expires_at > captured_at)
);
alter table public.member_location_shares enable row level security;
revoke all on public.member_location_shares from public,anon,authenticated;
grant select on public.member_location_shares to authenticated;

create or replace function private.can_view_member_location(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  with recursive actor as (
    select p.id,p.role,p.scope_type,p.scope_id
    from public.user_profiles p
    where p.id=(select auth.uid()) and p.is_active is true
  ), scoped_root as (
    select u.id from public.org_units u join actor a
      on a.scope_type=u.unit_type
      and (a.scope_id=u.id::text or a.scope_id=u.code or a.scope_id=u.name)
  ), subtree(id) as (
    select id from scoped_root
    union all
    select child.id from public.org_units child
    join subtree parent on child.parent_id=parent.id
  )
  select exists (
    select 1
    from actor a
    join public.user_profiles target on target.id=p_user_id and target.is_active is true
    join public.member_location_shares share on share.user_id=target.id
    where a.role in ('administrator','secretary','leadership','super_administrator')
      or (
        a.role='district'
        and exists (
          select 1 from subtree s
          where s.id::text=target.scope_id
             or exists (
               select 1 from public.members m
               join public.org_units district_unit on district_unit.id=(select id from scoped_root limit 1)
               where m.owner_user_id=target.id
                 and (m.district=district_unit.name or (district_unit.code is not null and m.district=district_unit.code))
             )
        )
      )
  )
  and not private.is_location_protected_user(p_user_id)
  and exists (
    select 1 from public.member_location_shares active_share
    where active_share.user_id=p_user_id
      and active_share.revoked_at is null
      and active_share.expires_at>now()
  )
$function$;
revoke all on function private.can_view_member_location(uuid) from public,anon;
grant execute on function private.can_view_member_location(uuid) to authenticated,service_role;

create or replace function public.set_my_location_sharing(
  p_enabled boolean,
  p_precision_level text default null,
  p_latitude numeric default null,
  p_longitude numeric default null,
  p_accuracy_m numeric default null,
  p_expires_at timestamptz default null,
  p_consent_version text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_lat numeric;
  v_lon numeric;
begin
  if (select auth.uid()) is null or not private.is_active_user() then
    raise exception 'An active signed-in account is required' using errcode='42501';
  end if;
  if p_enabled is false then
    update public.member_location_shares
    set revoked_at=now(),latitude=0,longitude=0,accuracy_m=null,updated_at=now()
    where user_id=(select auth.uid()) and revoked_at is null;
    insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
    values((select auth.uid()),'location.sharing_revoked','member_location_share',(select auth.uid()),jsonb_build_object('enabled',false));
    return true;
  end if;
  if p_precision_level not in ('approximate','precise') then
    raise exception 'Choose approximate or precise location sharing' using errcode='22023';
  end if;
  if p_consent_version is null or length(trim(p_consent_version))<1 then
    raise exception 'Explicit location-sharing consent is required' using errcode='22023';
  end if;
  if p_latitude is null or p_longitude is null or p_latitude not between -90 and 90 or p_longitude not between -180 and 180 then
    raise exception 'A valid device location is required' using errcode='22023';
  end if;
  if p_expires_at is null or p_expires_at<=now() or p_expires_at>now()+interval '24 hours' then
    raise exception 'Location sharing must expire within 24 hours' using errcode='22023';
  end if;
  v_lat:=case when p_precision_level='approximate' then round(p_latitude,2) else p_latitude end;
  v_lon:=case when p_precision_level='approximate' then round(p_longitude,2) else p_longitude end;
  insert into public.member_location_shares(
    user_id,precision_level,latitude,longitude,accuracy_m,consent_version,
    consented_at,captured_at,expires_at,revoked_at,updated_at
  ) values (
    (select auth.uid()),p_precision_level,v_lat,v_lon,p_accuracy_m,trim(p_consent_version),
    now(),now(),p_expires_at,null,now()
  )
  on conflict(user_id) do update set
    precision_level=excluded.precision_level,latitude=excluded.latitude,longitude=excluded.longitude,
    accuracy_m=excluded.accuracy_m,consent_version=excluded.consent_version,
    consented_at=excluded.consented_at,captured_at=excluded.captured_at,
    expires_at=excluded.expires_at,revoked_at=null,updated_at=now();
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values((select auth.uid()),'location.sharing_enabled','member_location_share',(select auth.uid()),
    jsonb_build_object('precision_level',p_precision_level,'expires_at',p_expires_at,'consent_version',trim(p_consent_version)));
  return true;
end;
$function$;

create or replace function public.admin_list_scoped_locations()
returns table(
  user_id uuid,display_name text,precision_level text,latitude numeric,
  longitude numeric,accuracy_m numeric,captured_at timestamptz,expires_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $function$
declare r record;
begin
  if (select auth.uid()) is null or not private.is_active_user() then
    raise exception 'An active signed-in account is required' using errcode='42501';
  end if;
  if not exists (
    select 1 from public.user_profiles p
    where p.id=(select auth.uid()) and p.role in ('district','administrator','secretary','leadership','super_administrator')
  ) then
    raise exception 'You are not authorized to view member locations' using errcode='42501';
  end if;
  if (select count(distinct principal_type) from private.platform_privileged_principals)<>2 then
    raise exception 'Location oversight is locked until the platform owner and creator are registered as protected accounts' using errcode='55000';
  end if;
  for r in
    select p.id,p.display_name,s.precision_level,s.latitude,s.longitude,s.accuracy_m,s.captured_at,s.expires_at
    from public.member_location_shares s
    join public.user_profiles p on p.id=s.user_id
    where private.can_view_member_location(p.id)
    order by p.display_name
  loop
    insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
    values((select auth.uid()),'location.member_location_viewed','member_location_share',r.id,
      jsonb_build_object('precision_level',r.precision_level,'captured_at',r.captured_at));
    user_id:=r.id;display_name:=r.display_name;precision_level:=r.precision_level;
    latitude:=r.latitude;longitude:=r.longitude;accuracy_m:=r.accuracy_m;
    captured_at:=r.captured_at;expires_at:=r.expires_at;
    return next;
  end loop;
end;
$function$;

revoke all on function public.set_my_location_sharing(boolean,text,numeric,numeric,numeric,timestamptz,text) from public,anon;
revoke all on function public.admin_list_scoped_locations() from public,anon;
grant execute on function public.set_my_location_sharing(boolean,text,numeric,numeric,numeric,timestamptz,text) to authenticated;
grant execute on function public.admin_list_scoped_locations() to authenticated;
