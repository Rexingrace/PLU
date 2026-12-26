# Importing the reviewed PLU source batches

The original archive was inspected locally. The repository source set is split into five small archives so the original 60 MB archive is never uploaded to GitHub.

| Batch | Files | Purpose |
|---|---:|---|
| `PLU-source-00-foundation.zip` | 25 | Root manifests/configuration, README, backend, SQL, tests and requirements |
| `PLU-source-01-app-shell.zip` | 9 | React app shell, contexts, shared data and types |
| `PLU-source-02-shared-components.zip` | 12 | Shared UI, communication, layout and utilities |
| `PLU-source-03-membership.zip` | 9 | Membership, registration, approvals and verification |
| `PLU-source-04-operations.zip` | 12 | Dashboard, finance, programmes, recruitment, reporting and settings |

**Total: 67 reviewed files, approximately 1.04 MB uncompressed.**

The five batch archives intentionally exclude `node_modules/`, `dist/`, generated output, source maps, real environment files, and the unreferenced `file.jpe` screenshot. The supplied PLU logo remains included.

## Import procedure

1. On branch `Plu.re`, upload the five small batch archives to the repository root. Do not upload the original `plu(2).zip`.
2. Open **Actions → Import PLU source batches → Run workflow**.
3. The workflow validates every archive path, blocks generated/dependency and secret files, checks expected file counts, and rejects duplicate paths.
4. It extracts the batches and creates five separate logical commits on `Plu.re`.
5. The temporary batch archives are removed from the branch in the first import commit.

The workflow does not deploy the application or change Supabase. CI runs the locked npm install, type checks, backend unit tests and production build after the source commits.

If any validation fails, the workflow stops before committing source files. Review the run log rather than bypassing the checks.
