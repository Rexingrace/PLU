# PLU PPRMS

PLU PPRMS is an organizational management platform being built in staged,
testable releases. The current development branch adds server-backed
membership, organizational hierarchy and governance, communications,
finance, private documents, recruitment, programmes, administration and
reporting workflows.

## Architecture

- **Cloudflare Workers** serves the web application and provides the
  same-origin backend gateway at /api/supabase/*.
- **Supabase Auth** provides identity and sessions.
- **PostgreSQL** is the authoritative data store.
- **Row-level security and server-side RPCs** enforce access, approval,
  financial posting and audit rules.
- **Private Supabase Storage** is used for protected document objects.

The production browser bundle is configured to call the Cloudflare gateway;
the hosted project URL and publishable key are Worker secrets rather than
frontend build variables. The proxy uses only the publishable key, never a
service-role key. The database remains responsible for authorization.

## Current release discipline

Work is developed on feat/full-pprms-platform and reviewed through
[PR #5](https://github.com/Rexingrace/PLU/pull/5). It is not the production
release. The membership and platform migrations have not been applied to the
hosted database, and this branch has not been deployed to the production
Worker.

Operational modules remain feature-disabled until their schema, RLS,
server-side operations and end-to-end tests pass against the hosted project.
Do not enter real organizational records into preview builds or unaccepted
modules.

## Local development

**Requirements:** Node.js 22 and npm.

    npm ci
    npm run dev

Create an ignored .env.local for local Vite development with:

    VITE_SUPABASE_URL=https://<development-project-ref>.supabase.co
    VITE_SUPABASE_PUBLISHABLE_KEY=<development-publishable-key>

Never commit local environment files or privileged credentials. Production
uses the Cloudflare Worker gateway instead of these direct local settings.

## Validation

    npm run lint
    npm run test:api
    npm run test:worker
    npm run build

The PostgreSQL workflow applies the additive migrations to a disposable
PostgreSQL 16 fixture and runs synthetic workflow tests. That fixture is not a
complete hosted Supabase Auth, Storage, Vault or RLS replica; production
acceptance therefore also requires live schema/policy parity and hosted
end-to-end validation.

## Deployment

See docs/CLOUDFLARE_GATEWAY.md for required Worker secrets, build settings
and production release checks.
