-- Synthetic user administration and active-session tests.
\set ON_ERROR_STOP on

-- Seed owner-scoped operational data for the inactive-account visibility test.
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
  begin
    perform public.submit_recruitment_lead(
      'Inactive Prospect','+256700000099',null,
      '20000000-0000-4000-8000-000000000003',null,true,'field_visit',
      'a9000000-0000-4000-8000-000000000001'
    );
    raise exception 'Deactivated user submitted a recruitment lead';
  exception when invalid_parameter_value or insufficient_privilege then null;
  end;
end
$inactive$;

reset role;
do $audit$
begin
  if (select count(*) from public.audit_events where action like 'administration.user_%') < 3 then
    raise exception 'User role and activation changes were not audited';
  end if;
end
$audit$;

select 'account administration tests passed' as result;
