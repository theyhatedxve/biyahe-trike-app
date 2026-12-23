import { Hono } from 'hono';
import { profileSchema } from '@biyahe/shared';
import { pool } from '../db/pool.js';
import { publicUser } from '../lib/session.js';
import { decryptField } from '../lib/crypto.js';
import type { ApiEnv } from '../middleware/security.js';

export const users = new Hono<ApiEnv>();
users.get('/me', async (c) => {
  const result = await pool.query('SELECT * FROM users WHERE id=$1', [c.get('user').id]);
  const row = result.rows[0];
  const phone = decryptField(row.phone_enc);
  return c.json({ ...publicUser(row), phone: `+63 ••• ••• ${phone.slice(-4)}` });
});
users.patch('/me', async (c) => {
  const body = profileSchema.parse(await c.req.json());
  const hasAvatar = body.avatarUrl !== undefined;
  const result = hasAvatar
    ? await pool.query(
        'UPDATE users SET full_name=$2,discount_type=$3,avatar_url=$4,updated_at=now() WHERE id=$1 RETURNING *',
        [c.get('user').id, body.fullName, body.discountType, body.avatarUrl],
      )
    : await pool.query(
        'UPDATE users SET full_name=$2,discount_type=$3,updated_at=now() WHERE id=$1 RETURNING *',
        [c.get('user').id, body.fullName, body.discountType],
      );
  return c.json(publicUser(result.rows[0]));
});
