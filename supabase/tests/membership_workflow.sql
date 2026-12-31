-- Integration tests run only in the ephemeral GitHub Actions PostgreSQL service.
\set ON_ERROR_STOP on

insert into public.user_profiles(id,email,display_name,role,scope_type,scope_id) values
('10000000-0000-4000-8000-000000000001','registrar@test.invalid','Registrar','mobilizer','district','Kampala'),
('10000000-0000-4000-8000-000000000002','reviewer@test.invalid','Reviewer','district','district','Kampala'),
('10000000-0000-4000-8000-000000000003','outsider@test.invalid','Outside reviewer','district','district','Wakiso'),
('10000000-0000-4000-8000-000000000004','admin@test.invalid','Administrator','administrator',null,null),
('10000000-0000-4000-8000-000000000005','second-registrar@test.invalid','Second Registrar','mobilizer','district','Kampala'),
('10000000-0000-4000-8000-000000000008','superadmin@test.invalid','Super Administrator','super_administrator',null,null)
on conflict (id) do nothing;

-- Registrar submits a valid application.
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
select * from public.submit_membership_application(
 'Synthetic Test Applicant','CM123456789012','+256700000001','applicant@test.invalid','1990-01-01','Male',
 'Test address','Central','Kampala','CI fixture','idem-key-000000000001'
);
reset role;

-- Assert one application and one person; retry with same idempotency key is not a duplicate.
do $$
declare v_count int; v_app uuid;
begin
 select count(*) into v_count from public.membership_applications;
 if v_count <> 1 then raise exception 'Expected one application after initial registration'; end if;
 select id into v_app from public.membership_applications limit 1;
 perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
 perform * from public.submit_membership_application(
  'Synthetic Test Applicant','CM123456789012','+256700000001','applicant@test.invalid','1990-01-01','Male',
  'Test address','Central','Kampala','CI fixture','idem-key-000000000001'
 );
 select count(*) into v_count from public.membership_applications;
 if v_count <> 1 then raise exception 'Idempotent retry created another application'; end if;
end $$;

-- Exact NIN duplicate is blocked without creating a second person/application.
do $$
declare v_status text; v_count int;
begin
 select duplicate_status into v_status
 from public.submit_membership_application(
  'Different Name','CM123456789012','+256700000002',null,null,'Male',null,'Central','Kampala','CI fixture','idem-key-000000000002'
 );
 if v_status <> 'Exact Match' then raise exception 'Expected exact NIN duplicate rejection, got %',v_status; end if;
 select count(*) into v_count from public.people;
 if v_count <> 1 then raise exception 'Exact duplicate created another person'; end if;
end $$;

-- Same phone, different NIN is accepted only into manual review.
do $$
declare v_status text; v_details jsonb;
begin
 perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000005',false);
 select duplicate_status,duplicate_details into v_status,v_details
 from public.submit_membership_application(
  'Second Synthetic Applicant','CF123456789012','+256700000001',null,null,'Female',null,'Central','Kampala','CI fixture','idem-key-000000000003'
 );
 if v_status <> 'Possible Match' then raise exception 'Phone collision was not routed to manual review'; end if;
 if v_details::text ~ 'person_id|Synthetic Test Applicant' then
   raise exception 'Phone collision response exposed a matching applicant identity';
 end if;
 if not exists(select 1 from public.membership_applications where idempotency_key='idem-key-000000000003' and status='under_review') then
   raise exception 'Phone collision application is not under_review';
 end if;
end $$;

-- RLS tests: applicants see only their own applications; district reviewers see only their district.
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
do $$
declare v_apps int; v_people int;
begin
 select count(*) into v_apps from public.membership_applications;
 select count(*) into v_people from public.people;
 if v_apps <> 1 or v_people <> 1 then raise exception 'Applicant can see records outside their own account'; end if;
end $$;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
do $$
declare v_apps int; v_people int;
begin
 select count(*) into v_apps from public.membership_applications;
 select count(*) into v_people from public.people;
 if v_apps <> 2 or v_people <> 2 then raise exception 'In-scope district reviewer cannot see the complete district queue'; end if;
end $$;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',false);
do $$
declare v_apps int; v_people int;
begin
 select count(*) into v_apps from public.membership_applications;
 select count(*) into v_people from public.people;
 if v_apps <> 0 or v_people <> 0 then raise exception 'Out-of-scope district reviewer can see another district records'; end if;
end $$;
reset role;

-- Reviewer cannot approve their own application; assigned district reviewer can approve in-scope.
do $$
declare v_app uuid; v_member uuid; v_number text; v_again text; v_members int;
begin
 select id into v_app from public.membership_applications where idempotency_key='idem-key-000000000001';
 perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
 begin
   perform * from public.approve_membership_application(v_app,null);
   raise exception 'Applicant was able to approve own application';
 exception when insufficient_privilege then null;
 end;
 perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
 select member_id,membership_number into v_member,v_number
 from public.approve_membership_application(v_app,'CI approval');
 if v_member is null or v_number !~ '^PLU-[0-9]{4}-[0-9]{6}$' then
   raise exception 'Approval did not issue a valid member number';
 end if;
 select membership_number into v_again from public.approve_membership_application(v_app,'Retry');
 if v_again <> v_number then raise exception 'Repeated approval changed membership number'; end if;
 select count(*) into v_members from public.members where application_id=v_app;
 if v_members <> 1 then raise exception 'Approval did not remain idempotent'; end if;
 if not exists(select 1 from public.audit_events where action='membership.application.approved' and entity_id=v_app) then
   raise exception 'Approval audit event missing';
 end if;
end $$;

-- Reviewer outside district cannot approve.
do $$
declare v_app uuid;
begin
 select id into v_app from public.membership_applications where idempotency_key='idem-key-000000000003';
 perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',false);
 begin
   perform * from public.approve_membership_application(v_app,null);
   raise exception 'Out-of-scope reviewer was able to approve';
 exception when insufficient_privilege then null;
 end;
end $$;

-- Reject requires a meaningful reason and creates an audit event.
do $$
declare v_app uuid; v_status text;
begin
 select id into v_app from public.membership_applications where idempotency_key='idem-key-000000000003';
 perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000004',false);
 v_status := public.review_membership_application(v_app,'reject','Duplicate phone verified');
 if v_status <> 'rejected' then raise exception 'Reject did not update status'; end if;
 if not exists(select 1 from public.audit_events where action='membership.application.rejected' and entity_id=v_app) then
   raise exception 'Rejection audit event missing';
 end if;
end $$;

-- Unauthenticated callers cannot execute sensitive RPCs.
reset role;
do $$
begin
 if has_table_privilege('authenticated','public.membership_applications','INSERT') or has_table_privilege('authenticated','public.membership_applications','UPDATE') then
   raise exception 'Authenticated clients can bypass membership application RPC writes';
 end if;
 if has_table_privilege('authenticated','public.people','INSERT') or has_table_privilege('authenticated','public.members','INSERT') then
   raise exception 'Authenticated clients can directly create people or members';
 end if;
 if has_function_privilege('anon','public.submit_membership_application(text,text,text,text,date,text,text,text,text,text,text)','EXECUTE') then
   raise exception 'Anonymous role can execute registration RPC';
 end if;
 if has_function_privilege('anon','public.approve_membership_application(uuid,text)','EXECUTE') then
   raise exception 'Anonymous role can execute approval RPC';
 end if;
end $$;

select 'membership integration tests passed' as result;
