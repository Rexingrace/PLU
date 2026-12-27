-- Scoped delegated administration: district officers may appoint mobilizers
-- only inside their own district subtree. National privileges remain centralized.
create or replace function private.can_view_delegated_profile(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.user_profiles actor
    join public.user_profiles target on target.id=p_user_id
    where actor.id=(select auth.uid())
      and actor.is_active is true
      and actor.role='district'
      and target.role in ('member','mobilizer')
      and (
        exists (
          select 1
          from public.org_units scoped_unit
          where target.scope_id=scoped_unit.id::text
            and private.can_manage_org_unit(scoped_unit.id)
        )
        or exists (
          select 1
          from public.members member_record
          join public.org_units district_unit
            on district_unit.unit_type='district'
            and (
              member_record.district=district_unit.name
              or member_record.district=district_unit.code
            )
          where member_record.owner_user_id=target.id
            and private.can_manage_org_unit(district_unit.id)
        )
      )
  )
$function$;
revoke all on function private.can_view_delegated_profile(uuid) from public,anon;
grant execute on function private.can_view_delegated_profile(uuid) to authenticated,service_role;

drop policy if exists "district officers read profiles in managed units" on public.user_profiles;
create policy "district officers read profiles in managed units"
on public.user_profiles
for select
to authenticated
using (
  private.is_active_user()
  and private.can_view_delegated_profile(user_profiles.id)
);

create or replace function public.admin_set_scoped_user_role(
  p_user_id uuid,
  p_role text,
  p_unit_id uuid
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor public.user_profiles%rowtype;
  v_target public.user_profiles%rowtype;
  v_unit public.org_units%rowtype;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode='28000';
  end if;

  if not private.is_active_user() then
    raise exception 'Account access is inactive' using errcode='42501';
  end if;

  select * into v_actor
  from public.user_profiles
  where id=(select auth.uid())
  for share;

  if not found or v_actor.is_active is not true or v_actor.role <> 'district' then
    raise exception 'You are not authorized to delegate local roles' using errcode='42501';
  end if;

  if p_user_id=(select auth.uid()) then
    raise exception 'You cannot change your own role' using errcode='42501';
  end if;

  if p_role is distinct from 'mobilizer' then
    raise exception 'District delegation is limited to mobilizer appointments' using errcode='42501';
  end if;

  select * into v_unit
  from public.org_units
  where id=p_unit_id and is_active is true
  for share;

  if not found or not private.can_manage_org_unit(v_unit.id) then
    raise exception 'The selected unit is outside your delegated authority or inactive' using errcode='42501';
  end if;

  select * into v_target
  from public.user_profiles
  where id=p_user_id
  for update;

  if not found then
    raise exception 'User profile not found' using errcode='P0002';
  end if;

  if v_target.is_active is not true then
    raise exception 'Inactive accounts cannot receive delegated appointments' using errcode='42501';
  end if;

  if v_target.role in ('super_administrator','administrator','secretary','district','finance','leadership') then
    raise exception 'This account has protected or elevated authority and cannot be changed by a district officer' using errcode='42501';
  end if;

  if not private.can_view_delegated_profile(p_user_id)
     and not exists (
       select 1 from public.org_units current_scope
       where current_scope.id::text=v_target.scope_id
         and private.can_manage_org_unit(current_scope.id)
     ) then
    raise exception 'The selected account is outside your delegated district scope' using errcode='42501';
  end if;

  update public.user_profiles
  set role='mobilizer',
      scope_type=v_unit.unit_type,
      scope_id=v_unit.id::text,
      updated_at=now()
  where id=p_user_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,before_data,after_data)
  values (
    (select auth.uid()),
    'administration.scoped_mobilizer_assigned',
    'user_profile',
    p_user_id,
    jsonb_build_object('role',v_target.role,'scope_type',v_target.scope_type,'scope_id',v_target.scope_id),
    jsonb_build_object('role','mobilizer','scope_type',v_unit.unit_type,'scope_id',v_unit.id)
  );

  return 'mobilizer';
end;
$function$;

revoke all on function public.admin_set_scoped_user_role(uuid,text,uuid) from public,anon;
grant execute on function public.admin_set_scoped_user_role(uuid,text,uuid) to authenticated;
