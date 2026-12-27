-- Expose only approved public programme-event fields.
create or replace view public.public_programme_events
with (security_invoker=true,security_barrier=true)
as
select
  id,title,description,event_type,status,starts_at,ends_at,venue,region,district,
  publication_status,registration_open,registration_deadline,capacity
from public.programme_events;

grant select on public.public_programme_events to anon,authenticated;
grant select (
  id,title,description,event_type,status,starts_at,ends_at,venue,region,district,
  publication_status,registration_open,registration_deadline,capacity
) on public.programme_events to anon;
