import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import { verificationSchema } from '@biyahe/shared';
import { pool, transaction } from '../db/pool.js';
import { decryptField } from '../lib/crypto.js';
import { allowRoles, type ApiEnv } from '../middleware/security.js';
import { driverView } from './drivers.js';

export const admin = new Hono<ApiEnv>();
admin.use('*', allowRoles('admin'));
admin.get('/drivers/pending', async (c) => {
  const limit = z.coerce.number().int().min(1).max(50).default(20).parse(c.req.query('limit'));
  const offset = z.coerce.number().int().min(0).max(100000).default(0).parse(c.req.query('offset'));
  const result = await pool.query(
    `SELECT d.*,u.full_name FROM driver_profiles d JOIN users u ON u.id=d.user_id
    WHERE d.verification_status='pending' ORDER BY d.created_at,d.user_id LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
  return c.json(result.rows.map(driverView));
});
admin.get('/drivers/:id', async (c) => {
  const id = z.uuid().parse(c.req.param('id'));
  return c.json(
    await transaction(async (client) => {
      const result = await client.query(
        'SELECT d.*,u.full_name FROM driver_profiles d JOIN users u ON u.id=d.user_id WHERE user_id=$1',
        [id],
      );
      if (!result.rowCount) throw new HTTPException(404, { message: 'Application not found.' });
      await client.query(
        "INSERT INTO admin_audit_logs(actor_id,subject_id,action) VALUES($1,$2,'view_credentials')",
        [c.get('user').id, id],
      );
      const row = result.rows[0];
      return {
        ...driverView(row),
        licenseNo: decryptField(row.license_no_enc),
        govId: decryptField(row.gov_id_enc),
      };
    }),
  );
});
admin.patch('/drivers/:id/verify', async (c) => {
  const id = z.uuid().parse(c.req.param('id'));
  const body = verificationSchema.parse(await c.req.json());
  return c.json(
    await transaction(async (client) => {
      const result = await client.query(
        `UPDATE driver_profiles SET verification_status=$2,rejection_reason=$3,
      verified_by=$4,verified_at=now(),updated_at=now(),is_online=false
      WHERE user_id=$1 AND verification_status='pending' RETURNING *`,
        [id, body.status, body.reason || null, c.get('user').id],
      );
      if (!result.rowCount)
        throw new HTTPException(409, {
          message: 'Another reviewer has already handled this application. Refresh the queue.',
        });
      await client.query(
        'INSERT INTO admin_audit_logs(actor_id,subject_id,action,note) VALUES($1,$2,$3,$4)',
        [c.get('user').id, id, body.status, body.reason],
      );
      return driverView(result.rows[0]);
    }),
  );
});
