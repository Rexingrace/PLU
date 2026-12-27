-- PLU PPRMS: server-backed membership intake and scoped review.
-- Additive only. This migration is intentionally not applied to production by this change.

create sequence if not exists public.plu_application_number_seq;
create index if not exists people_nin_hash_idx on public.people(nin_hash) where nin_hash is not null;
create index if not exists people_normalized_phone_idx
  on public.people ((regexp_replace(coalesce(phone,''),'[^0-9]','','g')))
  where phone is not null;

drop function if exists public.submit_membership_application(text,text,text,text,date,text,text,text,text,text,text);
create function public.submit_membership_application(
  p_full_name text,
  p_nin text,
  p_phone text,
  p_email text,
  p_date_of_birth date,
  p_gender text,
  p_address text,
  p_region text,
  p_district text,
  p_source text,
  p_idempotency_key text
)
returns table (
  application_id uuid,
  application_number text,
  duplicate_status text,
  duplicate_details jsonb
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.user_profiles%rowtype;
  v_person_id uuid;
  v_application_id uuid;
  v_application_number text;
  v_phone_matches jsonb := '[]'::jsonb;
  v_nin text := upper(regexp_replace(coalesce(p_nin,''), '\\s+', '', 'g'));
  v_nin_secret text;
  v_nin_hash text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select * into v_profile
  from public.user_profiles
  where id = v_user_id;

  if not found or v_profile.role not in ('administrator','secretary','mobilizer','district') then
    raise exception 'You are not authorized to register members' using errcode = '42501';
  end if;

  if length(trim(coalesce(p_full_name,''))) not between 2 and 160
     or p_full_name !~ '[[:alpha:]]' then
    raise exception 'Enter a valid full legal name';
  end if;
  if v_nin !~ '^[A-Z0-9]{14}
  if length(regexp_replace(coalesce(p_phone,''),'[^0-9]','','g')) not between 9 and 15 then
    raise exception 'Enter a valid phone number';
  end if;
  if coalesce(p_region,'') = '' or coalesce(p_district,'') = '' then
    raise exception 'Region and district are required';
  end if;
  if p_gender is null or p_gender not in ('Male','Female','Other') then
    raise exception 'Invalid gender value';
  end if;
  if coalesce(p_idempotency_key,'') !~ '^[A-Za-z0-9-]{16,80}$' then
    raise exception 'A valid submission key is required';
  end if;

  if v_profile.role = 'district'
     and (v_profile.scope_type <> 'district' or coalesce(v_profile.scope_id,'') <> p_district) then
    raise exception 'Your district account must be assigned to this district' using errcode = '42501';
  end if;
  if v_profile.role = 'mobilizer' and v_profile.scope_type = 'district'
     and coalesce(v_profile.scope_id,'') <> p_district then
    raise exception 'You may only register applicants in your assigned district' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_nin_hash, 0));

  select a.id, a.application_number
    into v_application_id, v_application_number
  from public.membership_applications a
  where a.idempotency_key = p_idempotency_key
    and a.applicant_user_id = v_user_id;
  if v_application_id is not null then
    return query select v_application_id, v_application_number, 'Previously Submitted'::text, '[]'::jsonb;
    return;
  end if;

  if exists (select 1 from public.people p where p.nin_hash = v_nin_hash) then
    return query select null::uuid, null::text, 'Exact Match'::text,
      jsonb_build_array(jsonb_build_object('type','NIN','message','A record with this identity fingerprint already exists. Refer it for authorized manual review.'));
    return;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('type','PHONE','person_id',p.id,'name',p.full_name)), '[]'::jsonb)
    into v_phone_matches
  from public.people p
  where regexp_replace(coalesce(p.phone,''),'[^0-9]','','g') =
        regexp_replace(coalesce(p_phone,''),'[^0-9]','','g');

  insert into public.people (
    full_name, email, phone, date_of_birth, gender, address, region, district,
    nin_hash, nin_last4, created_by
  ) values (
    trim(p_full_name), nullif(trim(coalesce(p_email,'')), ''),
    regexp_replace(trim(p_phone),'\s+','','g'), p_date_of_birth, p_gender,
    nullif(trim(coalesce(p_address,'')), ''), trim(p_region), trim(p_district),
    v_nin_hash, right(v_nin,4), v_user_id
  )
  returning id into v_person_id;

  v_application_number := 'PLU-APP-' ||
    to_char(now() at time zone 'UTC','YYYY') || '-' ||
    lpad(nextval('public.plu_application_number_seq')::text,6,'0');

  insert into public.membership_applications (
    application_number, person_id, applicant_user_id, status, submitted_at,
    source, region, district, idempotency_key
  ) values (
    v_application_number, v_person_id, v_user_id,
    case when jsonb_array_length(v_phone_matches) > 0 then 'under_review' else 'submitted' end,
    now(), nullif(trim(coalesce(p_source,'')),''), trim(p_region), trim(p_district),
    p_idempotency_key
  )
  returning id into v_application_id;

  insert into public.audit_events (
    actor_user_id, action, entity_type, entity_id, after_data
  ) values (
    v_user_id, 'membership.application.submitted', 'membership_application',
    v_application_id,
    jsonb_build_object(
      'application_number',v_application_number,
      'person_id',v_person_id,
      'duplicate_status',case when jsonb_array_length(v_phone_matches)>0 then 'Possible Match' else 'No Match' end
    )
  );

  return query select v_application_id, v_application_number,
    case when jsonb_array_length(v_phone_matches)>0 then 'Possible Match' else 'No Match' end,
    v_phone_matches;
end;
$function$;

revoke all on function public.submit_membership_application(text,text,text,text,text,date,text,text,text,text,text,text) from public;
revoke all on function public.submit_membership_application(text,text,text,text,text,date,text,text,text,text,text,text) from anon;
grant execute on function public.submit_membership_application(text,text,text,text,text,date,text,text,text,text,text,text) to authenticated;

-- Use the database-controlled profile as the role/scope authority. Profile roles are
-- not writable by authenticated users and do not depend on stale JWT custom claims.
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
  v_profile public.user_profiles%rowtype;
  v_application public.membership_applications%rowtype;
  v_person public.people%rowtype;
  v_member_id uuid;
  v_membership_number text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select * into v_profile from public.user_profiles where id = v_user_id;
  if not found or v_profile.role not in ('administrator','secretary','district') then
    raise exception 'You are not authorized to approve membership applications' using errcode = '42501';
  end if;

  select * into v_application
  from public.membership_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Membership application not found' using errcode = 'P0002';
  end if;

  if v_application.applicant_user_id = v_user_id then
    raise exception 'Reviewers cannot approve their own applications' using errcode = '42501';
  end if;

  if v_profile.role = 'district'
     and (v_profile.scope_type <> 'district'
       or coalesce(v_application.district,'') <> coalesce(v_profile.scope_id,'')) then
    raise exception 'Application is outside your assigned district' using errcode = '42501';
  end if;

  if v_application.status = 'approved' then
    select m.id,m.membership_number into v_member_id,v_membership_number
    from public.members m where m.application_id = p_application_id;
    if v_member_id is not null then
      return query select v_member_id,v_membership_number;
      return;
    end if;
    raise exception 'Application is marked approved but has no member record';
  end if;

  if v_application.status not in ('submitted','under_review') then
    raise exception 'Only submitted or under-review applications can be approved';
  end if;
  if v_application.person_id is null then
    raise exception 'Application has no linked person record';
  end if;

  select * into v_person from public.people
  where id = v_application.person_id for share;
  if not found then
    raise exception 'Applicant person record not found' using errcode = 'P0002';
  end if;

  if exists (select 1 from public.members m where m.person_id = v_person.id)
     or exists (
       select 1 from public.people p
       join public.members m on m.person_id = p.id
       where v_person.nin_hash is not null and p.nin_hash = v_person.nin_hash
     ) then
    raise exception 'A membership record already exists for this person' using errcode = '23505';
  end if;

  v_membership_number := 'PLU-' ||
    to_char(now() at time zone 'UTC','YYYY') || '-' ||
    lpad(nextval('public.plu_membership_number_seq')::text,6,'0');

  insert into public.members (
    membership_number,person_id,application_id,owner_user_id,status,
    region,district,approved_by,approved_at,created_by
  ) values (
    v_membership_number,v_person.id,p_application_id,
    v_application.applicant_user_id,'active',
    v_application.region,v_application.district,v_user_id,now(),v_user_id
  ) returning id into v_member_id;

  update public.membership_applications
  set status='approved',reviewed_by=v_user_id,reviewed_at=now(),
      reviewer_notes=nullif(left(coalesce(p_reviewer_notes,''),4000),''),
      updated_at=now()
  where id=p_application_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'membership.application.approved','membership_application',p_application_id,
    jsonb_build_object('member_id',v_member_id,'membership_number',v_membership_number));

  return query select v_member_id,v_membership_number;
end;
$function$;

revoke all on function public.approve_membership_application(uuid,text) from public;
revoke all on function public.approve_membership_application(uuid,text) from anon;
grant execute on function public.approve_membership_application(uuid,text) to authenticated;

create or replace function public.review_membership_application(
  p_application_id uuid,
  p_decision text,
  p_reviewer_notes text
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.user_profiles%rowtype;
  v_application public.membership_applications%rowtype;
  v_status text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode='28000';
  end if;
  if p_decision not in ('reject','under_review') then
    raise exception 'Unsupported review decision';
  end if;
  if p_decision='reject' and length(trim(coalesce(p_reviewer_notes,'')))<5 then
    raise exception 'A reason of at least five characters is required for rejection';
  end if;

  select * into v_profile from public.user_profiles where id=v_user_id;
  if not found or v_profile.role not in ('administrator','secretary','district') then
    raise exception 'You are not authorized to review applications' using errcode='42501';
  end if;

  select * into v_application from public.membership_applications
  where id=p_application_id for update;
  if not found then raise exception 'Membership application not found' using errcode='P0002'; end if;
  if v_application.applicant_user_id=v_user_id then
    raise exception 'Reviewers cannot review their own applications' using errcode='42501';
  end if;
  if v_profile.role='district' and
    (v_profile.scope_type<>'district' or coalesce(v_application.district,'')<>coalesce(v_profile.scope_id,'')) then
    raise exception 'Application is outside your assigned district' using errcode='42501';
  end if;
  if v_application.status not in ('submitted','under_review') then
    raise exception 'Application is not in a reviewable state';
  end if;

  v_status := case when p_decision='reject' then 'rejected' else 'under_review' end;
  update public.membership_applications
  set status=v_status,reviewed_by=case when p_decision='reject' then v_user_id else reviewed_by end,
      reviewed_at=case when p_decision='reject' then now() else reviewed_at end,
      reviewer_notes=left(trim(coalesce(p_reviewer_notes,'')),4000),updated_at=now()
  where id=p_application_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,before_data,after_data)
  values(v_user_id,'membership.application.'||v_status,'membership_application',p_application_id,
    jsonb_build_object('status',v_application.status),
    jsonb_build_object('status',v_status,'reviewer_notes',left(trim(coalesce(p_reviewer_notes,'')),4000)));

  return v_status;
end;
$function$;

revoke all on function public.review_membership_application(uuid,text,text) from public;
revoke all on function public.review_membership_application(uuid,text,text) from anon;
grant execute on function public.review_membership_application(uuid,text,text) to authenticated;

-- Narrow membership application reads and updates to applicant or assigned reviewer scope.
drop policy if exists "applications visible to applicant or staff" on public.membership_applications;
create policy "membership applications visible to applicant or scoped reviewer"
on public.membership_applications for select to authenticated
using (
  applicant_user_id=(select auth.uid())
  or exists (
    select 1 from public.user_profiles up
    where up.id=(select auth.uid())
      and (
        up.role in ('administrator','secretary','leadership')
        or (up.role='district' and up.scope_type='district' and up.scope_id=membership_applications.district)
      )
  )
);

drop policy if exists "applications reviewed by authorized staff" on public.membership_applications;
create policy "membership applications updated by scoped reviewers"
on public.membership_applications for update to authenticated
using (
  exists (
    select 1 from public.user_profiles up
    where up.id=(select auth.uid())
      and (
        up.role in ('administrator','secretary')
        or (up.role='district' and up.scope_type='district' and up.scope_id=membership_applications.district)
      )
  )
)
with check (
  exists (
    select 1 from public.user_profiles up
    where up.id=(select auth.uid())
      and (
        up.role in ('administrator','secretary')
        or (up.role='district' and up.scope_type='district' and up.scope_id=membership_applications.district)
      )
  )
);

comment on function public.submit_membership_application(text,text,text,text,text,date,text,text,text,text,text,text)
is 'Creates a membership application and person atomically, hashes identity client-side, checks exact identity and phone collisions, and records an audit event.';
 then
    raise exception 'Enter a valid 14-character NIN';
  end if;

  -- The NIN is fingerprinted inside PostgreSQL with a server-held Vault secret.
  -- It is never stored as plaintext and never accepted as a browser-generated hash.
  select decrypted_secret into v_nin_secret
  from vault.decrypted_secrets
  where name = 'plu_nin_hmac_key'
  limit 1;
  if coalesce(v_nin_secret,'') = '' then
    raise exception 'Membership identity protection is not configured; contact the system administrator'
      using errcode = '55000';
  end if;
  v_nin_hash := encode(
    extensions.hmac(convert_to(v_nin,'UTF8'), convert_to(v_nin_secret,'UTF8'), 'sha256'),
    'hex'
  );
  if length(regexp_replace(coalesce(p_phone,''),'[^0-9]','','g')) not between 9 and 15 then
    raise exception 'Enter a valid phone number';
  end if;
  if coalesce(p_region,'') = '' or coalesce(p_district,'') = '' then
    raise exception 'Region and district are required';
  end if;
  if p_gender is null or p_gender not in ('Male','Female','Other') then
    raise exception 'Invalid gender value';
  end if;
  if coalesce(p_idempotency_key,'') !~ '^[A-Za-z0-9-]{16,80}$' then
    raise exception 'A valid submission key is required';
  end if;

  if v_profile.role = 'district'
     and (v_profile.scope_type <> 'district' or coalesce(v_profile.scope_id,'') <> p_district) then
    raise exception 'Your district account must be assigned to this district' using errcode = '42501';
  end if;
  if v_profile.role = 'mobilizer' and v_profile.scope_type = 'district'
     and coalesce(v_profile.scope_id,'') <> p_district then
    raise exception 'You may only register applicants in your assigned district' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_nin_hash, 0));

  select a.id, a.application_number
    into v_application_id, v_application_number
  from public.membership_applications a
  where a.idempotency_key = p_idempotency_key
    and a.applicant_user_id = v_user_id;
  if v_application_id is not null then
    return query select v_application_id, v_application_number, 'Previously Submitted'::text, '[]'::jsonb;
    return;
  end if;

  if exists (select 1 from public.people p where p.nin_hash = v_nin_hash) then
    return query select null::uuid, null::text, 'Exact Match'::text,
      jsonb_build_array(jsonb_build_object('type','NIN','message','A record with this identity fingerprint already exists. Refer it for authorized manual review.'));
    return;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('type','PHONE','person_id',p.id,'name',p.full_name)), '[]'::jsonb)
    into v_phone_matches
  from public.people p
  where regexp_replace(coalesce(p.phone,''),'[^0-9]','','g') =
        regexp_replace(coalesce(p_phone,''),'[^0-9]','','g');

  insert into public.people (
    full_name, email, phone, date_of_birth, gender, address, region, district,
    nin_hash, nin_last4, created_by
  ) values (
    trim(p_full_name), nullif(trim(coalesce(p_email,'')), ''),
    regexp_replace(trim(p_phone),'\s+','','g'), p_date_of_birth, p_gender,
    nullif(trim(coalesce(p_address,'')), ''), trim(p_region), trim(p_district),
    v_nin_hash, p_nin_last4, v_user_id
  )
  returning id into v_person_id;

  v_application_number := 'PLU-APP-' ||
    to_char(now() at time zone 'UTC','YYYY') || '-' ||
    lpad(nextval('public.plu_application_number_seq')::text,6,'0');

  insert into public.membership_applications (
    application_number, person_id, applicant_user_id, status, submitted_at,
    source, region, district, idempotency_key
  ) values (
    v_application_number, v_person_id, v_user_id,
    case when jsonb_array_length(v_phone_matches) > 0 then 'under_review' else 'submitted' end,
    now(), nullif(trim(coalesce(p_source,'')),''), trim(p_region), trim(p_district),
    p_idempotency_key
  )
  returning id into v_application_id;

  insert into public.audit_events (
    actor_user_id, action, entity_type, entity_id, after_data
  ) values (
    v_user_id, 'membership.application.submitted', 'membership_application',
    v_application_id,
    jsonb_build_object(
      'application_number',v_application_number,
      'person_id',v_person_id,
      'duplicate_status',case when jsonb_array_length(v_phone_matches)>0 then 'Possible Match' else 'No Match' end
    )
  );

  return query select v_application_id, v_application_number,
    case when jsonb_array_length(v_phone_matches)>0 then 'Possible Match' else 'No Match' end,
    v_phone_matches;
end;
$function$;

revoke all on function public.submit_membership_application(text,text,text,text,text,date,text,text,text,text,text,text) from public;
revoke all on function public.submit_membership_application(text,text,text,text,text,date,text,text,text,text,text,text) from anon;
grant execute on function public.submit_membership_application(text,text,text,text,text,date,text,text,text,text,text,text) to authenticated;

-- Use the database-controlled profile as the role/scope authority. Profile roles are
-- not writable by authenticated users and do not depend on stale JWT custom claims.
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
  v_profile public.user_profiles%rowtype;
  v_application public.membership_applications%rowtype;
  v_person public.people%rowtype;
  v_member_id uuid;
  v_membership_number text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select * into v_profile from public.user_profiles where id = v_user_id;
  if not found or v_profile.role not in ('administrator','secretary','district') then
    raise exception 'You are not authorized to approve membership applications' using errcode = '42501';
  end if;

  select * into v_application
  from public.membership_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Membership application not found' using errcode = 'P0002';
  end if;

  if v_application.applicant_user_id = v_user_id then
    raise exception 'Reviewers cannot approve their own applications' using errcode = '42501';
  end if;

  if v_profile.role = 'district'
     and (v_profile.scope_type <> 'district'
       or coalesce(v_application.district,'') <> coalesce(v_profile.scope_id,'')) then
    raise exception 'Application is outside your assigned district' using errcode = '42501';
  end if;

  if v_application.status = 'approved' then
    select m.id,m.membership_number into v_member_id,v_membership_number
    from public.members m where m.application_id = p_application_id;
    if v_member_id is not null then
      return query select v_member_id,v_membership_number;
      return;
    end if;
    raise exception 'Application is marked approved but has no member record';
  end if;

  if v_application.status not in ('submitted','under_review') then
    raise exception 'Only submitted or under-review applications can be approved';
  end if;
  if v_application.person_id is null then
    raise exception 'Application has no linked person record';
  end if;

  select * into v_person from public.people
  where id = v_application.person_id for share;
  if not found then
    raise exception 'Applicant person record not found' using errcode = 'P0002';
  end if;

  if exists (select 1 from public.members m where m.person_id = v_person.id)
     or exists (
       select 1 from public.people p
       join public.members m on m.person_id = p.id
       where v_person.nin_hash is not null and p.nin_hash = v_person.nin_hash
     ) then
    raise exception 'A membership record already exists for this person' using errcode = '23505';
  end if;

  v_membership_number := 'PLU-' ||
    to_char(now() at time zone 'UTC','YYYY') || '-' ||
    lpad(nextval('public.plu_membership_number_seq')::text,6,'0');

  insert into public.members (
    membership_number,person_id,application_id,owner_user_id,status,
    region,district,approved_by,approved_at,created_by
  ) values (
    v_membership_number,v_person.id,p_application_id,
    v_application.applicant_user_id,'active',
    v_application.region,v_application.district,v_user_id,now(),v_user_id
  ) returning id into v_member_id;

  update public.membership_applications
  set status='approved',reviewed_by=v_user_id,reviewed_at=now(),
      reviewer_notes=nullif(left(coalesce(p_reviewer_notes,''),4000),''),
      updated_at=now()
  where id=p_application_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'membership.application.approved','membership_application',p_application_id,
    jsonb_build_object('member_id',v_member_id,'membership_number',v_membership_number));

  return query select v_member_id,v_membership_number;
end;
$function$;

revoke all on function public.approve_membership_application(uuid,text) from public;
revoke all on function public.approve_membership_application(uuid,text) from anon;
grant execute on function public.approve_membership_application(uuid,text) to authenticated;

create or replace function public.review_membership_application(
  p_application_id uuid,
  p_decision text,
  p_reviewer_notes text
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.user_profiles%rowtype;
  v_application public.membership_applications%rowtype;
  v_status text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode='28000';
  end if;
  if p_decision not in ('reject','under_review') then
    raise exception 'Unsupported review decision';
  end if;
  if p_decision='reject' and length(trim(coalesce(p_reviewer_notes,'')))<5 then
    raise exception 'A reason of at least five characters is required for rejection';
  end if;

  select * into v_profile from public.user_profiles where id=v_user_id;
  if not found or v_profile.role not in ('administrator','secretary','district') then
    raise exception 'You are not authorized to review applications' using errcode='42501';
  end if;

  select * into v_application from public.membership_applications
  where id=p_application_id for update;
  if not found then raise exception 'Membership application not found' using errcode='P0002'; end if;
  if v_application.applicant_user_id=v_user_id then
    raise exception 'Reviewers cannot review their own applications' using errcode='42501';
  end if;
  if v_profile.role='district' and
    (v_profile.scope_type<>'district' or coalesce(v_application.district,'')<>coalesce(v_profile.scope_id,'')) then
    raise exception 'Application is outside your assigned district' using errcode='42501';
  end if;
  if v_application.status not in ('submitted','under_review') then
    raise exception 'Application is not in a reviewable state';
  end if;

  v_status := case when p_decision='reject' then 'rejected' else 'under_review' end;
  update public.membership_applications
  set status=v_status,reviewed_by=case when p_decision='reject' then v_user_id else reviewed_by end,
      reviewed_at=case when p_decision='reject' then now() else reviewed_at end,
      reviewer_notes=left(trim(coalesce(p_reviewer_notes,'')),4000),updated_at=now()
  where id=p_application_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,before_data,after_data)
  values(v_user_id,'membership.application.'||v_status,'membership_application',p_application_id,
    jsonb_build_object('status',v_application.status),
    jsonb_build_object('status',v_status,'reviewer_notes',left(trim(coalesce(p_reviewer_notes,'')),4000)));

  return v_status;
end;
$function$;

revoke all on function public.review_membership_application(uuid,text,text) from public;
revoke all on function public.review_membership_application(uuid,text,text) from anon;
grant execute on function public.review_membership_application(uuid,text,text) to authenticated;

-- Narrow membership application reads and updates to applicant or assigned reviewer scope.
drop policy if exists "applications visible to applicant or staff" on public.membership_applications;
create policy "membership applications visible to applicant or scoped reviewer"
on public.membership_applications for select to authenticated
using (
  applicant_user_id=(select auth.uid())
  or exists (
    select 1 from public.user_profiles up
    where up.id=(select auth.uid())
      and (
        up.role in ('administrator','secretary','leadership')
        or (up.role='district' and up.scope_type='district' and up.scope_id=membership_applications.district)
      )
  )
);

drop policy if exists "applications reviewed by authorized staff" on public.membership_applications;
create policy "membership applications updated by scoped reviewers"
on public.membership_applications for update to authenticated
using (
  exists (
    select 1 from public.user_profiles up
    where up.id=(select auth.uid())
      and (
        up.role in ('administrator','secretary')
        or (up.role='district' and up.scope_type='district' and up.scope_id=membership_applications.district)
      )
  )
)
with check (
  exists (
    select 1 from public.user_profiles up
    where up.id=(select auth.uid())
      and (
        up.role in ('administrator','secretary')
        or (up.role='district' and up.scope_type='district' and up.scope_id=membership_applications.district)
      )
  )
);

comment on function public.submit_membership_application(text,text,text,text,text,date,text,text,text,text,text,text)
is 'Creates a membership application and person atomically, hashes identity client-side, checks exact identity and phone collisions, and records an audit event.';
