import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { loginSchema, registerSchema, refreshSchema } from '@biyahe/shared';
import { pool, transaction } from '../db/pool.js';
import {
  hashPassword,
  verifyPassword,
  encryptField,
  normalizePhone,
  phoneIndex,
  tokenHash,
} from '../lib/crypto.js';
import { issueSession } from '../lib/session.js';
import { authenticate, rateLimit, type ApiEnv } from '../middleware/security.js';

export const auth = new Hono<ApiEnv>();
auth.use('*', rateLimit('auth', 20));
auth.post('/register', async (c) => {
  const body = registerSchema.parse(await c.req.json());
  const hash = await hashPassword(body.password);
  const session = await transaction(async (client) => {
    const result = await client.query(
      `INSERT INTO users(full_name,email,phone_enc,phone_hash,password_hash,role)
      VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,
      [
        body.fullName,
        body.email,
        encryptField(normalizePhone(body.phone)),
        phoneIndex(body.phone),
        hash,
        'passenger',
      ],
    );
    return issueSession(client, result.rows[0]);
  });
  return c.json(session, 201);
});
// Equal-cost verification for missing accounts limits account enumeration through timing.
let dummyHash: Promise<string> | undefined;
auth.post('/login', async (c) => {
  const body = loginSchema.parse(await c.req.json());
  const result = await pool.query('SELECT * FROM users WHERE email=$1', [body.email]);
  const row = result.rows[0];
  dummyHash ??= hashPassword('biyahe-invalid-account-password');
  const valid = await verifyPassword(row?.password_hash ?? (await dummyHash), body.password);
  if (!valid || !row?.is_active)
    throw new HTTPException(401, { message: 'Email or password is incorrect.' });
  return c.json(await transaction((client) => issueSession(client, row)));
});
auth.post('/refresh', async (c) => {
  const body = refreshSchema.parse(await c.req.json());
  const session = await transaction(async (client) => {
    const result = await client.query(
      `SELECT r.id AS refresh_id,u.* FROM refresh_tokens r
      JOIN users u ON u.id=r.user_id WHERE r.token_hash=$1 AND r.revoked_at IS NULL
      AND r.expires_at>now() AND u.is_active=true FOR UPDATE OF r,u`,
      [tokenHash(body.refreshToken)],
    );
    if (!result.rowCount) throw new HTTPException(401, { message: 'Please sign in again.' });
    await client.query('UPDATE refresh_tokens SET revoked_at=now() WHERE id=$1', [
      result.rows[0].refresh_id,
    ]);
    return issueSession(client, result.rows[0]);
  });
  return c.json(session);
});
auth.post('/logout', authenticate, async (c) => {
  const body = refreshSchema.parse(await c.req.json());
  await pool.query(
    'UPDATE refresh_tokens SET revoked_at=now() WHERE token_hash=$1 AND user_id=$2',
    [tokenHash(body.refreshToken), c.get('user').id],
  );
  return c.json({ ok: true });
});
