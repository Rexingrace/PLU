-- Keep hosted migration history aligned with the scoped hierarchy RPC grant.
grant execute on function public.admin_update_scoped_org_unit(uuid,text,text,boolean) to authenticated;
