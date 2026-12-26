<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/ad47250d-95a2-4bdf-91e8-ae98e2e8166d

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. On Windows, double-click [Start PLU PPRMS.bat](./Start%20PLU%20PPRMS.bat) to start the local server and open the app. Alternatively, run:
   `npm run dev`
4. Open the local URL printed by Vite (by default, `http://localhost:3000`).

Do not open `index.html` directly with the `file://` protocol. The app entry is
TypeScript/TSX and its imports must be served and transformed by Vite; changing
the script URL does not make the source files browser-runnable. Direct opening
shows a startup message instead of a blank page.

## Member images and documents

Member photographs and supporting document files are stored in this browser's
IndexedDB, with only their generated storage IDs and metadata in member records.
JPEG, PNG, and WebP images are content-checked and size-limited (5 MB for member
photos; 10 MB for documents). PDF documents remain supported. New document
uploads are marked **Pending Review** and are not considered verified.

This repository currently has no authenticated upload API or server-side file
storage. Browser storage is not encrypted and client-side permission checks are
not a security boundary. Do not use this demo to store real identity documents;
production use requires authenticated server-side authorization, validation,
encrypted private storage, and configured synchronization.

## Identity verification

No authorized external identity-verification provider is configured. The
member profile's external-verification action reports this limitation and
does not modify membership or credential status. A locally valid NIN format
is not proof of identity and must not be used by itself to activate a member.

## Backend foundation

The repository now includes a PostgreSQL-backed Express API foundation for
server-managed login sessions and role permissions. The production frontend
uses the API for authentication and deliberately stops at a readiness notice:
membership, finance, communications, document, and other business APIs are
not implemented yet. Do not deploy this milestone as an operational PPRMS.

To run the production container behind an HTTPS reverse proxy, configure
`POSTGRES_ADMIN_PASSWORD`, `APP_DB_PASSWORD`, and `APP_ORIGIN` in the
deployment environment, then run `docker compose up --build`. The API refuses
to start without database configuration and an HTTPS `APP_ORIGIN` in
production. PostgreSQL is not published to the host, and the API connects
using a non-superuser database account.

For local API authentication, configure PostgreSQL and `DATABASE_URL` (or
`PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, and `PGPASSWORD`), then start the
API with `npm.cmd run dev:api` and Vite with these PowerShell commands in a
second terminal: `$env:VITE_AUTH_MODE='api'; npm.cmd run dev`. Vite proxies
`/api` requests to port 3001. Create an initial account only
through the explicit provisioning command, using protected environment
variables `PROVISION_USERNAME`, `PROVISION_EMAIL`, `PROVISION_NAME`,
`PROVISION_ROLE`, and `PROVISION_PASSWORD`; optional `PROVISION_SCOPE_ID`
must be supplied with `PROVISION_SCOPE_TYPE` (`national`, `region`,
`district`, `subcounty`, `parish`, `diaspora_chapter`, or `member`) to assign
an initial geographic scope. Supported role keys are
`administrator`, `secretary`, `mobilizer`, `district`, `finance`, `member`,
and `leadership`. No default user or password is seeded.
When using a reverse proxy locally or in deployment, configure
`TRUST_PROXY_HOPS` to the exact number of trusted proxy hops; the Compose
default assumes one trusted HTTPS proxy and binds the API port to localhost.

The initial API migration currently covers users, seven role records,
permissions, sessions, and login throttling only. PostgreSQL-backed business
entities, integration tests against a running database, backup/recovery, and
production operations remain outstanding.
