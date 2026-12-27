# PLU location-sharing controls

## Member control

Location sharing is voluntary. The browser requests geolocation only after the member presses **Share my location** and accepts the browser permission prompt. There is no background polling or silent location collection.

Members choose:
- **Approximate**: coordinates are rounded to two decimal places before storage.
- **Precise**: device coordinates are stored as supplied by the browser.

Each sharing period expires within 24 hours. Members can revoke sharing immediately from the Location workspace. Expired or revoked records are never returned by the administrative location RPC.

## Administrative scope

- District officers can view only active shares belonging to people in their assigned district subtree.
- Administrator, secretary and national leadership roles can oversee the broader organization.
- Every returned location is recorded in `audit_events` as `location.member_location_viewed`.
- Direct authenticated table reads are revoked; the audited RPC is the only administrative read path.
- Super-administrator profiles are automatically excluded as location subjects.

## Owner and creator protection

The database keeps the platform owner and creator in `private.platform_privileged_principals`. The table is inaccessible to normal authenticated users and is writable only by `service_role`.

The location oversight RPC fails closed until exactly one owner and one creator have been registered. A trusted platform operator must verify the two account UUIDs from the Auth user directory and then register them through a privileged server-side operation:

```sql
insert into private.platform_privileged_principals(user_id, principal_type)
values
  ('<verified-owner-auth-user-uuid>', 'owner'),
  ('<verified-creator-auth-user-uuid>', 'creator');
```

Do not substitute email addresses or guessed UUIDs. The unique constraint permits only one protected owner and one protected creator.

## Release gate

Keep `VITE_ENABLE_LOCATION_SHARING` disabled until:
1. The location migration has been applied to the intended database.
2. The owner and creator accounts have been verified and registered.
3. The owner/creator exclusion and district-scope tests pass.
4. The application build and access review pass.

The consent-based location migration has been applied to the hosted database. The creator account has been verified and registered. The owner account is still pending identification, so the administrative location RPC remains deliberately locked and the UI feature flag must remain disabled.
