import { createHash, createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response, RequestHandler } from 'express';
import { pool } from './db.js';

const SESSION_COOKIE = process.env.NODE_ENV === 'production' ? '__Host-plu_session' : 'plu_session';
const SESSION_DURATION = 12 * 60 * 60 * 1000;
const REMEMBERED_SESSION_DURATION = 30 * 24 * 60 * 60 * 1000;
const LOGIN_WINDOW_MINUTES = 15;
const MAX_LOGIN_ATTEMPTS = 5;

export interface AuthenticatedUser {
  id: string;
  username: string;
  email: string;
  name: string;
  role: string;
  permissions: string[];
  scopeType?: string;
  scopeId?: string;
  district?: string;
}

const hash = (value: string): string =>
  createHash('sha256').update(value, 'utf8').digest('hex');

const createCsrfToken = (sessionToken: string): string =>
  createHmac('sha256', sessionToken).update('plu-pprms-csrf-v1').digest('base64url');

const passwordKey = (password: string, salt: Buffer): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    scryptCallback(
      password,
      salt,
      64,
      { N: 32_768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, key) => {
        if (error) reject(error);
        else resolve(key);
      }
    );
  });

export const hashPassword = async (password: string): Promise<string> => {
  if (password.length < 12 || password.length > 1024) {
    throw new Error('Password must contain between 12 and 1024 characters.');
  }
  const salt = randomBytes(16);
  const derivedKey = await passwordKey(password, salt);
  return `scrypt$32768$8$1$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
};

export const verifyPassword = async (password: string, storedHash: string): Promise<boolean> => {
  const parts = storedHash.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt' || parts[1] !== '32768' || parts[2] !== '8' || parts[3] !== '1') {
    return false;
  }

  const salt = Buffer.from(parts[4], 'hex');
  const expected = Buffer.from(parts[5], 'hex');
  if (salt.length !== 16 || expected.length !== 64) return false;

  const actual = await passwordKey(password, salt);
  return timingSafeEqual(actual, expected);
};

const getCookie = (request: Request, name: string): string | undefined => {
  const cookieHeader = request.headers.cookie;
  if (!cookieHeader) return undefined;
  const cookie = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : undefined;
};

const cookieOptions = (maxAge?: number): string =>
  [
    `${SESSION_COOKIE}=`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    ...(process.env.NODE_ENV === 'production' ? ['Secure'] : []),
    ...(maxAge === undefined ? [] : [`Max-Age=${Math.floor(maxAge / 1000)}`]),
  ].join('; ');

const setSessionCookie = (response: Response, token: string, maxAge: number): void => {
  response.setHeader(
    'Set-Cookie',
    [
      `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
      'HttpOnly',
      'SameSite=Lax',
      'Path=/',
      ...(process.env.NODE_ENV === 'production' ? ['Secure'] : []),
      `Max-Age=${Math.floor(maxAge / 1000)}`,
    ].join('; ')
  );
};

const userQuery = `
  SELECT u.id, u.username, u.email, u.display_name, r.display_name AS role,
         u.scope_type, u.scope_id,
         COALESCE(array_agg(rp.permission_id) FILTER (WHERE rp.permission_id IS NOT NULL), '{}') AS permissions
  FROM users u
  JOIN roles r ON r.id = u.role_id
  LEFT JOIN role_permissions rp ON rp.role_id = r.id
`;

const loginAttemptsAllowed = async (request: Request, response: Response): Promise<boolean> => {
  const ipHash = hash(request.ip || 'unknown');
  const result = await pool.query(
    'SELECT blocked_until FROM login_rate_limits WHERE ip_hash = $1 AND blocked_until > now()',
    [ipHash]
  );
  if (result.rowCount) {
    response.status(429).json({ error: 'Too many sign-in attempts. Try again later.' });
    return false;
  }
  return true;
};

const recordFailedLogin = async (request: Request): Promise<void> => {
  const ipHash = hash(request.ip || 'unknown');
  await pool.query(
    `INSERT INTO login_rate_limits (ip_hash, attempts, window_started_at)
     VALUES ($1, 1, now())
     ON CONFLICT (ip_hash) DO UPDATE SET
       attempts = CASE
         WHEN login_rate_limits.window_started_at <= now() - ($2::int * interval '1 minute') THEN 1
         ELSE login_rate_limits.attempts + 1
       END,
       window_started_at = CASE
         WHEN login_rate_limits.window_started_at <= now() - ($2::int * interval '1 minute') THEN now()
         ELSE login_rate_limits.window_started_at
       END,
       blocked_until = CASE
         WHEN CASE
           WHEN login_rate_limits.window_started_at <= now() - ($2::int * interval '1 minute') THEN 1
           ELSE login_rate_limits.attempts + 1
         END >= $3
         THEN now() + ($2::int * interval '1 minute')
         ELSE NULL
       END`,
    [ipHash, LOGIN_WINDOW_MINUTES, MAX_LOGIN_ATTEMPTS]
  );
};

export const login = async (request: Request, response: Response): Promise<void> => {
  if (!(await loginAttemptsAllowed(request, response))) return;
  const { username, password, rememberMe } = request.body ?? {};
  if (
    typeof username !== 'string' ||
    typeof password !== 'string' ||
    username.length > 254 ||
    password.length > 1024
  ) {
    response.status(400).json({ error: 'Enter a valid username and password.' });
    return;
  }

  const result = await pool.query(
    `SELECT id, username, email, display_name, password_hash, role_id, scope_id, status
     FROM users
     WHERE lower(username) = lower($1) OR lower(email) = lower($1)
     LIMIT 1`,
    [username.trim()]
  );
  const account = result.rows[0];
  if (!account || !(await verifyPassword(password, account.password_hash)) || account.status === 'suspended') {
    await recordFailedLogin(request);
    response.status(401).json({ error: 'Invalid username or password.' });
    return;
  }

  await pool.query('DELETE FROM login_rate_limits WHERE ip_hash = $1', [hash(request.ip || 'unknown')]);
  const token = randomBytes(32).toString('base64url');
  const csrfToken = createCsrfToken(token);
  const duration = rememberMe === true ? REMEMBERED_SESSION_DURATION : SESSION_DURATION;
  const expiresAt = new Date(Date.now() + duration);

  await pool.query('DELETE FROM sessions WHERE expires_at <= now()');
  await pool.query(
    'INSERT INTO sessions (user_id, token_hash, csrf_token_hash, expires_at) VALUES ($1, $2, $3, $4)',
    [account.id, hash(token), hash(csrfToken), expiresAt]
  );

  const userResult = await pool.query(
    `${userQuery} WHERE u.id = $1 GROUP BY u.id, r.display_name`,
    [account.id]
  );
  setSessionCookie(response, token, duration);
  response.json({
    user: mapUser(userResult.rows[0]),
    csrfToken,
  });
};

const mapUser = (row: Record<string, unknown>): AuthenticatedUser => ({
  id: String(row.id),
  username: String(row.username),
  email: String(row.email),
  name: String(row.display_name),
  role: String(row.role),
  permissions: Array.isArray(row.permissions) ? row.permissions.map(String) : [],
  ...(row.scope_type ? { scopeType: String(row.scope_type) } : {}),
  ...(row.scope_id ? { scopeId: String(row.scope_id) } : {}),
  ...(row.scope_type === 'district' && row.scope_id ? { district: String(row.scope_id) } : {}),
});

export const requireSession = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) {
    response.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const result = await pool.query(
    `SELECT u.id, u.username, u.email, u.display_name, r.display_name AS role,
            u.scope_type, u.scope_id, s.id AS session_id, s.csrf_token_hash,
            COALESCE(array_agg(rp.permission_id) FILTER (WHERE rp.permission_id IS NOT NULL), '{}') AS permissions
     FROM users u
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN role_permissions rp ON rp.role_id = r.id
     JOIN sessions s ON s.user_id = u.id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND u.status = 'active'
     GROUP BY u.id, r.display_name, s.id, s.csrf_token_hash`,
    [hash(token)]
  );
  const row = result.rows[0];
  if (!row) {
    response.setHeader('Set-Cookie', cookieOptions(0));
    response.status(401).json({ error: 'Session expired. Sign in again.' });
    return;
  }

  response.locals.authenticatedUser = mapUser(row);
  response.locals.sessionId = row.session_id;
  response.locals.csrfTokenHash = row.csrf_token_hash;
  response.locals.csrfToken = createCsrfToken(token);
  next();
};

export const requirePermission = (permission: string): RequestHandler =>
  (_request, response, next) => {
    const user = response.locals.authenticatedUser as AuthenticatedUser | undefined;
    if (!user || !user.permissions.includes(permission)) {
      response.status(403).json({ error: 'You are not authorized to perform this action.' });
      return;
    }
    next();
  };

export const currentUser = async (_request: Request, response: Response): Promise<void> => {
  response.json({
    user: response.locals.authenticatedUser,
    csrfToken: response.locals.csrfToken,
  });
};

export const logout = async (request: Request, response: Response): Promise<void> => {
  const suppliedToken = request.get('x-csrf-token') || '';
  const expectedHash = String(response.locals.csrfTokenHash || '');
  const suppliedHash = hash(suppliedToken);
  if (
    suppliedToken.length < 32 ||
    expectedHash.length !== suppliedHash.length ||
    !timingSafeEqual(Buffer.from(expectedHash), Buffer.from(suppliedHash))
  ) {
    response.status(403).json({ error: 'Invalid request token.' });
    return;
  }

  await pool.query('DELETE FROM sessions WHERE id = $1', [response.locals.sessionId]);
  response.setHeader('Set-Cookie', cookieOptions(0));
  response.status(204).end();
};
