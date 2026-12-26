# PLU PPRMS — Supabase Existing-Schema Audit

**Audit date:** 2026-12-26  
**Project:** `PLU` (`nsojnxfdfaaylnvuqkbm`)  
**Database:** PostgreSQL 17, Europe West (Frankfurt)

## Safety boundary

This is a read-only inspection record. No schema, data, authentication configuration, Storage bucket, or policy was changed as part of this audit. Do not reset or recreate this database.

## Existing public tables

The project currently has 19 public base tables. RLS is enabled on all 19:

| Table | Columns |
|---|---:|
| audit_events | 10 |
| documents | 13 |
| finance_accounts | 7 |
| finance_transactions | 15 |
| internal_memos | 6 |
| meeting_records | 11 |
| members | 20 |
| membership_applications | 15 |
| memo_recipients | 3 |
| messages | 9 |
| notifications | 10 |
| org_units | 8 |
| organizational_vacancies | 11 |
| people | 16 |
| programme_events | 15 |
| recruitment_activities | 15 |
| recruitment_strategies | 11 |
| sync_receipts | 8 |
| user_profiles | 10 |

## Existing authorization patterns observed

- Policies use `private.has_role(...)`, `private.is_staff()`, and `private.can_access_record(...)` helpers.
- Member reads are scoped through `private.can_access_record(region, district, owner_user_id)`.
- Membership applications have applicant/staff visibility and staff review policies.
- Documents have owner/uploader/staff visibility, uploader insert checks, and authorized review updates.
- Finance account and transaction reads are restricted to finance/administrative roles; transaction insert/update policies include creator and approver separation checks.
- Messages are visible to sender or recipient; notifications are recipient-scoped.
- Memo visibility includes author/recipient and authorized secretariat roles.
- User profile reads are self/administrator/secretariat scoped; own profile updates constrain the row ID.

These are observed policy expressions, not proof that every business workflow is complete. Test every role and negative access case before connecting the frontend.

## Migration history observed

| Version | Name |
|---|---|
| 20261223082250 | plu_pprms_cloud_foundation |
| 20261223082346 | restrict_rls_auto_enable_function |
| 20261223082555 | restrict_profile_role_updates |
| 20261226172131 | plu_production_bootstrap_and_storage |

Keep these migrations and current records intact. New schema work must be additive, versioned, reviewed against the live schema, and tested before production application.

## Supabase advisor results

- Security advisor: no current lint findings returned.
- Performance advisor: 5 foreign keys reported without covering indexes.
- Performance advisor: 6 tables reported with multiple permissive SELECT policies. The affected tables are `meeting_records`, `org_units`, `organizational_vacancies`, `programme_events`, `recruitment_activities`, and `recruitment_strategies`.
- The advisor also listed unused indexes. Do not drop them solely on this observation; usage may be low because the workload is new or infrequent.

Remediation references:
- [Supabase database linter](https://supabase.com/docs/guides/database/database-linter?lint=0001_unindexed_foreign_keys)
- [Multiple permissive policies](https://supabase.com/docs/guides/database/database-linter?lint=0006_multiple_permissive_policies)

## Required follow-up before frontend integration

1. Export a complete schema snapshot including columns, constraints, indexes, triggers, functions, views, grants, Storage buckets and Storage policies.
2. Compare each frontend entity and field to the existing tables; document mismatches and ownership.
3. Review the `private` helper functions and role assignment source. Never authorize from user-editable metadata.
4. Verify that UPDATE policies have corresponding SELECT visibility and immutable ownership checks in `WITH CHECK`.
5. Review finance transactions for immutable posting/reversal, idempotency, approval separation, and atomic balance changes.
6. Review documents and Storage policies for private buckets, ownership, upload size/type validation, and signed access.
7. Optimize overlapping policies only after tests demonstrate identical access semantics.
8. Add missing foreign-key indexes only after checking current index definitions and workload/query plans.

No new tables or policies should be created merely because the frontend has a similarly named local type.
