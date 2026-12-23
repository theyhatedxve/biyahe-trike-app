import type { PoolClient } from 'pg';
import { HTTPException } from 'hono/http-exception';
import type { Trip } from '@biyahe/shared';
import { pool } from '../../db/pool.js';

export const tripSelect = `SELECT t.*,p.full_name AS passenger_name,p.avatar_url AS passenger_avatar_url,
  d.full_name AS driver_name,d.avatar_url AS driver_avatar_url,dp.plate_number,
  ST_Y(t.pickup_point::geometry) AS pickup_lat,ST_X(t.pickup_point::geometry) AS pickup_lng,
  ST_Y(t.dropoff_point::geometry) AS dropoff_lat,ST_X(t.dropoff_point::geometry) AS dropoff_lng
  FROM trips t JOIN users p ON p.id=t.passenger_id LEFT JOIN users d ON d.id=t.driver_id
  LEFT JOIN driver_profiles dp ON dp.user_id=t.driver_id`;
const time = (value: Date | string | null) => (value ? new Date(value).toISOString() : null);
export function tripView(row: Record<string, any>): Trip {
  return {
    id: row.id,
    passengerId: row.passenger_id,
    passengerName: row.passenger_name,
    passengerAvatarUrl: row.passenger_avatar_url ?? null,
    driverId: row.driver_id,
    driverName: row.driver_name,
    driverAvatarUrl: row.driver_avatar_url ?? null,
    plateNumber: row.plate_number,
    pickup: { lat: row.pickup_lat, lng: row.pickup_lng, label: row.pickup_label },
    dropoff: { lat: row.dropoff_lat, lng: row.dropoff_lng, label: row.dropoff_label },
    distanceKm: Number(row.distance_km),
    durationMinutes: row.duration_minutes,
    estimatedFarePhp: Number(row.estimated_fare_php),
    finalFarePhp: row.final_fare_php === null ? null : Number(row.final_fare_php),
    discountType: row.discount_type,
    provisional: row.provisional,
    status: row.status,
    shareToken: row.share_token,
    requestedAt: time(row.requested_at)!,
    acceptedAt: time(row.accepted_at),
    takeoffAt: time(row.takeoff_at),
    completedAt: time(row.completed_at),
    cancelledAt: time(row.cancelled_at),
    cancelReason: row.cancel_reason,
    geometry: row.route_geometry || {
      type: 'LineString',
      coordinates: [
        [row.pickup_lng, row.pickup_lat],
        [row.dropoff_lng, row.dropoff_lat],
      ],
    },
    driverPath: Array.isArray(row.driver_path) ? row.driver_path : [],
  };
}
export async function readTrip(id: string, client: Pick<PoolClient, 'query'> = pool) {
  const result = await client.query(`${tripSelect} WHERE t.id=$1`, [id]);
  if (!result.rowCount) throw new HTTPException(404, { message: 'Trip not found.' });
  return tripView(result.rows[0]);
}
export async function logTransition(
  client: PoolClient,
  id: string,
  actor: string,
  from: string | null,
  to: string,
  note = '',
) {
  await client.query(
    'INSERT INTO trip_status_logs(trip_id,actor_id,from_status,to_status,note) VALUES($1,$2,$3,$4,$5)',
    [id, actor, from, to, note],
  );
}
