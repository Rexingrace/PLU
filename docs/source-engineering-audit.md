# PLU PPRMS — Source and Engineering Audit

**Audit date:** 2026-12-26  
**Source:** supplied `plu(2).zip` archive, inspected without importing generated dependencies or build output.  
**Disposition:** source baseline; not a production-readiness certification.

## Archive inventory

- 13,696 ZIP entries; 14,649? No — the archive contains 13,696 file entries.
- 67 eligible project files after excluding `node_modules/`, `dist/`, source maps, generated caches, real environment files, and the unreferenced screenshot.
- Eligible source size: approximately 1.04 MB.
- Preserved application logo: `src/assets/plu-logo.jpg`.
- Root `file.jpe` is an unreferenced screenshot of the application UI and is excluded from source commits.
- `.env.example` is retained; real `.env*` secrets are excluded.
- Lockfiles `package-lock.json` and `bun.lock` are retained. Do not commit `node_modules/` or `dist/`.

## Actual application structure

- Frontend: React 19, TypeScript, Vite 8.
- Backend: Express 4, TypeScript, PostgreSQL driver (`pg`).
- Frontend entry and shell: `src/main.tsx`, `src/App.tsx`.
- State/auth/communications: `src/context/AppContext.tsx`, `AuthContext.tsx`, `CommunicationContext.tsx`.
- Existing views: dashboard, members, approvals, verification, finance, reports, audit ledger, programmes, recruitment, national drilldown, secretary dashboard, settings, login and public website.
- Existing shared UI: layout, search, logo, private media preview, member ID card, messaging and notification components.
- Backend files: `backend/src/auth.ts`, `db.ts`, `server.ts`, `provision-user.ts`; initial SQL in `backend/db/`; one auth test file.
- Deployment assets: Dockerfile and Compose configuration.

## Material implementation gaps observed in source documentation and code

1. The current README explicitly says production business APIs are not implemented and that production use is not yet operational.
2. Business state in the SPA is persisted to browser `localStorage`; communications also use browser storage. This is not an authoritative multi-user data store.
3. Member photos and documents use browser IndexedDB. The README explicitly says there is no authenticated upload API or server-side file storage.
4. `src/data/mockInitialData.ts` is loaded by application contexts and several views. This data must remain clearly classified as development/demo seed data and must not be treated as production records.
5. The Express/PostgreSQL backend is an authentication/session foundation, not a complete PPRMS business API.
6. The requirements traceability register marks most business workflows partial or not implemented, including server-enforced approvals, financial controls, private file storage, real-time events, data protection, and complete audit integrity.
7. No Supabase client package is declared in the supplied `package.json`; no Supabase SDK integration is evidenced by the inspected source inventory.
8. The supplied archive contains both npm and Bun lockfiles. Choose and document one canonical package manager before ongoing dependency changes; preserve the existing lockfiles until that decision is tested.

## Repository inclusion policy

Include:
- application source, actual referenced assets, package manifests and lockfiles;
- backend source, SQL migrations, tests and deployment configuration;
- requirements/architecture/security documentation;
- CI workflows and environment examples without credentials.

Exclude:
- `node_modules/`, `dist/`, source maps, temporary files and caches;
- real `.env` files, credentials, tokens, database URLs and private keys;
- unreferenced screenshots or generated artifacts unless deliberately placed in project documentation.

## Validation status

A clean dependency installation could not be completed in this execution environment. The ZIP's `node_modules` tree is not a usable install (package directories such as Vite/TypeScript are incomplete), and the network-backed `npm ci` attempt timed out. Therefore lint, unit tests and production build are **not verified in this audit**. Re-run them in GitHub Actions with a clean lockfile-based install.

## Next engineering sequence

1. Import the 68 eligible files in small logical commits, without the ZIP, dependencies, build output or unreferenced screenshot.
2. Establish a passing CI baseline (install, typecheck, API tests, production build).
3. Map the existing Supabase schema to current frontend types and API operations before any schema mutation.
4. Replace browser persistence module-by-module with authenticated Supabase services and explicit migration tooling; do not silently upload mock/demo data.
5. Implement private Storage policies, authorization tests, transaction-safe finance and approval workflows.
6. Deploy only after critical end-to-end and RLS tests pass.
