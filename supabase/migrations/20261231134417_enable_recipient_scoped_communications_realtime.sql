-- Enable Realtime change delivery for the recipient-scoped communications UI.
-- Supabase Realtime applies each subscriber's SELECT RLS policies before delivering row changes.
-- Local PostgreSQL test fixtures may not define Supabase's managed publication.
do $migration$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'alter publication supabase_realtime add table public.messages, public.internal_memos, public.memo_recipients, public.notifications';
  end if;
end
$migration$;
