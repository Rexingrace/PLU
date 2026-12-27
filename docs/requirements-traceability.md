# PLU PPRMS Requirements Traceability Register

This is an implementation baseline, not a production-readiness or acceptance
claim. Status reflects the current repository and the code inspected for the
initial implementation slice. A visual or local-browser implementation is
marked **Partial** when the specification requires persistence, authorization,
or integrations that only a backend can provide.

**Status:** Implemented = the stated requirement is implemented and verified;
Partial = some UI or local behavior exists, but important required behavior is
missing; Not implemented = no adequate implementation is present.

| # | Requirement | Status | Current implementation / gap | Verification |
|---:|---|---|---|---|
| 1 | Primary development directives | Partial | Existing SPA modules are retained; backend, authoritative data, and complete workflows are absent. | `npm run lint`, `npm run build` |
| 2 | Preserve previous work | Partial | Existing views and shared contexts remain; full 55-page blueprint was not present in the repository. | Source inventory; lint/build |
| 3 | Organizational branding | Partial | Shared logo component uses the supplied crest; official authorization of external brand assets is not established. | Production build includes the image |
| 4 | Corporate colour system | Partial | Existing navy/blue/gold styling is retained; no complete token system was verified. | Visual/browser inspection required |
| 5 | Premium enterprise design | Partial | Several polished views exist; skeletons, saved filters, palette, and other listed refinements are incomplete. | No automated UI suite |
| 6 | Responsive sidebar | Partial | Sidebar and mobile navigation exist; persistence, nested groups, and full accessibility need verification. | Manual responsive testing required |
| 7 | Header | Partial | Search, connection indicator, notifications, messages, and profile controls exist; command palette and real-time connection are absent. | Manual UI testing required |
| 8 | User avatar | Partial | Navbar derives initials from the signed-in display name and supports a profile image; account source is local-only. | Manual profile update test required |
| 9 | Development accounts | Partial | Requested account pairs are enabled only in Vite development mode; they are public test credentials, not secure authentication. | Dev browser smoke test; production build credential-string scan |
| 10 | Complete role system | Partial | A subset of roles and fixed role permissions exists in the frontend. | Type-check only |
| 11 | Role-based access control | Partial | Frontend permission helpers exist; no server authorization, configurable policy store, or geographic enforcement exists. | Backend tests unavailable |
| 12 | Canonical member identity | Partial | Person IDs and merge-related fields/actions exist in local data; there is no authoritative registry or transactional merge service. | No integration tests |
| 13 | Membership registration | Partial | Registration modal and application states exist; workflow and evidence are local-only. | Manual form testing required |
| 14 | Uganda NIN handling | Partial | A 14-character alphanumeric format check exists; no encryption, restricted access, or official validation exists. | Validator unit tests not configured |
| 15 | Duplicate detection | Partial | Client-side comparisons exist; no protected identifier index or reviewer workflow coverage was verified. | No automated tests |
| 16 | Approval workflow | Partial | Status transitions exist in the frontend; authorization, transactions, and persistence are not server-enforced. | No integration tests |
| 17 | Membership approval center | Partial | Approval workspace and actions exist; no server-side reviewer assignment or self-approval enforcement exists. | Manual workflow test required |
| 18 | Credential verification engine | Partial | The external-verification action now fails closed and reports that no authorized provider is configured; it does not change member status. Format checks are not official verification. | `npm run lint`, `npm run build`; provider integration tests unavailable |
| 19 | Credential expiry monitoring | Partial | Expiry settings/UI exist; reliable scheduled alerts and policy enforcement are absent. | No scheduled-job tests |
| 20 | Uganda administrative structure | Partial | Geography data and drilldown UI exist; boundary history and configurable hierarchy persistence are absent. | No geography tests |
| 21 | Diaspora management | Partial | Diaspora-related fields/data exist; country chapter administration is not a complete workflow. | No integration tests |
| 22 | District management | Partial | District views and filters exist; server-enforced jurisdiction boundaries are absent. | No authorization tests |
| 23 | Recruitment module | Partial | Recruitment activities and strategies are stored in browser state; no server source of truth exists. | No integration tests |
| 24 | Mobilizer workspace | Partial | Mobilizer role and registration surfaces exist; scoped records and permissions are not server-enforced. | No role-specific E2E tests |
| 25 | Offline recruitment | Partial | Offline queue and manual synchronization UI exist; browser storage is not encrypted, and sync is not an idempotent API. | Manual offline test required |
| 26 | Default overview page | Partial | Dashboard is the authenticated default; event sections and their prominence require verification against the specification. | Browser inspection required |
| 27 | Executive dashboard | Partial | Dashboard metrics are derived from local application data; shared definitions and trusted source records are absent. | No metric tests |
| 28 | Dashboard charts | Partial | Charts exist; comprehensive filters, drilldown, exports, and accessible empty/loading states are not verified. | No chart tests |
| 29 | Analytics module | Partial | Dashboard and reports provide some analytics surfaces; complete category coverage is absent. | No analytics tests |
| 30 | Statistical functions | Partial | Some client-side counts and ratios exist; formulas, missing-data behavior, and documented validation are incomplete. | No calculation tests |
| 31 | Geographic drilldown | Partial | A national drilldown view and geography data exist; access-filtered individual records are not server-enforced. | No permission tests |
| 32 | Analytics integrity | Partial | Some status distinctions exist; durable snapshots and reproducible, permission-filtered exports are absent. | No integrity tests |
| 33 | Communication architecture | Partial | Central communication context separates messages and notifications in the UI; there is no common server data layer. | Type-check only |
| 34 | Notifications panel | Partial | Local notification panel, read actions, and filters exist; persistence is browser-only and navigation authorization is absent. | No integration tests |
| 35 | Full-window messages center | Partial | Messages modal exists; complete tabs, accessibility, and focus/scroll behavior need verification. | Manual accessibility test required |
| 36 | Independent unread counters | Partial | Counts derive separately from local messages and notifications; no persisted multi-user state exists. | No automated tests |
| 37 | Internal memos | Partial | A Memos tab is present in the communications UI; durable distribution, receipts, and audit are not established. | Manual workflow test required |
| 38 | Contacts | Partial | A Contacts surface exists; authorized directory visibility and server privacy controls are absent. | No authorization tests |
| 39 | Event management | Partial | Events/programmes are represented in local records and views; no server-backed lifecycle exists. | No integration tests |
| 40 | Programme management | Partial | Programme records and detail views exist; budgets, activities, and outcomes are not a complete persisted workflow. | No integration tests |
| 41 | Organizational positions | Partial | Vacancy/position data is represented; appointment history and approval workflows are incomplete. | No workflow tests |
| 42 | Role applications and approvals | Not implemented | No complete role application, recommendation, appointment, and revocation workflow was identified. | Not tested |
| 43 | Finance module | Partial | A finance view and local transaction data exist; approval workflows do not connect to a financial service. | No finance tests |
| 44 | Financial security | Not implemented | No server segregation of duties, approval limits, or immutable transaction controls exist. | Not tested |
| 45 | Document repository | Partial | Member/document UI and metadata exist; no private object store or secure download service exists. | No integration tests |
| 46 | File upload security | Not implemented | No server-side file validation, malware scanning, private storage, or signed URLs exist. | Not tested |
| 47 | Real-time events | Not implemented | No WebSocket or server event service exists; browser storage/cross-tab behavior is not a real-time backend. | Not tested |
| 48 | Real-time behavior | Not implemented | Approval-triggered updates and permission-filtered broadcasts cannot be provided without a backend. | Not tested |
| 49 | Global search | Partial | Client-side search covers some existing records; authorization-aware search and all requested entity types are absent. | Manual search test required |
| 50 | Advanced filters | Partial | Some views expose filters; saved filters and consistent filtering across modules are incomplete. | No filter tests |
| 51 | Reporting center | Partial | Reports view and export utilities exist; the full report catalog is not verified. | Manual export test required |
| 52 | Report features | Partial | CSV/PDF-style export utilities exist; XLSX, scheduling, sharing, and reproducible metadata are incomplete. | No export tests |
| 53 | Settings module | Partial | Profile, security, verification, and data settings surfaces exist; settings are largely local and not all persist. | Manual settings test required |
| 54 | Security baseline | Partial | Server-managed sessions, password hashing, CSRF protection, secure production cookies, database-backed login throttling, and backend role permissions are scaffolded; MFA, operational monitoring, backup/recovery, and business API authorization coverage remain incomplete. | API unit tests, type-check/build; database integration tests outstanding |
| 55 | Data protection | Not implemented | No lawful-basis workflow, retention service, encrypted identifier store, or controlled disclosure layer exists. | Not tested |
| 56 | Audit trails | Partial | Client-side audit records are generated; they are mutable browser data and include no verified session metadata. | No audit integration tests |
| 57 | Integrity ledger | Partial | A local ledger-like view exists; its hash implementation is not cryptographic integrity assurance. | No integrity tests |
| 58 | Database architecture | Partial | PostgreSQL migration covers identity, roles, permissions, sessions, and login throttling; business entities, migration governance, and recovery are not implemented. | Type-check/build; database integration tests outstanding |
| 59 | API architecture | Partial | Health and authentication endpoints exist; business API modules and OpenAPI documentation are not implemented. | API unit tests and type-check/build |
| 60 | Device compatibility | Partial | Responsive styling exists; supported viewport/browser matrix has not been tested. | Manual device testing required |
| 61 | Accessibility | Partial | Some semantic controls and labels exist; WCAG 2.2 AA conformance has not been audited. | No accessibility suite |
| 62 | Error prevention | Partial | Some form validation and status handling exist; complete runtime and API failure handling is not possible without service integrations. | No error-path suite |
| 63 | Error recovery | Partial | Some local retry/sync affordances exist; server/network recovery flows are incomplete. | No integration tests |
| 64 | Performance optimization | Partial | Vite production bundling succeeds; route splitting and large-bundle optimization remain. | Production build reports a >500 kB chunk warning |
| 65 | Automated tests | Partial | Password hashing unit tests were added; database, workflow, security, and E2E test suites remain absent. | `npm run test:api` |
| 66 | Role testing | Partial | Development accounts are defined for seven requested roles; independent role authorization tests are absent. | One administrator browser smoke test |
| 67 | Interface testing | Partial | Basic browser smoke testing is available; automated interaction/accessibility coverage is absent. | Manual browser smoke test |
| 68 | Micro-level interface requirements | Partial | Several details exist, but the complete 50-item checklist is not verified. | Not fully tested |
| 69 | Extensibility | Partial | Existing React modules and the new Express/PostgreSQL foundation provide extension points; business API modules and service boundaries remain outstanding. | Architecture review required |
| 70 | Implementation phases | In progress | Development-auth hardening, fail-closed external verification, and the initial PostgreSQL/server-session API foundation are implemented; production business modules remain outstanding. | `npm run test:api`, `npm run lint`, `npm run build` |
| 71 | Final acceptance criteria | Not implemented | The required backend, database, integrations, workflows, and test coverage are not present; this application is not production-ready. | Acceptance testing cannot pass |

## Initial implementation slice

- Removed automatic administrator sign-in and flexible fallback-password
  authentication.
- Added the seven requested local accounts only to development builds.
- Limited the development role-switch control to the administrator test account.
- Stores only a development username in browser storage; “remember me” selects
  local storage, otherwise the browser session store is used.
- Removed inaccurate claims of encrypted sessions and zero-trust protection.
- Production builds use the server authentication API; the application blocks
  operational use until business modules are connected.
- The member profile no longer simulates NIRA/central-ledger verification or
  activates members from local NIN format checks; the unconfigured integration
  reports that no data changed.
- Added PostgreSQL identity/session schema, password hashing, server-managed
  sessions, CSRF-protected logout, persisted login throttling, seven roles,
  permissions, health endpoints, Docker configuration, and explicit account
  provisioning. No default account is created.

## Validation performed

- `npm run lint` — passed.
- `npm run build` — passed, with existing Vite configuration and large-chunk
  warnings.
- `npm.cmd run test:api` — password hashing and password-policy tests.
- After the external-verification change, `npm.cmd run lint` and
  `npm.cmd run build` — passed; the Windows PowerShell execution policy blocks
  the `npm` PowerShell shim, so validation used `npm.cmd`.
- Browser smoke test — local development account sign-in opened the
  authenticated workspace.
- Production bundle scan — development username/password pairs and the
  development-account UI strings and sample member records were absent.

The authentication API is an initial infrastructure milestone, not a
production-ready PPRMS. Business records and workflows remain local-only in
development and are not exposed in the authenticated production shell.


---

## Authoritative blueprint reconciliation — 55-page PLU specification

The 71-item rebuild register above is retained. This appendix maps the original
55-page blueprint and the user's later explicit decisions into the release
baseline. The original blueprint is the business authority; the later
requirements refine its UI and delivery expectations.

| Blueprint area | Required capabilities | Current delivery state |
|---|---|---|
| Public website | Home, Events, News, About, public documents, Contact; public information separated from protected portal | Partial |
| Identity and accounts | Secure login/logout, recovery, MFA options, session/device controls, throttling, authentication audit | Partial |
| Canonical identity | Immutable PLU Person ID; one person across applications, assignments and membership history | Partial |
| Membership categories | General, student, diaspora, mobilizer, officer and configurable categories; distinct from residence, role and voting eligibility | Not accepted |
| Registration | Mobilizer intake; personal/contact, identity, photo, evidence, geography, category, recruiter, consent, drafts and submission | Partial |
| Identity handling | NIN format validation and keyed duplicate fingerprint; official verification remains provider-dependent | Partial |
| Duplicate resolution | Exact and possible matches; compare, confirm distinct, link, merge, retire duplicate, preserve references and audit | Partial |
| Approval | Reviewer assignment, verification, approve/reject/return, reasons, timestamps, self-approval denial and status history | Partial |
| Member profile | Basic information, membership, geography, diaspora, documents, applications, roles, recruitment and status history with field-level privacy | Not accepted |
| Uganda geography | Country, region, district, county/constituency where applicable, subcounty/division, municipality, parish/ward, village/cell; configurable changes and GIS-ready boundaries | In development |
| Diaspora geography | Continent, country, state/province, city, chapter; independent of Uganda association and residence | In development |
| Student membership | Institution, campus, faculty/programme, student status and expected completion year; voting eligibility kept separate | Not accepted |
| RBAC and scope | Role + granular permissions + geographic scope + organizational position + data sensitivity; backend enforcement | Partial |
| Dynamic workspaces | Member, mobilizer, district/local officer, secretary, finance, administrator and leadership-specific landing pages | Not accepted |
| Search and disclosure | Permission-filtered search; ordinary members see basic directory data only; restricted documents, contacts, finance and notes | Not accepted |
| Recruitment | Campaigns, strategies, activity categories, locations, recruiters, attendance, applications and confirmed outcomes kept distinct | Not accepted |
| Mobilizer offline | Secure local drafts, temporary IDs, queue, idempotent sync, duplicate recheck, conflict resolution, timestamps and device clearing | Not accepted |
| Analytics | National-to-village drilldown; diaspora and student stats; submitted/pending/approved counts; trends, conversion and processing time | Not accepted |
| Secretariat | National statistics, recruitment, coverage, vacancies, meetings, minutes, reports, documents and archive | Not accepted |
| Organization | Units, officers, members, vacancies, committees, roles, applications, appointments, tenure and history | Partial |
| Events and programmes | National/local/diaspora events, meetings, conferences, training, attendance, documents, budgets, milestones, deliverables and outcomes | Not accepted |
| Communications | Full-window Messages Center with Inbox, Sent, Memos, Contacts; reply/forward/attachments, scoped recipients, delivery/read state | Partial |
| Notifications | Independent notification center, unread counts, categories, priorities, history, mark read, permission-aware delivery | Partial |
| Finance | Accounts, budgets, dues, income, expenses, approvals, receipts, reconciliation, reporting and separation of duties | Not accepted |
| Documents | Private photo/document storage, validation, malware scanning, versioning, classification, reviewer workflow and short-lived links | Partial |
| Reporting | Membership, recruitment, district, approval, duplicate, credential, event, finance, appointment and audit reports; PDF/CSV/XLSX exports | Not accepted |
| Realtime | Permission-filtered event bus and dashboard updates; no broad personal-data broadcasts | Not accepted |
| Integrity | Append-only audit events, hash-chained statistical events, snapshots, reproducible reports and export auditing | Partial |
| Security and DLP | Least privilege, MFA, encryption, session controls, rate limits, bulk-export detection, monitoring, retention and recovery | Partial |
| Backups | Encrypted backups, point-in-time recovery, integrity checks and tested disaster recovery | Not accepted |
| AI assistance | Configurable, privacy-aware report/document/statistics assistance; no autonomous approvals, identity verification or finance posting | Not started |
| Future voting | Separate logical product and future phase; excluded from PPRMS release | Excluded |

## Latest user-approved experience requirements

- Preserve PLU's established navy, corporate blue and gold identity, with vivid
  but restrained accents, accessible contrast and polished enterprise layout.
- Follow the operating system's light/dark appearance preference automatically.
- Keep the interface intuitive and role-specific; show only tools and records
  the signed-in user is authorized to use.
- Do not show backend vendor names, database project details, service keys,
  raw technical errors, or irrelevant authentication explanations to users.
  Backend implementation remains behind the application boundary.
- The sign-in screen should be concise: no provider banners, no unnecessary
  verification-email messaging, and no internal configuration explanations.
- Preserve the complete organizational hierarchy and its prior decisions,
  including Uganda's configurable local levels and a separate diaspora tree.
- Do not use placeholder screens or pretend an unfinished workflow works.
  A module is enabled only after the actual server workflow and security tests
  are accepted.

## Additional implementation work on the current branch

- Added system-preference-driven light/dark design tokens while retaining PLU
  brand colours.
- Simplified sign-in copy and replaced raw authentication/provider errors with
  user-safe messages.
- Expanded the organizational hierarchy model for county, constituency,
  municipality, ward and the diaspora continent/country/region/city/chapter
  chain; added server trigger validation and profile scope values.
- Added hierarchy summary cards, search, parent selection and country display.
- Added disposable database tests for the expanded geographic relationships.

These changes are in development and must pass the current CI and hosted
schema-parity checks. They have not been applied to the production database.
