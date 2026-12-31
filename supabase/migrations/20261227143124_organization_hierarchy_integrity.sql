-- Enforce PLU organizational hierarchy integrity at the database boundary.
-- Compatible with the existing public.org_units table; no data rewrite.
create or replace function private.expected_org_parent(p_unit_type text)
returns text
language sql
immutable
set search_path = ''
as $function$
  select case p_unit_type
    when 'region' then 'national'
    when 'district' then 'region'
    when 'subcounty' then 'district'
    when 'parish' then 'subcounty'
    when 'village' then 'parish'
    when 'diaspora_chapter' then 'national'
    else null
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
  if new.unit_type not in ('national','region','district','subcounty','parish','village','diaspora_chapter') then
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

    if v_parent_type is distinct from private.expected_org_parent(new.unit_type) then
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
        and private.expected_org_parent(child.unit_type) is distinct from new.unit_type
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

drop trigger if exists validate_org_unit_hierarchy on public.org_units;
create trigger validate_org_unit_hierarchy
before insert or update of unit_type, parent_id, is_active
on public.org_units
for each row execute function private.validate_org_unit_hierarchy();

revoke all on function private.expected_org_parent(text) from public, anon;
grant execute on function private.expected_org_parent(text) to authenticated, service_role;
revoke all on function private.validate_org_unit_hierarchy() from public, anon, authenticated;
