# Cloudflare gateway deployment

PLU's production browser bundle talks to the same-origin /api/supabase/* route.
The Cloudflare Worker forwards those requests to the configured database/auth
origin. The browser bundle does not contain the hosted project URL or its
publishable API key. Database authorization remains enforced by PostgreSQL
row-level security and narrowly scoped RPC functions.

## Required Worker secrets

Set these in the production environment of the plu Worker:

- SUPABASE_URL: the HTTPS project API origin, for example
  https://<project-ref>.supabase.co.
- SUPABASE_PUBLISHABLE_KEY: the project's publishable key.

Use Wrangler from a trusted machine connected to the correct Cloudflare account:

    npx wrangler@4.177.0 secret put SUPABASE_URL
    npx wrangler@4.177.0 secret put SUPABASE_PUBLISHABLE_KEY

Wrangler prompts for each value. Do not put either value in Git, a frontend
VITE_* variable, a Worker plain-text variable, or a public build artifact.
Do not use a Supabase service_role or secret key for this proxy. The Worker
uses only the publishable key; RLS and server-side authorization remain the
security boundary.

## Build and deploy

    npm ci
    npm run lint
    npm run test:api
    npm run test:worker
    npm run build
    npx wrangler@4.177.0 deploy

The Wrangler configuration declares the static asset binding and routes
/api/supabase/* through the Worker before serving static assets. The Worker
streams upstream request and response bodies, disables API caching,
does not log request bodies or credentials, and returns generic failures.

For a Git-based Cloudflare deployment, set the build command to
npm ci && npm run build and the deploy command to
npx wrangler@4.177.0 deploy. Configure both secrets in the Worker
environment before routing production traffic to this version.

## Local development

Vite development uses a private, ignored .env.local file with direct
Supabase development credentials. Never commit it. The Worker proxy can be
tested independently with npm run test:worker; for a local Wrangler
runtime, use an ignored .dev.vars file containing the same two values.
Do not use production credentials in local development.

## Release checks

- Confirm the production Worker has both secrets configured.
- Verify the Auth health endpoint through the Worker before enabling the full application.
- Test sign-in, refresh, password recovery, RLS-filtered reads, storage
  upload/download, and realtime WebSocket upgrades from the production origin.
- Confirm no frontend bundle or browser-visible configuration contains the
  project host or a service-role/secret key.
- Keep all unaccepted operational modules feature-disabled until the hosted
  database schema and end-to-end authorization checks pass.
