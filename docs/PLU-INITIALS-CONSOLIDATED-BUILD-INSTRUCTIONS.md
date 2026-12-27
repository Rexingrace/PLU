# PLU PPRMS — consolidated build instructions from “PLU initials”

**Authority:** This document consolidates the user's December 26–27, 2026 instructions and the recovered 55-page PPRMS blueprint. It is an implementation contract and acceptance register, not a claim that every item is already operational.

## Product objective

Deliver the complete Party Recruitment & Performance Management System (PLU PPRMS) as one coherent, always-accessible HTTPS platform at `https://plu.pprms.workers.dev`, using the existing `Rexingrace/PLU` repository and existing Supabase project. Preserve prior work, data, identity records, migration history, storage and public-facing branding. The system must be genuinely multi-user and server-backed; do not represent local mock data or a visual-only screen as an operational feature.

## User-facing experience and presentation

1. Make the interface intuitive, consistent, responsive and suitable for ordinary members, mobilizers, local officers, secretariat, finance officers and national leadership.
2. Use vivid but restrained corporate colours with clear contrast, meaningful status colours, readable typography, consistent spacing, polished empty/loading/error/success states and clear primary actions.
3. Support **System**, **Light** and **Dark** appearance. System mode must track the operating-system preference live; explicit Light/Dark choices must persist per user/device and override the system setting. All login, public, portal, modal, table, chart, form and error surfaces must use the same theme tokens.
4. Keep the login screen focused: account identifier, password, sign-in, password visibility, recovery and theme choice. Do not tell users to verify an email, do not instruct them to “login with email”, and do not disclose provider names, backend vendors, project IDs, API routes, database details, or infrastructure diagnostics. Use neutral account-language and generic failure messages. Never leak whether an account exists.
5. Do not show Supabase branding, Supabase-specific warnings, raw database errors, stack traces, SQL details, internal service names or “insecure by Supabase” messaging in the user interface. Infrastructure must remain behind the PLU-owned Cloudflare same-origin gateway. This is a presentation/privacy requirement, not permission to conceal genuine security failures from maintainers or security logs.
6. Public website content and protected portal content must remain separate. A signed-out visitor sees only public information; authenticated users see only the functions their permissions allow.
7. Navigation must be role-aware, permission-aware and scope-aware. Hide unavailable actions, explain unavailable modules briefly without technical internals, and never simulate a successful save.
8. Provide accessible keyboard operation, visible focus, semantic labels, sufficient contrast, responsive mobile layouts, clear confirmation for destructive/irreversible actions and unsaved-change warnings.

## Organizational hierarchy — preserve the previously planned structure

Implement a real, editable, auditable organizational tree. Do not flatten units into free-text district fields or hard-code a single hierarchy.

### Uganda administrative/party structure

- National organisation
- Region
- District
- County / constituency (where applicable)
- Subcounty / town council / division
- Municipality (where applicable)
- Parish / ward
- Village / cell

The schema must support applicable parent-child variations without allowing invalid parent types. Geography and party/organisational units must be distinguishable where their legal boundaries differ. Preserve historical unit names, codes, boundary changes and transfers; do not rewrite historical memberships or transactions when boundaries change.

### Diaspora structure

- Continent
- Country
- State / province (where applicable)
- City
- PLU diaspora chapter

Diaspora units must coexist with Uganda units without forcing diaspora members into Uganda-only administrative levels.

### Hierarchy tools and controls

- Create, view, edit, archive/deactivate and transfer organisational units with unique codes and validated parent relationships.
- Tree view, expandable drill-down, breadcrumbs, map-ready geography, list/table view, filters, search, counts and export.
- Prevent cycles, duplicate codes, invalid parent-child combinations, deletion of units with active children or records, and out-of-scope edits.
- Support acting officials, office/position holders, committee membership, vacancies, applications, recommendations, appointments, tenure, suspension, resignation, removal and historical office-holder records.
- Support delegated administration by scope. National administrators can manage national scope; regional/district/local officers cannot cross their assigned boundaries.
- Assign user accounts, members, cadres, officers and committees to the correct unit/position. Maintain effective dates and history.
- Provide hierarchy dashboards and national-to-village drill-down, including diaspora chapter drill-down.
- Any hierarchy change affecting authority, membership assignment, reporting or finance must create an audit event and preserve historical references.

## Identity, membership and cadre management

- Canonical, immutable PLU Person ID; one identity across membership, applications, recruitment, appointments, committees, documents and history.
- Membership categories: general, student, diaspora, mobilizer, officer and configurable categories. Category, residence, organisational role, cadre/office and voting eligibility are distinct concepts.
- Student records include institution, campus, faculty/programme, student status and expected completion year. Voting eligibility must not be inferred from student status or membership category.
- Registration intake with names, contact details, date of birth, gender where required, location, category, recruiter, consent, profile photo and supporting documents; save drafts and submit.
- Uganda NIN format validation; keyed HMAC duplicate fingerprint held server-side. Raw NIN must not be stored in general member tables or logs.
- Exact duplicate prevention and possible-match queue; authorized reviewers can compare, confirm distinct, link/merge/retire duplicate identities with preserved references and audit history.
- Phone collisions route to manual review; never silently merge people based on phone number.
- Reviewer assignment, approval, rejection, return for correction, reasons, timestamps, status history, membership number issuance and notification.
- Prevent self-approval, out-of-scope reviews and duplicate approval. Make operations transactional and idempotent.
- Profile views show only permitted fields; sensitive identity data and documents are restricted by role and purpose.

## Recruitment and field operations

- Campaigns, strategies, activities, categories, target areas, recruiters/mobilizers, consent, leads, attendance, applications and confirmed membership outcomes.
- Lead duplicate detection and resolution; keep lead, application and approved member as distinct states/entities.
- Mobilizer workspace with assigned geographic scope, targets, progress, assigned leads, follow-ups, attendance and performance metrics.
- Offline field mode only where encrypted local drafts, temporary IDs, idempotent synchronization, duplicate rechecks, conflict resolution, timestamps and secure device clearing are implemented. Do not sync browser demo records automatically.
- Campaign and mobilizer analytics must distinguish leads, contacted, applications started, submitted, approved, rejected and converted.

## Governance, positions and committees

- Organisational positions/vacancies, eligibility, applications, nominations/recommendations, review, appointment, tenure, renewal and end-of-service.
- Committees and working groups with membership, chair/secretary roles, terms of reference, meetings, decisions, minutes, attendance and action items.
- Meeting scheduling, agenda, minutes, attendance, resolutions, assigned actions and follow-up status.
- Every appointment, role change and committee change is permission-checked, effective-dated and audited.

## Finance

- Chart of accounts, funds, income, expenses, dues, allocations, budgets, payment records, receipts, approval queue, transaction history and scoped reconciliation.
- UGX as default currency, with explicit currency code for other currencies; validate amounts and prevent client-calculated balances.
- Server-side atomic double-entry ledger posting, immutable posted entries, reversal transactions (never destructive edits), unique receipt/transaction numbers and idempotency.
- Separation of duties: creator cannot approve own transaction; independent approval required before posting; role/scope and approval limits enforced server-side.
- Reconcile account balances and reports to ledger entries. Audit submission, approval, posting, reversal, export and administrative changes.
- Payment-provider integrations only when the provider contract, credentials, webhook verification and reconciliation behavior are configured and tested. Never claim a payment succeeded from a client callback alone.

## Verification and document management

- Private storage only; upload ownership, MIME allowlist, size limit, file-signature validation, safe filename handling and malware scanning/quarantine where available.
- Document types, metadata, member/unit linkage, reviewer queue, approval/rejection, expiry/renewal and supersession history.
- Short-lived signed download links only after server-side authorization. Never expose public buckets or permanent public URLs for identity documents.
- External identity verification must remain explicitly “not connected” until a real authorized provider contract and credentials exist. Format checks are not official verification.
- Audit document submissions, reviews, downloads where required, changes and access denials.

## Communications and notifications

- Full-window Messages Center with Inbox, Sent, Memos and Contacts; compose, reply, forward, attachments, recipient search and scoped distribution.
- Official memos with priority, recipient groups, delivery/read/acknowledgement status and audit history.
- Notifications are separate from direct messages and memos, with independent unread counts, categories, priority, filters, history and deep links.
- Realtime subscriptions must respect row-level permissions for sender, recipient and organizational scope.
- Email/SMS/WhatsApp delivery requires configured provider credentials, consent, rate limits, retry policy, delivery status and abuse controls. Do not claim external delivery without provider confirmation.

## Programmes, events and meetings

- Programmes, objectives, milestones, activities, budgets, deliverables, KPIs, outcomes and evidence.
- National, local and diaspora events; publication lifecycle, registration, capacity, attendance/check-in, documents, reports and cancellation.
- Meetings, agenda, minutes, attendance, decisions and action tracking.
- Registration and attendance must be idempotent, scoped and audited.

## Reports, analytics and administration

- Role/scope-filtered dashboards for national leadership, secretariat, regional/district/local officers, mobilizers, finance and members.
- National-to-village geographic drill-down; diaspora and student statistics; membership submitted/pending/approved; recruitment conversion; processing time; vacancies; programme outcomes; finance and verification.
- Document metric definitions, date windows and data freshness. Reports must reconcile with source records and not reveal unauthorized identities or sensitive fields.
- CSV/PDF exports and XLSX where implemented; audit exports and enforce permission/scope filters server-side.
- Administration: account provisioning, role and granular permission assignment, geographic scope, activation/suspension/reactivation, session revocation, audit history, system configuration and operator diagnostics.
- Never allow a user to grant themselves privileges or change their own protected role.

## Technical architecture and privacy

- Supabase Auth is the identity provider; PostgreSQL is the authoritative business database; RLS is the data boundary; privileged operations use carefully reviewed server-side functions/Edge Functions.
- Cloudflare Worker is the public application and same-origin API gateway at `/api/supabase/*). Browser assets must not expose service-role keys, secret keys, database credentials, NIN HMAC secrets, provider tokens or internal infrastructure endpoints.
- Only publishable/anonymous client configuration may be used where needed; privileged credentials stay in server-side secrets. Never use a service-role key in browser code.
- Use explicit allowlists for proxied routes/methods, preserve Auth headers/cookies and refresh flows, support Storage signed uploads/downloads, and test Realtime WebSocket behavior through the gateway before claiming it works.
- All sensitive writes validate actor, active account, role, scope, data state, input, idempotency and audit requirements on the server.
- Apply least privilege, pinned SECURITY DEFINER search paths, explicit execute grants, secure CORS, rate limits, CSRF/session protections as applicable, content security policy, security headers and secret rotation.
- Preserve existing hosted Supabase project, migration history, tables, policies, users, Storage buckets and records. No reset, truncate, destructive replacement or automatic localStorage/IndexedDB import.
- Recover and verify the four foundation migrations missing from repository history before claiming reproducible database deployment. Reconcile all changes against actual hosted PostgreSQL 17 schema and policies.
- Do not expose raw database/provider details in user-facing screens; do retain full secure diagnostics for authorized maintainers.

## Validation and release gates

For each module, require:
1. Unit and integration tests using synthetic records.
2. Database migration tests against disposable PostgreSQL and hosted-Supabase-compatible environment.
3. Positive and negative RLS/role/scope tests, including cross-unit denial.
4. UI end-to-end tests for each applicable role and mobile/desktop viewport.
5. Error, retry, idempotency, concurrency and recovery tests.
6. Audit-event verification and report reconciliation.
7. Security review of grants, RLS policies, SECURITY DEFINER functions, Storage policies, secrets and logs.
8. Backup/restore and rollback procedure before production changes.

Production release must preserve data, use reviewed additive migrations, have a verified rollback path, and pass real Worker-to-hosted-service smoke tests. Keep a module disabled until its gate passes. Do not describe a module as complete because a migration or screen exists. Do not merge, apply production migrations, enable real workflows or switch production traffic merely because CI passes; require the explicit release approval already established in the project plan.

## Immediate implementation priority

1. Reconcile this contract with the current branch and the original 55-page blueprint.
2. Finish Phase 0: recover foundation migrations and produce a live schema/policy/grant/function/trigger/storage snapshot.
3. Complete hierarchy + delegated administration with role/scope E2E tests.
4. Complete membership and identity end-to-end.
5. Validate Cloudflare gateway for sign-in, refresh, recovery, RLS, Storage and Realtime.
6. Finish finance, documents, communications, recruitment, programmes, reports and administration one release gate at a time.
7. Complete full production acceptance, then request release approval.
