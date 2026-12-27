-- PLU finance: two-step approval, immutable double-entry posting and audited reversals.
-- Additive migration. No existing financial records are rewritten or removed.

alter table public.finance_accounts
  add column if not exists account_class text not null default 'asset'
    check (account_class in ('asset','liability','equity','income','expense')),
  add column if not exists parent_account_id uuid references public.finance_accounts(id) on delete restrict,
  add column if not exists description text,
  add column if not exists created_by uuid references auth.users(id) on delete restrict;

alter table public.finance_transactions
  add column if not exists counter_account_id uuid references public.finance_accounts(id) on delete restrict,
  add column if not exists request_id uuid,
  add column if not exists adjustment_direction text not null default 'increase'
    check (adjustment_direction in ('increase','decrease')),
  add column if not exists receipt_number text unique,
  add column if not exists submitted_at timestamptz,
  add column if not exists rejected_by uuid references auth.users(id) on delete restrict,
  add column if not exists rejected_at timestamptz,
  add column if not exists rejection_reason text,
  add column if not exists reversal_of uuid references public.finance_transactions(id) on delete restrict;

create unique index if not exists finance_transactions_creator_request_key
  on public.finance_transactions(created_by,request_id)
  where request_id is not null;
create index if not exists finance_transactions_counter_account_idx
  on public.finance_transactions(counter_account_id);
create index if not exists finance_transactions_status_created_idx
  on public.finance_transactions(status,created_at desc);

create sequence if not exists public.plu_finance_transaction_number_seq;
create sequence if not exists public.plu_finance_receipt_number_seq;

create table if not exists public.finance_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.finance_transactions(id) on delete restrict,
  account_id uuid not null references public.finance_accounts(id) on delete restrict,
  entry_side text not null check (entry_side in ('debit','credit')),
  amount numeric not null check (amount > 0),
  currency char(3) not null default 'UGX',
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete restrict
);
create index if not exists finance_ledger_entries_account_created_idx
  on public.finance_ledger_entries(account_id,created_at desc);
create index if not exists finance_ledger_entries_transaction_idx
  on public.finance_ledger_entries(transaction_id);

alter table public.finance_ledger_entries enable row level security;
drop policy if exists "finance ledger visible to finance roles" on public.finance_ledger_entries;
create policy "finance ledger visible to finance roles"
on public.finance_ledger_entries for select to authenticated
using (
  exists (select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active is true and p.role in ('administrator','secretary','finance','leadership'))
);

-- Finance account administration is distinct from transaction approval/posting.
drop policy if exists "finance accounts visible to finance roles" on public.finance_accounts;
create policy "finance accounts visible to finance roles"
on public.finance_accounts for select to authenticated
using (
  exists (select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active is true and p.role in ('administrator','secretary','finance','leadership'))
);
create policy "finance accounts created by finance administrators"
on public.finance_accounts for insert to authenticated
with check (
  created_by=(select auth.uid())
  and exists (select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active is true and p.role in ('administrator','finance'))
);
create policy "finance accounts updated by administrators"
on public.finance_accounts for update to authenticated
using (exists (select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active is true and p.role='administrator'))
with check (exists (select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.is_active is true and p.role='administrator'));

create or replace function private.guard_finance_account_update()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.account_code is distinct from old.account_code
     or new.currency is distinct from old.currency then
    raise exception 'Account code and currency are immutable';
  end if;
  if exists (select 1 from public.finance_ledger_entries e where e.account_id=old.id)
     and (new.account_class is distinct from old.account_class
       or new.opening_balance is distinct from old.opening_balance) then
    raise exception 'Account classification and opening balance cannot change after posting begins';
  end if;
  if new.parent_account_id=old.id then
    raise exception 'An account cannot be its own parent';
  end if;
  if new.parent_account_id is not null and exists (
    with recursive ancestors(id,parent_account_id) as (
      select a.id,a.parent_account_id from public.finance_accounts a where a.id=new.parent_account_id
      union all
      select p.id,p.parent_account_id from public.finance_accounts p join ancestors a on p.id=a.parent_account_id
    )
    select 1 from ancestors where id=old.id
  ) then
    raise exception 'Account hierarchy cycles are not allowed';
  end if;
  return new;
end;
$function$;

create or replace function private.audit_finance_account_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values ((select auth.uid()),'finance.account.'||lower(tg_op),'finance_account',
    case when tg_op='DELETE' then old.id else new.id end,
    case when tg_op='DELETE' then null else jsonb_build_object(
      'account_code',new.account_code,'account_class',new.account_class,'currency',new.currency
    ) end);
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function private.guard_finance_account_update() from public,anon,authenticated;
revoke all on function private.audit_finance_account_change() from public,anon,authenticated;
drop trigger if exists guard_finance_account_update on public.finance_accounts;
create trigger guard_finance_account_update
before update on public.finance_accounts
for each row execute function private.guard_finance_account_update();
drop trigger if exists audit_finance_account_change on public.finance_accounts;
create trigger audit_finance_account_change
after insert or update on public.finance_accounts
for each row execute function private.audit_finance_account_change();

-- Direct transaction writes are prohibited; all state changes use validated RPCs.
drop policy if exists "finance transactions submitted by finance users" on public.finance_transactions;
drop policy if exists "finance transactions updated by finance users" on public.finance_transactions;
revoke all on public.finance_transactions from authenticated;
revoke all on public.finance_ledger_entries from authenticated;
revoke all on public.finance_accounts from authenticated;
grant select on public.finance_transactions,public.finance_ledger_entries to authenticated;
grant select,insert,update on public.finance_accounts to authenticated;

create or replace function public.submit_finance_transaction(
  p_account_id uuid,
  p_counter_account_id uuid,
  p_transaction_type text,
  p_amount numeric,
  p_description text,
  p_reference text,
  p_request_id uuid,
  p_adjustment_direction text default 'increase'
)
returns table(transaction_id uuid,transaction_number text,status text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.user_profiles%rowtype;
  v_account public.finance_accounts%rowtype;
  v_counter public.finance_accounts%rowtype;
  v_existing public.finance_transactions%rowtype;
  v_transaction_id uuid;
  v_transaction_number text;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_profile from public.user_profiles where id=v_user_id;
  if not found or v_profile.role not in ('administrator','finance') then
    raise exception 'You are not authorized to submit financial transactions' using errcode='42501';
  end if;
  if coalesce(p_transaction_type,'') not in ('income','expense','transfer','adjustment')
     or coalesce(p_adjustment_direction,'') not in ('increase','decrease')
     or p_amount is null or p_amount<=0
     or length(trim(coalesce(p_description,''))) not between 3 and 500
     or p_request_id is null
     or p_account_id is null or p_counter_account_id is null
     or p_account_id=p_counter_account_id then
    raise exception 'Enter valid transaction details' using errcode='22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text || p_request_id::text,0));
  select * into v_existing from public.finance_transactions
  where created_by=v_user_id and request_id=p_request_id;
  if found then
    return query select v_existing.id,v_existing.transaction_number,v_existing.status;
    return;
  end if;

  select * into v_account from public.finance_accounts where id=p_account_id and is_active;
  select * into v_counter from public.finance_accounts where id=p_counter_account_id and is_active;
  if not found or v_account.id is null or v_counter.id is null then
    raise exception 'Both selected accounts must exist and be active' using errcode='23503';
  end if;
  if v_account.currency is distinct from v_counter.currency then
    raise exception 'Both accounts must use the same currency' using errcode='22023';
  end if;
  if p_transaction_type='income' and (v_account.account_class<>'asset' or v_counter.account_class<>'income') then
    raise exception 'Income must debit an asset account and credit an income account' using errcode='22023';
  end if;
  if p_transaction_type='expense' and (v_account.account_class<>'asset' or v_counter.account_class<>'expense') then
    raise exception 'Expenses must credit an asset account and debit an expense account' using errcode='22023';
  end if;
  if p_transaction_type='transfer' and (v_account.account_class<>'asset' or v_counter.account_class<>'asset') then
    raise exception 'Transfers must move value between asset accounts' using errcode='22023';
  end if;

  v_transaction_number := 'PLU-TXN-' ||
    to_char(now() at time zone 'UTC','YYYY') || '-' ||
    lpad(nextval('public.plu_finance_transaction_number_seq')::text,7,'0');

  insert into public.finance_transactions(
    transaction_number,account_id,counter_account_id,transaction_type,amount,
    currency,description,reference,status,created_by,request_id,
    adjustment_direction,submitted_at
  ) values (
    v_transaction_number,p_account_id,p_counter_account_id,p_transaction_type,p_amount,
    v_account.currency,trim(p_description),nullif(trim(coalesce(p_reference,'')), ''),
    'submitted',v_user_id,p_request_id,p_adjustment_direction,now()
  ) returning id into v_transaction_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values (v_user_id,'finance.transaction.submitted','finance_transaction',v_transaction_id,
    jsonb_build_object('transaction_number',v_transaction_number,'transaction_type',p_transaction_type,'amount',p_amount,'currency',v_account.currency));

  return query select v_transaction_id,v_transaction_number,'submitted'::text;
end;
$function$;

create or replace function public.review_finance_transaction(
  p_transaction_id uuid,
  p_approve boolean,
  p_reason text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.user_profiles%rowtype;
  v_transaction public.finance_transactions%rowtype;
  v_next_status text;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_profile from public.user_profiles where id=v_user_id;
  if not found or v_profile.role not in ('administrator','secretary') then
    raise exception 'You are not authorized to review financial transactions' using errcode='42501';
  end if;
  select * into v_transaction from public.finance_transactions where id=p_transaction_id for update;
  if not found then raise exception 'Transaction not found' using errcode='P0002'; end if;
  if v_transaction.created_by=v_user_id then
    raise exception 'A transaction creator cannot approve or reject their own transaction' using errcode='42501';
  end if;
  if v_transaction.status<>'submitted' then
    raise exception 'Only submitted transactions can be reviewed' using errcode='23514';
  end if;
  if not p_approve and length(trim(coalesce(p_reason,'')))<3 then
    raise exception 'A reason is required when rejecting a transaction' using errcode='22023';
  end if;

  v_next_status := case when p_approve then 'approved' else 'rejected' end;
  update public.finance_transactions
  set status=v_next_status,
      approved_by=case when p_approve then v_user_id else null end,
      approved_at=case when p_approve then now() else null end,
      rejected_by=case when p_approve then null else v_user_id end,
      rejected_at=case when p_approve then null else now() end,
      rejection_reason=case when p_approve then null else left(trim(p_reason),2000) end,
      updated_at=now()
  where id=p_transaction_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values (v_user_id,'finance.transaction.'||v_next_status,'finance_transaction',p_transaction_id,
    jsonb_build_object('reason',case when p_approve then null else left(trim(p_reason),2000) end));
  return v_next_status;
end;
$function$;

create or replace function public.post_finance_transaction(p_transaction_id uuid)
returns table(transaction_id uuid,receipt_number text,status text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.user_profiles%rowtype;
  v_transaction public.finance_transactions%rowtype;
  v_receipt_number text;
  v_debit_account uuid;
  v_credit_account uuid;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_profile from public.user_profiles where id=v_user_id;
  if not found or v_profile.role not in ('administrator','finance') then
    raise exception 'You are not authorized to post financial transactions' using errcode='42501';
  end if;
  select * into v_transaction from public.finance_transactions where id=p_transaction_id for update;
  if not found then raise exception 'Transaction not found' using errcode='P0002'; end if;
  if v_transaction.status='posted' then
    return query select v_transaction.id,v_transaction.receipt_number,v_transaction.status;
    return;
  end if;
  if v_transaction.status<>'approved' or v_transaction.approved_by is null
     or v_transaction.approved_by=v_transaction.created_by then
    raise exception 'Only independently approved transactions can be posted' using errcode='23514';
  end if;
  if v_transaction.created_by=v_user_id then
    raise exception 'A transaction creator cannot post their own transaction' using errcode='42501';
  end if;

  if v_transaction.transaction_type='income'
     or (v_transaction.transaction_type='adjustment' and v_transaction.adjustment_direction='increase') then
    v_debit_account:=v_transaction.account_id;
    v_credit_account:=v_transaction.counter_account_id;
  elsif v_transaction.transaction_type='expense'
     or (v_transaction.transaction_type='adjustment' and v_transaction.adjustment_direction='decrease') then
    v_debit_account:=v_transaction.counter_account_id;
    v_credit_account:=v_transaction.account_id;
  else
    -- Transfers debit the destination and credit the source.
    v_debit_account:=v_transaction.counter_account_id;
    v_credit_account:=v_transaction.account_id;
  end if;

  insert into public.finance_ledger_entries(transaction_id,account_id,entry_side,amount,currency,created_by)
  values
    (p_transaction_id,v_debit_account,'debit',v_transaction.amount,v_transaction.currency,v_user_id),
    (p_transaction_id,v_credit_account,'credit',v_transaction.amount,v_transaction.currency,v_user_id);

  if v_transaction.transaction_type='income' then
    v_receipt_number:='PLU-RCT-'||to_char(now() at time zone 'UTC','YYYY')||'-'||
      lpad(nextval('public.plu_finance_receipt_number_seq')::text,7,'0');
  end if;

  update public.finance_transactions
  set status='posted',posted_at=now(),receipt_number=v_receipt_number,updated_at=now()
  where id=p_transaction_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values (v_user_id,'finance.transaction.posted','finance_transaction',p_transaction_id,
    jsonb_build_object('receipt_number',v_receipt_number,'ledger_entries',2));
  return query select p_transaction_id,v_receipt_number,'posted'::text;
end;
$function$;

create unique index if not exists finance_transactions_one_reversal_per_original
  on public.finance_transactions(reversal_of) where reversal_of is not null;

create or replace function public.reverse_finance_transaction(
  p_transaction_id uuid,
  p_reason text,
  p_request_id uuid
)
returns table(transaction_id uuid,transaction_number text,status text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.user_profiles%rowtype;
  v_original public.finance_transactions%rowtype;
  v_reversal_id uuid;
  v_number text;
  v_type text;
  v_account_id uuid;
  v_counter_id uuid;
  v_direction text;
  v_existing_status text;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_profile from public.user_profiles where id=v_user_id;
  if not found or v_profile.role not in ('administrator','finance') then
    raise exception 'You are not authorized to request financial reversals' using errcode='42501';
  end if;
  if length(trim(coalesce(p_reason,'')))<3 or p_request_id is null then
    raise exception 'A reversal reason and request key are required' using errcode='22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text||p_request_id::text,0));
  select * into v_original from public.finance_transactions
  where id=p_transaction_id for update;
  if not found then raise exception 'Transaction not found' using errcode='P0002'; end if;
  if v_original.status<>'posted' then
    raise exception 'Only posted transactions can be reversed' using errcode='23514';
  end if;

  select ft.id,ft.transaction_number,ft.status into v_reversal_id,v_number,v_existing_status
  from public.finance_transactions ft where ft.created_by=v_user_id and ft.request_id=p_request_id;
  if v_reversal_id is not null then
    return query select v_reversal_id,v_number,v_existing_status;
    return;
  end if;
  if exists(select 1 from public.finance_transactions where reversal_of=p_transaction_id) then
    raise exception 'This transaction already has a reversal' using errcode='23505';
  end if;

  v_type := case v_original.transaction_type
    when 'income' then 'expense'
    when 'expense' then 'income'
    else v_original.transaction_type
  end;
  v_account_id := case when v_original.transaction_type='transfer' then v_original.counter_account_id else v_original.account_id end;
  v_counter_id := case when v_original.transaction_type='transfer' then v_original.account_id else v_original.counter_account_id end;
  v_direction := case when v_original.transaction_type='adjustment' and v_original.adjustment_direction='increase' then 'decrease'
                      when v_original.transaction_type='adjustment' then 'increase'
                      else v_original.adjustment_direction end;

  v_number := 'PLU-TXN-'||to_char(now() at time zone 'UTC','YYYY')||'-'||
    lpad(nextval('public.plu_finance_transaction_number_seq')::text,7,'0');
  insert into public.finance_transactions(
    transaction_number,account_id,counter_account_id,transaction_type,amount,currency,
    description,reference,status,created_by,request_id,adjustment_direction,
    submitted_at,reversal_of
  ) values (
    v_number,v_account_id,v_counter_id,v_type,v_original.amount,v_original.currency,
    'Reversal of '||coalesce(v_original.transaction_number,p_transaction_id::text)||': '||left(trim(p_reason),450),
    coalesce(v_original.transaction_number,p_transaction_id::text),'submitted',v_user_id,p_request_id,
    v_direction,now(),p_transaction_id
  ) returning id into v_reversal_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'finance.transaction.reversal_submitted','finance_transaction',v_reversal_id,
    jsonb_build_object('reversal_of',p_transaction_id,'reason',left(trim(p_reason),2000)));
  return query select v_reversal_id,v_number,'submitted'::text;
end;
$function$;

create or replace function private.prevent_finance_ledger_mutation()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  raise exception 'Posted ledger entries are immutable; use an approved reversal transaction';
end;
$function$;

revoke all on function private.prevent_finance_ledger_mutation() from public,anon,authenticated;
drop trigger if exists finance_ledger_entries_immutable on public.finance_ledger_entries;
create trigger finance_ledger_entries_immutable
before update or delete on public.finance_ledger_entries
for each row execute function private.prevent_finance_ledger_mutation();

create or replace view public.finance_account_balances
with (security_invoker=true)
as
select
  a.id,a.account_code,a.name,a.currency,a.account_class,a.opening_balance,a.is_active,
  a.opening_balance + coalesce(sum(
    case when a.account_class in ('asset','expense')
      then case when e.entry_side='debit' then e.amount else -e.amount end
      else case when e.entry_side='credit' then e.amount else -e.amount end
    end
  ),0) as current_balance
from public.finance_accounts a
left join public.finance_ledger_entries e on e.account_id=a.id
group by a.id,a.account_code,a.name,a.currency,a.account_class,a.opening_balance,a.is_active;

revoke all on function public.submit_finance_transaction(uuid,uuid,text,numeric,text,text,uuid,text) from public,anon;
revoke all on function public.review_finance_transaction(uuid,boolean,text) from public,anon;
revoke all on function public.post_finance_transaction(uuid) from public,anon;
revoke all on function public.reverse_finance_transaction(uuid,text,uuid) from public,anon;
grant execute on function public.submit_finance_transaction(uuid,uuid,text,numeric,text,text,uuid,text) to authenticated;
grant execute on function public.review_finance_transaction(uuid,boolean,text) to authenticated;
grant execute on function public.post_finance_transaction(uuid) to authenticated;
grant execute on function public.reverse_finance_transaction(uuid,text,uuid) to authenticated;

grant select on public.finance_ledger_entries,public.finance_account_balances to authenticated;
