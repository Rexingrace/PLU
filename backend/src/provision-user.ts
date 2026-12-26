import 'dotenv/config';
import { hashPassword } from './auth.js';
import { pool, runMigrations } from './db.js';

const required = ['PROVISION_USERNAME', 'PROVISION_EMAIL', 'PROVISION_NAME', 'PROVISION_ROLE', 'PROVISION_PASSWORD'] as const;
const missing = required.filter((key) => !process.env[key]);

if (missing.length) {
  throw new Error(`Missing one-time provisioning environment variables: ${missing.join(', ')}`);
}

const username = process.env.PROVISION_USERNAME!.trim();
const email = process.env.PROVISION_EMAIL!.trim().toLowerCase();
const name = process.env.PROVISION_NAME!.trim();
const role = process.env.PROVISION_ROLE!;
const password = process.env.PROVISION_PASSWORD!;
const scopeId = process.env.PROVISION_SCOPE_ID?.trim() || null;
const scopeType = process.env.PROVISION_SCOPE_TYPE?.trim() || null;

const validScopeTypes = new Set([
  'national',
  'region',
  'district',
  'subcounty',
  'parish',
  'diaspora_chapter',
  'member',
]);
if ((scopeId && !scopeType) || (!scopeId && scopeType) || (scopeType && !validScopeTypes.has(scopeType))) {
  throw new Error('Provide both PROVISION_SCOPE_ID and a valid PROVISION_SCOPE_TYPE, or neither.');
}

if (!/^[a-zA-Z0-9._-]{3,64}$/.test(username)) {
  throw new Error('Username must be 3-64 characters and contain only letters, numbers, dot, underscore, or hyphen.');
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
  throw new Error('A valid email address is required.');
}
if (name.length < 2 || name.length > 160) {
  throw new Error('Display name must contain 2-160 characters.');
}

const start = async (): Promise<void> => {
  await runMigrations();
  const passwordHash = await hashPassword(password);
  const result = await pool.query(
    `INSERT INTO users (username, email, display_name, password_hash, role_id, scope_type, scope_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, username, email, role_id`,
    [username, email, name, passwordHash, role, scopeType, scopeId]
  );
  console.log(`Provisioned account ${result.rows[0].username} (${result.rows[0].id}) with role ${result.rows[0].role_id}.`);
};

void start().catch((error: unknown) => {
  console.error('Unable to provision account.', error);
  process.exitCode = 1;
}).finally(() => pool.end());
