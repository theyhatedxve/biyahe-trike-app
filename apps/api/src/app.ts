import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import { ZodError } from 'zod';
import { env } from './config/env.js';
import { pool } from './db/pool.js';
import { authenticate, type ApiEnv } from './middleware/security.js';
import { auth } from './modules/auth.js';
import { users } from './modules/users.js';
import { drivers } from './modules/drivers.js';
import { admin } from './modules/admin.js';
import { fares } from './modules/fares.js';
import { landmarksRoute } from './modules/landmarks.js';
import { trips } from './modules/trips/routes.js';
import { share } from './modules/trips/share.js';

export const app = new Hono<ApiEnv>();
app.use('*', secureHeaders());
app.use(
  '*',
  cors({
    origin: env.CORS_ORIGINS.split(',').map((v) => v.trim()),
    allowHeaders: ['Authorization', 'Content-Type'],
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  }),
);
app.use('*', bodyLimit({ maxSize: 512 * 1024 }));
app.use('*', async (c, next) => {
  c.header('Cache-Control', 'no-store');
  await next();
});
app.get('/api/v1/health', async (c) => {
  try {
    await pool.query('SELECT 1');
    return c.json({ status: 'ok', database: 'connected' });
  } catch {
    return c.json({ status: 'unavailable' }, 503);
  }
});
app.route('/api/v1/auth', auth);
app.route('/api/v1/landmarks', landmarksRoute);
app.route('/api/v1/trips/share', share);
app.use('/api/v1/*', authenticate);
app.route('/api/v1/users', users);
app.route('/api/v1/drivers', drivers);
app.route('/api/v1/admin', admin);
app.route('/api/v1/fare', fares);
app.route('/api/v1/trips', trips);
app.notFound((c) => c.json({ error: 'This endpoint is not available.' }, 404));
app.onError((error, c) => {
  if (error instanceof HTTPException) return c.json({ error: error.message }, error.status);
  if (error instanceof ZodError)
    return c.json(
      {
        error: error.issues[0]?.message || 'Check your input.',
        issues: error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
      },
      400,
    );
  if (error instanceof SyntaxError) return c.json({ error: 'Send a valid JSON request.' }, 400);
  if ('code' in error && error.code === '23505')
    return c.json({ error: 'These account or vehicle details are already registered.' }, 409);
  console.error(JSON.stringify({ event: 'request_failed', name: error.name }));
  return c.json({ error: 'Something went wrong. Please try again.' }, 500);
});
