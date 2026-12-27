-- Synthetic finance workflow tests. Never run against production.
\set ON_ERROR_STOP on

insert into public.user_profiles(id,email,display_name,role,scope_type,scope_id) values
('10000000-0000-4000-8000-000000000006','finance-one@test.invalid','Finance Operator','finance',null,null),
('10000000-0000-4000-8000-000000000007','finance-two@test.invalid','Finance Poster','finance',null,null),
('10000000-0000-4000-8000-000000000008','secretary@test.invalid','Secretary','secretary',null,null)
on conflict (id) do nothing;

insert into public.finance_accounts(id,account_code,name,currency,opening_balance,is_active,account_class)
values
('90000000-0000-4000-8000-000000000001','CASH-UGX','Main Cash Account','UGX',0,true,'asset'),
('90000000-0000-4000-8000-000000000002','MEM-DUES','Membership Dues Income','UGX',0,true,'income'),
('90000000-0000-4000-8000-000000000003','OFFICE-EXP','Office Expenses','UGX',0,true,'expense')
on conflict (id) do nothing;

set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000006',false);

select * from public.submit_finance_transaction(
  '90000000-0000-4000-8000-000000000001',
  '90000000-0000-4000-8000-000000000002',
  'income',125000,'Synthetic membership dues receipt','TEST-REF-001',
  '91000000-0000-4000-8000-000000000001','increase'
);

select * from public.submit_finance_transaction(
  '90000000-0000-4000-8000-000000000001',
  '90000000-0000-4000-8000-000000000002',
  'income',125000,'Synthetic membership dues receipt','TEST-REF-001',
  '91000000-0000-4000-8000-000000000001','increase'
);

select * from public.submit_finance_transaction(
  '90000000-0000-4000-8000-000000000001',
  '90000000-0000-4000-8000-000000000003',
  'expense',25000,'Synthetic office expense','TEST-REF-002',
  '91000000-0000-4000-8000-000000000002','increase'
);

do $finance_creator$
declare
  v_first uuid;
  v_second uuid;
begin
  select id into v_first from public.finance_transactions
  where request_id='91000000-0000-4000-8000-000000000001';
  select id into v_second from public.finance_transactions
  where request_id='91000000-0000-4000-8000-000000000002';
  if v_first is null or v_second is null or v_first=v_second then
    raise exception 'Idempotent finance submission did not create the expected records';
  end if;
  if (select count(*) from public.finance_transactions where request_id='91000000-0000-4000-8000-000000000001') <> 1 then
    raise exception 'Repeated finance request created duplicate transactions';
  end if;
  begin
    perform public.review_finance_transaction(v_first,true,'');
    raise exception 'Finance creator was allowed to approve a transaction';
  exception when insufficient_privilege then null;
  end;
end
$finance_creator$;

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000004',false);
select public.review_finance_transaction(
  (select id from public.finance_transactions where request_id='91000000-0000-4000-8000-000000000001'),
  true,null
);

-- An administrator cannot approve a transaction they created themselves.
select * from public.submit_finance_transaction(
  '90000000-0000-4000-8000-000000000001',
  '90000000-0000-4000-8000-000000000002',
  'income',1000,'Synthetic self-approval denial','TEST-REF-003',
  '91000000-0000-4000-8000-000000000003','increase'
);
do $self_approval$
declare v_id uuid;
begin
  select id into v_id from public.finance_transactions where request_id='91000000-0000-4000-8000-000000000003';
  begin
    perform public.review_finance_transaction(v_id,true,null);
    raise exception 'Transaction creator approved their own transaction';
  exception when insufficient_privilege then null;
  end;
end
$self_approval$;

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000007',false);
select * from public.post_finance_transaction(
  (select id from public.finance_transactions where request_id='91000000-0000-4000-8000-000000000001')
);
select * from public.post_finance_transaction(
  (select id from public.finance_transactions where request_id='91000000-0000-4000-8000-000000000001')
);

do $finance_post$
declare
  v_id uuid;
  v_balance numeric;
begin
  select id into v_id from public.finance_transactions where request_id='91000000-0000-4000-8000-000000000001';
  if (select status from public.finance_transactions where id=v_id) <> 'posted' then
    raise exception 'Approved finance transaction was not posted';
  end if;
  if (select count(*) from public.finance_ledger_entries where transaction_id=v_id) <> 2 then
    raise exception 'Posting must create exactly two ledger entries';
  end if;
  if (select sum(amount) from public.finance_ledger_entries where transaction_id=v_id and entry_side='debit')
     <> (select sum(amount) from public.finance_ledger_entries where transaction_id=v_id and entry_side='credit') then
    raise exception 'Double-entry ledger is not balanced';
  end if;
  if (select receipt_number from public.finance_transactions where id=v_id) is null then
    raise exception 'Income posting must issue a receipt number';
  end if;
  select current_balance into v_balance from public.finance_account_balances
  where id='90000000-0000-4000-8000-000000000001';
  if v_balance <> 125000 then
    raise exception 'Cash account balance did not reconcile to the posted income';
  end if;
  if (select count(*) from public.finance_ledger_entries where transaction_id=v_id) <> 2 then
    raise exception 'Repeated posting created duplicate ledger entries';
  end if;
  if has_table_privilege('authenticated','public.finance_ledger_entries','INSERT')
     or has_table_privilege('authenticated','public.finance_transactions','UPDATE')
     or has_table_privilege('authenticated','public.finance_transactions','TRUNCATE') then
    raise exception 'Direct financial table write privileges remain available';
  end if;
end
$finance_post$;

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000007',false);
select * from public.reverse_finance_transaction(
  (select id from public.finance_transactions where request_id='91000000-0000-4000-8000-000000000001'),
  'Synthetic correction test','91000000-0000-4000-8000-000000000004'
);

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000004',false);
select public.review_finance_transaction(
  (select id from public.finance_transactions where request_id='91000000-0000-4000-8000-000000000004'),
  true,null
);

reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000006',false);
select * from public.post_finance_transaction(
  (select id from public.finance_transactions where request_id='91000000-0000-4000-8000-000000000004')
);

do $reversal$
declare
  v_original uuid;
  v_reversal uuid;
  v_balance numeric;
begin
  select id into v_original from public.finance_transactions where request_id='91000000-0000-4000-8000-000000000001';
  select id into v_reversal from public.finance_transactions where request_id='91000000-0000-4000-8000-000000000004';
  if not exists(select 1 from public.finance_transactions where id=v_reversal and reversal_of=v_original and status='posted') then
    raise exception 'Approved reversal was not posted against its original transaction';
  end if;
  select current_balance into v_balance from public.finance_account_balances
  where id='90000000-0000-4000-8000-000000000001';
  if v_balance <> 0 then raise exception 'Reversal did not restore the original cash balance'; end if;
  begin
    perform public.reverse_finance_transaction(v_original,'Second reversal attempt','91000000-0000-4000-8000-000000000005');
    raise exception 'A second reversal was allowed';
  exception when unique_violation then null;
  end;
end
$reversal$;

reset role;
do $finance_audit$
begin
  if (select count(*) from public.audit_events where entity_type='finance_transaction') < 6 then
    raise exception 'Financial submission, review and posting were not fully audited';
  end if;
end
$finance_audit$;

select 'finance workflow tests passed' as result;
