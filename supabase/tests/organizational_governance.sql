-- Synthetic organizational governance tests. Never run against production.
\set ON_ERROR_STOP on

insert into public.user_profiles(id,email,display_name,role,scope_type,scope_id) values
('10000000-0000-4000-8000-000000000001','registrar@test.invalid','Registrar','mobilizer','district','Kampala District'),
('10000000-0000-4000-8000-000000000002','reviewer@test.invalid','Reviewer','district','district','Kampala District'),
('10000000-0000-4000-8000-000000000003','outsider@test.invalid','Outside reviewer','district','district','Wakiso District'),
('10000000-0000-4000-8000-000000000004','admin@test.invalid','Administrator','administrator',null,null),
('10000000-0000-4000-8000-000000000005','second-registrar@test.invalid','Second Registrar','mobilizer','district','Kampala District')
on conflict (id) do nothing;

insert into public.org_units(id,unit_type,name,code,parent_id) values
('20000000-0000-4000-8000-000000000020','district','Wakiso District','UG-WAK','20000000-0000-4000-8000-000000000002')
on conflict (id) do nothing;

insert into public.people(id,full_name,created_by) values
('30000000-0000-4000-8000-000000000001','Synthetic Applicant','10000000-0000-4000-8000-000000000001')
on conflict (id) do nothing;

insert into public.members(id,person_id,owner_user_id,status,member_role,created_by)
values (
  '40000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  'active','member','10000000-0000-4000-8000-000000000001'
)
on conflict (id) do nothing;

insert into public.organizational_vacancies(id,title,unit_id,status,created_by)
values (
  '50000000-0000-4000-8000-000000000001',
  'District Treasurer',
  '20000000-0000-4000-8000-000000000003',
  'open',
  '10000000-0000-4000-8000-000000000004'
)
on conflict (id) do nothing;

set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);

insert into public.organizational_role_applications(
  id,vacancy_id,member_id,applicant_user_id,unit_id,motivation,status
) values (
  '60000000-0000-4000-8000-000000000001',
  '50000000-0000-4000-8000-000000000001',
  '40000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000003',
  'Synthetic application','submitted'
);

do $test$
begin
  if (select count(*) from public.organizational_vacancies where status='open') <> 1 then
    raise exception 'Active members should be able to view open vacancies';
  end if;
  if (select count(*) from public.organizational_role_applications) <> 1 then
    raise exception 'Applicant must see their own role application';
  end if;

  begin
    insert into public.organizational_role_applications(
      vacancy_id,member_id,applicant_user_id,unit_id,status
    ) values (
      '50000000-0000-4000-8000-000000000001',
      '40000000-0000-4000-8000-000000000001',
      '10000000-0000-4000-8000-000000000005',
      '20000000-0000-4000-8000-000000000003',
      'submitted'
    );
    raise exception 'Applicant was allowed to submit for another member';
  exception when insufficient_privilege then null;
  end;
end
$test$;

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);

do $reviewer$
begin
  if (select count(*) from public.organizational_role_applications) <> 1 then
    raise exception 'District reviewer should see applications within their assigned district';
  end if;
  update public.organizational_role_applications
  set status='approved',reviewed_by='10000000-0000-4000-8000-000000000002',reviewed_at=now()
  where id='60000000-0000-4000-8000-000000000001';
  if not exists (
    select 1 from public.organizational_role_applications
    where id='60000000-0000-4000-8000-000000000001' and status='approved'
  ) then
    raise exception 'Scoped district reviewer could not approve an application';
  end if;
  begin
    update public.organizational_role_applications
    set member_id='40000000-0000-4000-8000-000000000099'
    where id='60000000-0000-4000-8000-000000000001';
  exception when raise_exception then null;
  end;
  if (select member_id from public.organizational_role_applications where id='60000000-0000-4000-8000-000000000001') <> '40000000-0000-4000-8000-000000000001' then
    raise exception 'Role application identity was mutable';
  end if;

  insert into public.organizational_appointments(
    id,member_id,unit_id,title,start_date,end_date,status,appointed_by,appointment_reference
  ) values (
    '70000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000003',
    'District Treasurer',
    current_date,
    current_date + 365,
    'active',
    '10000000-0000-4000-8000-000000000002',
    'PLU-APPT-TEST-001'
  );

  insert into public.organizational_committees(id,unit_id,name,created_by)
  values (
    '80000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000003',
    'District Executive Committee',
    '10000000-0000-4000-8000-000000000002'
  );

  insert into public.organizational_committee_members(
    committee_id,member_id,position_title,appointed_by
  ) values (
    '80000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    'Treasurer',
    '10000000-0000-4000-8000-000000000002'
  );
end
$reviewer$;

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',false);
do $outsider$
begin
  if (select count(*) from public.organizational_role_applications) <> 0 then
    raise exception 'Cross-district reviewer read was not denied';
  end if;
  if (select count(*) from public.organizational_appointments) <> 0 then
    raise exception 'Cross-district appointment read was not denied';
  end if;
end
$outsider$;

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
do $member$
begin
  if (select count(*) from public.organizational_appointments) <> 1 then
    raise exception 'Appointed member should see their own appointment';
  end if;
  if (select count(*) from public.active_organizational_appointments) <> 1 then
    raise exception 'Active appointment view should include current appointment';
  end if;
end
$member$;
reset role;

do $audit$
begin
  if (select count(*) from public.audit_events where entity_type in (
    'organizational_role_applications','organizational_appointments',
    'organizational_committees','organizational_committee_members'
  )) < 4 then
    raise exception 'Organizational governance actions were not audited';
  end if;
end
$audit$;

select 'organizational governance tests passed' as result;
