# PLU PPRMS — Full Platform Completion Plan

**Target:** A secure, multi-user PLU PPRMS application reachable at the production Cloudflare URL, backed by the existing Supabase project.

**Current production app:** https://plu.pprms.workers.dev  
**Repository:** https://github.com/Rexingrace/PLU  
**Database:** Existing Supabase project, PostgreSQL 17, `eu-west-1`

This is a delivery register, not a claim that the platform is complete. Each module remains unavailable for real operational data until its server workflows, authorization, tests and deployment checks pass.

## Non-negotiable safety rules

1. Preserve the existing Supabase project, its migration history, records, Auth users, Storage buckets and policies. No reset, truncate, drop or replacement of the production database.
2. Keep production data out of CI. All automated tests use synthetic identities and disposable databases.
3. Never expose Supabase service-role/secret keys in Vite variables, browser code, GitHub commits or public Worker assets.
4. Use Supabase Auth identities and database-controlled `user_profiles` roles/scopes. Frontend permission checks are presentation only; PostgreSQL RLS and server-side procedures enforce access.
5. Every sensitive write must validate the actor, scope, state transition, input and idempotency on the server. Finance posting, membership approval, document review and role changes must be auditable.
6. Keep identity documents in private Storage. Issue short-lived signed URLs only after checking the requesting user's access.
7. Never upload demo/localStorage/IndexedDB data to production automatically. Any historical import requires a reviewed, deduplicated, dry-run import and a verified backup.
8. Do not open a module for real records until its acceptance checklist passes. Keep unfinished modules visibly disabled rather than showing fake successful operations.
9. Production migrations are additive, reviewed against the live schema, tested in an isolated Supabase environment and applied only after explicit release approval.
10. Record a rollback and recovery procedure for each release.

## Verified starting point (read-only inspection, 2026-12-27)

- Supabase project is healthy on PostgreSQL 17 in `eu-west-1`.
- The hosted database has 19 public tables; RLS is enabled on all 19.
- Existing schema already covers profiles, organizational units, membership, finance, documents, communications, events, recruitment, meetings, audit and sync receipts.
- Three Storage buckets exist and are private: `plu-member-media`, `plu-private-documents`, and `plu-profile-media`.
- No Supabase Edge Functions are currently deployed.
- Hosted migration history contains four foundation/bootstrap migrations (2026-12-23 and 2026-12-26). These baseline SQL files are not present in the repository's `supabase/migrations` folder. They must be recovered from the reviewed source/backup before establishing a complete reproducible migration chain.
- Current Auth profile table has one profile. No member or operational records were present in the inspected tables; do not treat demo fixtures as real records.
- Existing policy warnings include six tables with overlapping permissive SELECT policies and leaked-password protection disabled. These are tracked for remediation; do not alter policies without role-based regression tests.
- Existing frontend includes operational screens, but the original app audit found important flows backed by browser state and mock fixtures rather than server APIs.
- The membership work is on draft PR #4. Its isolated PostgreSQL CI test and main CI passed, but the fixture is not a full Supabase Auth/Vault/RLS replica. The membership migration has not been applied to production.

## Delivery phases

### Phase 0 — Establish a reproducible, safe foundation

- Recover the four hosted foundation migration SQL files and verify their checksums/schema against the live project.
- Create a schema snapshot covering tables, constraints, indexes, functions, triggers, views, grants, RLS policies and Storage policies.
- Pin the source branch and CI workflows; make all schema changes run against disposable PostgreSQL and a Supabase-compatible integration environment.
- Add environment validation and deployment checks for Cloudflare Worker + Supabase URL/publishable key.
- Fix the existing Auth leaked-password protection warning and review the six overlapping policy warnings after access tests exist.
- Produce a secrets inventory and rotate any credentials found in repository history or client bundles.

**Exit:** Reproducible baseline; no drift or unknown destructive changes; CI green.

### Phase 1 — Membership and identity

- Registration, duplicate checks, manual review, reviewer queue, approval/rejection, membership numbers and audit.
- HMAC fingerprint NIN with a server-held Vault secret; never persist raw NIN.
- Enforce applicant ownership and region/district/subcounty/parish scope.
- Verify applicant self-approval is impossible and repeated requests are idempotent.
- Configure Vault secret in the isolated test environment and prove key permissions/rotation procedure.

**Exit:** Supabase integration tests, UI E2E tests and negative authorization tests pass.

### Phase 2 — Organizational structure and administration

- Hierarchy: national → region → district → subcounty → parish → village/chapter (plus diaspora chapter where applicable).
- Create/edit/deactivate units, validate parent-child type relationships, prevent cycles and duplicate codes.
- Assign users and officials to units with server-enforced scopes and controlled role changes.
- Vacancy/position management, meeting records, audit history and administrator controls.
- Scope all read and write operations; no blanket access based only on being authenticated.

**Exit:** Hierarchy integrity, role provisioning, delegated admin and cross-scope denial tests pass.

### Phase 3 — Finance

- Accounts and chart of accounts, receipts, income, expenses, dues, allocations, approval queue and transaction history.
- Server-side atomic posting and reversal; no client-calculated balances.
- Separation of duties: creator cannot approve own transaction; posting requires approved state and valid account.
- Currency and amount validation (UGX default), immutable ledger entries, idempotency keys and audit.
- Reconciliation and exports with permission-scoped access.

**Exit:** Double-entry/ledger invariants (if configured), balance reconciliation, duplicate posting, reversal, concurrency and segregation-of-duty tests pass. No finance UI is enabled before this.

### Phase 4 — Verification and document management

- Private uploads with MIME, size and file signature validation.
- Document metadata, review queue, approval/rejection and renewal/expiry tracking.
- Short-lived signed URLs; no public buckets or long-lived public links.
- Member credential status and duplicate review; external verification providers only when a real contract/API credential is supplied.
- Audit every document access/review action where required.

**Exit:** Storage ownership/scope tests, upload validation, signed URL expiry, review authorization and data-retention checks pass.

### Phase 5 — Communications

- Direct messages, internal memos, scoped recipient groups, notifications, read/acknowledgement state.
- Realtime updates only after RLS is proven for sender, recipient and authorized office scopes.
- Delivery status and provider adapters (email/SMS/WhatsApp) only after credentials and consent rules are configured.
- Rate limits, abuse controls and audit of official broadcasts.

**Exit:** Cross-user/cross-scope privacy, realtime subscription, delivery retry and abuse tests pass.

### Phase 6 — Reports, exports and oversight

- Server-side reporting views/functions for membership, recruitment, geography, finance, verification and operations.
- Date filters, national and delegated scope, export permissions, reproducible report metadata.
- Use RLS-safe views (`security_invoker` where applicable) and never expose unfiltered tables through aggregate endpoints.
- Audit exports and administrative actions.

**Exit:** Report totals reconcile with source tables; unauthorized filters/exports are denied; performance tested with representative synthetic data.

### Phase 7 — Production acceptance and public access

- Full browser/mobile E2E tests for every role and module.
- Auth recovery, session revocation, MFA/strong password settings, account provisioning and lockout checks.
- RLS and Storage policy audit, Supabase security/performance/health issues reviewed.
- Backup verification and restore drill; incident/rollback procedure; monitoring and error reporting.
- Production smoke tests against the real Worker after a reviewed deployment.
- Publish operator/user guides and a module availability matrix.

**Exit:** All critical workflows and security tests pass; deployment health verified; only then enable real organizational use.

## Module release register

| Area | Current status | Release gate |
|---|---|---|
| Membership | In development on draft PR #4 | Supabase parity + E2E acceptance |
| Organization structure | Existing schema/UI; not operationally connected | Phase 2 |
| Finance | Existing schema/UI; browser/demo behavior remains | Phase 3 |
| Verification/documents | Private buckets/schema exist; workflows incomplete | Phase 4 |
| Communications | Tables/UI exist; production workflow incomplete | Phase 5 |
| Reports/administration | Existing UI; production-safe data services incomplete | Phases 2, 6 |
| Production acceptance | Not started | Phase 7 |

## Immediate next actions

1. Recover the four baseline migrations; do not guess or recreate them from table names.
2. Reconcile the membership migration and its CI fixture against the actual hosted schema and policies.
3. Establish the isolated Supabase-compatible acceptance environment without creating recurring charges unless the owner explicitly approves them.
4. Implement the organizational structure module as the first additional production-backed module.
5. Keep all other modules disabled until their own release gates pass.
