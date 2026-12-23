import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import {
  adminCreateDriverSchema,
  driverActionSchema,
  fareRulesSchema,
  pointSchema,
  verificationSchema,
} from '@biyahe/shared';
import { pool, transaction } from '../db/pool.js';
import { decryptField, encryptField, hashPassword, normalizePhone, phoneIndex } from '../lib/crypto.js';
import { activeTariff } from '../lib/fareQuote.js';
import { allowRoles, type ApiEnv } from '../middleware/security.js';
import { driverView } from './drivers.js';
import { recordLandmark } from './landmarks.js';

export const admin = new Hono<ApiEnv>();
admin.use('*', allowRoles('admin'));
admin.post('/drivers', async (c) => {
  const body = adminCreateDriverSchema.parse(await c.req.json());
  const hash = await hashPassword(body.password);
  const adminId = c.get('user').id;
  const created = await transaction(async (client) => {
    const userRes = await client.query(
      `INSERT INTO users(full_name,email,phone_enc,phone_hash,password_hash,role)
      VALUES($1,$2,$3,$4,$5,'driver') RETURNING id,full_name,email,role,discount_type`,
      [
        body.fullName,
        body.email,
        encryptField(normalizePhone(body.phone)),
        phoneIndex(body.phone),
        hash,
      ],
    );
    const user = userRes.rows[0];
    const driverRes = await client.query(
      `INSERT INTO driver_profiles(
        user_id,toda_zone,plate_number,license_no_enc,gov_id_enc,
        verification_status,verified_by,verified_at
      ) VALUES($1,$2,$3,$4,$5,'approved',$6,now()) RETURNING *`,
      [
        user.id,
        body.todaZone,
        body.plateNumber,
        encryptField(body.licenseNo),
        encryptField(body.govId),
        adminId,
      ],
    );
    await client.query(
      "INSERT INTO admin_audit_logs(actor_id,subject_id,action,note) VALUES($1,$2,'create_driver',$3)",
      [adminId, user.id, body.plateNumber],
    );
    return {
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        role: user.role,
        discountType: user.discount_type,
      },
      driver: driverView({ ...driverRes.rows[0], full_name: user.full_name }),
    };
  });
  return c.json(created, 201);
});
admin.get('/drivers', async (c) => {
  const limit = z.coerce.number().int().min(1).max(50).default(30).parse(c.req.query('limit'));
  const offset = z.coerce.number().int().min(0).max(100000).default(0).parse(c.req.query('offset'));
  const result = await pool.query(
    `SELECT d.*,u.full_name,u.email,u.is_active FROM driver_profiles d
    JOIN users u ON u.id=d.user_id WHERE u.role='driver'
    ORDER BY d.created_at DESC,d.user_id LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
  return c.json(
    result.rows.map((row) => ({
      ...driverView(row),
      email: row.email,
      isActive: Boolean(row.is_active),
    })),
  );
});
admin.patch('/drivers/:id/manage', async (c) => {
  const id = z.uuid().parse(c.req.param('id'));
  const body = driverActionSchema.parse(await c.req.json());
  const adminId = c.get('user').id;
  const output = await transaction(async (client) => {
    const found = await client.query(
      `SELECT d.*,u.full_name,u.email,u.is_active FROM driver_profiles d
      JOIN users u ON u.id=d.user_id WHERE d.user_id=$1`,
      [id],
    );
    if (!found.rowCount) throw new HTTPException(404, { message: 'Driver not found.' });
    const row = found.rows[0];
    if (body.action === 'suspend') {
      await client.query(
        `UPDATE driver_profiles SET verification_status='suspended',is_online=false,
        rejection_reason=$2,updated_at=now() WHERE user_id=$1`,
        [id, body.reason],
      );
    } else if (body.action === 'activate') {
      await client.query("UPDATE users SET is_active=true,updated_at=now() WHERE id=$1", [id]);
      await client.query(
        `UPDATE driver_profiles SET verification_status='approved',rejection_reason=null,
        updated_at=now() WHERE user_id=$1`,
        [id],
      );
    } else if (body.action === 'ban') {
      await client.query("UPDATE users SET is_active=false,updated_at=now() WHERE id=$1", [id]);
      await client.query(
        `UPDATE driver_profiles SET verification_status='suspended',is_online=false,
        rejection_reason=$2,updated_at=now() WHERE user_id=$1`,
        [id, `BANNED: ${body.reason}`],
      );
      await client.query(
        'UPDATE refresh_tokens SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL',
        [id],
      );
    } else if (body.action === 'remove') {
      await client.query(
        'UPDATE refresh_tokens SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL',
        [id],
      );
      await client.query('DELETE FROM driver_profiles WHERE user_id=$1', [id]);
      await client.query("UPDATE users SET is_active=false,updated_at=now() WHERE id=$1", [id]);
    }
    await client.query(
      'INSERT INTO admin_audit_logs(actor_id,subject_id,action,note) VALUES($1,$2,$3,$4)',
      [adminId, id, body.action, body.reason],
    );
    return {
      ok: true,
      action: body.action,
      report:
        body.action === 'report_authority'
          ? {
              driverName: row.full_name,
              plateNumber: row.plate_number,
              todaZone: row.toda_zone,
              reason: body.reason,
              reportedAt: new Date().toISOString(),
            }
          : undefined,
    };
  });
  return c.json(output);
});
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
admin.get('/fare-rules', async (c) => {
  const tariff = await activeTariff();
  return c.json(tariff.config);
});
admin.patch('/fare-rules', async (c) => {
  const body = fareRulesSchema.parse(await c.req.json());
  const updated = await transaction(async (client) => {
    await client.query("UPDATE fare_configs SET is_active=false WHERE city_code='CBY' AND is_active");
    const result = await client.query(
      `INSERT INTO fare_configs(
        city_code,base_fare_php,base_distance_km,per_km_php,
        student_discount_pct,pwd_senior_discount_pct,is_active
      ) VALUES('CBY',$1,$2,$3,$4,$4,true) RETURNING *`,
      [body.baseFarePhp, body.baseDistanceKm, body.perKmPhp, body.discountPct],
    );
    return result.rows[0];
  });
  return c.json({
    baseFarePhp: Number(updated.base_fare_php),
    baseDistanceKm: Number(updated.base_distance_km),
    perKmPhp: Number(updated.per_km_php),
    studentDiscountPct: Number(updated.student_discount_pct),
    pwdSeniorDiscountPct: Number(updated.pwd_senior_discount_pct),
    provisional: Boolean(updated.is_provisional),
  });
});
admin.post('/landmarks', async (c) => {
  const body = pointSchema.parse(await c.req.json());
  await recordLandmark(pool, body, true);
  return c.json(body, 201);
});
