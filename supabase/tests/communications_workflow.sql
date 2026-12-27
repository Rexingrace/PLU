-- Communications tests against disposable PostgreSQL with synthetic users only.

insert into public.user_profiles(id,email,display_name,role,scope_type,scope_id) values
('10000000-0000-4000-8000-000000000001','registrar@test.invalid','Registrar','mobilizer','district','Kampala'),
('10000000-0000-4000-8000-000000000002','reviewer@test.invalid','Reviewer','district','district','Kampala'),
('10000000-0000-4000-8000-000000000003','outsider@test.invalid','Outside reviewer','district','district','Wakiso'),
('10000000-0000-4000-8000-000000000004','admin@test.invalid','Administrator','administrator',null,null),
('10000000-0000-4000-8000-000000000005','second-registrar@test.invalid','Second Registrar','mobilizer','district','Kampala')
on conflict (id) do nothing;
\set ON_ERROR_STOP on

-- Same-scope messaging succeeds; repeated request is idempotent.
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
select public.send_plu_message(
 '10000000-0000-4000-8000-000000000002','Test subject','Synthetic message body',
 '30000000-0000-4000-8000-000000000001'
) as sent_message_id;
select public.send_plu_message(
 '10000000-0000-4000-8000-000000000002','Test subject','Synthetic message body',
 '30000000-0000-4000-8000-000000000001'
) as retry_message_id;
reset role;

do $$
begin
 if (select count(*) from public.messages where request_id='30000000-0000-4000-8000-000000000001') <> 1 then
   raise exception 'Message retry created a duplicate';
 end if;
 if (select count(*) from public.notifications where related_entity_type='message') <> 1 then
   raise exception 'Message notification was not idempotent';
 end if;
end
$$;

-- Cross-district recipient is denied.
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
do $msgscope$
begin
 begin
  perform public.send_plu_message(
   '10000000-0000-4000-8000-000000000003','Forbidden','Must not send',
   '30000000-0000-4000-8000-000000000002'
  );
  raise exception 'Cross-district message was accepted';
 exception when insufficient_privilege then null;
 end;
end
$msgscope$;
reset role;

-- Recipient can read and mark a message as read; sender cannot mark it read.
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',false);
do $msgread$
declare v_id uuid; v_read timestamptz;
begin
 select id into v_id from public.messages limit 1;
 if (select count(*) from public.messages) <> 1 then raise exception 'Recipient cannot read their message'; end if;
 v_read := public.mark_plu_message_read(v_id);
 if v_read is null then raise exception 'Read receipt was not recorded'; end if;
end
$msgread$;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
do $msgsender$
declare v_id uuid;
begin
 select id into v_id from public.messages limit 1;
 begin
  perform public.mark_plu_message_read(v_id);
  raise exception 'Sender marked a recipient read receipt';
 exception when insufficient_privilege then null;
 end;
end
$msgsender$;
reset role;

-- Administrator issues a memo and recipient acknowledges it.
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000004',false);
select public.send_plu_memo(
 'Synthetic memo','Test memo body','normal',
 array['10000000-0000-4000-8000-000000000001'::uuid,'10000000-0000-4000-8000-000000000002'::uuid],
 '30000000-0000-4000-8000-000000000003'
) as sent_memo_id;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
do $memoack$
declare v_id uuid; v_ack timestamptz;
begin
 select id into v_id from public.internal_memos where request_id='30000000-0000-4000-8000-000000000003';
 if (select count(*) from public.internal_memos) <> 1 then raise exception 'Memo recipient cannot read memo'; end if;
 v_ack := public.acknowledge_plu_memo(v_id);
 if v_ack is null then raise exception 'Memo acknowledgement missing'; end if;
end
$memoack$;
reset role;

-- Non-secretariat cannot issue official memos.
set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
do $memodenied$
begin
 begin
  perform public.send_plu_memo('Unauthorized','No','normal',array['10000000-0000-4000-8000-000000000002'::uuid],'30000000-0000-4000-8000-000000000004');
  raise exception 'Mobilizer issued an official memo';
 exception when insufficient_privilege then null;
 end;
end
$memodenied$;
reset role;

do $$
begin
 if not exists(select 1 from public.audit_events where action='communication.message.sent') then
   raise exception 'Message audit event missing';
 end if;
 if not exists(select 1 from public.audit_events where action='communication.memo.issued') then
   raise exception 'Memo audit event missing';
 end if;
 if not exists(select 1 from public.audit_events where action='communication.memo.acknowledged') then
   raise exception 'Memo acknowledgement audit event missing';
 end if;
end
$$;

select 'communications workflow tests passed' as result;
