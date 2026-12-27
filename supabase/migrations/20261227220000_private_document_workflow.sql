-- Private document metadata and scoped review. Storage objects remain in private buckets.
alter table public.documents
  add column if not exists bucket_id text not null default 'plu-private-documents',
  add column if not exists org_unit_id uuid references public.org_units(id) on delete restrict,
  add column if not exists review_notes text,
  add column if not exists expires_at date,
  add column if not exists supersedes_document_id uuid references public.documents(id) on delete restrict;

create index if not exists documents_member_created_idx on public.documents(member_id,created_at desc);
create index if not exists documents_scope_review_idx on public.documents(org_unit_id,review_status,created_at desc);
create index if not exists documents_owner_created_idx on public.documents(owner_user_id,created_at desc);

create or replace function private.can_access_document_storage_path(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.documents d
    where d.bucket_id='plu-private-documents' and d.storage_path=p_name
      and (
        d.owner_user_id=(select auth.uid())
        or d.uploaded_by=(select auth.uid())
        or (d.org_unit_id is not null and private.can_access_org_unit(d.org_unit_id))
      )
  )
$function$;

revoke all on function private.can_access_document_storage_path(text) from public,anon;
grant execute on function private.can_access_document_storage_path(text) to authenticated,service_role;

drop policy if exists "documents uploaded by signed in user" on public.documents;
drop policy if exists "documents visible to owner or authorized staff" on public.documents;
drop policy if exists "documents reviewed by authorized staff" on public.documents;
create policy "documents visible to owner uploader or scoped staff"
on public.documents for select to authenticated
using (
  owner_user_id=(select auth.uid())
  or uploaded_by=(select auth.uid())
  or (org_unit_id is not null and private.can_access_org_unit(org_unit_id))
);
revoke all on public.documents from authenticated;
grant select on public.documents to authenticated;

create or replace function public.submit_document_record(
  p_storage_path text,
  p_original_filename text,
  p_mime_type text,
  p_size_bytes bigint,
  p_document_type text,
  p_member_id uuid default null,
  p_org_unit_id uuid default null,
  p_expires_at date default null,
  p_supersedes_document_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_owner_user_id uuid;
  v_document_id uuid;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if p_storage_path is null or length(p_storage_path)>512
     or (storage.foldername(p_storage_path))[1] is distinct from v_user_id::text
     or p_original_filename is null or length(trim(p_original_filename)) not between 1 and 180
     or p_mime_type not in ('application/pdf','image/jpeg','image/png','image/webp')
     or p_size_bytes is null or p_size_bytes<1 or p_size_bytes>10485760
     or p_document_type is null or length(trim(p_document_type)) not between 2 and 64 then
    raise exception 'Invalid document details' using errcode='22023';
  end if;

  if not exists (
    select 1 from storage.objects o
    where o.bucket_id='plu-private-documents' and o.name=p_storage_path
  ) then
    raise exception 'The private upload was not found' using errcode='23503';
  end if;

  v_owner_user_id:=v_user_id;
  if p_member_id is not null then
    select m.owner_user_id into v_owner_user_id
    from public.members m where m.id=p_member_id;
    if not found then raise exception 'Member record not found' using errcode='P0002'; end if;
    if v_owner_user_id is distinct from v_user_id
       and (p_org_unit_id is null or not private.can_access_org_unit(p_org_unit_id)) then
      raise exception 'You are not authorized to upload for this member' using errcode='42501';
    end if;
  end if;
  if p_org_unit_id is not null and not private.can_access_org_unit(p_org_unit_id) then
    raise exception 'The document is outside your organizational scope' using errcode='42501';
  end if;

  insert into public.documents(
    owner_user_id,member_id,storage_path,original_filename,mime_type,size_bytes,
    document_type,review_status,uploaded_by,bucket_id,org_unit_id,expires_at,supersedes_document_id
  ) values (
    v_owner_user_id,p_member_id,p_storage_path,trim(p_original_filename),p_mime_type,p_size_bytes,
    trim(p_document_type),'pending_review',v_user_id,'plu-private-documents',
    p_org_unit_id,p_expires_at,p_supersedes_document_id
  ) returning id into v_document_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'document.uploaded','document',v_document_id,
    jsonb_build_object('document_type',trim(p_document_type),'mime_type',p_mime_type,'size_bytes',p_size_bytes,'review_status','pending_review'));
  return v_document_id;
end;
$function$;

create or replace function public.review_document(
  p_document_id uuid,
  p_decision text,
  p_review_notes text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_profile public.user_profiles%rowtype;
  v_document public.documents%rowtype;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select * into v_profile from public.user_profiles where id=v_user_id;
  if not found or v_profile.role not in ('administrator','secretary','district') then
    raise exception 'You are not authorized to review documents' using errcode='42501';
  end if;
  if p_decision not in ('approved','rejected') then
    raise exception 'Invalid document decision' using errcode='22023';
  end if;
  if p_decision='rejected' and length(trim(coalesce(p_review_notes,'')))<3 then
    raise exception 'A reason is required when rejecting a document' using errcode='22023';
  end if;
  select * into v_document from public.documents where id=p_document_id for update;
  if not found then raise exception 'Document not found' using errcode='P0002'; end if;
  if v_document.uploaded_by=v_user_id then
    raise exception 'A document uploader cannot review their own document' using errcode='42501';
  end if;
  if v_profile.role='district' and (
    v_document.org_unit_id is null or not private.can_access_org_unit(v_document.org_unit_id)
  ) then
    raise exception 'Document is outside your assigned organizational scope' using errcode='42501';
  end if;
  if v_document.review_status<>'pending_review' then
    raise exception 'Only pending documents can be reviewed' using errcode='23514';
  end if;

  update public.documents
  set review_status=p_decision,reviewed_by=v_user_id,reviewed_at=now(),
      review_notes=left(nullif(trim(coalesce(p_review_notes,'')),''),2000)
  where id=p_document_id;

  insert into public.audit_events(actor_user_id,action,entity_type,entity_id,after_data)
  values(v_user_id,'document.'||p_decision,'document',p_document_id,
    jsonb_build_object('review_status',p_decision,'review_notes',left(nullif(trim(coalesce(p_review_notes,'')),''),2000)));
  return p_decision;
end;
$function$;

revoke all on function public.submit_document_record(text,text,text,bigint,text,uuid,uuid,date,uuid) from public,anon;
revoke all on function public.review_document(uuid,text,text) from public,anon;
grant execute on function public.submit_document_record(text,text,text,bigint,text,uuid,uuid,date,uuid) to authenticated;
grant execute on function public.review_document(uuid,text,text) to authenticated;

-- Private document downloads are granted only to the owner/uploader or a scoped reviewer.
drop policy if exists "private docs read owner or authorized staff" on storage.objects;
drop policy if exists "private docs upload own folder" on storage.objects;
drop policy if exists "private docs update own folder or admin" on storage.objects;
drop policy if exists "private docs delete own folder or admin" on storage.objects;
create policy "private documents uploaded to owner folder"
on storage.objects for insert to authenticated
with check (
  bucket_id='plu-private-documents'
  and (storage.foldername(name))[1]=(select auth.uid())::text
);
create policy "private documents read by owner or scoped reviewer"
on storage.objects for select to authenticated
using (
  bucket_id='plu-private-documents'
  and (
    (storage.foldername(name))[1]=(select auth.uid())::text
    or private.can_access_document_storage_path(name)
  )
);
create policy "private documents updated by owner or administrator"
on storage.objects for update to authenticated
using (
  bucket_id='plu-private-documents'
  and (
    (storage.foldername(name))[1]=(select auth.uid())::text
    or exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role='administrator')
  )
)
with check (
  bucket_id='plu-private-documents'
  and (
    (storage.foldername(name))[1]=(select auth.uid())::text
    or exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role='administrator')
  )
);
create policy "private documents deleted by owner or administrator"
on storage.objects for delete to authenticated
using (
  bucket_id='plu-private-documents'
  and (
    (storage.foldername(name))[1]=(select auth.uid())::text
    or exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role='administrator')
  )
);
