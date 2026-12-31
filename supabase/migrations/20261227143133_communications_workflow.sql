-- Server-managed communications with recipient-scoped visibility and idempotent sends.
alter table public.messages add column if not exists request_id uuid;
create unique index if not exists messages_sender_request_id_key
  on public.messages(sender_user_id, request_id) where request_id is not null;

alter table public.internal_memos add column if not exists request_id uuid;
create unique index if not exists internal_memos_author_request_id_key
  on public.internal_memos(created_by, request_id) where request_id is not null;

drop policy if exists "messages sent by current user" on public.messages;
drop policy if exists "messages updated by participants" on public.messages;
drop policy if exists "memos created by authorized staff" on public.internal_memos;
drop policy if exists "memo recipients assigned by memo author" on public.memo_recipients;
drop policy if exists "notifications inserted by staff or system" on public.notifications;

revoke insert, update, delete on public.messages from authenticated;
revoke insert, update, delete on public.internal_memos from authenticated;
revoke insert, update, delete on public.memo_recipients from authenticated;
revoke insert on public.notifications from authenticated;

-- Avoid mutually recursive RLS subqueries between memos and memo_recipients.
create or replace function private.is_memo_recipient(p_memo_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.memo_recipients mr
    where mr.memo_id = p_memo_id and mr.recipient_user_id = p_user_id
  )
$function$;

create or replace function private.is_memo_author(p_memo_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.internal_memos m
    where m.id = p_memo_id and m.created_by = p_user_id
  )
$function$;

revoke all on function private.is_memo_recipient(uuid,uuid) from public, anon;
revoke all on function private.is_memo_author(uuid,uuid) from public, anon;
grant execute on function private.is_memo_recipient(uuid,uuid) to authenticated, service_role;
grant execute on function private.is_memo_author(uuid,uuid) to authenticated, service_role;

drop policy if exists "memos visible to author or recipient" on public.internal_memos;
create policy "memos visible to author or recipient"
on public.internal_memos for select to authenticated
using (
  created_by = (select auth.uid())
  or private.is_memo_recipient(id,(select auth.uid()))
);

drop policy if exists "memo recipients visible to recipient or author" on public.memo_recipients;
create policy "memo recipients visible to recipient or author"
on public.memo_recipients for select to authenticated
using (
  recipient_user_id = (select auth.uid())
  or private.is_memo_author(memo_id,(select auth.uid()))
);

create or replace function public.list_plu_message_recipients()
returns table(user_id uuid, display_name text, role text, scope_type text, scope_id text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.user_profiles%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  select * into v_profile from public.user_profiles where id = v_user_id;
  if not found then
    raise exception 'PLU user profile not found' using errcode = '42501';
  end if;

  return query
  select p.id, p.display_name, p.role, p.scope_type, p.scope_id
  from public.user_profiles p
  where p.id <> v_user_id
    and (
      v_profile.role in ('administrator','secretary','leadership')
      or p.role in ('administrator','secretary','leadership')
      or (
        v_profile.scope_type is not null
        and p.scope_type is not distinct from v_profile.scope_type
        and p.scope_id is not distinct from v_profile.scope_id
      )
    )
  order by p.display_name;
end;
$function$;

create or replace function public.send_plu_message(
  p_recipient_user_id uuid,
  p_subject text,
  p_body text,
  p_request_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.user_profiles%rowtype;
  v_message_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_request_id is null then
    raise exception 'A request identifier is required';
  end if;
  select * into v_profile from public.user_profiles where id = v_user_id;
  if not found then
    raise exception 'PLU user profile not found' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('plu-message:' || p_request_id::text, 0));
  select id into v_message_id
  from public.messages
  where sender_user_id = v_user_id and request_id = p_request_id;
  if v_message_id is not null then
    return v_message_id;
  end if;

  if p_recipient_user_id is null or p_recipient_user_id = v_user_id then
    raise exception 'Select another PLU user as the recipient';
  end if;
  if not exists (
    select 1 from public.list_plu_message_recipients() r
    where r.user_id = p_recipient_user_id
  ) then
    raise exception 'Recipient is outside your permitted communication scope' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_body,''))) not between 1 and 5000
     or length(coalesce(p_subject,'')) > 160 then
    raise exception 'Message subject or body is invalid';
  end if;

  insert into public.messages(sender_user_id,recipient_user_id,subject,body,request_id)
  values (v_user_id,p_recipient_user_id,nullif(trim(coalesce(p_subject,'')),''),trim(p_body),p_request_id)
  returning id into v_message_id;

  insert into public.notifications(
    recipient_user_id,title,body,category,priority,related_entity_type,related_entity_id
  ) values (
    p_recipient_user_id,'New PLU message',
    left(coalesce(nullif(trim(coalesce(p_subject,'')),''),trim(p_body)),180),
    'message','normal','message',v_message_id
  );

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values (v_user_id,'communication.message.sent','message',v_message_id,
    jsonb_build_object('recipient_user_id',p_recipient_user_id));

  return v_message_id;
end;
$function$;

create or replace function public.mark_plu_message_read(p_message_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_read_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  update public.messages
  set read_at = coalesce(read_at,now())
  where id = p_message_id and recipient_user_id = v_user_id
  returning read_at into v_read_at;
  if v_read_at is null then
    raise exception 'Message not found or you are not its recipient' using errcode = '42501';
  end if;
  update public.notifications set read_at = coalesce(read_at,v_read_at)
  where recipient_user_id = v_user_id and related_entity_type = 'message' and related_entity_id = p_message_id;
  return v_read_at;
end;
$function$;

create or replace function public.send_plu_memo(
  p_title text,
  p_body text,
  p_priority text,
  p_recipient_user_ids uuid[],
  p_request_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.user_profiles%rowtype;
  v_memo_id uuid;
  v_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  select * into v_profile from public.user_profiles where id = v_user_id;
  if not found or v_profile.role not in ('administrator','secretary') then
    raise exception 'Only the administrator or secretariat can issue official memos' using errcode = '42501';
  end if;
  if p_request_id is null
     or length(trim(coalesce(p_title,''))) not between 1 and 160
     or length(trim(coalesce(p_body,''))) not between 1 and 10000
     or coalesce(p_priority,'') not in ('low','normal','high','urgent')
     or coalesce(array_length(p_recipient_user_ids,1),0) not between 1 and 500 then
    raise exception 'Memo details or recipient list are invalid';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('plu-memo:' || p_request_id::text, 0));
  select id into v_memo_id
  from public.internal_memos
  where created_by = v_user_id and request_id = p_request_id;
  if v_memo_id is not null then
    return v_memo_id;
  end if;

  select count(distinct recipient_id) into v_count
  from unnest(p_recipient_user_ids) as recipients(recipient_id);
  if v_count <> array_length(p_recipient_user_ids,1) then
    raise exception 'Duplicate memo recipients are not allowed';
  end if;
  if exists (
    select 1 from unnest(p_recipient_user_ids) r(id)
    left join public.user_profiles p on p.id = r.id
    where p.id is null
  ) then
    raise exception 'One or more memo recipients do not exist';
  end if;

  insert into public.internal_memos(title,body,priority,created_by,request_id)
  values (trim(p_title),trim(p_body),p_priority,v_user_id,p_request_id)
  returning id into v_memo_id;

  insert into public.memo_recipients(memo_id,recipient_user_id)
  select v_memo_id, recipient_id
  from unnest(p_recipient_user_ids) as recipients(recipient_id);

  insert into public.notifications(
    recipient_user_id,title,body,category,priority,related_entity_type,related_entity_id
  )
  select recipient_id,'New official PLU memo',left(trim(p_title),180),
    'memo',p_priority,'memo',v_memo_id
  from unnest(p_recipient_user_ids) as recipients(recipient_id);

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values (v_user_id,'communication.memo.issued','internal_memo',v_memo_id,
    jsonb_build_object('recipient_count',v_count,'priority',p_priority));

  return v_memo_id;
end;
$function$;

create or replace function public.acknowledge_plu_memo(p_memo_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_acknowledged_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  update public.memo_recipients
  set acknowledged_at = coalesce(acknowledged_at,now())
  where memo_id = p_memo_id and recipient_user_id = v_user_id
  returning acknowledged_at into v_acknowledged_at;
  if v_acknowledged_at is null then
    raise exception 'Memo not found or you are not a recipient' using errcode = '42501';
  end if;
  update public.notifications set read_at = coalesce(read_at,v_acknowledged_at)
  where recipient_user_id = v_user_id and related_entity_type = 'memo' and related_entity_id = p_memo_id;
  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values (v_user_id,'communication.memo.acknowledged','internal_memo',p_memo_id,
    jsonb_build_object('acknowledged_at',v_acknowledged_at));
  return v_acknowledged_at;
end;
$function$;

revoke all on function public.list_plu_message_recipients() from public, anon;
revoke all on function public.send_plu_message(uuid,text,text,uuid) from public, anon;
revoke all on function public.mark_plu_message_read(uuid) from public, anon;
revoke all on function public.send_plu_memo(text,text,text,uuid[],uuid) from public, anon;
revoke all on function public.acknowledge_plu_memo(uuid) from public, anon;
grant execute on function public.list_plu_message_recipients() to authenticated;
grant execute on function public.send_plu_message(uuid,text,text,uuid) to authenticated;
grant execute on function public.mark_plu_message_read(uuid) to authenticated;
grant execute on function public.send_plu_memo(text,text,text,uuid[],uuid) to authenticated;
grant execute on function public.acknowledge_plu_memo(uuid) to authenticated;
