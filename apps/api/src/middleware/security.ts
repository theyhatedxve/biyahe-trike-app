import { createMiddleware } from 'hono/factory';
import { getConnInfo } from '@hono/node-server/conninfo';
import { createHash } from 'node:crypto';
import { HTTPException } from 'hono/http-exception';
import type { Role, User } from '@biyahe/shared';
import { pool, transaction } from '../db/pool.js';
import { publicUser, verifyAccess } from '../lib/session.js';
export type ApiEnv = { Variables: { user: User } };

export const authenticate = createMiddleware<ApiEnv>(async (c, next) => {
  const token = c.req.header('Authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) throw new HTTPException(401, { message: 'Please sign in to continue.' });
  let id: string | undefined;
  try {
    id = await verifyAccess(token);
  } catch {
    throw new HTTPException(401, { message: 'Your session has expired.' });
  }
  const result = await pool.query('SELECT * FROM users WHERE id=$1 AND is_active=true', [id]);
  if (!result.rowCount) throw new HTTPException(401, { message: 'Account unavailable.' });
  c.set('user', publicUser(result.rows[0]));
  await next();
});
export const allowRoles = (...roles: Role[]) =>
  createMiddleware<ApiEnv>(async (c, next) => {
    if (!roles.includes(c.get('user').role))
      throw new HTTPException(403, { message: 'This action is not available for your account.' });
    await next();
  });

// Database-backed buckets work across API replicas. The remote socket, never a client header, identifies anonymous callers.
export const rateLimit = (scope: string, maximum: number) =>
  createMiddleware<ApiEnv>(async (c, next) => {
    const address = getConnInfo(c).remote.address || 'unknown';
    const bucket = createHash('sha256').update(`${scope}:${address}`).digest('hex');
    const allowed = await transaction(async (client) => {
      await client.query("DELETE FROM rate_limits WHERE reset_at < now()-interval '1 day'");
      const result = await client.query(
        `INSERT INTO rate_limits(bucket,hits,reset_at) VALUES($1,1,now()+interval '1 minute')
      ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN rate_limits.reset_at<now() THEN 1 ELSE rate_limits.hits+1 END,
      reset_at=CASE WHEN rate_limits.reset_at<now() THEN now()+interval '1 minute' ELSE rate_limits.reset_at END
      RETURNING hits`,
        [bucket],
      );
      return result.rows[0].hits <= maximum;
    });
    if (!allowed) {
      c.header('Retry-After', '60');
      throw new HTTPException(429, { message: 'Too many attempts. Try again in a minute.' });
    }
    await next();
  });
