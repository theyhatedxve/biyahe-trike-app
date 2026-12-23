import { Hono } from 'hono';
import { estimateSchema } from '@biyahe/shared';
import { pool } from '../db/pool.js';
import { calculateFare } from '../lib/fare.js';
import { roadRoute } from '../lib/routing.js';
import { activeTariff } from '../lib/fareQuote.js';
import { rateLimit, type ApiEnv } from '../middleware/security.js';

export const fares = new Hono<ApiEnv>();
fares.use('*', rateLimit('fare', 30));
fares.post('/estimate', async (c) => {
  const body = estimateSchema.parse(await c.req.json());
  const tariff = await activeTariff();
  const route = await roadRoute(body.pickup, body.dropoff);
  const price = calculateFare(route.distanceKm, tariff.config, body.discountType);
  const estimate = { ...route, ...price };
  await pool.query("DELETE FROM fare_quotes WHERE expires_at < now()-interval '1 day'");
  const result = await pool.query(
    'INSERT INTO fare_quotes(user_id,fare_config_id,request,estimate) VALUES($1,$2,$3,$4) RETURNING id',
    [c.get('user').id, tariff.id, JSON.stringify(body), JSON.stringify(estimate)],
  );
  return c.json({ ...estimate, quoteId: result.rows[0].id });
});
