-- Scoped recruitment, field activity and prospect management.
alter table public.recruitment_strategies
  add column if not exists unit_id uuid references public.org_units(id) on delete restrict,
  add column if not exists campaign_category text,
  add column if not exists target_count integer not null default 0 check(target_count>=0);

alter table public.recruitment_activities
  add column if not exists unit_id uuid references public.org_units(id) on delete restrict,
  add column if not exists recruiter_user_id uuid references auth.users(id) on delete restrict;

create table if not exists public.recruitment_leads (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null,
  recruiter_user_id uuid not null references auth.users(id) on delete restrict,
  unit_id uuid not null references public.org_units(id) on delete restrict,
  campaign_id uuid references public.recruitment_strategies(id) on delete restrict,
  full_name text not null,
  phone text not null,
  email text,
  phone_fingerprint bytea not null,
  consent_given boolean not null,
  consent_at timestamptz not null default now(),
  status text not null default 'new'
    check(status in ('new','duplicate_review','contacted','application_started','not_interested','invalid')),
  duplicate_of uuid references public.recruitment_leads(id) on delete restrict,
  membership_application_id uuid references public.membership_applications(id) on delete set null,
  lead_source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(recruiter_user_id,request_id)
);
create index if not exists recruitment_leads_recruiter_created_idx
  on public.recruitment_leads(recruiter_user_id,created_at desc);
create index if not exists recruitment_leads_scope_status_idx
  on public.recruitment_leads(unit_id,status,created_at desc);
create index if not exists recruitment_leads_phone_fingerprint_idx
  on public.recruitment_leads(phone_fingerprint);

create table if not exists public.recruitment_activity_attendance (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.recruitment_activities(id) on delete restrict,
  member_id uuid references public.members(id) on delete restrict,
  lead_id uuid references public.recruitment_leads(id) on delete restrict,
  attendance_status text not null default 'present'
    check(attendance_status in ('present','late','absent','excused')),
  recorded_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  check ((member_id is not null and lead_id is null) or (member_id is null and lead_id is not null))
);
create unique index if not exists recruitment_attendance_member_unique
  on public.recruitment_activity_attendance(activity_id,member_id) where member_id is not null;
create unique index if not exists recruitment_attendance_lead_unique
  on public.recruitment_activity_attendance(activity_id,lead_id) where lead_id is not null;

create or replace function private.can_recruit_in_org_unit(p_unit_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.user_profiles p
    where p.id=(select auth.uid())
      and p.role in ('administrator','secretary','district','mobilizer')
      and private.can_access_org_unit(p_unit_id)
  )
$function$;

create or replace function private.can_manage_recruitment_unit(p_unit_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.user_profiles p
    where p.id=(select auth.uid())
      and p.role in ('administrator','secretary','district')
      and private.can_access_org_unit(p_unit_id)
  )
$function$;

create or replace function private.member_belongs_to_org_unit(p_member_id uuid,p_unit_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  with recursive ancestors(id,parent_id,unit_type,name) as (
    select u.id,u.parent_id,u.unit_type,u.name from public.org_units u where u.id=p_unit_id
    union all
    select p.id,p.parent_id,p.unit_type,p.name
    from public.org_units p join ancestors a on p.id=a.parent_id
  )
  select exists (
    select 1 from public.members m join ancestors a on
      (a.unit_type='district' and m.district=a.name)
      or (a.unit_type='region' and m.region=a.name)
      or (a.unit_type='subcounty' and m.subcounty=a.name)
      or (a.unit_type='parish' and m.parish=a.name)
      or (a.unit_type='village' and m.village=a.name)
    where m.id=p_member_id and m.status='active'
  )
$function$;

revoke all on function private.member_belongs_to_org_unit(uuid,uuid) from public,anon;
grant execute on function private.member_belongs_to_org_unit(uuid,uuid) to authenticated,service_role;

revoke all on function private.can_recruit_in_org_unit(uuid) from public,anon;
revoke all on function private.can_manage_recruitment_unit(uuid) from public,anon;
grant execute on function private.can_recruit_in_org_unit(uuid) to authenticated,service_role;
grant execute on function private.can_manage_recruitment_unit(uuid) to authenticated,service_role;

alter table public.recruitment_strategies enable row level security;
alter table public.recruitment_activities enable row level security;
alter table public.recruitment_leads enable row level security;
alter table public.recruitment_activity_attendance enable row level security;

drop policy if exists "strategies managed by authorized staff" on public.recruitment_strategies;
drop policy if exists "strategies read by staff" on public.recruitment_strategies;
create policy "strategies visible within assigned scope"
on public.recruitment_strategies for select to authenticated
using (
  (unit_id is not null and private.can_access_org_unit(unit_id))
  or (unit_id is null and exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role in ('administrator','secretary','leadership')))
);
create policy "strategies created within assigned scope"
on public.recruitment_strategies for insert to authenticated
with check (unit_id is not null and private.can_manage_recruitment_unit(unit_id) and created_by=(select auth.uid()));
create policy "strategies updated within assigned scope"
on public.recruitment_strategies for update to authenticated
using (unit_id is not null and private.can_manage_recruitment_unit(unit_id))
with check (unit_id is not null and private.can_manage_recruitment_unit(unit_id));

drop policy if exists "activities managed by field staff" on public.recruitment_activities;
drop policy if exists "activities read by staff" on public.recruitment_activities;
create policy "activities visible within assigned scope"
on public.recruitment_activities for select to authenticated
using (
  (unit_id is not null and private.can_access_org_unit(unit_id))
  or (unit_id is null and exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role in ('administrator','secretary','leadership')))
);
create policy "activities created by assigned field staff"
on public.recruitment_activities for insert to authenticated
with check (
  unit_id is not null and recruiter_user_id=(select auth.uid())
  and created_by=(select auth.uid()) and private.can_recruit_in_org_unit(unit_id)
  and (strategy_id is null or exists(select 1 from public.recruitment_strategies s where s.id=strategy_id and (s.unit_id=public.recruitment_activities.unit_id or s.unit_id is null)))
);
create policy "activities updated by assigned field staff"
on public.recruitment_activities for update to authenticated
using (
  unit_id is not null and private.can_recruit_in_org_unit(unit_id)
  and (recruiter_user_id=(select auth.uid()) or private.can_manage_recruitment_unit(unit_id))
)
with check (
  unit_id is not null and private.can_recruit_in_org_unit(unit_id)
  and (recruiter_user_id=(select auth.uid()) or private.can_manage_recruitment_unit(unit_id))
);

create policy "recruitment leads visible to recruiter or scoped staff"
on public.recruitment_leads for select to authenticated
using (
  private.is_active_user() and (
    recruiter_user_id=(select auth.uid())
    or private.can_access_org_unit(unit_id)
  )
);

create policy "attendance visible within activity scope"
on public.recruitment_activity_attendance for select to authenticated
using (
  exists(select 1 from public.recruitment_activities a
    where a.id=activity_id and private.can_access_org_unit(a.unit_id))
);
create policy "attendance recorded by assigned field staff"
on public.recruitment_activity_attendance for insert to authenticated
with check (
  recorded_by=(select auth.uid())
  and exists(select 1 from public.recruitment_activities a
    where a.id=activity_id and private.can_recruit_in_org_unit(a.unit_id))
  and (
    (member_id is not null and private.member_belongs_to_org_unit(member_id,(select a.unit_id from public.recruitment_activities a where a.id=activity_id)))
    or (lead_id is not null and exists(select 1 from public.recruitment_leads l where l.id=lead_id and l.unit_id=(select a.unit_id from public.recruitment_activities a where a.id=activity_id)))
  )
);
create policy "attendance updated within activity scope"
on public.recruitment_activity_attendance for update to authenticated
using (
  exists(select 1 from public.recruitment_activities a
    where a.id=activity_id and private.can_recruit_in_org_unit(a.unit_id))
)
with check (
  exists(select 1 from public.recruitment_activities a
    where a.id=activity_id and private.can_recruit_in_org_unit(a.unit_id))
);

revoke all on public.recruitment_leads from authenticated;
grant select (
  id,request_id,recruiter_user_id,unit_id,campaign_id,full_name,phone,email,consent_given,
  consent_at,status,duplicate_of,membership_application_id,lead_source,created_at,updated_at
) on public.recruitment_leads to authenticated;
revoke all on public.recruitment_strategies from authenticated;
grant select,insert,update on public.recruitment_strategies to authenticated;
revoke all on public.recruitment_activities from authenticated;
grant select on public.recruitment_activities to authenticated;
grant insert (strategy_id,title,description,activity_type,status,region,district,location,scheduled_at,completed_at,created_by,unit_id,recruiter_user_id) on public.recruitment_activities to authenticated;
grant update (strategy_id,title,description,activity_type,status,region,district,location,scheduled_at,completed_at,updated_at) on public.recruitment_activities to authenticated;
revoke all on public.recruitment_activity_attendance from authenticated;
grant select on public.recruitment_activity_attendance to authenticated;
grant insert (activity_id,member_id,lead_id,attendance_status,recorded_by) on public.recruitment_activity_attendance to authenticated;
grant update (attendance_status) on public.recruitment_activity_attendance to authenticated;

create or replace function private.guard_recruitment_scope_update()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if tg_table_name='recruitment_strategies' then
    if new.unit_id is distinct from old.unit_id or new.created_by is distinct from old.created_by then
      raise exception 'Campaign owner and organizational scope are immutable';
    end if;
  elsif tg_table_name='recruitment_activities' then
    if new.unit_id is distinct from old.unit_id
       or new.recruiter_user_id is distinct from old.recruiter_user_id
       or new.created_by is distinct from old.created_by then
      raise exception 'Activity owner and organizational scope are immutable';
    end if;
    if new.strategy_id is not null and not exists (
      select 1 from public.recruitment_strategies s
      where s.id=new.strategy_id and (s.unit_id=new.unit_id or s.unit_id is null)
    ) then
      raise exception 'Activity campaign must match its organizational scope';
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function private.guard_recruitment_scope_update() from public,anon,authenticated;
drop trigger if exists guard_recruitment_strategy_scope on public.recruitment_strategies;
create trigger guard_recruitment_strategy_scope before update on public.recruitment_strategies
for each row execute function private.guard_recruitment_scope_update();
drop trigger if exists guard_recruitment_activity_scope on public.recruitment_activities;
create trigger guard_recruitment_activity_scope before update on public.recruitment_activities
for each row execute function private.guard_recruitment_scope_update();

create or replace function public.submit_recruitment_lead(
  p_full_name text,
  p_phone text,
  p_email text,
  p_unit_id uuid,
  p_campaign_id uuid,
  p_consent_given boolean,
  p_lead_source text,
  p_request_id uuid
)
returns table(lead_id uuid,status text,duplicate_of uuid)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.user_profiles%rowtype;
  v_phone text;
  v_fingerprint bytea;
  v_existing_id uuid;
  v_lead_id uuid;
  v_status text;
  v_secret text;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_profile from public.user_profiles where id=v_user_id;
  if not found or v_profile.role not in ('administrator','secretary','district','mobilizer') then
    raise exception 'You are not authorized to register recruitment leads' using errcode='42501';
  end if;
  if coalesce(p_consent_given,false) is not true then
    raise exception 'Consent is required before recording a recruitment lead' using errcode='22023';
  end if;
  if length(trim(coalesce(p_full_name,''))) not between 2 and 120
     or length(trim(coalesce(p_phone,''))) not between 8 and 24
     or p_request_id is null or p_unit_id is null
     or not private.can_recruit_in_org_unit(p_unit_id) then
    raise exception 'Enter valid lead details in your assigned organizational scope' using errcode='22023';
  end if;
  v_phone:=regexp_replace(trim(p_phone),'[^0-9+]','','g');
  if v_phone !~ '^\+?[0-9]{7,15}$' then
    raise exception 'Enter a valid contact number' using errcode='22023';
  end if;
  if p_email is not null and (length(trim(p_email))>254 or trim(p_email) !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') then
    raise exception 'Email address is too long' using errcode='22023';
  end if;
  if p_campaign_id is not null and not exists (
    select 1 from public.recruitment_strategies s
    where s.id=p_campaign_id and (s.unit_id=p_unit_id or s.unit_id is null)
  ) then
    raise exception 'Campaign does not belong to the selected organizational scope' using errcode='23503';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text||p_request_id::text,0));
  select l.id into v_lead_id from public.recruitment_leads l
  where l.recruiter_user_id=v_user_id and l.request_id=p_request_id;
  if v_lead_id is not null then
    return query select v_lead_id,(select l.status from public.recruitment_leads l where l.id=v_lead_id),
      (select l.duplicate_of from public.recruitment_leads l where l.id=v_lead_id);
    return;
  end if;

  select decrypted_secret into v_secret from vault.decrypted_secrets where name='plu_nin_hmac_key';
  if v_secret is null or length(v_secret)<32 then
    raise exception 'Recruitment privacy key is not configured' using errcode='55000';
  end if;
  v_fingerprint:=extensions.hmac(
    convert_to('plu-recruitment-phone-v1:'||v_phone,'UTF8'),
    convert_to(v_secret,'UTF8'),'sha256'
  );

  select l.id into v_existing_id from public.recruitment_leads l
  where l.phone_fingerprint=v_fingerprint and l.status<>'invalid'
  order by l.created_at desc limit 1;
  v_status:=case when v_existing_id is null then 'new' else 'duplicate_review' end;

  insert into public.recruitment_leads(
    request_id,recruiter_user_id,unit_id,campaign_id,full_name,phone,email,
    phone_fingerprint,consent_given,consent_at,status,duplicate_of,lead_source
  ) values (
    p_request_id,v_user_id,p_unit_id,p_campaign_id,trim(p_full_name),v_phone,
    nullif(trim(coalesce(p_email,'')),''),v_fingerprint,true,now(),v_status,v_existing_id,
    left(nullif(trim(coalesce(p_lead_source,'')),''),80)
  ) returning id into v_lead_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'recruitment.lead.submitted','recruitment_lead',v_lead_id,
    jsonb_build_object('unit_id',p_unit_id,'status',v_status,'duplicate_of',v_existing_id));
  return query select v_lead_id,v_status,v_existing_id;
end;
$function$;

create or replace function public.update_recruitment_lead_status(
  p_lead_id uuid,
  p_status text,
  p_note text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_lead public.recruitment_leads%rowtype;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if coalesce(p_status,'') not in ('contacted','application_started','not_interested','invalid') then
    raise exception 'Invalid recruitment lead status' using errcode='22023';
  end if;
  select * into v_lead from public.recruitment_leads where id=p_lead_id for update;
  if not found then raise exception 'Recruitment lead not found' using errcode='P0002'; end if;
  if v_lead.recruiter_user_id<>v_user_id and not private.can_manage_recruitment_unit(v_lead.unit_id) then
    raise exception 'Lead is outside your assigned scope' using errcode='42501';
  end if;
  if v_lead.status in ('duplicate_review') and p_status<>'invalid' then
    raise exception 'Possible duplicates must be resolved before continuing' using errcode='23514';
  end if;
  update public.recruitment_leads set status=p_status,updated_at=now()
  where id=p_lead_id;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'recruitment.lead.status_changed','recruitment_lead',p_lead_id,
    jsonb_build_object('status',p_status,'note',left(nullif(trim(coalesce(p_note,'')),''),500)));
  return p_status;
end;
$function$;

create or replace function public.resolve_recruitment_lead_duplicate(
  p_lead_id uuid,
  p_decision text,
  p_note text
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid:=auth.uid();
  v_lead public.recruitment_leads%rowtype;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if coalesce(p_decision,'') not in ('distinct','duplicate') or length(trim(coalesce(p_note,'')))<3 then
    raise exception 'Choose a valid duplicate decision and provide a note' using errcode='22023';
  end if;
  select * into v_lead from public.recruitment_leads where id=p_lead_id for update;
  if not found then raise exception 'Recruitment lead not found' using errcode='P0002'; end if;
  if v_lead.status<>'duplicate_review' or not private.can_manage_recruitment_unit(v_lead.unit_id) then
    raise exception 'You are not authorized to resolve this possible duplicate' using errcode='42501';
  end if;
  update public.recruitment_leads
  set status=case when p_decision='distinct' then 'new' else 'invalid' end,
      duplicate_of=case when p_decision='distinct' then null else duplicate_of end,
      updated_at=now()
  where id=p_lead_id;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'recruitment.lead.duplicate_resolved','recruitment_lead',p_lead_id,
    jsonb_build_object('decision',p_decision,'note',left(trim(p_note),500)));
  return case when p_decision='distinct' then 'new' else 'invalid' end;
end;
$function$;

create or replace function private.recount_recruitment_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare v_activity_id uuid;
begin
  v_activity_id:=case when tg_op='DELETE' then old.activity_id else new.activity_id end;
  update public.recruitment_activities a
  set participant_count=(
    select count(*)::integer from public.recruitment_activity_attendance r
    where r.activity_id=v_activity_id and r.attendance_status in ('present','late')
  ),updated_at=now()
  where a.id=v_activity_id;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function private.recount_recruitment_activity() from public,anon,authenticated;
drop trigger if exists recruitment_attendance_recount on public.recruitment_activity_attendance;
create trigger recruitment_attendance_recount
after insert or update or delete on public.recruitment_activity_attendance
for each row execute function private.recount_recruitment_activity();

create or replace function private.audit_recruitment_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare v_id uuid; v_unit_id uuid;
begin
  v_id:=case when tg_op='DELETE' then old.id else new.id end;
  if tg_table_name='recruitment_activity_attendance' then
    select a.unit_id into v_unit_id from public.recruitment_activities a
    where a.id=case when tg_op='DELETE' then old.activity_id else new.activity_id end;
  else
    v_unit_id:=case when tg_op='DELETE' then old.unit_id else new.unit_id end;
  end if;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values((select auth.uid()),'recruitment.'||lower(tg_table_name)||'.'||lower(tg_op),tg_table_name,v_id,
    jsonb_build_object('unit_id',v_unit_id,'status',case when tg_op='DELETE' then null else to_jsonb(new)->>'status' end));
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function private.audit_recruitment_change() from public,anon,authenticated;
drop trigger if exists audit_recruitment_strategy_change on public.recruitment_strategies;
create trigger audit_recruitment_strategy_change after insert or update or delete on public.recruitment_strategies
for each row execute function private.audit_recruitment_change();
drop trigger if exists audit_recruitment_activity_change on public.recruitment_activities;
create trigger audit_recruitment_activity_change after insert or update or delete on public.recruitment_activities
for each row execute function private.audit_recruitment_change();
drop trigger if exists audit_recruitment_attendance_change on public.recruitment_activity_attendance;
create trigger audit_recruitment_attendance_change after insert or update or delete on public.recruitment_activity_attendance
for each row execute function private.audit_recruitment_change();

revoke all on function public.submit_recruitment_lead(text,text,text,uuid,uuid,boolean,text,uuid) from public,anon;
revoke all on function public.update_recruitment_lead_status(uuid,text,text) from public,anon;
revoke all on function public.resolve_recruitment_lead_duplicate(uuid,text,text) from public,anon;
revoke all on function public.resolve_recruitment_lead_duplicate(uuid,text,text) from public,anon;
grant execute on function public.submit_recruitment_lead(text,text,text,uuid,uuid,boolean,text,uuid) to authenticated;
grant execute on function public.update_recruitment_lead_status(uuid,text,text) to authenticated;
grant execute on function public.resolve_recruitment_lead_duplicate(uuid,text,text) to authenticated;
grant execute on function public.resolve_recruitment_lead_duplicate(uuid,text,text) to authenticated;
 then
    raise exception 'Enter a valid contact number' using errcode='22023';
  end if;
  if p_email is not null and (length(trim(p_email))>254 or trim(p_email) !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') then
    raise exception 'Email address is too long' using errcode='22023';
  end if;
  if p_campaign_id is not null and not exists (
    select 1 from public.recruitment_strategies s
    where s.id=p_campaign_id and (s.unit_id=p_unit_id or s.unit_id is null)
  ) then
    raise exception 'Campaign does not belong to the selected organizational scope' using errcode='23503';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text||p_request_id::text,0));
  select l.id into v_lead_id from public.recruitment_leads l
  where l.recruiter_user_id=v_user_id and l.request_id=p_request_id;
  if v_lead_id is not null then
    return query select v_lead_id,(select l.status from public.recruitment_leads l where l.id=v_lead_id),
      (select l.duplicate_of from public.recruitment_leads l where l.id=v_lead_id);
    return;
  end if;

  select decrypted_secret into v_secret from vault.decrypted_secrets where name='plu_nin_hmac_key';
  if v_secret is null or length(v_secret)<32 then
    raise exception 'Recruitment privacy key is not configured' using errcode='55000';
  end if;
  v_fingerprint:=extensions.hmac(
    convert_to('plu-recruitment-phone-v1:'||v_phone,'UTF8'),
    convert_to(v_secret,'UTF8'),'sha256'
  );

  select l.id into v_existing_id from public.recruitment_leads l
  where l.phone_fingerprint=v_fingerprint and l.status<>'invalid'
  order by l.created_at desc limit 1;
  v_status:=case when v_existing_id is null then 'new' else 'duplicate_review' end;

  insert into public.recruitment_leads(
    request_id,recruiter_user_id,unit_id,campaign_id,full_name,phone,email,
    phone_fingerprint,consent_given,consent_at,status,duplicate_of,lead_source
  ) values (
    p_request_id,v_user_id,p_unit_id,p_campaign_id,trim(p_full_name),v_phone,
    nullif(trim(coalesce(p_email,'')),''),v_fingerprint,true,now(),v_status,v_existing_id,
    left(nullif(trim(coalesce(p_lead_source,'')),''),80)
  ) returning id into v_lead_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'recruitment.lead.submitted','recruitment_lead',v_lead_id,
    jsonb_build_object('unit_id',p_unit_id,'status',v_status,'duplicate_of',v_existing_id));
  return query select v_lead_id,v_status,v_existing_id;
end;
$function$;

create or replace function public.update_recruitment_lead_status(
  p_lead_id uuid,
  p_status text,
  p_note text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_lead public.recruitment_leads%rowtype;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if coalesce(p_status,'') not in ('contacted','application_started','not_interested','invalid') then
    raise exception 'Invalid recruitment lead status' using errcode='22023';
  end if;
  select * into v_lead from public.recruitment_leads where id=p_lead_id for update;
  if not found then raise exception 'Recruitment lead not found' using errcode='P0002'; end if;
  if v_lead.recruiter_user_id<>v_user_id and not private.can_manage_recruitment_unit(v_lead.unit_id) then
    raise exception 'Lead is outside your assigned scope' using errcode='42501';
  end if;
  if v_lead.status in ('duplicate_review') and p_status<>'invalid' then
    raise exception 'Possible duplicates must be resolved before continuing' using errcode='23514';
  end if;
  update public.recruitment_leads set status=p_status,updated_at=now()
  where id=p_lead_id;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'recruitment.lead.status_changed','recruitment_lead',p_lead_id,
    jsonb_build_object('status',p_status,'note',left(nullif(trim(coalesce(p_note,'')),''),500)));
  return p_status;
end;
$function$;

create or replace function private.recount_recruitment_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare v_activity_id uuid;
begin
  v_activity_id:=case when tg_op='DELETE' then old.activity_id else new.activity_id end;
  update public.recruitment_activities a
  set participant_count=(
    select count(*)::integer from public.recruitment_activity_attendance r
    where r.activity_id=v_activity_id and r.attendance_status in ('present','late')
  ),updated_at=now()
  where a.id=v_activity_id;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function private.recount_recruitment_activity() from public,anon,authenticated;
drop trigger if exists recruitment_attendance_recount on public.recruitment_activity_attendance;
create trigger recruitment_attendance_recount
after insert or update or delete on public.recruitment_activity_attendance
for each row execute function private.recount_recruitment_activity();

create or replace function private.audit_recruitment_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare v_id uuid; v_unit_id uuid;
begin
  v_id:=case when tg_op='DELETE' then old.id else new.id end;
  v_unit_id:=case when tg_op='DELETE' then old.unit_id else new.unit_id end;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values((select auth.uid()),'recruitment.'||lower(tg_table_name)||'.'||lower(tg_op),tg_table_name,v_id,
    jsonb_build_object('unit_id',v_unit_id,'status',case when tg_op='DELETE' then null else to_jsonb(new)->>'status' end));
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function private.audit_recruitment_change() from public,anon,authenticated;
drop trigger if exists audit_recruitment_strategy_change on public.recruitment_strategies;
create trigger audit_recruitment_strategy_change after insert or update or delete on public.recruitment_strategies
for each row execute function private.audit_recruitment_change();
drop trigger if exists audit_recruitment_activity_change on public.recruitment_activities;
create trigger audit_recruitment_activity_change after insert or update or delete on public.recruitment_activities
for each row execute function private.audit_recruitment_change();
drop trigger if exists audit_recruitment_attendance_change on public.recruitment_activity_attendance;
create trigger audit_recruitment_attendance_change after insert or update or delete on public.recruitment_activity_attendance
for each row execute function private.audit_recruitment_change();

revoke all on function public.submit_recruitment_lead(text,text,text,uuid,uuid,boolean,text,uuid) from public,anon;
revoke all on function public.update_recruitment_lead_status(uuid,text,text) from public,anon;
grant execute on function public.submit_recruitment_lead(text,text,text,uuid,uuid,boolean,text,uuid) to authenticated;
grant execute on function public.update_recruitment_lead_status(uuid,text,text) to authenticated;
) then
    raise exception 'Email address is too long' using errcode='22023';
  end if;
  if p_campaign_id is not null and not exists (
    select 1 from public.recruitment_strategies s
    where s.id=p_campaign_id and (s.unit_id=p_unit_id or s.unit_id is null)
  ) then
    raise exception 'Campaign does not belong to the selected organizational scope' using errcode='23503';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text||p_request_id::text,0));
  select l.id into v_lead_id from public.recruitment_leads l
  where l.recruiter_user_id=v_user_id and l.request_id=p_request_id;
  if v_lead_id is not null then
    return query select v_lead_id,(select l.status from public.recruitment_leads l where l.id=v_lead_id),
      (select l.duplicate_of from public.recruitment_leads l where l.id=v_lead_id);
    return;
  end if;

  select decrypted_secret into v_secret from vault.decrypted_secrets where name='plu_nin_hmac_key';
  if v_secret is null or length(v_secret)<32 then
    raise exception 'Recruitment privacy key is not configured' using errcode='55000';
  end if;
  v_fingerprint:=extensions.hmac(
    convert_to('plu-recruitment-phone-v1:'||v_phone,'UTF8'),
    convert_to(v_secret,'UTF8'),'sha256'
  );

  select l.id into v_existing_id from public.recruitment_leads l
  where l.phone_fingerprint=v_fingerprint and l.status<>'invalid'
  order by l.created_at desc limit 1;
  v_status:=case when v_existing_id is null then 'new' else 'duplicate_review' end;

  insert into public.recruitment_leads(
    request_id,recruiter_user_id,unit_id,campaign_id,full_name,phone,email,
    phone_fingerprint,consent_given,consent_at,status,duplicate_of,lead_source
  ) values (
    p_request_id,v_user_id,p_unit_id,p_campaign_id,trim(p_full_name),v_phone,
    nullif(trim(coalesce(p_email,'')),''),v_fingerprint,true,now(),v_status,v_existing_id,
    left(nullif(trim(coalesce(p_lead_source,'')),''),80)
  ) returning id into v_lead_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'recruitment.lead.submitted','recruitment_lead',v_lead_id,
    jsonb_build_object('unit_id',p_unit_id,'status',v_status,'duplicate_of',v_existing_id));
  return query select v_lead_id,v_status,v_existing_id;
end;
$function$;

create or replace function public.update_recruitment_lead_status(
  p_lead_id uuid,
  p_status text,
  p_note text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_lead public.recruitment_leads%rowtype;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if coalesce(p_status,'') not in ('contacted','application_started','not_interested','invalid') then
    raise exception 'Invalid recruitment lead status' using errcode='22023';
  end if;
  select * into v_lead from public.recruitment_leads where id=p_lead_id for update;
  if not found then raise exception 'Recruitment lead not found' using errcode='P0002'; end if;
  if v_lead.recruiter_user_id<>v_user_id and not private.can_manage_recruitment_unit(v_lead.unit_id) then
    raise exception 'Lead is outside your assigned scope' using errcode='42501';
  end if;
  if v_lead.status in ('duplicate_review') and p_status<>'invalid' then
    raise exception 'Possible duplicates must be resolved before continuing' using errcode='23514';
  end if;
  update public.recruitment_leads set status=p_status,updated_at=now()
  where id=p_lead_id;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'recruitment.lead.status_changed','recruitment_lead',p_lead_id,
    jsonb_build_object('status',p_status,'note',left(nullif(trim(coalesce(p_note,'')),''),500)));
  return p_status;
end;
$function$;

create or replace function private.recount_recruitment_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare v_activity_id uuid;
begin
  v_activity_id:=case when tg_op='DELETE' then old.activity_id else new.activity_id end;
  update public.recruitment_activities a
  set participant_count=(
    select count(*)::integer from public.recruitment_activity_attendance r
    where r.activity_id=v_activity_id and r.attendance_status in ('present','late')
  ),updated_at=now()
  where a.id=v_activity_id;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function private.recount_recruitment_activity() from public,anon,authenticated;
drop trigger if exists recruitment_attendance_recount on public.recruitment_activity_attendance;
create trigger recruitment_attendance_recount
after insert or update or delete on public.recruitment_activity_attendance
for each row execute function private.recount_recruitment_activity();

create or replace function private.audit_recruitment_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare v_id uuid; v_unit_id uuid;
begin
  v_id:=case when tg_op='DELETE' then old.id else new.id end;
  if tg_table_name='recruitment_activity_attendance' then
    select a.unit_id into v_unit_id from public.recruitment_activities a
    where a.id=case when tg_op='DELETE' then old.activity_id else new.activity_id end;
  else
    v_unit_id:=case when tg_op='DELETE' then old.unit_id else new.unit_id end;
  end if;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values((select auth.uid()),'recruitment.'||lower(tg_table_name)||'.'||lower(tg_op),tg_table_name,v_id,
    jsonb_build_object('unit_id',v_unit_id,'status',case when tg_op='DELETE' then null else to_jsonb(new)->>'status' end));
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function private.audit_recruitment_change() from public,anon,authenticated;
drop trigger if exists audit_recruitment_strategy_change on public.recruitment_strategies;
create trigger audit_recruitment_strategy_change after insert or update or delete on public.recruitment_strategies
for each row execute function private.audit_recruitment_change();
drop trigger if exists audit_recruitment_activity_change on public.recruitment_activities;
create trigger audit_recruitment_activity_change after insert or update or delete on public.recruitment_activities
for each row execute function private.audit_recruitment_change();
drop trigger if exists audit_recruitment_attendance_change on public.recruitment_activity_attendance;
create trigger audit_recruitment_attendance_change after insert or update or delete on public.recruitment_activity_attendance
for each row execute function private.audit_recruitment_change();

revoke all on function public.submit_recruitment_lead(text,text,text,uuid,uuid,boolean,text,uuid) from public,anon;
revoke all on function public.update_recruitment_lead_status(uuid,text,text) from public,anon;
grant execute on function public.submit_recruitment_lead(text,text,text,uuid,uuid,boolean,text,uuid) to authenticated;
grant execute on function public.update_recruitment_lead_status(uuid,text,text) to authenticated;
 then
    raise exception 'Enter a valid contact number' using errcode='22023';
  end if;
  if p_email is not null and (length(trim(p_email))>254 or trim(p_email) !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') then
    raise exception 'Email address is too long' using errcode='22023';
  end if;
  if p_campaign_id is not null and not exists (
    select 1 from public.recruitment_strategies s
    where s.id=p_campaign_id and (s.unit_id=p_unit_id or s.unit_id is null)
  ) then
    raise exception 'Campaign does not belong to the selected organizational scope' using errcode='23503';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text||p_request_id::text,0));
  select l.id into v_lead_id from public.recruitment_leads l
  where l.recruiter_user_id=v_user_id and l.request_id=p_request_id;
  if v_lead_id is not null then
    return query select v_lead_id,(select l.status from public.recruitment_leads l where l.id=v_lead_id),
      (select l.duplicate_of from public.recruitment_leads l where l.id=v_lead_id);
    return;
  end if;

  select decrypted_secret into v_secret from vault.decrypted_secrets where name='plu_nin_hmac_key';
  if v_secret is null or length(v_secret)<32 then
    raise exception 'Recruitment privacy key is not configured' using errcode='55000';
  end if;
  v_fingerprint:=extensions.hmac(
    convert_to('plu-recruitment-phone-v1:'||v_phone,'UTF8'),
    convert_to(v_secret,'UTF8'),'sha256'
  );

  select l.id into v_existing_id from public.recruitment_leads l
  where l.phone_fingerprint=v_fingerprint and l.status<>'invalid'
  order by l.created_at desc limit 1;
  v_status:=case when v_existing_id is null then 'new' else 'duplicate_review' end;

  insert into public.recruitment_leads(
    request_id,recruiter_user_id,unit_id,campaign_id,full_name,phone,email,
    phone_fingerprint,consent_given,consent_at,status,duplicate_of,lead_source
  ) values (
    p_request_id,v_user_id,p_unit_id,p_campaign_id,trim(p_full_name),v_phone,
    nullif(trim(coalesce(p_email,'')),''),v_fingerprint,true,now(),v_status,v_existing_id,
    left(nullif(trim(coalesce(p_lead_source,'')),''),80)
  ) returning id into v_lead_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'recruitment.lead.submitted','recruitment_lead',v_lead_id,
    jsonb_build_object('unit_id',p_unit_id,'status',v_status,'duplicate_of',v_existing_id));
  return query select v_lead_id,v_status,v_existing_id;
end;
$function$;

create or replace function public.update_recruitment_lead_status(
  p_lead_id uuid,
  p_status text,
  p_note text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_lead public.recruitment_leads%rowtype;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if coalesce(p_status,'') not in ('contacted','application_started','not_interested','invalid') then
    raise exception 'Invalid recruitment lead status' using errcode='22023';
  end if;
  select * into v_lead from public.recruitment_leads where id=p_lead_id for update;
  if not found then raise exception 'Recruitment lead not found' using errcode='P0002'; end if;
  if v_lead.recruiter_user_id<>v_user_id and not private.can_manage_recruitment_unit(v_lead.unit_id) then
    raise exception 'Lead is outside your assigned scope' using errcode='42501';
  end if;
  if v_lead.status in ('duplicate_review') and p_status<>'invalid' then
    raise exception 'Possible duplicates must be resolved before continuing' using errcode='23514';
  end if;
  update public.recruitment_leads set status=p_status,updated_at=now()
  where id=p_lead_id;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'recruitment.lead.status_changed','recruitment_lead',p_lead_id,
    jsonb_build_object('status',p_status,'note',left(nullif(trim(coalesce(p_note,'')),''),500)));
  return p_status;
end;
$function$;

create or replace function private.recount_recruitment_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare v_activity_id uuid;
begin
  v_activity_id:=case when tg_op='DELETE' then old.activity_id else new.activity_id end;
  update public.recruitment_activities a
  set participant_count=(
    select count(*)::integer from public.recruitment_activity_attendance r
    where r.activity_id=v_activity_id and r.attendance_status in ('present','late')
  ),updated_at=now()
  where a.id=v_activity_id;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function private.recount_recruitment_activity() from public,anon,authenticated;
drop trigger if exists recruitment_attendance_recount on public.recruitment_activity_attendance;
create trigger recruitment_attendance_recount
after insert or update or delete on public.recruitment_activity_attendance
for each row execute function private.recount_recruitment_activity();

create or replace function private.audit_recruitment_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare v_id uuid; v_unit_id uuid;
begin
  v_id:=case when tg_op='DELETE' then old.id else new.id end;
  v_unit_id:=case when tg_op='DELETE' then old.unit_id else new.unit_id end;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values((select auth.uid()),'recruitment.'||lower(tg_table_name)||'.'||lower(tg_op),tg_table_name,v_id,
    jsonb_build_object('unit_id',v_unit_id,'status',case when tg_op='DELETE' then null else to_jsonb(new)->>'status' end));
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function private.audit_recruitment_change() from public,anon,authenticated;
drop trigger if exists audit_recruitment_strategy_change on public.recruitment_strategies;
create trigger audit_recruitment_strategy_change after insert or update or delete on public.recruitment_strategies
for each row execute function private.audit_recruitment_change();
drop trigger if exists audit_recruitment_activity_change on public.recruitment_activities;
create trigger audit_recruitment_activity_change after insert or update or delete on public.recruitment_activities
for each row execute function private.audit_recruitment_change();
drop trigger if exists audit_recruitment_attendance_change on public.recruitment_activity_attendance;
create trigger audit_recruitment_attendance_change after insert or update or delete on public.recruitment_activity_attendance
for each row execute function private.audit_recruitment_change();

revoke all on function public.submit_recruitment_lead(text,text,text,uuid,uuid,boolean,text,uuid) from public,anon;
revoke all on function public.update_recruitment_lead_status(uuid,text,text) from public,anon;
grant execute on function public.submit_recruitment_lead(text,text,text,uuid,uuid,boolean,text,uuid) to authenticated;
grant execute on function public.update_recruitment_lead_status(uuid,text,text) to authenticated;
