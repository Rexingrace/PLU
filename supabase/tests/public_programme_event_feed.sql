-- Public programme feed exposes published events only and no private columns.
\set ON_ERROR_STOP on
begin;
insert into public.programme_events(
 id,title,description,event_type,status,starts_at,ends_at,venue,region,district,
 created_at,updated_at,publication_status,registration_open,capacity
) values
 ('71000000-0000-4000-8000-000000000001','Public test event','Synthetic public feed test','Community Meeting','planned',now()+interval '1 day',now()+interval '1 day 2 hours','Test venue','Central','Test district',now(),now(),'published',false,50),
 ('71000000-0000-4000-8000-000000000002','Private test event','Synthetic draft feed test','Community Meeting','planned',now()+interval '1 day',now()+interval '1 day 2 hours','Private venue','Central','Test district',now(),now(),'draft',false,50);
set local role anon;
select set_config('request.jwt.claim.role','anon',true);
do $test$
declare v_count integer; v_title text;
begin
 raise notice 'current role %, RLS active %, view rows %, base rows %',current_user,row_security_active('public.programme_events'),(select count(*) from public.public_programme_events),(select count(*) from public.programme_events);
 select count(*),max(title) into v_count,v_title from public.public_programme_events;
 if v_count<>1 or v_title<>'Public test event' then
   raise exception 'Public event view did not restrict output to published rows';
 end if;
 if has_column_privilege('anon','public.programme_events','budget','SELECT') then
   raise exception 'Anonymous role has access to private finance fields on programme_events';
 end if;
end
$test$;
rollback;
select 'public programme feed tests passed' as result;
