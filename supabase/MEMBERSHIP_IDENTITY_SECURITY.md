# Membership identity fingerprint secret

The membership registration RPC now accepts the applicant's NIN over the authenticated Supabase HTTPS connection and computes an HMAC-SHA-256 fingerprint inside PostgreSQL. The raw NIN is not written to a PLU table. The final four characters are stored separately for masked reviewer display.

## Required one-time setup before applying the membership migrations

1. In the Supabase Dashboard, open **Vault** for the PLU project.
2. Create a secret with the exact name `plu_nin_hmac_key`.
3. Use a cryptographically random value of at least 32 bytes. Generate it on a trusted machine with `openssl rand -hex 32`.
4. Store the value only in Supabase Vault. Do not put it in Git, frontend environment variables, Cloudflare Worker variables, issue comments, or chat.
5. Confirm that the database role which owns the SECURITY DEFINER registration function can read `vault.decrypted_secrets`. The migration's function owner is the migration executor (normally postgres).

The function fails closed with a configuration error if the named secret is missing.

## Rotation warning

Do not rotate or replace this secret after membership records have been fingerprinted unless a controlled migration re-fingerprints all existing records. A different HMAC key produces different fingerprints and would defeat duplicate detection against older records. Rotation requires a planned maintenance procedure and secure handling of the existing key.

## Validation

GitHub Actions uses a disposable local PostgreSQL database and a synthetic Vault table containing a test-only key. It never connects to the live Supabase project and never uses real member data.

The local fixture is a targeted compatibility harness for the membership RPCs, not a complete reproduction of Supabase Auth, Storage, Vault permissions, every production trigger, or every production RLS policy. A passing CI run is necessary but not sufficient for production acceptance. Before release, validate the migrations and RLS behavior in a separate Supabase project or supported isolated branch and inspect the full live policy/trigger set.
