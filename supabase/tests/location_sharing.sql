-- Consent-based location sharing tests; all coordinates are synthetic.
\set ON_ERROR_STOP on

set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000007',false);
select public.set_my_location_sharing(
  true,'approximate',0.1234567,32.1234567,45,
  now()+interval '1 hour','plu-location-consent-v1'
);

reset role;
insert into private.platform_privileged_principals(user_id,principal_type) values
('10000000-0000-4000-8000-000000000004','owner'),
('10000000-0000-4000-8000-000000000008','creator');
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000006',false);
do $district_view$
declare r record;
begin
  select * into r from public.admin_list_scoped_locations()
  where user_id='10000000-0000-4000-8000-000000000007';
  if not found then raise exception 'District officer could not view an opted-in member location in their own jurisdiction'; end if;
  if r.precision_level<>'approximate' or r.latitude<>0.12 or r.longitude<>32.12 then
    raise exception 'Approximate location was not rounded before administrative disclosure';
  end if;
  if r.expires_at<=now() then raise exception 'Expired location was returned'; end if;
end
$district_view$;

reset role;
delete from private.platform_privileged_principals where user_id='10000000-0000-4000-8000-000000000008';
insert into private.platform_privileged_principals(user_id,principal_type)
values('10000000-0000-4000-8000-000000000007','creator');

set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000006',false);
do $creator_exclusion$
begin
  if exists(select 1 from public.admin_list_scoped_locations() where user_id='10000000-0000-4000-8000-000000000007') then
    raise exception 'Platform creator location was exposed to an administrator';
  end if;
end
$creator_exclusion$;

reset role;
delete from private.platform_privileged_principals
where user_id='10000000-0000-4000-8000-000000000007';

set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000007',false);
select public.set_my_location_sharing(false,null,null,null,null,null,null);

reset role;
do $location_audit$
begin
  if not exists(
    select 1 from public.audit_events
    where action='location.sharing_enabled' and entity_id='10000000-0000-4000-8000-000000000007'
  ) then raise exception 'Location sharing consent was not audited'; end if;
  if not exists(
    select 1 from public.audit_events
    where action='location.member_location_viewed' and entity_id='10000000-0000-4000-8000-000000000007'
  ) then raise exception 'Administrative location access was not audited'; end if;
  if not exists(
    select 1 from public.audit_events
    where action='location.sharing_revoked' and entity_id='10000000-0000-4000-8000-000000000007'
  ) then raise exception 'Location sharing revocation was not audited'; end if;
end
$location_audit$;

do $private_table_access$
begin
  if has_table_privilege('authenticated','public.member_location_shares','SELECT')
     or has_table_privilege('authenticated','public.member_location_shares','INSERT')
     or has_table_privilege('authenticated','public.member_location_shares','UPDATE')
     or has_table_privilege('authenticated','public.member_location_shares','DELETE') then
    raise exception 'Authenticated users must not access member_location_shares directly';
  end if;
end
$private_table_access$;

select 'location sharing tests passed' as result;
