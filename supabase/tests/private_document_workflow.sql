-- Synthetic private document tests. Never run against production.
\set ON_ERROR_STOP on

insert into storage.objects(bucket_id,name,owner_id) values
('plu-private-documents','10000000-0000-4000-8000-000000000001/identity-proof.pdf','10000000-0000-4000-8000-000000000001')
on conflict(bucket_id,name) do nothing;

set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
select public.submit_document_record(
  '10000000-0000-4000-8000-000000000001/identity-proof.pdf',
  'identity-proof.pdf','application/pdf',2048,'identity_document',
  null,'20000000-0000-4000-8000-000000000003',null,null
);

do $owner$
begin
  if (select count(*) from public.documents where document_type='identity_document') <> 1 then
    raise exception 'Document owner should see the registered private document';
  end if;
  begin
    perform public.submit_document_record(
      '10000000-0000-4000-8000-000000000002/not-owned.pdf',
      'not-owned.pdf','application/pdf',2048,'identity_document',
      null,'20000000-0000-4000-8000-000000000003',null,null
    );
    raise exception 'A user was allowed to register another user folder';
  exception when invalid_parameter_value then null;
  end;
  if has_table_privilege('authenticated','public.documents','INSERT')
     or has_table_privilege('authenticated','public.documents','UPDATE') then
    raise exception 'Direct document metadata writes remain available';
  end if;
end
$owner$;

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
select public.review_document(
  (select id from public.documents where storage_path='10000000-0000-4000-8000-000000000001/identity-proof.pdf'),
  'approved','Synthetic reviewer approval'
);

do $reviewer$
begin
  if (select count(*) from public.documents where review_status='approved') <> 1 then
    raise exception 'Scoped reviewer should see the approved document';
  end if;
  if not exists (
    select 1 from storage.objects
    where bucket_id='plu-private-documents'
      and name='10000000-0000-4000-8000-000000000001/identity-proof.pdf'
  ) then
    raise exception 'Private storage object was not preserved';
  end if;
end
$reviewer$;

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',false);
do $outsider$
begin
  if (select count(*) from public.documents) <> 0 then
    raise exception 'Cross-district user can read private document metadata';
  end if;
  if (select count(*) from storage.objects where bucket_id='plu-private-documents') <> 0 then
    raise exception 'Cross-district user can read private document objects';
  end if;
end
$outsider$;

reset role;
do $audit$
begin
  if (select count(*) from public.audit_events where entity_type='document') < 2 then
    raise exception 'Document upload and review were not audited';
  end if;
end
$audit$;

select 'private document workflow tests passed' as result;
