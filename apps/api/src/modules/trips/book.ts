import { randomBytes } from 'node:crypto';
import { HTTPException } from 'hono/http-exception';
import type { FareEstimate, Point, Discount } from '@biyahe/shared';
import { transaction } from '../../db/pool.js';
import { activeTariff } from '../../lib/fareQuote.js';
import { calculateFare } from '../../lib/fare.js';
import { matchLocked } from './matching.js';
import { recordLandmark } from '../landmarks.js';
import { logTransition, readTrip } from './read.js';

export async function bookTrip(passengerId: string, quoteId: string, requestId: string) {
  return transaction(async (client) => {
    await client.query('SELECT id FROM users WHERE id=$1 FOR UPDATE', [passengerId]);
    const previous = await client.query(
      'SELECT id FROM trips WHERE passenger_id=$1 AND request_id=$2',
      [passengerId, requestId],
    );
    if (previous.rowCount) return readTrip(previous.rows[0].id, client);
    const active = await client.query(
      "SELECT id FROM trips WHERE passenger_id=$1 AND status IN ('requested','matched','in_progress')",
      [passengerId],
    );
    if (active.rowCount)
      throw new HTTPException(409, {
        message: 'You already have an active trip. Open it before booking again.',
      });
    const quote = await client.query(
      'SELECT * FROM fare_quotes WHERE id=$1 AND user_id=$2 AND expires_at>now() FOR SHARE',
      [quoteId, passengerId],
    );
    if (!quote.rowCount)
      throw new HTTPException(409, {
        message: 'Your fare estimate has expired. Refresh it before booking.',
      });
    const saved = quote.rows[0];
    const request = saved.request as { pickup: Point; dropoff: Point; discountType: Discount };
    const estimate = saved.estimate as FareEstimate;
    const tariff = await activeTariff(client);
    const price = calculateFare(estimate.distanceKm, tariff.config, request.discountType);
    if (
      tariff.id !== saved.fare_config_id ||
      price.farePhp !== estimate.farePhp ||
      price.provisional !== estimate.provisional
    )
      throw new HTTPException(409, {
        message: 'The fare has changed. Refresh your estimate and review the new amount.',
      });
    const inserted = await client.query(
      `INSERT INTO trips(passenger_id,fare_config_id,request_id,pickup_label,pickup_point,
      dropoff_label,dropoff_point,distance_km,estimated_fare_php,discount_type,share_token,route_geometry,duration_minutes,provisional)
      VALUES($1,$2,$3,$4,ST_SetSRID(ST_MakePoint($5,$6),4326)::geography,$7,
      ST_SetSRID(ST_MakePoint($8,$9),4326)::geography,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
      [
        passengerId,
        tariff.id,
        requestId,
        request.pickup.label,
        request.pickup.lng,
        request.pickup.lat,
        request.dropoff.label,
        request.dropoff.lng,
        request.dropoff.lat,
        estimate.distanceKm,
        price.farePhp,
        request.discountType,
        randomBytes(32).toString('base64url'),
        JSON.stringify(estimate.geometry),
        estimate.durationMinutes,
        price.provisional,
      ],
    );
    const trip = inserted.rows[0];
    await recordLandmark(client, request.pickup);
    await recordLandmark(client, request.dropoff);
    await logTransition(client, trip.id, passengerId, null, 'requested');
    await matchLocked(client, trip);
    return readTrip(trip.id, client);
  });
}
