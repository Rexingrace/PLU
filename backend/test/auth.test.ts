import assert from 'node:assert/strict';
import test from 'node:test';
import { hashPassword, verifyPassword } from '../src/auth.js';

test('password hashes verify only the original password', async () => {
  const password = 'correct horse battery staple 9';
  const encoded = await hashPassword(password);

  assert.match(encoded, /^scrypt\$32768\$8\$1\$/);
  assert.equal(await verifyPassword(password, encoded), true);
  assert.equal(await verifyPassword('incorrect password', encoded), false);
});

test('password hashing rejects weak or oversized credentials', async () => {
  await assert.rejects(() => hashPassword('short'), /between 12 and 1024 characters/);
  await assert.rejects(() => hashPassword('x'.repeat(1025)), /between 12 and 1024 characters/);
});
