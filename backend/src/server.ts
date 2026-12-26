import 'dotenv/config';
import express, { type RequestHandler } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { currentUser, login, logout, requireSession } from './auth.js';
import { pool, runMigrations } from './db.js';

const hasDatabaseConfiguration = Boolean(
  process.env.DATABASE_URL ||
    (process.env.PGHOST && process.env.PGDATABASE && process.env.PGUSER && process.env.PGPASSWORD)
);
if (!hasDatabaseConfiguration) {
  throw new Error('Configure DATABASE_URL or PGHOST/PGDATABASE/PGUSER/PGPASSWORD; the API requires its central database.');
}

const app = express();
const port = Number.parseInt(process.env.PORT || '3001', 10);
const expectedOrigin = process.env.APP_ORIGIN;
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const trustProxyHops = Number.parseInt(process.env.TRUST_PROXY_HOPS || '0', 10);
if (!Number.isSafeInteger(trustProxyHops) || trustProxyHops < 0) {
  throw new Error('TRUST_PROXY_HOPS must be a non-negative integer.');
}

if (process.env.NODE_ENV === 'production') {
  if (!expectedOrigin) {
    throw new Error('APP_ORIGIN must be configured for production.');
  }
  const applicationUrl = new URL(expectedOrigin);
  if (applicationUrl.protocol !== 'https:') {
    throw new Error('APP_ORIGIN must use HTTPS in production.');
  }
}

app.disable('x-powered-by');
app.set('trust proxy', trustProxyHops);
app.use((request, response, next) => {
  if (
    process.env.NODE_ENV === 'production' &&
    !request.secure &&
    !request.path.startsWith('/api/health/')
  ) {
    response.status(400).json({ error: 'HTTPS is required.' });
    return;
  }
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.setHeader('X-Frame-Options', 'DENY');

  const origin = request.get('origin');
  if (
    expectedOrigin &&
    origin &&
    origin !== expectedOrigin &&
    request.method !== 'GET' &&
    request.method !== 'HEAD'
  ) {
    response.status(403).json({ error: 'Request origin is not allowed.' });
    return;
  }
  next();
});
app.use(express.json({ limit: '16kb', strict: true }));

const asyncHandler = (
  handler: (
    request: express.Request,
    response: express.Response,
    next: express.NextFunction
  ) => Promise<void>
): RequestHandler => (request, response, next) => {
  void handler(request, response, next).catch(next);
};

app.get('/api/health/live', (_request, response) => {
  response.json({ status: 'ok' });
});

app.get('/api/health/ready', asyncHandler(async (_request, response) => {
  await pool.query('SELECT 1');
  response.json({ status: 'ready' });
}));

app.post('/api/auth/login', asyncHandler(login));
app.get('/api/auth/me', asyncHandler(requireSession), asyncHandler(currentUser));
app.post('/api/auth/logout', asyncHandler(requireSession), asyncHandler(logout));

if (process.env.NODE_ENV === 'production') {
  const staticRoot = path.resolve(currentDirectory, '../../dist');
  app.use(express.static(staticRoot, { index: false, maxAge: '1h' }));
  app.get(/^(?!\/api\/).*/, (_request, response) => {
    response.sendFile(path.join(staticRoot, 'index.html'));
  });
}

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled API request error.', error);
  if (response.headersSent) return;
  response.status(500).json({ error: 'The request could not be completed.' });
});

const start = async (): Promise<void> => {
  await runMigrations();
  const server = app.listen(port, () => {
    console.log(`PLU PPRMS API listening on port ${port}.`);
  });
  const cleanupTimer = setInterval(() => {
    void Promise.all([
      pool.query('DELETE FROM sessions WHERE expires_at <= now()'),
      pool.query("DELETE FROM login_rate_limits WHERE window_started_at < now() - interval '1 day'"),
    ]).catch((error: unknown) => {
      console.error('Unable to remove expired sessions and login rate limits.', error);
    });
  }, 60 * 60 * 1000);
  cleanupTimer.unref();

  const shutdown = (signal: string): void => {
    console.log(`Received ${signal}; shutting down API.`);
    clearInterval(cleanupTimer);
    server.close((error) => {
      if (error) {
        console.error('Unable to close the API server cleanly.', error);
        process.exitCode = 1;
      }
      void pool.end();
    });
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
};

void start().catch(async (error: unknown) => {
  console.error('Unable to start PLU PPRMS API.', error);
  await pool.end();
  process.exitCode = 1;
});
