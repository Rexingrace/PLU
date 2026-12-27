-- Enforce the anonymous publication boundary even if another permissive policy is added.
drop policy if exists "anonymous events restricted to published" on public.programme_events;
create policy "anonymous events restricted to published"
on public.programme_events
as restrictive
for select
to anon
using (publication_status='published' and status<>'cancelled');

create or replace view public.public_programme_events
with (security_invoker=true,security_barrier=true)
as
select
  id,title,description,event_type,status,starts_at,ends_at,venue,region,district,
  publication_status,registration_open,registration_deadline,capacity
from public.programme_events
where publication_status='published' and status<>'cancelled';
