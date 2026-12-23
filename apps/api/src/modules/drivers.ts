import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { applicationSchema, availabilitySchema, locationSchema } from '@biyahe/shared';
import { pool } from '../db/pool.js';
import { encryptField } from '../lib/crypto.js';
import { allowRoles, type ApiEnv } from '../middleware/security.js';

export function driverView(row: Record<string, any>) {
  return {
    userId: row.user_id,
    fullName: row.full_name,
    plateNumber: row.plate_number,
    todaZone: row.toda_zone,
    verificationStatus: row.verification_status,
    isOnline: row.is_online,
    rejectionReason: row.rejection_reason,
  };
}
export const drivers = new Hono<ApiEnv>();
drivers.use('*', allowRoles('driver'));
drivers.get('/me', async (c) => {
  const result = await pool.query('SELECT * FROM driver_profiles WHERE user_id=$1', [
    c.get('user').id,
  ]);
  return c.json(result.rowCount ? driverView(result.rows[0]) : null);
});
drivers.post('/apply', async (c) => {
  const body = applicationSchema.parse(await c.req.json());
  const result = await pool.query(
    `INSERT INTO driver_profiles(user_id,plate_number,toda_zone,license_no_enc,gov_id_enc)
    VALUES($1,$2,$3,$4,$5) ON CONFLICT(user_id) DO UPDATE SET plate_number=EXCLUDED.plate_number,
    toda_zone=EXCLUDED.toda_zone,license_no_enc=EXCLUDED.license_no_enc,gov_id_enc=EXCLUDED.gov_id_enc,
    verification_status='pending',rejection_reason=NULL,verified_by=NULL,verified_at=NULL,is_online=false,updated_at=now()
    WHERE driver_profiles.verification_status='rejected' RETURNING *`,
    [
      c.get('user').id,
      body.plateNumber,
      body.todaZone,
      encryptField(body.licenseNo),
      encryptField(body.govId),
    ],
  );
  if (!result.rowCount)
    throw new HTTPException(409, { message: 'Your application is already submitted.' });
  return c.json(driverView(result.rows[0]), 201);
});
drivers.patch('/availability', async (c) => {
  const body = availabilitySchema.parse(await c.req.json());
  const result = await pool.query(
    `UPDATE driver_profiles SET is_online=$2,updated_at=now() WHERE user_id=$1
    AND verification_status='approved' AND ($2=false OR last_ping_at>now()-interval '90 seconds') RETURNING *`,
    [c.get('user').id, body.isOnline],
  );
  if (!result.rowCount)
    throw new HTTPException(403, {
      message: 'Approval and a fresh location are required before going online.',
    });
  return c.json(driverView(result.rows[0]));
});
drivers.patch('/location', async (c) => {
  const body = locationSchema.parse(await c.req.json());
  const result = await pool.query(
    `UPDATE driver_profiles SET current_location=ST_SetSRID(ST_MakePoint($2,$3),4326)::geography,
    last_ping_at=now(),updated_at=now() WHERE user_id=$1 AND verification_status='approved' RETURNING user_id`,
    [c.get('user').id, body.lng, body.lat],
  );
  if (!result.rowCount)
    throw new HTTPException(403, { message: 'Your application must be approved first.' });
  await pool.query(
    `UPDATE trips SET driver_path = CASE
      WHEN jsonb_array_length(driver_path) = 0
        OR (driver_path->-1->>0)::float8 <> $2
        OR (driver_path->-1->>1)::float8 <> $3
      THEN driver_path || jsonb_build_array(jsonb_build_array($2::float8, $3::float8))
      ELSE driver_path
    END, updated_at=now() WHERE driver_id=$1 AND status='in_progress'`,
    [c.get('user').id, body.lng, body.lat],
  );
  return c.json({ ok: true });
});
