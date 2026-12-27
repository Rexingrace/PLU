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
declare v_count integer; v_title text; v_base_count integer;
begin
 select count(*),max(title) into v_count,v_title from public.public_programme_events;
 select count(*) into v_base_count from public.programme_events;
 raise notice 'role %, view %, base %, title %, anon bypass %, policies %',
   current_user,v_count,v_base_count,v_title,
   (select rolbypassrls from pg_roles where rolname='anon'),
   (select string_agg(policyname||':'||roles::text||':'||coalesce(qual,''),' | ') from pg_policies where schemaname='public' and tablename='programme_events');
 raise notice 'base publication states %, view publication states %, view definition %',
   (select string_agg(publication_status,',' order by title) from public.programme_events),
   (select string_agg(publication_status,',' order by title) from public.public_programme_events),
   pg_get_viewdef('public.public_programme_events'::regclass,true);
 if v_count<>1 or v_title<>'Public test event' or v_base_count<>1 then
   raise exception 'Anonymous public event access did not restrict rows to published events';
 end if;
 if has_column_privilege('anon','public.programme_events','budget','SELECT') then
   raise exception 'Anonymous role has access to private finance fields on programme_events';
 end if;
end
$test$;
rollback;
select 'public programme feed tests passed' as result;
