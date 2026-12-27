-- Synthetic organization hierarchy integrity tests; never run against production.
\set ON_ERROR_STOP on

insert into public.org_units(id,unit_type,name,code,parent_id) values
('20000000-0000-4000-8000-000000000001','national','PLU National','PLU-NAT',null),
('20000000-0000-4000-8000-000000000002','region','Central Region','UG-CENTRAL','20000000-0000-4000-8000-000000000001'),
('20000000-0000-4000-8000-000000000003','district','Kampala District','UG-KLA','20000000-0000-4000-8000-000000000002'),
('20000000-0000-4000-8000-000000000004','subcounty','Kampala Central','UG-KLA-C','20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000005','parish','Central Parish','UG-KLA-C-01','20000000-0000-4000-8000-000000000004'),
('20000000-0000-4000-8000-000000000006','village','Civic Village','UG-KLA-C-01-01','20000000-0000-4000-8000-000000000005'),
('20000000-0000-4000-8000-000000000008','diaspora_continent','Europe','DIA-EUR','20000000-0000-4000-8000-000000000001'),
('20000000-0000-4000-8000-000000000009','diaspora_country','United Kingdom','DIA-UK','20000000-0000-4000-8000-000000000008'),
('20000000-0000-4000-8000-000000000010','diaspora_city','London','DIA-LON','20000000-0000-4000-8000-000000000009'),
('20000000-0000-4000-8000-000000000007','diaspora_chapter','London Chapter','PLU-DIASPORA-LON','20000000-0000-4000-8000-000000000010'),
('20000000-0000-4000-8000-000000000011','county','Kampala County','UG-KLA-COUNTY','20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000012','constituency','Kampala Central Constituency','UG-KLA-CC','20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000013','municipality','Kampala Municipality','UG-KLA-MUN','20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000014','ward','Central Ward','UG-KLA-WARD','20000000-0000-4000-8000-000000000013');

do $$
begin
  begin
    insert into public.org_units(unit_type,name,parent_id)
    values ('district','Invalid District','20000000-0000-4000-8000-000000000001');
    raise exception 'District with national parent was incorrectly accepted';
  exception when check_violation then null;
  end;

  begin
    insert into public.org_units(unit_type,name)
    values ('region','Parentless Region');
    raise exception 'Parentless region was incorrectly accepted';
  exception when check_violation then null;
  end;

  begin
    update public.org_units
    set parent_id='20000000-0000-4000-8000-000000000003'
    where id='20000000-0000-4000-8000-000000000002';
    raise exception 'Region reparented below district';
  exception when check_violation then null;
  end;

  begin
    update public.org_units set is_active=false
    where id='20000000-0000-4000-8000-000000000001';
    raise exception 'National unit deactivated with active children';
  exception when check_violation then null;
  end;

  if (select count(*) from public.org_units) <> 14 then
    raise exception 'Invalid hierarchy attempts changed organizational data';
  end if;
end
$$;


-- Verify the same hierarchy constraints execute for an authenticated administrator.
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000004',false);
do $orgtest$
begin
  begin
    insert into public.org_units(unit_type,name,parent_id)
    values ('district','Unauthorized parent type','20000000-0000-4000-8000-000000000001');
    raise exception 'Authenticated invalid hierarchy write was accepted';
  exception when check_violation then null;
  end;
end
$orgtest$;
reset role;

select 'organization hierarchy tests passed' as result;
