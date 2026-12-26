# PLU PPRMS — Supabase integration plan

This file is an implementation map, not a claim that every workflow is already connected.

## Connected project discovered
- Supabase project: `Plu`
- Project ref: `nsojnxfdfaaylnvuqkbm`
- Region: `eu-west-1` (Frankfurt)
- PostgreSQL: 17
- Existing public tables: 19; RLS is enabled on all 19.
- Record counts and production-data presence were not part of this schema inventory. Do not seed or overwrite existing records; establish a verified backup and data inventory before migration.

## Existing data model areas
The existing schema already includes identity/profile and organization structures (`user_profiles`, `org_units`), people and membership (`people`, `membership_applications`, `members`), communications (`messages`, `internal_memos`, `memo_recipients`), documents (`documents`), finance (`finance_accounts`, `finance_transactions`), operations (`programme_events`, `organizational_vacancies`, `meeting_records`), and controls (`audit_events`, `sync_receipts`).

## Required implementation work
1. **Authentication:** consolidate sign-in/session handling on Supabase Auth. Map `auth.users.id` to `public.user_profiles.id`. Authorization must use trusted app metadata or protected database role assignments, never user-editable user metadata.
2. **Authorization:** inspect every existing RLS policy before connecting screens. Preserve RLS. Add least-privilege policies based on ownership and organizational scope; updates require both `USING` and `WITH CHECK`. Never rely on frontend role checks as a security boundary.
3. **Membership:** replace mock/local-only member creation with validated application writes to `people` and `membership_applications`; approvals must be server/database enforced and audited. Do not expose NIN plaintext. The schema's ciphertext/hash/last-four columns require a reviewed encryption and key-management design before use.
4. **Documents:** use a private Supabase Storage bucket. Store only object paths and metadata in `documents`; use short-lived signed URLs after authorization. No public bucket for identity documents.
5. **Communications:** connect messages and internal memos with recipient-scoped RLS, unread/read state, and Realtime subscriptions only after policies are tested.
6. **Finance:** use database transactions/RPC or Edge Functions for posting/approval workflows; enforce separation of duties, immutable audit history, currency/amount validation, and idempotency. Never trust client-calculated balances.
7. **Reports and audit:** query authorized server-side views/functions; avoid views that bypass RLS (use `security_invoker = true` where appropriate on PostgreSQL 15+). Keep exports permission-scoped.
8. **Operations:** connect events, vacancies, meeting records, organizational hierarchy and drill-downs to their existing tables.
9. **Offline/local data:** treat browser storage as a temporary cache only. Design an explicit, conflict-aware migration/sync path; do not silently upload mock data.
10. **Delivery:** add typed Supabase client, environment validation, tests, CI checks, deployment configuration, monitoring, backup/recovery notes, and operator documentation.

## Safety gates
- Never put a Supabase service-role/secret key in Vite/browser variables.
- Only the publishable key belongs in the browser.
- Do not reset, drop, truncate, or replace the existing project schema.
- Do not apply new SQL or change Storage policies until the current policy definitions and access model have been reviewed.
- No production-ready claim until auth, RLS, Storage, critical workflows, tests, and deployment have been verified end-to-end.

## Suggested environment variables
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- Server-only secrets belong in the hosting platform's secret manager, never `.env.example` with real values.
