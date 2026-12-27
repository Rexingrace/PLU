-- Synthetic programmes, events and meetings tests. Never run against production.
\set ON_ERROR_STOP on

set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);

insert into public.programme_events(
  id,title,description,event_type,status,starts_at,ends_at,venue,region,district,
  unit_id,organizer_user_id,publication_status,registration_open,capacity,created_by
) values (
  'b0000000-0000-4000-8000-000000000001',
  'Kampala Community Forum','Synthetic public event','community_forum','planned',
  now()+interval '7 days',now()+interval '7 days 3 hours','Kampala Hall','Central','Kampala',
  '20000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000002','published',true,20,
  '10000000-0000-4000-8000-000000000002'
);

insert into public.programmes(
  id,unit_id,title,description,programme_type,status,start_date,end_date,budget,currency,owner_user_id,created_by
) values (
  'b1000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000003',
  'Community Development Programme','Synthetic programme','community_development','active',
  current_date,current_date+90,5000000,'UGX',
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000002'
);

insert into public.programme_milestones(programme_id,title,due_date,created_by)
values ('b1000000-0000-4000-8000-000000000001','First community forum',current_date+14,'10000000-0000-4000-8000-000000000002');

insert into public.programme_kpis(programme_id,metric_name,target_value,actual_value,unit_label,updated_by)
values ('b1000000-0000-4000-8000-000000000001','Participants reached',500,120,'people','10000000-0000-4000-8000-000000000002');

insert into public.meeting_records(
  id,title,meeting_type,starts_at,venue,minutes,decisions,region,district,created_by,unit_id,chair_user_id,meeting_status
) values (
  'b2000000-0000-4000-8000-000000000001',
  'Kampala District Executive Meeting','executive',
  now()-interval '1 day','District Office','Synthetic minutes','["Action assigned"]'::jsonb,
  'Central','Kampala','10000000-0000-4000-8000-000000000002',
  '20000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000002','held'
);

insert into public.meeting_attendees(meeting_id,member_id,attendance_status,recorded_by)
values (
  'b2000000-0000-4000-8000-000000000001',
  (select id from public.members where owner_user_id='10000000-0000-4000-8000-000000000001' and status='active' limit 1),
  'present','10000000-0000-4000-8000-000000000002'
);

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
select public.register_for_programme_event(
  'b0000000-0000-4000-8000-000000000001',
  (select id from public.members where owner_user_id='10000000-0000-4000-8000-000000000001' and status='active' limit 1)
);
select public.register_for_programme_event(
  'b0000000-0000-4000-8000-000000000001',
  (select id from public.members where owner_user_id='10000000-0000-4000-8000-000000000001' and status='active' limit 1)
);

do $member$
begin
  if (select count(*) from public.programme_event_registrations where event_id='b0000000-0000-4000-8000-000000000001') <> 1 then
    raise exception 'Event registration retry created a duplicate';
  end if;
  if (select count(*) from public.programme_events where id='b0000000-0000-4000-8000-000000000001') <> 1 then
    raise exception 'Published event should be visible to members';
  end if;
end
$member$;

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
select public.check_in_programme_event(
  (select id from public.programme_event_registrations where event_id='b0000000-0000-4000-8000-000000000001')
);

do $manager$
begin
  if (select registration_status from public.programme_event_registrations where event_id='b0000000-0000-4000-8000-000000000001') <> 'attended' then
    raise exception 'Scoped event manager could not check in the attendee';
  end if;
  if (select count(*) from public.programmes where id='b1000000-0000-4000-8000-000000000001') <> 1 then
    raise exception 'Programme should be visible within its scope';
  end if;
  if (select count(*) from public.programme_milestones where programme_id='b1000000-0000-4000-8000-000000000001') <> 1 then
    raise exception 'Programme milestone should be visible within its scope';
  end if;
  if (select count(*) from public.meeting_attendees where meeting_id='b2000000-0000-4000-8000-000000000001') <> 1 then
    raise exception 'Meeting attendee register should be visible within its scope';
  end if;
  if has_table_privilege('authenticated','public.programme_event_registrations','INSERT')
     or has_table_privilege('authenticated','public.programme_event_registrations','UPDATE') then
    raise exception 'Direct event registration writes remain available';
  end if;
end
$manager$;

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',false);
do $outsider$
begin
  if (select count(*) from public.programmes) <> 0 then
    raise exception 'Cross-district user can read private programmes';
  end if;
  if (select count(*) from public.meeting_records) <> 0 then
    raise exception 'Cross-district user can read private meetings';
  end if;
  if (select count(*) from public.meeting_attendees) <> 0 then
    raise exception 'Cross-district user can read meeting attendance';
  end if;
end
$outsider$;

reset role;
set role anon;
do $public$
begin
  if (select count(*) from public.programme_events where publication_status='published') <> 1 then
    raise exception 'Public visitor should see published public events';
  end if;
  if has_table_privilege('anon','public.meeting_records','SELECT') then
    raise exception 'Internal meeting records must not be publicly readable';
  end if;
end
$public$;

reset role;
do $audit$
begin
  if (select count(*) from public.audit_events where entity_type in (
    'programme_events','programmes','programme_milestones','programme_kpis',
    'meeting_records','meeting_attendees','programme_event_registrations'
  )) < 6 then
    raise exception 'Programme, event and meeting actions were not audited';
  end if;
end
$audit$;

select 'programmes events and meetings tests passed' as result;
