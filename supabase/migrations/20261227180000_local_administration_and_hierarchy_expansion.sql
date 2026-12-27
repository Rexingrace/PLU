-- Broader district-scoped local administration and expanded hierarchy integrity.
-- This migration is additive; it does not rewrite existing organizational records.

create or replace function private.can_view_delegated_profile(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  with recursive actor as (
    select p.id,p.role,p.scope_type,p.scope_id
    from public.user_profiles p
    where p.id=(select auth.uid()) and p.is_active is true and p.role='district'
  ), scoped_root as (
    select u.id,u.unit_type,u.name,u.code
    from public.org_units u
    join actor a on a.scope_type='district'
      and (a.scope_id=u.id::text or a.scope_id=u.code or a.scope_id=u.name)
    where u.unit_type='district' and u.is_active is true
  ), subtree(id) as (
    select id from scoped_root
    union all
    select child.id
    from public.org_units child
    join subtree parent on child.parent_id=parent.id
    where child.is_active is true
  )
  select exists (
    select 1
    from actor a
    join public.user_profiles target on target.id=p_user_id
    where target.is_active is true
      and target.role in ('member','mobilizer')
      and (
        (target.scope_id is not null and exists (
          select 1 from subtree s where s.id::text=target.scope_id
        ))
        or exists (
          select 1
          from public.members m
          cross join scoped_root root
          where m.owner_user_id=target.id
            and (m.district=root.name or (root.code is not null and m.district=root.code))
        )
      )
  )
$function$;
revoke all on function private.can_view_delegated_profile(uuid) from public,anon;
grant execute on function private.can_view_delegated_profile(uuid) to authenticated,service_role;

-- Extend the parent/child matrix to all supported Uganda and diaspora unit types.
drop function if exists private.expected_org_parent(text);

create function private.expected_org_parent(p_unit_type text)
returns text[]
language sql
immutable
set search_path = ''
as $function$
  select case p_unit_type
    when 'region' then array['national']::text[]
    when 'district' then array['region']::text[]
    when 'county' then array['district']::text[]
    when 'constituency' then array['district']::text[]
    when 'subcounty' then array['district','county']::text[]
    when 'municipality' then array['district']::text[]
    when 'parish' then array['subcounty','municipality']::text[]
    when 'ward' then array['municipality']::text[]
    when 'village' then array['parish']::text[]
    when 'diaspora_continent' then array['national']::text[]
    when 'diaspora_country' then array['diaspora_continent']::text[]
    when 'diaspora_region' then array['diaspora_country']::text[]
    when 'diaspora_city' then array['diaspora_country','diaspora_region']::text[]
    when 'diaspora_chapter' then array['diaspora_city']::text[]
    else null
  end
$function$;
revoke all on function private.expected_org_parent(text) from public,anon;
grant execute on function private.expected_org_parent(text) to authenticated,service_role;

create or replace function private.validate_org_unit_hierarchy()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  v_parent_type text;
  v_parent_active boolean;
  v_allowed_parents text[];
begin
  if new.unit_type not in (
    'national','region','district','county','constituency','subcounty',
    'municipality','parish','ward','village',
    'diaspora_continent','diaspora_country','diaspora_region','diaspora_city','diaspora_chapter'
  ) then
    raise exception 'Unsupported organizational unit type' using errcode='23514';
  end if;

  if new.unit_type='national' then
    if new.parent_id is not null then
      raise exception 'A national unit cannot have a parent' using errcode='23514';
    end if;
  else
    if new.parent_id is null then
      raise exception 'This organizational unit requires a parent' using errcode='23514';
    end if;
    select p.unit_type,p.is_active into v_parent_type,v_parent_active
    from public.org_units p where p.id=new.parent_id;
    if not found then
      raise exception 'The selected parent organizational unit does not exist' using errcode='23503';
    end if;
    v_allowed_parents := private.expected_org_parent(new.unit_type);
    if v_allowed_parents is null or not (v_parent_type=any(v_allowed_parents)) then
      raise exception 'Invalid parent type for organizational unit %',new.unit_type using errcode='23514';
    end if;
    if new.is_active and not v_parent_active then
      raise exception 'An active unit must have an active parent' using errcode='23514';
    end if;
  end if;

  if tg_op='UPDATE' then
    if new.parent_id=new.id then
      raise exception 'An organizational unit cannot be its own parent' using errcode='23514';
    end if;
    if new.parent_id is not null and exists (
      with recursive ancestors(id,parent_id) as (
        select u.id,u.parent_id from public.org_units u where u.id=new.parent_id
        union all
        select p.id,p.parent_id from public.org_units p join ancestors a on p.id=a.parent_id
      )
      select 1 from ancestors where id=new.id
    ) then
      raise exception 'Organizational hierarchy cycles are not allowed' using errcode='23514';
    end if;
    if exists (
      select 1 from public.org_units child
      where child.parent_id=new.id
        and not (new.unit_type=any(private.expected_org_parent(child.unit_type)))
    ) then
      raise exception 'This change would invalidate an existing child unit' using errcode='23514';
    end if;
    if not new.is_active and exists (
      select 1 from public.org_units child where child.parent_id=new.id and child.is_active
    ) then
      raise exception 'Deactivate or reassign active child units first' using errcode='23514';
    end if;
  end if;
  return new;
end;
$function$;

-- District officers can create or edit only local descendants, never move units
-- across district boundaries or alter national/regional/district roots.
create or replace function public.admin_create_scoped_org_unit(
  p_unit_type text,p_name text,p_code text,p_parent_id uuid,p_country_code text default 'UG'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor public.user_profiles%rowtype;
  v_parent public.org_units%rowtype;
  v_id uuid;
  v_allowed text[];
begin
  if (select auth.uid()) is null or not private.is_active_user() then
    raise exception 'An active authenticated account is required' using errcode='42501';
  end if;
  select * into v_actor from public.user_profiles where id=(select auth.uid());
  if v_actor.role<>'district' then
    raise exception 'Only district officers may use local unit administration' using errcode='42501';
  end if;
  if p_unit_type not in ('county','constituency','subcounty','municipality','parish','ward','village') then
    raise exception 'District officers may create only local child units' using errcode='42501';
  end if;
  select * into v_parent from public.org_units where id=p_parent_id and is_active is true;
  if not found or not private.can_manage_org_unit(v_parent.id) then
    raise exception 'The parent is outside your district authority or inactive' using errcode='42501';
  end if;
  v_allowed := private.expected_org_parent(p_unit_type);
  if v_allowed is null or not (v_parent.unit_type=any(v_allowed)) then
    raise exception 'The selected parent is not valid for this unit type' using errcode='23514';
  end if;
  if length(trim(coalesce(p_name,''))) not between 1 and 120 then
    raise exception 'Enter a valid unit name' using errcode='22023';
  end if;
  insert into public.org_units(unit_type,name,code,parent_id,country_code,is_active)
  values(p_unit_type,trim(p_name),nullif(trim(p_code),''),p_parent_id,upper(coalesce(nullif(trim(p_country_code),''),'UG')),true)
  returning id into v_id;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values((select auth.uid()),'organization.local_unit_created','org_unit',v_id,
    jsonb_build_object('unit_type',p_unit_type,'name',trim(p_name),'code',nullif(trim(p_code),''),'parent_id',p_parent_id,'country_code',upper(coalesce(nullif(trim(p_country_code),''),'UG'))));
  return v_id;
end;
$function$;

create or replace function public.admin_update_scoped_org_unit(
  p_unit_id uuid,p_name text,p_code text,p_is_active boolean
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor public.user_profiles%rowtype;
  v_unit public.org_units%rowtype;
begin
  if (select auth.uid()) is null or not private.is_active_user() then
    raise exception 'An active authenticated account is required' using errcode='42501';
  end if;
  select * into v_actor from public.user_profiles where id=(select auth.uid());
  if v_actor.role<>'district' then
    raise exception 'Only district officers may use local unit administration' using errcode='42501';
  end if;
  select * into v_unit from public.org_units where id=p_unit_id for update;
  if not found or v_unit.unit_type not in ('county','constituency','subcounty','municipality','parish','ward','village')
     or not private.can_manage_org_unit(v_unit.id) then
    raise exception 'The selected unit is outside your local administrative authority' using errcode='42501';
  end if;
  if length(trim(coalesce(p_name,''))) not between 1 and 120 then
    raise exception 'Enter a valid unit name' using errcode='22023';
  end if;
  update public.org_units
  set name=trim(p_name),code=nullif(trim(p_code),''),is_active=p_is_active
  where id=p_unit_id;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,before_data,after_data)
  values((select auth.uid()),'organization.local_unit_updated','org_unit',p_unit_id,
    jsonb_build_object('name',v_unit.name,'code',v_unit.code,'is_active',v_unit.is_active),
    jsonb_build_object('name',trim(p_name),'code',nullif(trim(p_code),''),'is_active',p_is_active));
  return true;
end;
$function$;

revoke all on function public.admin_create_scoped_org_unit(text,text,text,uuid,text) from public,anon;
revoke all on function public.admin_update_scoped_org_unit(uuid,text,text,boolean) from public,anon;
grant execute on function public.admin_create_scoped_org_unit(text,text,text,uuid,text) to authenticated;
grant execute on function public.admin_update_scoped_org_unit(uuid,text,text,boolean) to authenticated;
