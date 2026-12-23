import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import { pool } from '../../db/pool.js';
import { refreshMatching } from './matching.js';
import { rateLimit, type ApiEnv } from '../../middleware/security.js';

export const share = new Hono<ApiEnv>();
share.use('*', rateLimit('share', 60));
share.get('/:token', async (c) => {
  const token = z
    .string()
    .regex(/^[A-Za-z0-9_-]{43}$/)
    .parse(c.req.param('token'));
  const result = await pool.query(
    `SELECT t.id FROM trips t WHERE share_token=$1
    AND (COALESCE(completed_at,cancelled_at) IS NULL OR COALESCE(completed_at,cancelled_at)>now()-interval '2 hours')`,
    [token],
  );
  if (!result.rowCount)
    throw new HTTPException(404, { message: 'This trip link has expired or is unavailable.' });
  await refreshMatching(result.rows[0].id);
  const details = await pool.query(
    `SELECT t.status,t.takeoff_at,d.full_name,dp.plate_number FROM trips t
    LEFT JOIN users d ON d.id=t.driver_id LEFT JOIN driver_profiles dp ON dp.user_id=t.driver_id WHERE t.id=$1`,
    [result.rows[0].id],
  );
  const row = details.rows[0];
  return c.json({
    driverName: row.full_name?.split(' ')[0] || null,
    plateNumber: row.plate_number,
    takeoffAt: row.takeoff_at ? new Date(row.takeoff_at).toISOString() : null,
    status: row.status,
  });
});
