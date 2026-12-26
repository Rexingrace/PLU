# PLU PPRMS — incremental source upload

The source archive supplied by the project owner is split into five ordered ZIP batches for incremental upload. The batches exclude generated dependencies and build output (`node_modules/`, `dist/`, `.git/`, coverage output) and the unrelated `file.jpe` entry. The placeholder-only `.env.example` is retained; never upload a real `.env`.

Recommended order:
1. `PLU-00-foundation.zip`
2. `PLU-01-app-shell-and-context.zip`
3. `PLU-02-shared-components-and-communication.zip`
4. `PLU-03-membership-and-verification.zip`
5. `PLU-04-operations-finance-and-reporting.zip`

Extract each archive at the repository root on branch `Plu.re`, preserving its directory structure. Verify the uploaded files before proceeding to the next batch. Do not merge to `main` until build, tests, and security review pass.

The Supabase integration map is in `docs/supabase-integration-map.md`. The connected Supabase project already has a 19-table schema with RLS enabled. These repository documentation commits do not change the live database.
