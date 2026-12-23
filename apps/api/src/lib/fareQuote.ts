import { HTTPException } from 'hono/http-exception';
import type { FareConfig } from '@biyahe/shared';
import type { PoolClient } from 'pg';
import { pool } from '../db/pool.js';

export async function activeTariff(client: Pick<PoolClient, 'query'> = pool) {
  const result = await client.query(
    "SELECT * FROM fare_configs WHERE city_code='CBY' AND is_active=true FOR SHARE",
  );
  if (!result.rowCount)
    throw new HTTPException(503, { message: 'Fare estimates are temporarily unavailable.' });
  const row = result.rows[0];
  const config: FareConfig = {
    baseFarePhp: Number(row.base_fare_php),
    baseDistanceKm: Number(row.base_distance_km),
    perKmPhp: Number(row.per_km_php),
    studentDiscountPct: Number(row.student_discount_pct),
    pwdSeniorDiscountPct: Number(row.pwd_senior_discount_pct),
    provisional: row.provisional,
  };
  return { id: row.id as string, config };
}
