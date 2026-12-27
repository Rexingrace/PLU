-- Extend PLU geography without replacing existing organizational records.
-- Supports Uganda's configurable local administrative levels and the diaspora tree.
alter table public.org_units
  drop constraint if exists org_units_unit_type_check;

alter table public.org_units
  add constraint org_units_unit_type_check
  check (unit_type = any (array[
    'national','region','district','county','constituency','subcounty',
    'municipality','parish','ward','village',
    'diaspora_continent','diaspora_country','diaspora_region','diaspora_city',
    'diaspora_chapter'
  ]::text[]));

alter table public.user_profiles
  drop constraint if exists user_profiles_scope_type_check;

alter table public.user_profiles
  add constraint user_profiles_scope_type_check
  check (
    scope_type is null or scope_type = any (array[
      'national','region','district','county','constituency','subcounty',
      'municipality','parish','ward','village',
      'diaspora_continent','diaspora_country','diaspora_region','diaspora_city',
      'diaspora_chapter','member'
    ]::text[])
  );

create or replace function private.allowed_org_parent_types(p_unit_type text)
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
    else array[]::text[]
  end
$function$;

create or replace function private.validate_org_unit_hierarchy()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  v_parent_type text;
  v_parent_active boolean;
begin
  if new.unit_type not in (
    'national','region','district','county','constituency','subcounty',
    'municipality','parish','ward','village',
    'diaspora_continent','diaspora_country','diaspora_region','diaspora_city',
    'diaspora_chapter'
  ) then
    raise exception 'Unsupported organizational unit type' using errcode = '23514';
  end if;

  if new.unit_type = 'national' then
    if new.parent_id is not null then
      raise exception 'A national unit cannot have a parent' using errcode = '23514';
    end if;
  else
    if new.parent_id is null then
      raise exception 'This organizational unit requires a parent' using errcode = '23514';
    end if;

    select u.unit_type, u.is_active
      into v_parent_type, v_parent_active
    from public.org_units u
    where u.id = new.parent_id;

    if not found then
      raise exception 'The selected parent organizational unit does not exist' using errcode = '23503';
    end if;

    if not (v_parent_type = any(private.allowed_org_parent_types(new.unit_type))) then
      raise exception 'Invalid parent type for organizational unit %', new.unit_type using errcode = '23514';
    end if;

    if new.is_active and not v_parent_active then
      raise exception 'An active unit must have an active parent' using errcode = '23514';
    end if;
  end if;

  if tg_op = 'UPDATE' then
    if new.parent_id = new.id then
      raise exception 'An organizational unit cannot be its own parent' using errcode = '23514';
    end if;

    if new.parent_id is not null and exists (
      with recursive ancestors(id, parent_id) as (
        select u.id, u.parent_id
        from public.org_units u
        where u.id = new.parent_id
        union all
        select p.id, p.parent_id
        from public.org_units p
        join ancestors a on p.id = a.parent_id
      )
      select 1 from ancestors where id = new.id
    ) then
      raise exception 'Organizational hierarchy cycles are not allowed' using errcode = '23514';
    end if;

    if exists (
      select 1
      from public.org_units child
      where child.parent_id = new.id
        and not (new.unit_type = any(private.allowed_org_parent_types(child.unit_type)))
    ) then
      raise exception 'This change would invalidate an existing child unit' using errcode = '23514';
    end if;

    if not new.is_active and exists (
      select 1 from public.org_units child
      where child.parent_id = new.id and child.is_active
    ) then
      raise exception 'Deactivate or reassign active child units first' using errcode = '23514';
    end if;
  end if;

  return new;
end;
$function$;

revoke all on function private.allowed_org_parent_types(text) from public, anon;
grant execute on function private.allowed_org_parent_types(text) to authenticated, service_role;
revoke all on function private.validate_org_unit_hierarchy() from public, anon, authenticated;
