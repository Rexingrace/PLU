-- Central account activation and privilege administration.
alter table public.user_profiles
  add column if not exists is_active boolean not null default true,
  add column if not exists deactivated_at timestamptz,
  add column if not exists deactivated_by uuid references auth.users(id) on delete set null,
  add column if not exists deactivation_reason text;

alter table public.user_profiles
  drop constraint if exists user_profiles_role_check;
alter table public.user_profiles
  add constraint user_profiles_role_check
  check (role = any (array[
    'super_administrator','administrator','secretary','mobilizer',
    'district','finance','member','leadership'
  ]::text[]));

create or replace function private.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists(select 1 from public.user_profiles p
    where p.id=(select auth.uid()) and p.is_active is true)
$function$;

create or replace function private.enforce_active_actor()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if (select auth.uid()) is not null and not private.is_active_user() then
    raise exception 'Account access is inactive' using errcode='42501';
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function private.is_active_user() from public,anon;
revoke all on function private.enforce_active_actor() from public,anon,authenticated;
grant execute on function private.is_active_user() to authenticated,service_role;

create or replace function private.can_access_org_unit(p_unit_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  with recursive ancestors(id,unit_type,name,code,parent_id) as (
    select u.id,u.unit_type,u.name,u.code,u.parent_id
    from public.org_units u where u.id=p_unit_id
    union all
    select p.id,p.unit_type,p.name,p.code,p.parent_id
    from public.org_units p join ancestors a on p.id=a.parent_id
  )
  select exists (
    select 1 from public.user_profiles profile
    where profile.id=(select auth.uid()) and profile.is_active is true
      and (
        profile.role in ('administrator','super_administrator','secretary','leadership')
        or exists (
          select 1 from ancestors a
          where profile.scope_type=a.unit_type
            and (
              profile.scope_id=a.id::text
              or (a.code is not null and profile.scope_id=a.code)
              or (profile.scope_id=a.name and (
                select count(*) from public.org_units same_name
                where same_name.unit_type=a.unit_type and same_name.name=a.name
              )=1)
            )
        )
      )
  )
$function$;

create or replace function private.can_manage_org_unit(p_unit_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.user_profiles profile
    where profile.id=(select auth.uid()) and profile.is_active is true
      and profile.role in ('administrator','super_administrator','secretary')
  ) or (
    private.can_access_org_unit(p_unit_id)
    and exists (
      select 1 from public.user_profiles profile
      where profile.id=(select auth.uid()) and profile.is_active is true and profile.role='district'
    )
  )
$function$;

create or replace function private.jwt_role()
returns text
language sql
stable
set search_path = ''
as $function$
  select p.role from public.user_profiles p
  where p.id=(select auth.uid()) and p.is_active is true
$function$;

create or replace function private.has_role(allowed text[])
returns boolean
language sql
stable
set search_path = ''
as $function$
  select coalesce(private.jwt_role()=any(allowed) or private.jwt_role()='super_administrator',false)
$function$;

revoke all on function private.jwt_role() from public,anon;
revoke all on function private.has_role(text[]) from public,anon;
grant execute on function private.jwt_role() to authenticated,service_role;
grant execute on function private.has_role(text[]) to authenticated,service_role;

create or replace function private.is_staff()
returns boolean
language sql
stable
set search_path = ''
as $function$
  select private.has_role(array['administrator','secretary','mobilizer','district','finance','leadership'])
$function$;
revoke all on function private.is_staff() from public,anon;
grant execute on function private.is_staff() to authenticated,service_role;


create or replace function private.can_review_membership_scope(
  p_region text,
  p_district text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.user_profiles p
    where p.id=(select auth.uid()) and p.is_active is true
      and (
        p.role in ('administrator','super_administrator','secretary','leadership')
        or (
          p.role='district'
          and (
            (p.scope_type='district' and p.scope_id=p_district)
            or (p.scope_type='region' and p.scope_id=p_region)
          )
        )
      )
  )
$function$;
revoke all on function private.can_review_membership_scope(text,text) from public,anon;
grant execute on function private.can_review_membership_scope(text,text) to authenticated,service_role;


-- Keep legacy profile/owner policies from bypassing the active-account boundary.
create or replace function private.can_access_record(
  record_region text,
  record_district text,
  owner_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select private.is_active_user() and (
    private.has_role(array['administrator','secretary','leadership'])
    or (
      private.has_role(array['district','mobilizer','finance'])
      and exists (
        select 1 from public.user_profiles p
        where p.id=(select auth.uid()) and p.is_active is true
          and (
            p.scope_type='national'
            or (p.scope_type='region' and p.scope_id=record_region)
            or (p.scope_type='district' and p.scope_id=record_district)
          )
      )
    )
    or (owner_id is not null and owner_id=(select auth.uid()))
  )
$function$;
revoke all on function private.can_access_record(text,text,uuid) from public,anon;
grant execute on function private.can_access_record(text,text,uuid) to authenticated,service_role;

drop policy if exists "org units visible to signed in users" on public.org_units;
create policy "org units visible to active signed in users"
on public.org_units for select to authenticated
using (private.is_active_user());

drop policy if exists "applications visible to applicant or staff" on public.membership_applications;
create policy "applications visible to active applicant or staff"
on public.membership_applications for select to authenticated
using (
  private.is_active_user()
  and (
    applicant_user_id=(select auth.uid())
    or private.can_review_membership_scope(region,district)
  )
);

drop policy if exists "people visible to applicant or scoped reviewer" on public.people;
create policy "people visible to active applicant or scoped reviewer"
on public.people for select to authenticated
using (
  private.is_active_user()
  and exists (
    select 1 from public.membership_applications a
    where a.person_id=people.id
      and (
        a.applicant_user_id=(select auth.uid())
        or private.can_review_membership_scope(a.region,a.district)
      )
  )
);

drop policy if exists "members visible within authorized scope" on public.members;
create policy "members visible within active authorized scope"
on public.members for select to authenticated
using (
  private.is_active_user()
  and private.can_access_record(region,district,owner_user_id)
);

-- Preserve owner/recipient convenience while ensuring inactive accounts see no operational data.
drop policy if exists "messages visible to sender or recipient" on public.messages;
create policy "messages visible to active sender or recipient"
on public.messages for select to authenticated
using (
  private.is_active_user()
  and (sender_user_id=(select auth.uid()) or recipient_user_id=(select auth.uid()))
);

drop policy if exists "memos visible to author or recipient" on public.internal_memos;
create policy "memos visible to active author or recipient"
on public.internal_memos for select to authenticated
using (
  private.is_active_user()
  and (
    created_by=(select auth.uid())
    or private.is_memo_recipient(id,(select auth.uid()))
    or private.has_role(array['administrator','secretary'])
  )
);

drop policy if exists "memo recipients visible to recipient or author" on public.memo_recipients;
create policy "memo recipients visible to active recipient or author"
on public.memo_recipients for select to authenticated
using (
  private.is_active_user()
  and (
    recipient_user_id=(select auth.uid())
    or private.is_memo_author(memo_id,(select auth.uid()))
  )
);

drop policy if exists "notifications owned by recipient" on public.notifications;
create policy "notifications owned by active recipient"
on public.notifications for select to authenticated
using (private.is_active_user() and recipient_user_id=(select auth.uid()));

drop policy if exists "notifications updated by recipient" on public.notifications;
create policy "notifications updated by active recipient"
on public.notifications for update to authenticated
using (private.is_active_user() and recipient_user_id=(select auth.uid()))
with check (private.is_active_user() and recipient_user_id=(select auth.uid()));

drop policy if exists "notifications deleted by recipient" on public.notifications;
create policy "notifications deleted by active recipient"
on public.notifications for delete to authenticated
using (private.is_active_user() and recipient_user_id=(select auth.uid()));

drop policy if exists "sync receipts owned by user" on public.sync_receipts;
create policy "sync receipts owned by active user"
on public.sync_receipts for select to authenticated
using (private.is_active_user() and user_id=(select auth.uid()));

drop policy if exists "sync receipts created by user" on public.sync_receipts;
create policy "sync receipts created by active user"
on public.sync_receipts for insert to authenticated
with check (private.is_active_user() and user_id=(select auth.uid()));

drop policy if exists "plu member media owner access" on storage.objects;
create policy "plu member media active owner access"
on storage.objects for all to authenticated
using (
  private.is_active_user()
  and bucket_id='plu-member-media'
  and (storage.foldername(name))[1]=(select auth.uid())::text
)
with check (
  private.is_active_user()
  and bucket_id='plu-member-media'
  and (storage.foldername(name))[1]=(select auth.uid())::text
);

drop policy if exists "plu profile media owner access" on storage.objects;
create policy "plu profile media active owner access"
on storage.objects for all to authenticated
using (
  private.is_active_user()
  and bucket_id='plu-profile-media'
  and (storage.foldername(name))[1]=(select auth.uid())::text
)
with check (
  private.is_active_user()
  and bucket_id='plu-profile-media'
  and (storage.foldername(name))[1]=(select auth.uid())::text
);


create or replace function private.can_manage_user_accounts()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists(select 1 from public.user_profiles p
    where p.id=(select auth.uid()) and p.is_active is true
      and p.role in ('administrator','super_administrator'))
$function$;

revoke all on function private.can_access_org_unit(uuid) from public,anon;
revoke all on function private.can_manage_org_unit(uuid) from public,anon;
revoke all on function private.can_manage_user_accounts() from public,anon;
grant execute on function private.can_access_org_unit(uuid) to authenticated,service_role;
grant execute on function private.can_manage_org_unit(uuid) to authenticated,service_role;
grant execute on function private.can_manage_user_accounts() to authenticated,service_role;

-- Inactive users cannot continue using an already-issued session to mutate records.
do $triggers$
declare v_table text;
begin
  foreach v_table in array array[
    'people','membership_applications','members','messages','internal_memos',
    'finance_accounts','finance_transactions','finance_ledger_entries','documents','notifications','audit_events',
    'recruitment_strategies','recruitment_activities','recruitment_leads','recruitment_activity_attendance',
    'programme_events','meeting_records','programmes','programme_milestones','programme_kpis',
    'programme_event_registrations','meeting_attendees',
    'organizational_role_applications','organizational_appointments',
    'organizational_committees','organizational_committee_members'
  ] loop
    if to_regclass('public.'||v_table) is not null then
      execute format('drop trigger if exists enforce_active_actor on public.%I',v_table);
      execute format('create trigger enforce_active_actor before insert or update or delete on public.%I for each row execute function private.enforce_active_actor()',v_table);
    end if;
  end loop;
end
$triggers$;

drop policy if exists "profile read self or administrators" on public.user_profiles;
drop policy if exists "profile update own public fields" on public.user_profiles;
create policy "active profiles visible to owner or account administrators"
on public.user_profiles for select to authenticated
using (
  id=(select auth.uid())
  or private.can_manage_user_accounts()
);
create policy "users update only their public profile fields"
on public.user_profiles for update to authenticated
using (id=(select auth.uid()) and is_active is true)
with check (id=(select auth.uid()) and is_active is true);

revoke update on public.user_profiles from authenticated;
grant update(display_name,phone,avatar_path) on public.user_profiles to authenticated;

create or replace function public.admin_set_user_role(
  p_user_id uuid,
  p_role text,
  p_scope_type text default null,
  p_scope_id text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor public.user_profiles%rowtype;
  v_target public.user_profiles%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_actor from public.user_profiles where id=auth.uid();
  if not found or v_actor.is_active is not true or v_actor.role not in ('administrator','super_administrator') then
    raise exception 'You are not authorized to manage user roles' using errcode='42501';
  end if;
  select * into v_target from public.user_profiles where id=p_user_id for update;
  if not found then raise exception 'User profile not found' using errcode='P0002'; end if;
  if p_user_id=auth.uid() then raise exception 'You cannot change your own role' using errcode='42501'; end if;
  if coalesce(p_role,'') not in ('super_administrator','administrator','secretary','district','mobilizer','finance','leadership','member') then
    raise exception 'Unsupported PLU role' using errcode='22023';
  end if;
  if p_role in ('super_administrator','administrator') and v_actor.role<>'super_administrator' then
    raise exception 'Only a super administrator can assign administrator roles' using errcode='42501';
  end if;
  if v_target.role in ('super_administrator','administrator') and v_actor.role<>'super_administrator' then
    raise exception 'Only a super administrator can change this account' using errcode='42501';
  end if;
  if p_role in ('district','mobilizer','finance') then
    if p_scope_type is null or p_scope_id is null or not exists (
      select 1 from public.org_units u
      where u.unit_type=p_scope_type
        and (u.id::text=p_scope_id or u.code=p_scope_id or
          (u.name=p_scope_id and (select count(*) from public.org_units same_name where same_name.unit_type=u.unit_type and same_name.name=u.name)=1))
    ) then
      raise exception 'Select a valid organizational scope for this role' using errcode='22023';
    end if;
  elsif p_scope_type is not null or p_scope_id is not null then
    raise exception 'This role does not require a geographic scope' using errcode='22023';
  end if;

  update public.user_profiles
  set role=p_role,scope_type=p_scope_type,scope_id=p_scope_id,updated_at=now()
  where id=p_user_id;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(auth.uid(),'administration.user_role_changed','user_profile',p_user_id,
    jsonb_build_object('previous_role',v_target.role,'role',p_role,'scope_type',p_scope_type,'scope_id',p_scope_id));
  return p_role;
end;
$function$;

create or replace function public.admin_set_user_active(
  p_user_id uuid,
  p_is_active boolean,
  p_reason text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor public.user_profiles%rowtype;
  v_target public.user_profiles%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_actor from public.user_profiles where id=auth.uid();
  if not found or v_actor.is_active is not true or v_actor.role not in ('administrator','super_administrator') then
    raise exception 'You are not authorized to manage account access' using errcode='42501';
  end if;
  if p_user_id=auth.uid() then raise exception 'You cannot deactivate your own account' using errcode='42501'; end if;
  select * into v_target from public.user_profiles where id=p_user_id for update;
  if not found then raise exception 'User profile not found' using errcode='P0002'; end if;
  if v_target.role in ('super_administrator','administrator') and v_actor.role<>'super_administrator' then
    raise exception 'Only a super administrator can change this account' using errcode='42501';
  end if;
  if p_is_active is false and length(trim(coalesce(p_reason,'')))<3 then
    raise exception 'A reason is required to deactivate an account' using errcode='22023';
  end if;
  update public.user_profiles
  set is_active=p_is_active,
      deactivated_at=case when p_is_active then null else now() end,
      deactivated_by=case when p_is_active then null else auth.uid() end,
      deactivation_reason=case when p_is_active then null else left(trim(p_reason),500) end,
      updated_at=now()
  where id=p_user_id;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(auth.uid(),case when p_is_active then 'administration.user_reactivated' else 'administration.user_deactivated' end,
    'user_profile',p_user_id,jsonb_build_object('is_active',p_is_active,'reason',left(nullif(trim(coalesce(p_reason,'')),''),500)));
  return p_is_active;
end;
$function$;

revoke all on function public.admin_set_user_role(uuid,text,text,text) from public,anon;
revoke all on function public.admin_set_user_active(uuid,boolean,text) from public,anon;
grant execute on function public.admin_set_user_role(uuid,text,text,text) to authenticated;
grant execute on function public.admin_set_user_active(uuid,boolean,text) to authenticated;
