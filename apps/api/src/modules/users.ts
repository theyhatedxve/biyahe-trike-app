import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { profileSchema } from '@biyahe/shared';
import { pool, transaction } from '../db/pool.js';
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
users.delete('/me', async (c) => {
  const userId = c.get('user').id;
  await transaction(async (client) => {
    const active = await client.query(
      `SELECT 1 FROM trips
      WHERE (passenger_id=$1 OR driver_id=$1) AND status IN ('requested','matched','in_progress')`,
      [userId],
    );
    if (active.rowCount) {
      throw new HTTPException(409, {
        message: 'Finish or cancel your active trip before deleting your account.',
      });
    }
    await client.query('DELETE FROM refresh_tokens WHERE user_id=$1', [userId]);
    await client.query('DELETE FROM fare_quotes WHERE user_id=$1', [userId]);
    await client.query('DELETE FROM trip_offers WHERE driver_id=$1', [userId]);
    await client.query('DELETE FROM driver_profiles WHERE user_id=$1', [userId]);

    const referenced = await client.query(
      `SELECT 1 FROM trips WHERE passenger_id=$1 OR driver_id=$1
      UNION ALL SELECT 1 FROM trip_status_logs WHERE actor_id=$1
      UNION ALL SELECT 1 FROM admin_audit_logs WHERE actor_id=$1 OR subject_id=$1
      LIMIT 1`,
      [userId],
    );
    if (referenced.rowCount) {
      await client.query(
        `UPDATE users SET full_name='Deleted User', email=$2, phone_enc='\\x'::bytea,
        phone_hash=$3, password_hash='', avatar_url=NULL, is_active=false, updated_at=now()
        WHERE id=$1`,
        [userId, `deleted-${userId}@deleted.local`, `deleted-${userId}`],
      );
    } else {
      await client.query('DELETE FROM users WHERE id=$1', [userId]);
    }
  });
  return c.json({ ok: true });
});
