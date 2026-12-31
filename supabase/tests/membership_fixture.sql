-- Disposable PostgreSQL fixture for PLU membership migration tests.
-- Contains schema only and synthetic identities; never connects to production.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists vault;
create table vault.decrypted_secrets(name text primary key, decrypted_secret text not null);
insert into vault.decrypted_secrets(name,decrypted_secret) values ('plu_nin_hmac_key','test-only-hmac-secret-not-for-production');
create schema if not exists auth;
create schema if not exists storage;
create table if not exists auth.users (id uuid primary key);
insert into auth.users(id) values
('10000000-0000-4000-8000-000000000001'),
('10000000-0000-4000-8000-000000000002'),
('10000000-0000-4000-8000-000000000003'),
('10000000-0000-4000-8000-000000000004'),
('10000000-0000-4000-8000-000000000005'),
('10000000-0000-4000-8000-000000000006'),
('10000000-0000-4000-8000-000000000007'),
('10000000-0000-4000-8000-000000000008')
on conflict do nothing;
create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null,
  name text not null,
  owner_id uuid,
  created_at timestamptz not null default now(),
  unique(bucket_id,name)
);
alter table storage.objects enable row level security;
create or replace function storage.foldername(p_name text)
returns text[]
language sql
immutable
as $function$
  select case when p_name is null or strpos(p_name,'/')=0 then array[]::text[]
    else (string_to_array(p_name,'/'))[1:array_length(string_to_array(p_name,'/'),1)-1]
  end
$function$;
create schema if not exists private;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin;
grant usage on schema storage to authenticated,anon,service_role;
grant select,insert,update,delete on storage.objects to authenticated;

create or replace function auth.uid()
returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

create or replace function auth.jwt()
returns jsonb language sql stable
as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb) $$;

create table public.user_profiles (
  id uuid primary key,
  email text,
  display_name text not null default '',
  phone text,
  avatar_path text,
  role text not null default 'member',
  scope_type text,
  scope_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.user_profiles(id,email,display_name,role,scope_type,scope_id) values
('10000000-0000-4000-8000-000000000001','registrar@test.invalid','Registrar','mobilizer','district','Kampala'),
('10000000-0000-4000-8000-000000000002','reviewer@test.invalid','Reviewer','district','district','Kampala'),
('10000000-0000-4000-8000-000000000003','outsider@test.invalid','Outside reviewer','district','district','Wakiso'),
('10000000-0000-4000-8000-000000000004','admin@test.invalid','Administrator','administrator',null,null),
('10000000-0000-4000-8000-000000000005','second-registrar@test.invalid','Second Registrar','mobilizer','district','Kampala')
on conflict (id) do nothing;

create table public.people (
  id uuid primary key default gen_random_uuid(),
  person_number text,
  full_name text not null,
  email text,
  phone text,
  date_of_birth date,
  gender text,
  address text,
  region text,
  district text,
  nin_ciphertext bytea,
  nin_hash text,
  nin_last4 char(4),
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.membership_applications (
  id uuid primary key default gen_random_uuid(),
  application_number text unique,
  person_id uuid references public.people(id),
  applicant_user_id uuid,
  status text not null default 'submitted',
  submitted_at timestamptz,
  reviewed_by uuid,
  reviewed_at timestamptz,
  reviewer_notes text,
  source text,
  region text,
  district text,
  idempotency_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index membership_applications_idempotency_test_idx
  on public.membership_applications(applicant_user_id,idempotency_key)
  where idempotency_key is not null;

create table public.members (
  id uuid primary key default gen_random_uuid(),
  membership_number text unique,
  person_id uuid not null references public.people(id),
  application_id uuid unique references public.membership_applications(id),
  owner_user_id uuid,
  status text not null default 'pending_verification',
  member_role text not null default 'member',
  region text,
  district text,
  subcounty text,
  parish text,
  village text,
  approved_by uuid,
  approved_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid,
  member_id uuid references public.members(id),
  storage_path text not null unique,
  original_filename text not null default 'test.pdf',
  mime_type text not null default 'application/pdf',
  size_bytes bigint not null default 0 check(size_bytes>=0),
  uploaded_by uuid,
  document_type text not null default 'other',
  review_status text not null default 'pending_review' check(review_status in ('pending_review','approved','rejected')),
  reviewed_by uuid,
  reviewed_at timestamptz,
  bucket_id text not null default 'plu-private-documents',
  review_notes text,
  expires_at date,
  supersedes_document_id uuid references public.documents(id),
  created_at timestamptz not null default now()
);
alter table public.documents enable row level security;
create policy "documents uploaded by signed in user" on public.documents for insert to authenticated with check(true);
create policy "documents visible to owner or authorized staff" on public.documents for select to authenticated using(true);
create policy "documents reviewed by authorized staff" on public.documents for update to authenticated using(true) with check(true);
grant all on public.documents to authenticated;

create policy "private docs upload own folder" on storage.objects for insert to authenticated
with check(bucket_id='plu-private-documents' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "private docs read owner or authorized staff" on storage.objects for select to authenticated
using(bucket_id='plu-private-documents' and true);
create policy "private docs update own folder or admin" on storage.objects for update to authenticated
using(bucket_id='plu-private-documents' and true) with check(bucket_id='plu-private-documents' and true);
create policy "private docs delete own folder or admin" on storage.objects for delete to authenticated
using(bucket_id='plu-private-documents' and true);

create table public.sync_receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  idempotency_key text not null,
  entity_type text not null,
  entity_id uuid,
  status text not null default 'accepted' check(status in ('accepted','processed','failed')),
  result jsonb,
  created_at timestamptz not null default now(),
  unique(user_id,idempotency_key)
);
alter table public.sync_receipts enable row level security;
create policy "sync receipts created by user" on public.sync_receipts
for insert to authenticated with check(user_id=(select auth.uid()));
create policy "sync receipts owned by user" on public.sync_receipts
for select to authenticated using(user_id=(select auth.uid()));
grant select,insert on public.sync_receipts to authenticated;

create table public.audit_events (
  id bigint generated always as identity primary key,
  actor_user_id uuid,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  ip_hash text,
  user_agent text,
  created_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;
alter table public.people enable row level security;
alter table public.membership_applications enable row level security;
alter table public.members enable row level security;
alter table public.audit_events enable row level security;

create policy "profile self read" on public.user_profiles
for select to authenticated using (id = (select auth.uid()));
create policy "people create by authorized staff" on public.people
for insert to authenticated with check (
  exists (select 1 from public.user_profiles p where p.id=(select auth.uid())
    and p.role in ('administrator','secretary','district','mobilizer'))
);
create policy "people visible to authorized staff" on public.people
for select to authenticated using (
  exists (select 1 from public.user_profiles p where p.id=(select auth.uid())
    and p.role in ('administrator','secretary','district','mobilizer'))
);
create policy "applications submitted by applicant or staff" on public.membership_applications
for insert to authenticated with check (applicant_user_id=(select auth.uid()));
create policy "applications visible to applicant or staff" on public.membership_applications
for select to authenticated using (applicant_user_id=(select auth.uid()));
create policy "applications reviewed by authorized staff" on public.membership_applications
for update to authenticated using (true) with check (true);
create policy "members visible within authorized scope" on public.members
for select to authenticated using (true);
create policy "members created by authorized staff" on public.members
for insert to authenticated with check (true);
create policy "members updated by authorized reviewers" on public.members
for update to authenticated using (true) with check (true);

grant usage on schema public, auth, private to authenticated, anon, service_role;
grant execute on function auth.uid() to authenticated, anon;
grant execute on function auth.jwt() to authenticated, anon;
grant select on public.user_profiles, public.membership_applications, public.people, public.members to authenticated;
grant insert, update on public.people, public.membership_applications, public.members to authenticated;
grant select, insert on public.audit_events to authenticated;

create table public.org_units (
  id uuid primary key default gen_random_uuid(),
  unit_type text not null check (unit_type in ('national','region','district','subcounty','parish','village','diaspora_chapter')),
  name text not null,
  code text,
  parent_id uuid references public.org_units(id) on delete restrict,
  country_code char(2) default 'UG',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(unit_type,code)
);
create index org_units_parent_id_idx on public.org_units(parent_id);
create table public.programme_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_type text,
  status text not null default 'planned',
  starts_at timestamptz,
  ends_at timestamptz,
  venue text,
  region text,
  district text,
  budget numeric,
  currency char(3) default 'UGX',
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.programme_events enable row level security;
create policy "events managed by authorized staff" on public.programme_events for all to authenticated using(true) with check(true);
create policy "events visible to staff" on public.programme_events for select to authenticated using(true);
grant all on public.programme_events to authenticated;
grant select on public.programme_events to anon;

create table public.meeting_records (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  meeting_type text,
  starts_at timestamptz,
  venue text,
  minutes text,
  decisions jsonb not null default '[]'::jsonb,
  region text,
  district text,
  created_by uuid,
  created_at timestamptz not null default now()
);
alter table public.meeting_records enable row level security;
create policy "meetings managed by secretariat" on public.meeting_records for all to authenticated using(true) with check(true);
create policy "meetings visible to staff" on public.meeting_records for select to authenticated using(true);
grant all on public.meeting_records to authenticated;

create table public.recruitment_strategies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  status text not null default 'draft',
  region text,
  district text,
  start_date date,
  end_date date,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.recruitment_strategies enable row level security;
create policy "strategies managed by authorized staff" on public.recruitment_strategies
for all to authenticated using(true) with check(true);
create policy "strategies read by staff" on public.recruitment_strategies
for select to authenticated using(true);
grant all on public.recruitment_strategies to authenticated;

create table public.recruitment_activities (
  id uuid primary key default gen_random_uuid(),
  strategy_id uuid references public.recruitment_strategies(id),
  title text not null,
  description text,
  activity_type text,
  status text not null default 'planned',
  region text,
  district text,
  location text,
  scheduled_at timestamptz,
  completed_at timestamptz,
  participant_count integer not null default 0,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.recruitment_activities enable row level security;
create policy "activities managed by field staff" on public.recruitment_activities
for all to authenticated using(true) with check(true);
create policy "activities read by staff" on public.recruitment_activities
for select to authenticated using(true);
grant all on public.recruitment_activities to authenticated;

create table public.organizational_vacancies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  unit_id uuid references public.org_units(id),
  region text,
  district text,
  status text not null default 'open' check (status in ('draft','open','closed','filled','cancelled')),
  opens_at timestamptz,
  closes_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now()
);
alter table public.organizational_vacancies enable row level security;
create policy "vacancies managed by administrators" on public.organizational_vacancies
for all to authenticated using (
  exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role in ('administrator','secretary'))
) with check (
  exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role in ('administrator','secretary'))
);
create policy "vacancies visible to staff" on public.organizational_vacancies
for select to authenticated using (true);
grant select,insert,update,delete on public.organizational_vacancies to authenticated;

alter table public.org_units enable row level security;
create policy "org units visible to signed in users" on public.org_units
for select to authenticated using (true);
create policy "org units managed by administrators" on public.org_units
for all to authenticated using (
  exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role='administrator')
) with check (
  exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role='administrator')
);
grant select on public.org_units to authenticated;
grant insert,update,delete on public.org_units to authenticated;

create table public.finance_accounts (
  id uuid primary key default gen_random_uuid(),
  account_code text not null unique,
  name text not null,
  currency char(3) not null default 'UGX',
  opening_balance numeric not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.finance_accounts enable row level security;
create policy "finance accounts visible to finance roles" on public.finance_accounts
for select to authenticated using (
  exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role in ('administrator','finance','secretary','leadership'))
);

create table public.finance_transactions (
  id uuid primary key default gen_random_uuid(),
  transaction_number text unique,
  account_id uuid not null references public.finance_accounts(id),
  transaction_type text not null check (transaction_type in ('income','expense','transfer','adjustment')),
  amount numeric not null check (amount>0),
  currency char(3) not null default 'UGX',
  description text not null,
  reference text,
  status text not null default 'draft' check (status in ('draft','submitted','approved','rejected','posted','voided')),
  created_by uuid not null references auth.users(id),
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  posted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (approved_by is null or approved_by<>created_by)
);
alter table public.finance_transactions enable row level security;
create policy "finance transactions visible to finance roles" on public.finance_transactions
for select to authenticated using (
  exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role in ('administrator','finance','secretary','leadership'))
);
create policy "finance transactions submitted by finance users" on public.finance_transactions
for insert to authenticated with check (
  created_by=(select auth.uid())
  and exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role in ('administrator','finance'))
);
create policy "finance transactions updated by finance users" on public.finance_transactions
for update to authenticated using (
  exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role in ('administrator','finance'))
) with check (
  exists(select 1 from public.user_profiles p where p.id=(select auth.uid()) and p.role in ('administrator','finance'))
  and (approved_by is null or approved_by<>created_by)
);
grant all on public.finance_accounts,public.finance_transactions to authenticated;

create table public.messages (
 id uuid primary key default gen_random_uuid(),
 sender_user_id uuid not null,
 recipient_user_id uuid not null,
 subject text,
 body text not null,
 read_at timestamptz,
 deleted_by_sender_at timestamptz,
 deleted_by_recipient_at timestamptz,
 created_at timestamptz not null default now(),
 request_id uuid
);
create table public.internal_memos (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 body text not null,
 priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
 created_by uuid not null,
 created_at timestamptz not null default now(),
 request_id uuid
);
create table public.memo_recipients (
 memo_id uuid not null references public.internal_memos(id) on delete cascade,
 recipient_user_id uuid not null,
 acknowledged_at timestamptz,
 primary key(memo_id,recipient_user_id)
);
create table public.notifications (
 id uuid primary key default gen_random_uuid(),
 recipient_user_id uuid not null,
 title text not null,
 body text,
 category text,
 priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
 related_entity_type text,
 related_entity_id uuid,
 read_at timestamptz,
 created_at timestamptz not null default now()
);
alter table public.messages enable row level security;
alter table public.internal_memos enable row level security;
alter table public.memo_recipients enable row level security;
alter table public.notifications enable row level security;
create policy "messages visible to sender or recipient" on public.messages
for select to authenticated using (sender_user_id=(select auth.uid()) or recipient_user_id=(select auth.uid()));
create policy "memos visible to author or recipient" on public.internal_memos
for select to authenticated using (created_by=(select auth.uid()) or exists(select 1 from public.memo_recipients mr where mr.memo_id=internal_memos.id and mr.recipient_user_id=(select auth.uid())));
create policy "memo recipients visible to recipient or author" on public.memo_recipients
for select to authenticated using (recipient_user_id=(select auth.uid()) or exists(select 1 from public.internal_memos m where m.id=memo_recipients.memo_id and m.created_by=(select auth.uid())));
create policy "notifications owned by recipient" on public.notifications
for select to authenticated using (recipient_user_id=(select auth.uid()));
grant select on public.messages,public.internal_memos,public.memo_recipients,public.notifications to authenticated;
grant insert,update,delete on public.messages,public.internal_memos,public.memo_recipients,public.notifications to authenticated;
