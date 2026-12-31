-- Synthetic user administration and active-session tests.
\set ON_ERROR_STOP on

-- Seed owner-scoped operational data for the inactive-account visibility test.
-- Seed a member and application owned by the account that will be suspended.
insert into public.people(id,full_name,region,district,created_by,nin_hash,nin_last4) values
('a0000000-0000-4000-8000-000000000004','Inactive Applicant','Kampala','Kampala','10000000-0000-4000-8000-000000000005','synthetic-inactive-nin-hash','5678');
insert into public.membership_applications(
  id,application_number,person_id,applicant_user_id,status,submitted_at,region,district
) values (
  'a0000000-0000-4000-8000-000000000005','PLU-APP-TEST-INACTIVE',
  'a0000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000005',
  'submitted',now(),'Kampala','Kampala'
);
insert into public.members(
  id,membership_number,person_id,application_id,owner_user_id,status,region,district
) values (
  'a0000000-0000-4000-8000-000000000006','PLU-MEM-TEST-INACTIVE',
  'a0000000-0000-4000-8000-000000000004','a0000000-0000-4000-8000-000000000005',
  '10000000-0000-4000-8000-000000000005','active','Kampala','Kampala'
);

insert into public.messages(id,sender_user_id,recipient_user_id,subject,body) values
('a0000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000004','Synthetic message','Inactive account visibility test');
insert into public.internal_memos(id,title,body,priority,created_by) values
('a0000000-0000-4000-8000-000000000002','Synthetic memo','Inactive account visibility test','normal','10000000-0000-4000-8000-000000000004');
insert into public.memo_recipients(memo_id,recipient_user_id) values
('a0000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000005');
insert into public.notifications(id,recipient_user_id,title,body,category) values
('a0000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000005','Synthetic notice','Inactive account visibility test','system');
insert into public.sync_receipts(user_id,idempotency_key,entity_type) values
('10000000-0000-4000-8000-000000000005','inactive-sync-test','synthetic');
insert into storage.objects(bucket_id,name,owner_id) values
('plu-member-media','10000000-0000-4000-8000-000000000005/profile.png','10000000-0000-4000-8000-000000000005');


set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000004',false);
select public.admin_set_user_role(
  '10000000-0000-4000-8000-000000000005','finance','district','Kampala'
);

do $admin$
begin
  if not exists(select 1 from public.user_profiles where id='10000000-0000-4000-8000-000000000005' and role='finance' and scope_type='district' and scope_id='Kampala') then
    raise exception 'Administrator could not assign a scoped finance role';
  end if;
  if has_column_privilege('authenticated','public.user_profiles','role','UPDATE')
     or has_column_privilege('authenticated','public.user_profiles','scope_id','UPDATE')
     or has_column_privilege('authenticated','public.user_profiles','is_active','UPDATE') then
    raise exception 'Authenticated users can directly modify privileged profile fields';
  end if;
  begin
    perform public.admin_set_user_role('10000000-0000-4000-8000-000000000005','administrator',null,null);
    raise exception 'Administrator was allowed to grant an administrator role';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.admin_set_user_role('10000000-0000-4000-8000-000000000004','member',null,null);
    raise exception 'Administrator was allowed to change their own role';
  exception when insufficient_privilege then null;
  end;
end
$admin$;

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000008',false);
select public.admin_set_user_role(
  '10000000-0000-4000-8000-000000000005','administrator',null,null
);
select public.admin_set_user_active(
  '10000000-0000-4000-8000-000000000005',false,'Synthetic account suspension test'
);

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000005',false);
do $inactive$
begin
  if private.is_active_user() then raise exception 'Deactivated account still appears active'; end if;
  if (select count(*) from public.membership_applications) <> 0
     or (select count(*) from public.people) <> 0
     or (select count(*) from public.members) <> 0 then
    raise exception 'Deactivated user can still read their membership identity records';
  end if;
  begin
    perform * from public.submit_membership_application(
      'Inactive Synthetic Applicant','CM123456789012','+256700000099',
      'inactive@test.invalid','1990-01-01','Male','Test address',
      'Kampala','Kampala','web','inactive-request-key-0001'
    );
    raise exception 'Inactive user submitted a membership application';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.list_plu_message_recipients();
    raise exception 'Inactive user listed platform message recipients';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.acknowledge_plu_memo('a0000000-0000-4000-8000-000000000002');
    raise exception 'Inactive user acknowledged an official memo';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.submit_recruitment_lead(
      'Inactive Prospect','+256700000099',null,
      '20000000-0000-4000-8000-000000000003',null,true,'field_visit',
      'a9000000-0000-4000-8000-000000000001'
    );
    raise exception 'Inactive user submitted a recruitment lead';
  exception when insufficient_privilege then null;
  end;
  if (select count(*) from public.messages where sender_user_id=auth.uid() or recipient_user_id=auth.uid()) <> 0 then
    raise exception 'Deactivated user can still read their messages';
  end if;
  if (select count(*) from public.internal_memos) <> 0
     or (select count(*) from public.memo_recipients) <> 0 then
    raise exception 'Deactivated user can still read memo content or recipients';
  end if;
  if (select count(*) from public.notifications) <> 0 then
    raise exception 'Deactivated user can still read notifications';
  end if;
  if (select count(*) from public.sync_receipts) <> 0 then
    raise exception 'Deactivated user can still read synchronization receipts';
  end if;
  if (select count(*) from storage.objects where bucket_id='plu-member-media') <> 0 then
    raise exception 'Deactivated user can still read private member media';
  end if;
  if private.can_access_org_unit('20000000-0000-4000-8000-000000000003') then
    raise exception 'Deactivated account retains organizational scope access';
  end if;
  begin
    insert into public.finance_accounts(account_code,name,currency,account_class,opening_balance,created_by)
    values('INACTIVE-TEST','Inactive account test','UGX','asset',0,auth.uid());
    raise exception 'Deactivated user inserted a financial account';
  exception when insufficient_privilege then null;
  end;
end
$inactive$;

reset role;
do $audit$
begin
  if exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace
    join pg_language l on l.oid=p.prolang
    where n.nspname='public' and l.lanname='plpgsql'
      and p.prosecdef is true
      and has_function_privilege('authenticated',p.oid,'EXECUTE')
      and position('private.is_active_user()' in pg_get_functiondef(p.oid))=0
  ) then
    raise exception 'An authenticated SECURITY DEFINER function lacks an active-session guard';
  end if;
  if (select count(*) from public.audit_events where action like 'administration.user_%') < 3 then
    raise exception 'User role and activation changes were not audited';
  end if;
end
$audit$;

select 'account administration tests passed' as result;

-- Clear the previous synthetic JWT identity before privileged fixture seeding.
select set_config('request.jwt.claim.sub','',false);

-- District-scoped delegation: appoint a mobilizer only within the district subtree.
insert into public.org_units(id,unit_type,name,code,parent_id) values
('30000000-0000-4000-8000-000000000001','national','Delegation Test National','TEST-NAT',null),
('30000000-0000-4000-8000-000000000002','region','Delegation Test Region','TEST-REG','30000000-0000-4000-8000-000000000001'),
('30000000-0000-4000-8000-000000000003','district','Delegation Test District','TEST-DIST','30000000-0000-4000-8000-000000000002'),
('30000000-0000-4000-8000-000000000004','subcounty','Delegation Test Subcounty','TEST-SUB','30000000-0000-4000-8000-000000000003'),
('30000000-0000-4000-8000-000000000005','district','Out-of-scope Test District','TEST-OUT','30000000-0000-4000-8000-000000000002')
on conflict(id) do nothing;

insert into public.user_profiles(id,email,display_name,role,scope_type,scope_id,is_active) values
('10000000-0000-4000-8000-000000000006','district-delegate@test.invalid','District Delegate','district','district','30000000-0000-4000-8000-000000000003',true),
('10000000-0000-4000-8000-000000000007','local-target@test.invalid','Local Target','member',null,null,true)
on conflict(id) do update set
  role=excluded.role,scope_type=excluded.scope_type,scope_id=excluded.scope_id,
  is_active=true,updated_at=now();

insert into public.members(
  id,membership_number,person_id,owner_user_id,status,region,district
) values (
  'b0000000-0000-4000-8000-000000000007','PLU-MEM-DELEGATION-TEST-002',
  'a0000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000007',
  'active','Delegation Test Region','Delegation Test District'
) on conflict(id) do nothing;

set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000006',false);
do $candidate_visibility$
begin
  if not exists(
    select 1 from public.user_profiles
    where id='10000000-0000-4000-8000-000000000007'
  ) then
    raise exception 'District officer cannot discover a member account in their own district';
  end if;
end
$candidate_visibility$;
select public.admin_set_scoped_user_role(
  '10000000-0000-4000-8000-000000000007',
  'mobilizer',
  '30000000-0000-4000-8000-000000000004'
);

do $delegation$
begin
  if not exists(
    select 1 from public.user_profiles
    where id='10000000-0000-4000-8000-000000000007'
      and role='mobilizer'
      and scope_type='subcounty'
      and scope_id='30000000-0000-4000-8000-000000000004'
  ) then
    raise exception 'District officer could not appoint a mobilizer within the assigned district';
  end if;

  if not exists(
    select 1 from public.user_profiles
    where id='10000000-0000-4000-8000-000000000007'
  ) then
    raise exception 'District officer cannot view the account within their delegated scope';
  end if;

  begin
    perform public.admin_set_scoped_user_role(
      '10000000-0000-4000-8000-000000000007',
      'mobilizer',
      '30000000-0000-4000-8000-000000000005'
    );
    raise exception 'District officer assigned a mobilizer outside their scope';
  exception when insufficient_privilege then null;
  end;

  begin
    perform public.admin_set_scoped_user_role(
      '10000000-0000-4000-8000-000000000007',
      'finance',
      '30000000-0000-4000-8000-000000000004'
    );
    raise exception 'District officer assigned a privileged finance role';
  exception when insufficient_privilege then null;
  end;

end
$delegation$;
reset role;

do $delegation_audit$
begin
  if not exists(
    select 1 from public.audit_events
    where action='administration.scoped_mobilizer_assigned'
      and entity_id='10000000-0000-4000-8000-000000000007'
  ) then
    raise exception 'Scoped mobilizer appointment was not audited';
  end if;
end
$delegation_audit$;


-- Local organizational administration is restricted to child units in the
-- district officer's own subtree. No parent moves or hard deletes are exposed.
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000006',false);
select public.admin_create_scoped_org_unit(
  'parish','Delegation Test Parish','TEST-PARISH',
  '30000000-0000-4000-8000-000000000004','UG'
);
do $local_admin$
declare v_parish uuid;
begin
  select id into v_parish from public.org_units where code='TEST-PARISH';
  if v_parish is null then raise exception 'District officer could not create a local parish'; end if;
  if not public.admin_update_scoped_org_unit(v_parish,'Updated Test Parish','TEST-PARISH',true) then
    raise exception 'District officer could not update a local child unit';
  end if;
  begin
    perform public.admin_create_scoped_org_unit(
      'county','Out of Scope County','TEST-OUT-COUNTY',
      '30000000-0000-4000-8000-000000000005','UG'
    );
    raise exception 'District officer created a child beneath another district';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.admin_update_scoped_org_unit(
      '30000000-0000-4000-8000-000000000005','Renamed Other District','TEST-OUT',true
    );
    raise exception 'District officer modified another district root';
  exception when insufficient_privilege then null;
  end;
end
$local_admin$;
reset role;

do $local_admin_audit$
begin
  if not exists(
    select 1 from public.audit_events
    where action='organization.local_unit_created' and entity_type='org_unit'
      and after_data->>'code'='TEST-PARISH'
  ) then raise exception 'Local unit creation was not audited'; end if;
  if not exists(
    select 1 from public.audit_events
    where action='organization.local_unit_updated'
      and after_data->>'name'='Updated Test Parish'
  ) then raise exception 'Local unit update was not audited'; end if;
end
$local_admin_audit$;
