-- Synthetic recruitment and field activity tests. Never run against production.
\set ON_ERROR_STOP on

set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
insert into public.recruitment_strategies(
  id,title,description,status,unit_id,target_count,created_by
) values (
  'a0000000-0000-4000-8000-000000000001',
  'Kampala Member Outreach','Synthetic campaign','active',
  '20000000-0000-4000-8000-000000000003',100,
  '10000000-0000-4000-8000-000000000002'
);

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
insert into public.recruitment_activities(
  strategy_id,title,description,activity_type,status,location,scheduled_at,
  created_by,unit_id,recruiter_user_id
) values (
  'a0000000-0000-4000-8000-000000000001',
  'Community outreach','Synthetic field activity','community_outreach','planned',
  'Kampala','2026-12-27T08:00:00Z',
  '10000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000001'
);

select * from public.submit_recruitment_lead(
  'Synthetic Prospect','+256700000001','prospect@test.invalid',
  '20000000-0000-4000-8000-000000000003',
  'a0000000-0000-4000-8000-000000000001',
  true,'community_event','a2000000-0000-4000-8000-000000000001'
);
select * from public.submit_recruitment_lead(
  'Possible Duplicate','+256700000001','duplicate@test.invalid',
  '20000000-0000-4000-8000-000000000003',
  'a0000000-0000-4000-8000-000000000001',
  true,'community_event','a2000000-0000-4000-8000-000000000002'
);

do $lead$
declare
  v_first uuid;
  v_second uuid;
begin
  select id into v_first from public.recruitment_leads where request_id='a2000000-0000-4000-8000-000000000001';
  select id into v_second from public.recruitment_leads where request_id='a2000000-0000-4000-8000-000000000002';
  if v_first is null or v_second is null then raise exception 'Recruitment leads were not created'; end if;
  if not exists(select 1 from public.recruitment_leads where id=v_second and status='duplicate_review' and duplicate_of=v_first) then
    raise exception 'Phone duplicate was not routed for manual review';
  end if;
  if has_table_privilege('authenticated','public.recruitment_leads','INSERT')
     or has_table_privilege('authenticated','public.recruitment_leads','UPDATE')
     or has_column_privilege('authenticated','public.recruitment_leads','phone_fingerprint','SELECT') then
    raise exception 'Direct recruitment lead or fingerprint access remains available';
  end if;
end
$lead$;

select public.update_recruitment_lead_status(
  (select id from public.recruitment_leads where request_id='a2000000-0000-4000-8000-000000000001'),
  'contacted','Synthetic follow-up'
);

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
select public.resolve_recruitment_lead_duplicate(
  (select id from public.recruitment_leads where request_id='a2000000-0000-4000-8000-000000000002'),
  'distinct','Manual review confirms a separate person'
);

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
insert into public.recruitment_activity_attendance(
  activity_id,lead_id,attendance_status,recorded_by
) values (
  (select id from public.recruitment_activities where title='Community outreach'),
  (select id from public.recruitment_leads where request_id='a2000000-0000-4000-8000-000000000001'),
  'present','10000000-0000-4000-8000-000000000001'
);

do $activity$
begin
  if (select participant_count from public.recruitment_activities where id=(select id from public.recruitment_activities where title='Community outreach')) <> 1 then
    raise exception 'Activity participant count was not calculated from attendance';
  end if;
  if has_column_privilege('authenticated','public.recruitment_activities','participant_count','UPDATE') then
    raise exception 'Recruiter can directly manipulate participant count';
  end if;
  if (select status from public.recruitment_leads where request_id='a2000000-0000-4000-8000-000000000002') <> 'new' then
    raise exception 'Manual duplicate resolution did not release the distinct lead';
  end if;
end
$activity$;

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',false);
do $outsider$
begin
  if (select count(*) from public.recruitment_leads) <> 0 then
    raise exception 'Cross-district user can read recruitment leads';
  end if;
  if (select count(*) from public.recruitment_activities) <> 0 then
    raise exception 'Cross-district user can read field activities';
  end if;
end
$outsider$;

reset role;
do $audit$
begin
  if (select count(*) from public.audit_events where entity_type in ('recruitment_lead','recruitment_activities','recruitment_activity_attendance')) < 4 then
    raise exception 'Recruitment and attendance actions were not audited';
  end if;
end
$audit$;

select 'recruitment workflow tests passed' as result;
