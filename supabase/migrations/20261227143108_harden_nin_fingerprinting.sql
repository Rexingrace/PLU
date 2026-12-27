drop function if exists public.submit_membership_application(text,text,text,text,text,date,text,text,text,text,text,text);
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
  v_nin text := upper(regexp_replace(coalesce(p_nin,''), '\s+', '', 'g'));
  v_nin_secret text;
  v_nin_hash text;
  v_normalized_phone text := regexp_replace(coalesce(p_phone,''),'[^0-9]','','g');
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
  if v_nin !~ '^[A-Z0-9]{14}$' then
    raise exception 'Enter a valid 14-character NIN';
  end if;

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

  perform pg_advisory_xact_lock(hashtextextended('nin:' || v_nin_hash, 0));
  perform pg_advisory_xact_lock(hashtextextended('phone:' || v_normalized_phone, 0));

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

  select coalesce(jsonb_agg(jsonb_build_object('type','PHONE','message','A phone number match requires authorized manual review.')), '[]'::jsonb)
    into v_phone_matches
  from public.people p
  where regexp_replace(coalesce(p.phone,''),'[^0-9]','','g') = v_normalized_phone;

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

revoke all on function public.submit_membership_application(text,text,text,text,date,text,text,text,text,text,text) from public;
revoke all on function public.submit_membership_application(text,text,text,text,date,text,text,text,text,text,text) from anon;
grant execute on function public.submit_membership_application(text,text,text,text,date,text,text,text,text,text,text) to authenticated;

comment on function public.submit_membership_application(text,text,text,text,date,text,text,text,text,text,text)
is 'Creates membership applications using a server-side HMAC fingerprint from a Vault secret; raw NIN is not stored.';
