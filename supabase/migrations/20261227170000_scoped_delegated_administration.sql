-- Scoped delegated administration: district officers may appoint mobilizers
-- only inside their own district subtree. National privileges remain centralized.
drop policy if exists "district officers read profiles in managed units" on public.user_profiles;
create policy "district officers read profiles in managed units"
on public.user_profiles
for select
to authenticated
using (
  private.is_active_user()
  and user_profiles.role in ('member','mobilizer')
  and exists (
    select 1
    from public.org_units scoped_unit
    where user_profiles.scope_id = scoped_unit.id::text
      and private.can_manage_org_unit(scoped_unit.id)
  )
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

  if v_target.role in ('super_administrator','administrator','secretary','district','finance','leadership') then
    raise exception 'This account has protected or elevated authority and cannot be changed by a district officer' using errcode='42501';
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
