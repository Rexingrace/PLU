-- Location rows are accessible only through consent-aware and audited RPCs.
revoke all on public.member_location_shares from public,anon,authenticated;
drop policy if exists "deny direct member location access" on public.member_location_shares;
create policy "deny direct member location access"
on public.member_location_shares
as restrictive
for all
to authenticated
using (false)
with check (false);
