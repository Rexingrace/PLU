-- PLU PPRMS membership approval workflow.
-- Additive migration: preserves existing records and tables.
create sequence if not exists public.plu_membership_number_seq;

create or replace function public.approve_membership_application(
  p_application_id uuid,
  p_reviewer_notes text default null
)
returns table(member_id uuid, membership_number text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_role text := auth.jwt() -> 'app_metadata' ->> 'role';
  v_scope_type text := auth.jwt() -> 'app_metadata' ->> 'scope_type';
  v_scope_id text := auth.jwt() -> 'app_metadata' ->> 'scope_id';
  v_application public.membership_applications%rowtype;
  v_person public.people%rowtype;
  v_member_id uuid;
  v_membership_number text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if coalesce(v_role, '') not in ('administrator', 'secretary', 'district') then
    raise exception 'You are not authorized to approve membership applications' using errcode = '42501';
  end if;

  select * into v_application
  from public.membership_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Membership application not found' using errcode = 'P0002';
  end if;

  if v_role = 'district' then
    if v_scope_type <> 'district'
       or coalesce(v_application.district, '') <> coalesce(v_scope_id, '') then
      raise exception 'Application is outside your assigned district' using errcode = '42501';
    end if;
  end if;

  if v_application.status = 'approved' then
    select m.id, m.membership_number
      into v_member_id, v_membership_number
    from public.members m
    where m.application_id = p_application_id;
    if v_member_id is not null then
      return query select v_member_id, v_membership_number;
      return;
    end if;
    raise exception 'Application is marked approved but has no member record';
  end if;

  if v_application.status not in ('submitted', 'under_review') then
    raise exception 'Only submitted or under-review applications can be approved';
  end if;

  if v_application.person_id is null then
    raise exception 'Application has no linked person record';
  end if;

  select * into v_person
  from public.people
  where id = v_application.person_id
  for share;

  if not found then
    raise exception 'Applicant person record not found' using errcode = 'P0002';
  end if;

  if exists (
    select 1 from public.members m
    where m.person_id = v_person.id
       or (v_person.nin_hash is not null and exists (
         select 1 from public.people p2
         join public.members m2 on m2.person_id = p2.id
         where p2.nin_hash = v_person.nin_hash
       ))
  ) then
    raise exception 'A membership record already exists for this person' using errcode = '23505';
  end if;

  v_membership_number := 'PLU-' || to_char(now() at time zone 'UTC', 'YYYY') || '-' ||
    lpad(nextval('public.plu_membership_number_seq')::text, 6, '0');

  insert into public.members (
    membership_number, person_id, application_id, owner_user_id, status,
    region, district, approved_by, approved_at, created_by
  ) values (
    v_membership_number, v_person.id, p_application_id,
    v_application.applicant_user_id, 'active',
    v_application.region, v_application.district, v_user_id, now(), v_user_id
  )
  returning id into v_member_id;

  update public.membership_applications
  set status = 'approved',
      reviewed_by = v_user_id,
      reviewed_at = now(),
      reviewer_notes = nullif(left(coalesce(p_reviewer_notes, ''), 4000), ''),
      updated_at = now()
  where id = p_application_id;

  insert into public.audit_events (
    actor_user_id, action, entity_type, entity_id, after_data
  ) values (
    v_user_id, 'membership.application.approved', 'membership_application',
    p_application_id,
    jsonb_build_object(
      'member_id', v_member_id,
      'membership_number', v_membership_number,
      'reviewer_notes', nullif(left(coalesce(p_reviewer_notes, ''), 4000), '')
    )
  );

  return query select v_member_id, v_membership_number;
end;
$function$;

revoke all on function public.approve_membership_application(uuid, text) from public;
revoke all on function public.approve_membership_application(uuid, text) from anon;
grant execute on function public.approve_membership_application(uuid, text) to authenticated;

comment on function public.approve_membership_application(uuid, text) is
'Atomically approves an in-scope membership application, creates one active member number, and records an audit event.';

