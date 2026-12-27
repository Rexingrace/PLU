-- Final active-session boundary for owner-scoped RLS and SECURITY DEFINER RPCs.
-- Inactive users retain only their own minimal profile row for sign-out/status UX.

drop policy if exists "membership applications visible to applicant or scoped reviewer"
on public.membership_applications;

drop policy if exists "appointments visible to member or scoped staff"
on public.organizational_appointments;
create policy "appointments visible to active member or scoped staff"
on public.organizational_appointments for select to authenticated
using (
  private.is_active_user()
  and (
    exists (
      select 1 from public.members m
      where m.id=organizational_appointments.member_id
        and m.owner_user_id=(select auth.uid())
    )
    or private.can_access_org_unit(unit_id)
  )
);

drop policy if exists "committee memberships visible within organizational scope"
on public.organizational_committee_members;
create policy "committee memberships visible to active member or scoped staff"
on public.organizational_committee_members for select to authenticated
using (
  private.is_active_user()
  and (
    exists (
      select 1 from public.organizational_committees c
      where c.id=organizational_committee_members.committee_id
        and private.can_access_org_unit(c.unit_id)
    )
    or exists (
      select 1 from public.members m
      where m.id=organizational_committee_members.member_id
        and m.owner_user_id=(select auth.uid())
    )
  )
);

drop policy if exists "members apply for scoped vacancies"
on public.organizational_role_applications;
create policy "active members apply for scoped vacancies"
on public.organizational_role_applications for insert to authenticated
with check (
  private.is_active_user()
  and applicant_user_id=(select auth.uid())
  and status in ('draft','submitted')
  and exists (
    select 1 from public.members m
    where m.id=organizational_role_applications.member_id
      and m.owner_user_id=(select auth.uid())
      and m.status='active'
  )
  and private.is_open_org_vacancy(vacancy_id,unit_id)
);

drop policy if exists "role applications visible to applicant or scoped reviewers"
on public.organizational_role_applications;
create policy "role applications visible to active applicant or scoped reviewers"
on public.organizational_role_applications for select to authenticated
using (
  private.is_active_user()
  and (
    applicant_user_id=(select auth.uid())
    or private.can_access_org_unit(unit_id)
  )
);

drop policy if exists "vacancies managed within organizational scope"
on public.organizational_vacancies;
create policy "vacancies managed within active organizational scope"
on public.organizational_vacancies for all to authenticated
using (
  private.is_active_user()
  and (
    (unit_id is not null and private.can_manage_org_unit(unit_id))
    or (
      unit_id is null
      and exists (
        select 1 from public.user_profiles p
        where p.id=(select auth.uid())
          and p.is_active is true
          and p.role in ('administrator','secretary')
      )
    )
  )
)
with check (
  private.is_active_user()
  and (
    (unit_id is not null and private.can_manage_org_unit(unit_id))
    or (
      unit_id is null
      and exists (
        select 1 from public.user_profiles p
        where p.id=(select auth.uid())
          and p.is_active is true
          and p.role in ('administrator','secretary')
      )
    )
  )
);

drop policy if exists "open vacancies visible to active members"
on public.organizational_vacancies;
create policy "open vacancies visible to active member accounts"
on public.organizational_vacancies for select to authenticated
using (
  private.is_active_user()
  and status='open'
  and exists (
    select 1 from public.members m
    where m.owner_user_id=(select auth.uid())
      and m.status='active'
  )
);

drop policy if exists "vacancies visible within organizational scope"
on public.organizational_vacancies;
create policy "vacancies visible within active organizational scope"
on public.organizational_vacancies for select to authenticated
using (
  private.is_active_user()
  and (
    (unit_id is not null and private.can_access_org_unit(unit_id))
    or (
      unit_id is null
      and exists (
        select 1 from public.user_profiles p
        where p.id=(select auth.uid())
          and p.is_active is true
          and p.role in ('administrator','secretary','leadership')
      )
    )
  )
);

drop policy if exists "event registrations visible to attendee or organizer"
on public.programme_event_registrations;
create policy "event registrations visible to active attendee or organizer"
on public.programme_event_registrations for select to authenticated
using (
  private.is_active_user()
  and (
    attendee_user_id=(select auth.uid())
    or exists (
      select 1 from public.programme_events e
      where e.id=programme_event_registrations.event_id
        and private.can_access_org_unit(e.unit_id)
    )
  )
);

drop policy if exists "activities visible within assigned scope"
on public.recruitment_activities;
create policy "activities visible within active assigned scope"
on public.recruitment_activities for select to authenticated
using (
  private.is_active_user()
  and (
    (unit_id is not null and private.can_access_org_unit(unit_id))
    or (
      unit_id is null
      and exists (
        select 1 from public.user_profiles p
        where p.id=(select auth.uid())
          and p.is_active is true
          and p.role in ('administrator','secretary','leadership')
      )
    )
  )
);

drop policy if exists "strategies visible within assigned scope"
on public.recruitment_strategies;
create policy "strategies visible within active assigned scope"
on public.recruitment_strategies for select to authenticated
using (
  private.is_active_user()
  and (
    (unit_id is not null and private.can_access_org_unit(unit_id))
    or (
      unit_id is null
      and exists (
        select 1 from public.user_profiles p
        where p.id=(select auth.uid())
          and p.is_active is true
          and p.role in ('administrator','secretary','leadership')
      )
    )
  )
);

-- Add an active-profile guard to every authenticated SECURITY DEFINER PL/pgSQL
-- entry point. This also prevents duplicate-match and recipient-list disclosure
-- before a write trigger or row policy is reached. Service-role jobs with no
-- auth.uid() continue to work.
do $active_rpc$
declare
  v_function record;
  v_definition text;
  v_updated text;
begin
  for v_function in
    select p.oid,p.proname,pg_get_function_identity_arguments(p.oid) as arguments
    from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace
    join pg_language l on l.oid=p.prolang
    where n.nspname='public'
      and l.lanname='plpgsql'
      and p.prosecdef is true
      and has_function_privilege('authenticated',p.oid,'EXECUTE')
  loop
    v_definition := pg_get_functiondef(v_function.oid);
    if position('private.is_active_user()' in v_definition)>0 then
      continue;
    end if;

    v_updated := regexp_replace(
      v_definition,
      E'(\n[[:space:]]*begin\n)',
      E'\\1  IF auth.uid() IS NOT NULL AND NOT private.is_active_user() THEN\n    RAISE EXCEPTION ''Account access is inactive'' USING ERRCODE = ''42501'';\n  END IF;\n',
      1,
      1,
      'i'
    );

    if v_updated=v_definition then
      raise exception 'Unable to add active-session guard to public.%(%)',
        v_function.proname,v_function.arguments;
    end if;

    execute v_updated;
  end loop;
end
$active_rpc$;
