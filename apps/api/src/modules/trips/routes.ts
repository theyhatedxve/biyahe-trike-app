import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import { bookingSchema, cancelSchema, historySchema } from '@biyahe/shared';
import { pool } from '../../db/pool.js';
import { allowRoles, rateLimit, type ApiEnv } from '../../middleware/security.js';
import { bookTrip } from './book.js';
import { readTrip, tripSelect, tripView } from './read.js';
import { refreshMatching, refreshWaiting } from './matching.js';
import { transitionTrip } from './transitions.js';

export const trips = new Hono<ApiEnv>();
trips.use('*', allowRoles('passenger', 'driver', 'admin'));
trips.post('/', allowRoles('passenger'), rateLimit('booking', 10), async (c) => {
  const body = bookingSchema.parse(await c.req.json());
  return c.json(await bookTrip(c.get('user').id, body.quoteId, body.requestId), 201);
});
trips.get('/active', allowRoles('passenger', 'driver'), async (c) => {
  const user = c.get('user');
  const result = await pool.query(
    "SELECT id FROM trips WHERE (passenger_id=$1 OR driver_id=$1) AND status IN ('requested','matched','in_progress') LIMIT 1",
    [user.id],
  );
  if (!result.rowCount) return c.json(null);
  await refreshMatching(result.rows[0].id);
  return c.json(await readTrip(result.rows[0].id));
});
trips.get('/incoming', allowRoles('driver'), async (c) => {
  await refreshWaiting();
  const result = await pool.query(
    `SELECT o.trip_id,o.expires_at FROM trip_offers o JOIN driver_profiles d ON d.user_id=o.driver_id
    WHERE o.driver_id=$1 AND o.status='pending' AND o.expires_at>now() AND d.is_online
    AND d.verification_status='approved' AND d.last_ping_at>now()-interval '90 seconds' LIMIT 1`,
    [c.get('user').id],
  );
  if (!result.rowCount) return c.json(null);
  const trip = await readTrip(result.rows[0].trip_id);
  // A pending offer needs only route and first name, not the public share capability.
  return c.json({
    trip: { ...trip, passengerName: trip.passengerName.split(' ')[0], shareToken: '' },
    expiresAt: new Date(result.rows[0].expires_at).toISOString(),
  });
});
trips.get('/history', allowRoles('passenger', 'driver'), async (c) => {
  const { limit, offset } = historySchema.parse(c.req.query());
  const result = await pool.query(
    `${tripSelect} WHERE (t.passenger_id=$1 OR t.driver_id=$1)
    AND t.status IN ('completed','cancelled') ORDER BY t.requested_at DESC,t.id LIMIT $2 OFFSET $3`,
    [c.get('user').id, limit, offset],
  );
  return c.json(result.rows.map(tripView));
});
trips.get('/earnings', allowRoles('driver'), async (c) => {
  const date = z
    .string()
    .date()
    .default(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' }))
    .parse(c.req.query('date'));
  const result = await pool.query(
    `SELECT count(*)::int AS trip_count,COALESCE(sum(final_fare_php),0) AS cash_php FROM trips
    WHERE driver_id=$1 AND status='completed' AND (completed_at AT TIME ZONE 'Asia/Manila')::date=$2::date`,
    [c.get('user').id, date],
  );
  return c.json({
    date,
    tripCount: result.rows[0].trip_count,
    cashPhp: Number(result.rows[0].cash_php),
  });
});
trips.get('/:id', async (c) => {
  const id = z.uuid().parse(c.req.param('id'));
  const trip = await readTrip(id);
  const user = c.get('user');
  if (user.role !== 'admin' && user.id !== trip.passengerId && user.id !== trip.driverId)
    throw new HTTPException(404, { message: 'Trip not found.' });
  await refreshMatching(id);
  return c.json(await readTrip(id));
});
for (const action of ['accept', 'skip', 'start', 'complete', 'cancel'] as const) {
  trips.patch(`/:id/${action}`, async (c) => {
    const id = z.uuid().parse(c.req.param('id'));
    const reason = action === 'cancel' ? cancelSchema.parse(await c.req.json()).reason : '';
    return c.json(await transitionTrip(id, c.get('user'), action, reason));
  });
}
