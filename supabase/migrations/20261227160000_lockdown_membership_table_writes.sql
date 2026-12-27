-- Prevent authenticated clients from bypassing membership RPC invariants.
-- All writes must go through the SECURITY DEFINER registration/review functions.
revoke insert, update, delete on public.people from authenticated;
revoke insert, update, delete on public.membership_applications from authenticated;
revoke insert, update, delete on public.members from authenticated;
revoke insert, update, delete on public.audit_events from authenticated;

drop policy if exists "people create by authorized staff" on public.people;
drop policy if exists "people update by authorized staff" on public.people;
drop policy if exists "people visible to authorized staff" on public.people;
create policy "people visible to applicant or scoped reviewer"
on public.people for select to authenticated
using (
  exists (
    select 1
    from public.membership_applications a
    where a.person_id = people.id
      and (
        a.applicant_user_id = (select auth.uid())
        or exists (
          select 1 from public.user_profiles up
          where up.id = (select auth.uid())
            and (
              up.role in ('administrator','secretary','leadership')
              or (up.role='district' and up.scope_type='district' and up.scope_id=a.district)
            )
        )
      )
  )
);

drop policy if exists "applications submitted by applicant or staff" on public.membership_applications;
drop policy if exists "membership applications updated by scoped reviewers" on public.membership_applications;
drop policy if exists "applications reviewed by authorized staff" on public.membership_applications;

drop policy if exists "members created by authorized staff" on public.members;
drop policy if exists "members updated by authorized reviewers" on public.members;

comment on table public.membership_applications is
'Membership application writes are restricted to server-side SECURITY DEFINER RPCs; applicants and scoped reviewers receive RLS-filtered reads.';
comment on table public.people is
'Person writes are restricted to server-side membership RPCs; reads are limited to applicants and authorized reviewers.';
