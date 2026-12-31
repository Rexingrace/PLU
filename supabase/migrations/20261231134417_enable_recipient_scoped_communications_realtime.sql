-- Enable Realtime change delivery for the recipient-scoped communications UI.
-- Supabase Realtime applies each subscriber's SELECT RLS policies before delivering row changes.
alter publication supabase_realtime
  add table public.messages,
             public.internal_memos,
             public.memo_recipients,
             public.notifications;
