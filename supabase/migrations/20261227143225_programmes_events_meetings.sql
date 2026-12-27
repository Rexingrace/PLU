-- Programmes, public events, internal meetings and attendance.
alter table public.programme_events
  add column if not exists unit_id uuid references public.org_units(id) on delete restrict,
  add column if not exists organizer_user_id uuid references auth.users(id) on delete restrict,
  add column if not exists publication_status text not null default 'draft'
    check(publication_status in ('draft','published','unpublished')),
  add column if not exists registration_open boolean not null default false,
  add column if not exists registration_deadline timestamptz,
  add column if not exists capacity integer check(capacity is null or capacity>=1);

alter table public.meeting_records
  add column if not exists unit_id uuid references public.org_units(id) on delete restrict,
  add column if not exists chair_user_id uuid references auth.users(id) on delete set null,
  add column if not exists meeting_status text not null default 'scheduled'
    check(meeting_status in ('scheduled','held','cancelled','postponed'));

create table if not exists public.programmes (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.org_units(id) on delete restrict,
  title text not null,
  description text,
  programme_type text not null default 'general',
  status text not null default 'draft' check(status in ('draft','active','paused','completed','cancelled')),
  start_date date,
  end_date date,
  budget numeric check(budget is null or budget>=0),
  currency char(3) not null default 'UGX',
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check(end_date is null or start_date is null or end_date>=start_date)
);
create index if not exists programmes_scope_status_idx on public.programmes(unit_id,status,start_date);
create table if not exists public.programme_milestones (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.programmes(id) on delete restrict,
  title text not null,
  description text,
  due_date date,
  status text not null default 'pending' check(status in ('pending','in_progress','completed','delayed','cancelled')),
  assigned_to uuid references auth.users(id) on delete set null,
  completed_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists programme_milestones_programme_due_idx on public.programme_milestones(programme_id,due_date);
create table if not exists public.programme_kpis (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.programmes(id) on delete restrict,
  metric_name text not null,
  target_value numeric not null default 0,
  actual_value numeric not null default 0,
  unit_label text not null default 'count',
  period_start date,
  period_end date,
  updated_by uuid not null references auth.users(id) on delete restrict,
  updated_at timestamptz not null default now(),
  check(period_end is null or period_start is null or period_end>=period_start)
);
create index if not exists programme_kpis_programme_idx on public.programme_kpis(programme_id);

create table if not exists public.programme_event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.programme_events(id) on delete restrict,
  member_id uuid not null references public.members(id) on delete restrict,
  attendee_user_id uuid not null references auth.users(id) on delete restrict,
  registration_status text not null default 'registered'
    check(registration_status in ('registered','cancelled','attended','no_show')),
  registered_at timestamptz not null default now(),
  checked_in_at timestamptz,
  checked_in_by uuid references auth.users(id) on delete set null,
  unique(event_id,attendee_user_id)
);
create index if not exists programme_event_registrations_event_idx on public.programme_event_registrations(event_id,registration_status);

create table if not exists public.meeting_attendees (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meeting_records(id) on delete restrict,
  member_id uuid not null references public.members(id) on delete restrict,
  attendance_status text not null default 'present' check(attendance_status in ('present','late','absent','excused')),
  recorded_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique(meeting_id,member_id)
);

alter table public.programmes enable row level security;
alter table public.programme_milestones enable row level security;
alter table public.programme_kpis enable row level security;
alter table public.programme_event_registrations enable row level security;
alter table public.meeting_attendees enable row level security;
alter table public.programme_events enable row level security;
alter table public.meeting_records enable row level security;

drop policy if exists "events managed by authorized staff" on public.programme_events;
drop policy if exists "events visible to staff" on public.programme_events;
create policy "published events are public"
on public.programme_events for select to anon,authenticated
using (publication_status='published' and status<>'cancelled');
create policy "events visible within assigned scope"
on public.programme_events for select to authenticated
using (unit_id is not null and private.can_access_org_unit(unit_id));
create policy "events managed within assigned scope"
on public.programme_events for insert to authenticated
with check (
  unit_id is not null and created_by=(select auth.uid())
  and organizer_user_id=(select auth.uid())
  and private.can_manage_org_unit(unit_id)
);
create policy "events updated within assigned scope"
on public.programme_events for update to authenticated
using (unit_id is not null and private.can_manage_org_unit(unit_id))
with check (unit_id is not null and private.can_manage_org_unit(unit_id));

drop policy if exists "meetings managed by secretariat" on public.meeting_records;
drop policy if exists "meetings visible to staff" on public.meeting_records;
create policy "meetings visible within assigned scope"
on public.meeting_records for select to authenticated
using (unit_id is not null and private.can_access_org_unit(unit_id));
create policy "meetings created within assigned scope"
on public.meeting_records for insert to authenticated
with check (unit_id is not null and created_by=(select auth.uid()) and private.can_manage_org_unit(unit_id));
create policy "meetings updated within assigned scope"
on public.meeting_records for update to authenticated
using (unit_id is not null and private.can_manage_org_unit(unit_id))
with check (unit_id is not null and private.can_manage_org_unit(unit_id));

create policy "programmes visible within assigned scope"
on public.programmes for select to authenticated
using (private.can_access_org_unit(unit_id));
create policy "programmes created within assigned scope"
on public.programmes for insert to authenticated
with check (created_by=(select auth.uid()) and owner_user_id=(select auth.uid()) and private.can_manage_org_unit(unit_id));
create policy "programmes updated within assigned scope"
on public.programmes for update to authenticated
using (private.can_manage_org_unit(unit_id))
with check (private.can_manage_org_unit(unit_id));

create policy "milestones visible within programme scope"
on public.programme_milestones for select to authenticated
using (exists(select 1 from public.programmes p where p.id=programme_id and private.can_access_org_unit(p.unit_id)));
create policy "milestones created within programme scope"
on public.programme_milestones for insert to authenticated
with check (created_by=(select auth.uid()) and exists(select 1 from public.programmes p where p.id=programme_id and private.can_manage_org_unit(p.unit_id)));
create policy "milestones updated within programme scope"
on public.programme_milestones for update to authenticated
using (exists(select 1 from public.programmes p where p.id=programme_id and private.can_manage_org_unit(p.unit_id)))
with check (exists(select 1 from public.programmes p where p.id=programme_id and private.can_manage_org_unit(p.unit_id)));

create policy "programme kpis visible within programme scope"
on public.programme_kpis for select to authenticated
using (exists(select 1 from public.programmes p where p.id=programme_id and private.can_access_org_unit(p.unit_id)));
create policy "programme kpis managed within programme scope"
on public.programme_kpis for all to authenticated
using (exists(select 1 from public.programmes p where p.id=programme_id and private.can_manage_org_unit(p.unit_id)))
with check (updated_by=(select auth.uid()) and exists(select 1 from public.programmes p where p.id=programme_id and private.can_manage_org_unit(p.unit_id)));

create policy "event registrations visible to attendee or organizer"
on public.programme_event_registrations for select to authenticated
using (
  attendee_user_id=(select auth.uid())
  or exists(select 1 from public.programme_events e where e.id=event_id and private.can_access_org_unit(e.unit_id))
);

create policy "meeting attendees visible within meeting scope"
on public.meeting_attendees for select to authenticated
using (exists(select 1 from public.meeting_records m where m.id=meeting_id and private.can_access_org_unit(m.unit_id)));
create policy "meeting attendees recorded within meeting scope"
on public.meeting_attendees for insert to authenticated
with check (
  recorded_by=(select auth.uid())
  and exists(select 1 from public.meeting_records m where m.id=meeting_id and private.can_manage_org_unit(m.unit_id))
  and private.member_belongs_to_org_unit(member_id,(select m.unit_id from public.meeting_records m where m.id=meeting_id))
);

revoke all on public.programme_event_registrations from authenticated;
grant select on public.programme_event_registrations to authenticated;
revoke all on public.meeting_attendees from authenticated;
grant select,insert on public.meeting_attendees to authenticated;
revoke all on public.programmes from authenticated;
grant select,insert,update on public.programmes to authenticated;
revoke all on public.programme_milestones from authenticated;
grant select,insert,update on public.programme_milestones to authenticated;
revoke all on public.programme_kpis from authenticated;
grant select,insert,update on public.programme_kpis to authenticated;
revoke all on public.programme_events from anon,authenticated;
grant select (id,title,description,event_type,status,starts_at,ends_at,venue,region,district,publication_status)
on public.programme_events to anon;
grant select on public.programme_events to authenticated;
grant insert,update on public.programme_events to authenticated;
revoke all on public.meeting_records from authenticated;
grant select,insert,update on public.meeting_records to authenticated;

create or replace function private.guard_programme_scope_update()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if tg_table_name='programme_events' then
    if new.unit_id is distinct from old.unit_id or new.created_by is distinct from old.created_by
       or new.organizer_user_id is distinct from old.organizer_user_id then
      raise exception 'Event owner and organizational scope are immutable';
    end if;
    if new.ends_at is not null and new.starts_at is not null and new.ends_at<new.starts_at then
      raise exception 'Event end must be after its start';
    end if;
  elsif tg_table_name='meeting_records' then
    if new.unit_id is distinct from old.unit_id or new.created_by is distinct from old.created_by then
      raise exception 'Meeting owner and organizational scope are immutable';
    end if;
  elsif tg_table_name='programmes' then
    if new.unit_id is distinct from old.unit_id or new.created_by is distinct from old.created_by
       or new.owner_user_id is distinct from old.owner_user_id then
      raise exception 'Programme owner and organizational scope are immutable';
    end if;
  elsif tg_table_name='programme_milestones' then
    if new.programme_id is distinct from old.programme_id or new.created_by is distinct from old.created_by then
      raise exception 'Milestone programme and creator are immutable';
    end if;
  elsif tg_table_name='programme_kpis' then
    if new.programme_id is distinct from old.programme_id then
      raise exception 'KPI programme is immutable';
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function private.guard_programme_scope_update() from public,anon,authenticated;
drop trigger if exists guard_programme_event_scope on public.programme_events;
create trigger guard_programme_event_scope before update on public.programme_events
for each row execute function private.guard_programme_scope_update();
drop trigger if exists guard_meeting_record_scope on public.meeting_records;
create trigger guard_meeting_record_scope before update on public.meeting_records
for each row execute function private.guard_programme_scope_update();
drop trigger if exists guard_programme_scope on public.programmes;
create trigger guard_programme_scope before update on public.programmes
for each row execute function private.guard_programme_scope_update();
drop trigger if exists guard_programme_milestone_scope on public.programme_milestones;
create trigger guard_programme_milestone_scope before update on public.programme_milestones
for each row execute function private.guard_programme_scope_update();
drop trigger if exists guard_programme_kpi_scope on public.programme_kpis;
create trigger guard_programme_kpi_scope before update on public.programme_kpis
for each row execute function private.guard_programme_scope_update();

create or replace function public.register_for_programme_event(p_event_id uuid,p_member_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid:=auth.uid();
  v_event public.programme_events%rowtype;
  v_registration_id uuid;
  v_existing_status text;
  v_count integer;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_event from public.programme_events where id=p_event_id for update;
  if not found or v_event.publication_status<>'published' or not v_event.registration_open
     or v_event.status='cancelled' or (v_event.registration_deadline is not null and v_event.registration_deadline<now()) then
    raise exception 'Registration is not open for this event' using errcode='23514';
  end if;
  if not exists(select 1 from public.members m where m.id=p_member_id and m.owner_user_id=v_user_id and m.status='active') then
    raise exception 'An active membership record is required to register' using errcode='42501';
  end if;
  select id,registration_status into v_registration_id,v_existing_status
  from public.programme_event_registrations
  where event_id=p_event_id and attendee_user_id=v_user_id;
  if v_registration_id is not null and v_existing_status in ('registered','attended') then return v_registration_id; end if;
  if v_event.capacity is not null then
    select count(*)::integer into v_count from public.programme_event_registrations
    where event_id=p_event_id and registration_status in ('registered','attended');
    if v_count>=v_event.capacity then raise exception 'Event capacity has been reached' using errcode='23514'; end if;
  end if;
  if v_registration_id is not null then
    update public.programme_event_registrations
    set member_id=p_member_id,registration_status='registered',registered_at=now(),checked_in_at=null,checked_in_by=null
    where id=v_registration_id;
  else
    insert into public.programme_event_registrations(event_id,member_id,attendee_user_id)
    values(p_event_id,p_member_id,v_user_id) returning id into v_registration_id;
  end if;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'event.registration.created','programme_event_registration',v_registration_id,jsonb_build_object('event_id',p_event_id));
  return v_registration_id;
end;
$function$;

create or replace function public.check_in_programme_event(p_registration_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid:=auth.uid();
  v_registration public.programme_event_registrations%rowtype;
  v_event public.programme_events%rowtype;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_registration from public.programme_event_registrations where id=p_registration_id for update;
  if not found then raise exception 'Registration not found' using errcode='P0002'; end if;
  select * into v_event from public.programme_events where id=v_registration.event_id;
  if not private.can_manage_org_unit(v_event.unit_id) then
    raise exception 'You are not authorized to check in this attendee' using errcode='42501';
  end if;
  if v_registration.registration_status not in ('registered','attended') then
    raise exception 'This registration cannot be checked in' using errcode='23514';
  end if;
  update public.programme_event_registrations
  set registration_status='attended',checked_in_at=coalesce(checked_in_at,now()),checked_in_by=v_user_id
  where id=p_registration_id;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'event.attendee.checked_in','programme_event_registration',p_registration_id,jsonb_build_object('event_id',v_event.id));
  return 'attended';
end;
$function$;

create or replace function private.audit_programme_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare v_id uuid; v_unit_id uuid; v_table text:=tg_table_name;
begin
  v_id:=case when tg_op='DELETE' then old.id else new.id end;
  if v_table in ('programme_milestones','programme_kpis') then
    select p.unit_id into v_unit_id from public.programmes p
    where p.id=case when tg_op='DELETE' then old.programme_id else new.programme_id end;
  elsif v_table='programme_event_registrations' then
    select e.unit_id into v_unit_id from public.programme_events e
    where e.id=case when tg_op='DELETE' then old.event_id else new.event_id end;
  elsif v_table='meeting_attendees' then
    select m.unit_id into v_unit_id from public.meeting_records m
    where m.id=case when tg_op='DELETE' then old.meeting_id else new.meeting_id end;
  else
    v_unit_id:=case when tg_op='DELETE' then old.unit_id else new.unit_id end;
  end if;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values((select auth.uid()),'programme.'||v_table||'.'||lower(tg_op),v_table,v_id,jsonb_build_object('unit_id',v_unit_id));
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function private.audit_programme_change() from public,anon,authenticated;
drop trigger if exists audit_programme_event_change on public.programme_events;
create trigger audit_programme_event_change after insert or update or delete on public.programme_events
for each row execute function private.audit_programme_change();
drop trigger if exists audit_meeting_record_change on public.meeting_records;
create trigger audit_meeting_record_change after insert or update or delete on public.meeting_records
for each row execute function private.audit_programme_change();
drop trigger if exists audit_programme_change on public.programmes;
create trigger audit_programme_change after insert or update or delete on public.programmes
for each row execute function private.audit_programme_change();
drop trigger if exists audit_programme_milestone_change on public.programme_milestones;
create trigger audit_programme_milestone_change after insert or update or delete on public.programme_milestones
for each row execute function private.audit_programme_change();
drop trigger if exists audit_programme_kpi_change on public.programme_kpis;
create trigger audit_programme_kpi_change after insert or update or delete on public.programme_kpis
for each row execute function private.audit_programme_change();
drop trigger if exists audit_event_registration_change on public.programme_event_registrations;
create trigger audit_event_registration_change after insert or update or delete on public.programme_event_registrations
for each row execute function private.audit_programme_change();
drop trigger if exists audit_meeting_attendee_change on public.meeting_attendees;
create trigger audit_meeting_attendee_change after insert or update or delete on public.meeting_attendees
for each row execute function private.audit_programme_change();

revoke all on function public.register_for_programme_event(uuid,uuid) from public,anon;
revoke all on function public.check_in_programme_event(uuid) from public,anon;
grant execute on function public.register_for_programme_event(uuid,uuid) to authenticated;
grant execute on function public.check_in_programme_event(uuid) to authenticated;
