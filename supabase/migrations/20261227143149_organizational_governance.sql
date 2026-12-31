-- Organizational governance: vacancies, role applications, appointments and committees.
-- Additive migration; no existing organizational or membership records are removed.

-- Shared account-active predicate is defined before later scoped modules use it.
alter table public.user_profiles
  add column if not exists is_active boolean not null default true;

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
revoke all on function private.is_active_user() from public,anon;
grant execute on function private.is_active_user() to authenticated,service_role;


create table if not exists public.organizational_role_applications (
  id uuid primary key default gen_random_uuid(),
  vacancy_id uuid not null references public.organizational_vacancies(id) on delete restrict,
  member_id uuid not null references public.members(id) on delete restrict,
  applicant_user_id uuid not null references auth.users(id) on delete restrict,
  unit_id uuid not null references public.org_units(id) on delete restrict,
  motivation text,
  status text not null default 'submitted'
    check (status in ('draft','submitted','under_review','returned','approved','rejected','withdrawn')),
  reviewed_by uuid references auth.users(id) on delete restrict,
  reviewed_at timestamptz,
  reviewer_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (reviewed_at is null or reviewed_by is not null)
);

create unique index if not exists organizational_role_applications_open_unique
  on public.organizational_role_applications(vacancy_id,member_id)
  where status in ('draft','submitted','under_review','returned');

create index if not exists organizational_role_applications_applicant_idx
  on public.organizational_role_applications(applicant_user_id,created_at desc);
create index if not exists organizational_role_applications_unit_idx
  on public.organizational_role_applications(unit_id,status,created_at desc);

create table if not exists public.organizational_appointments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete restrict,
  vacancy_id uuid references public.organizational_vacancies(id) on delete restrict,
  unit_id uuid not null references public.org_units(id) on delete restrict,
  title text not null,
  start_date date not null,
  end_date date,
  status text not null default 'active'
    check (status in ('active','expired','resigned','revoked')),
  appointed_by uuid not null references auth.users(id) on delete restrict,
  appointment_reference text unique,
  supporting_document_id uuid references public.documents(id) on delete set null,
  decision_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);

create index if not exists organizational_appointments_member_idx
  on public.organizational_appointments(member_id,start_date desc);
create index if not exists organizational_appointments_unit_idx
  on public.organizational_appointments(unit_id,status,end_date);

create table if not exists public.organizational_committees (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.org_units(id) on delete restrict,
  name text not null,
  description text,
  status text not null default 'active' check (status in ('active','inactive','dissolved')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(unit_id,name)
);

create table if not exists public.organizational_committee_members (
  id uuid primary key default gen_random_uuid(),
  committee_id uuid not null references public.organizational_committees(id) on delete restrict,
  member_id uuid not null references public.members(id) on delete restrict,
  position_title text not null default 'Member',
  start_date date not null default current_date,
  end_date date,
  appointed_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date),
  unique(committee_id,member_id,start_date)
);

create index if not exists organizational_committee_members_member_idx
  on public.organizational_committee_members(member_id,end_date);

-- Scope resolution uses the trusted profile table, never user-editable JWT metadata.
create or replace function private.is_open_org_vacancy(p_vacancy_id uuid,p_unit_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.organizational_vacancies v
    where v.id=p_vacancy_id and v.unit_id=p_unit_id and v.status='open'
      and (v.opens_at is null or v.opens_at<=now())
      and (v.closes_at is null or v.closes_at>=now())
  )
$function$;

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
    select 1
    from public.user_profiles profile
    where profile.id=(select auth.uid())
      and (
        profile.role in ('administrator','secretary','leadership')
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
    where profile.id=(select auth.uid())
      and profile.role in ('administrator','secretary')
  ) or (
    private.can_access_org_unit(p_unit_id)
    and exists (
      select 1 from public.user_profiles profile
      where profile.id=(select auth.uid()) and profile.role='district'
    )
  )
$function$;

revoke all on function private.is_open_org_vacancy(uuid,uuid) from public,anon;
revoke all on function private.can_access_org_unit(uuid) from public,anon;
revoke all on function private.can_manage_org_unit(uuid) from public,anon;
grant execute on function private.is_open_org_vacancy(uuid,uuid) to authenticated,service_role;
grant execute on function private.can_access_org_unit(uuid) to authenticated,service_role;
grant execute on function private.can_manage_org_unit(uuid) to authenticated,service_role;

alter table public.organizational_role_applications enable row level security;
alter table public.organizational_appointments enable row level security;
alter table public.organizational_committees enable row level security;
alter table public.organizational_committee_members enable row level security;

drop policy if exists "vacancies managed by administrators" on public.organizational_vacancies;
drop policy if exists "vacancies visible to staff" on public.organizational_vacancies;
create policy "vacancies visible within organizational scope"
on public.organizational_vacancies for select to authenticated
using (
  (unit_id is not null and private.can_access_org_unit(unit_id))
  or (unit_id is null and exists (select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role in ('administrator','secretary','leadership')))
);
create policy "vacancies managed within organizational scope"
on public.organizational_vacancies for all to authenticated
using (
  (unit_id is not null and private.can_manage_org_unit(unit_id))
  or (unit_id is null and exists (select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role in ('administrator','secretary')))
)
with check (
  (unit_id is not null and private.can_manage_org_unit(unit_id))
  or (unit_id is null and exists (select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role in ('administrator','secretary')))
);

create policy "open vacancies visible to active members"
on public.organizational_vacancies for select to authenticated
using (
  status='open'
  and exists (
    select 1 from public.members m
    where m.owner_user_id=(select auth.uid()) and m.status='active'
  )
);

create policy "role applications visible to applicant or scoped reviewers"
on public.organizational_role_applications for select to authenticated
using (
  applicant_user_id=(select auth.uid())
  or private.can_access_org_unit(unit_id)
);
create policy "members apply for scoped vacancies"
on public.organizational_role_applications for insert to authenticated
with check (
  applicant_user_id=(select auth.uid())
  and status in ('draft','submitted')
  and exists (
    select 1 from public.members m
    where m.id=member_id and m.owner_user_id=(select auth.uid()) and m.status='active'
  )
  and private.is_open_org_vacancy(vacancy_id,unit_id)
);
create policy "authorized officers review role applications"
on public.organizational_role_applications for update to authenticated
using (private.can_manage_org_unit(unit_id))
with check (
  private.can_manage_org_unit(unit_id)
  and (reviewed_by is null or reviewed_by=(select auth.uid()))
);

create policy "appointments visible to member or scoped staff"
on public.organizational_appointments for select to authenticated
using (
  exists (
    select 1 from public.members m
    where m.id=member_id and m.owner_user_id=(select auth.uid())
  )
  or private.can_access_org_unit(unit_id)
);
create policy "appointments managed by authorized officers"
on public.organizational_appointments for insert to authenticated
with check (
  private.can_manage_org_unit(unit_id)
  and appointed_by=(select auth.uid())
);
create policy "appointments updated by authorized officers"
on public.organizational_appointments for update to authenticated
using (private.can_manage_org_unit(unit_id))
with check (private.can_manage_org_unit(unit_id));
create policy "appointments are not deletable"
on public.organizational_appointments for delete to authenticated
using (false);

create policy "committees visible within organizational scope"
on public.organizational_committees for select to authenticated
using (private.can_access_org_unit(unit_id));
create policy "committees created within organizational scope"
on public.organizational_committees for insert to authenticated
with check (private.can_manage_org_unit(unit_id) and created_by=(select auth.uid()));
create policy "committees updated within organizational scope"
on public.organizational_committees for update to authenticated
using (private.can_manage_org_unit(unit_id))
with check (private.can_manage_org_unit(unit_id));

create policy "committee memberships visible within organizational scope"
on public.organizational_committee_members for select to authenticated
using (
  exists (
    select 1 from public.organizational_committees c
    where c.id=committee_id and private.can_access_org_unit(c.unit_id)
  )
  or exists (
    select 1 from public.members m
    where m.id=member_id and m.owner_user_id=(select auth.uid())
  )
);
create policy "committee memberships managed by authorized officers"
on public.organizational_committee_members for insert to authenticated
with check (
  appointed_by=(select auth.uid())
  and exists (
    select 1 from public.organizational_committees c
    where c.id=committee_id and private.can_manage_org_unit(c.unit_id)
  )
);

create or replace view public.active_organizational_appointments
with (security_invoker=true)
as
select a.id,a.member_id,a.unit_id,a.title,a.start_date,a.end_date,a.appointment_reference
from public.organizational_appointments a
where a.status='active' and a.start_date<=current_date
  and (a.end_date is null or a.end_date>=current_date);

grant select on public.organizational_role_applications,
  public.organizational_appointments,public.organizational_committees,
  public.organizational_committee_members,public.active_organizational_appointments
to authenticated;
grant insert,update on public.organizational_role_applications to authenticated;
grant insert,update on public.organizational_appointments to authenticated;
grant insert,update on public.organizational_committees to authenticated;
grant insert on public.organizational_committee_members to authenticated;
revoke delete on public.organizational_role_applications,
  public.organizational_appointments,public.organizational_committees,
  public.organizational_committee_members from authenticated;

create or replace function private.guard_org_appointment_update()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if row(new.member_id,new.vacancy_id,new.unit_id,new.title,new.start_date,new.appointed_by)
     is distinct from
     row(old.member_id,old.vacancy_id,old.unit_id,old.title,old.start_date,old.appointed_by) then
    raise exception 'Appointment identity and original authority are immutable; create a new appointment or record a status change';
  end if;
  return new;
end;
$function$;

create or replace function private.guard_org_role_application_update()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if row(new.vacancy_id,new.member_id,new.applicant_user_id,new.unit_id)
     is distinct from
     row(old.vacancy_id,old.member_id,old.applicant_user_id,old.unit_id) then
    raise exception 'Role application identity and organizational scope are immutable';
  end if;
  if old.status in ('approved','rejected','withdrawn') and new.status is distinct from old.status then
    raise exception 'A final role application decision cannot be overwritten';
  end if;
  return new;
end;
$function$;

revoke all on function private.guard_org_appointment_update() from public,anon,authenticated;
revoke all on function private.guard_org_role_application_update() from public,anon,authenticated;

drop trigger if exists guard_org_appointment_update on public.organizational_appointments;
create trigger guard_org_appointment_update
before update on public.organizational_appointments
for each row execute function private.guard_org_appointment_update();

drop trigger if exists guard_org_role_application_update on public.organizational_role_applications;
create trigger guard_org_role_application_update
before update on public.organizational_role_applications
for each row execute function private.guard_org_role_application_update();

-- Governance history is append-only through this internal trigger.
create or replace function private.audit_org_governance_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id uuid;
  v_action text;
begin
  v_id := case when tg_op='DELETE' then old.id else new.id end;
  v_action := lower(tg_table_name) || '.' || lower(tg_op);
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values (
    (select auth.uid()), 'organization.' || v_action, tg_table_name, v_id,
    case when tg_op='DELETE' then null
      else jsonb_build_object('status',to_jsonb(new)->>'status','unit_id',to_jsonb(new)->>'unit_id')
    end
  );
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function private.audit_org_governance_change() from public,anon,authenticated;

drop trigger if exists audit_org_vacancy_change on public.organizational_vacancies;
create trigger audit_org_vacancy_change
after insert or update or delete on public.organizational_vacancies
for each row execute function private.audit_org_governance_change();

drop trigger if exists audit_org_role_application_change on public.organizational_role_applications;
create trigger audit_org_role_application_change
after insert or update or delete on public.organizational_role_applications
for each row execute function private.audit_org_governance_change();

drop trigger if exists audit_org_appointment_change on public.organizational_appointments;
create trigger audit_org_appointment_change
after insert or update or delete on public.organizational_appointments
for each row execute function private.audit_org_governance_change();

drop trigger if exists audit_org_committee_change on public.organizational_committees;
create trigger audit_org_committee_change
after insert or update or delete on public.organizational_committees
for each row execute function private.audit_org_governance_change();

drop trigger if exists audit_org_committee_member_change on public.organizational_committee_members;
create trigger audit_org_committee_member_change
after insert or update or delete on public.organizational_committee_members
for each row execute function private.audit_org_governance_change();
