import type { PoolClient } from 'pg';
import { transaction } from '../../db/pool.js';
import { logTransition } from './read.js';

// Caller holds the trip lock. Every path locks trip before driver, avoiding lock-order inversions.
export async function matchLocked(client: PoolClient, trip: Record<string, any>) {
  if (trip.status !== 'requested') return;
  await client.query(
    `UPDATE trip_offers o SET status='expired' WHERE trip_id=$1 AND status='pending'
    AND (expires_at<=now() OR NOT EXISTS(SELECT 1 FROM driver_profiles d JOIN users u ON u.id=d.user_id
      WHERE d.user_id=o.driver_id AND d.is_online AND d.verification_status='approved' AND u.is_active
      AND d.last_ping_at>now()-interval '90 seconds'))`,
    [trip.id],
  );
  const deadline = await client.query(
    `SELECT requested_at<=now()-interval '90 seconds' AS expired,
    requested_at<=now()-interval '45 seconds' AS expanded FROM trips WHERE id=$1`,
    [trip.id],
  );
  if (deadline.rows[0].expired) {
    await client.query(
      "UPDATE trip_offers SET status='expired' WHERE trip_id=$1 AND status='pending'",
      [trip.id],
    );
    await client.query(
      "UPDATE trips SET status='cancelled',cancelled_at=now(),cancel_reason='No available tricycles right now',updated_at=now() WHERE id=$1",
      [trip.id],
    );
    await logTransition(
      client,
      trip.id,
      trip.passenger_id,
      'requested',
      'cancelled',
      'No driver available within the search window',
    );
    return;
  }
  const pending = await client.query(
    "SELECT 1 FROM trip_offers WHERE trip_id=$1 AND status='pending'",
    [trip.id],
  );
  if (pending.rowCount) return;
  // SKIP LOCKED plus the pending-offer/active-trip unique indexes prevent double assignment.
  const nearest = await client.query(
    `SELECT d.user_id FROM driver_profiles d JOIN users u ON u.id=d.user_id
    WHERE d.verification_status='approved' AND d.is_online AND u.is_active AND u.role='driver'
    AND d.last_ping_at>now()-interval '90 seconds'
    AND ST_DWithin(d.current_location,$2::geography,$3)
    AND NOT EXISTS(SELECT 1 FROM trips t WHERE t.driver_id=d.user_id AND t.status IN ('matched','in_progress'))
    AND NOT EXISTS(SELECT 1 FROM trip_offers o WHERE o.driver_id=d.user_id AND o.status='pending')
    AND NOT EXISTS(SELECT 1 FROM trip_offers o WHERE o.trip_id=$1 AND o.driver_id=d.user_id)
    ORDER BY ST_Distance(d.current_location,$2::geography),d.user_id LIMIT 1 FOR UPDATE OF d SKIP LOCKED`,
    [trip.id, trip.pickup_point, deadline.rows[0].expanded ? 5000 : 3000],
  );
  if (!nearest.rowCount) return;
  await client.query(
    `INSERT INTO trip_offers(trip_id,driver_id,expires_at)
    VALUES($1,$2,LEAST(now()+interval '20 seconds',$3::timestamptz+interval '90 seconds'))`,
    [trip.id, nearest.rows[0].user_id, trip.requested_at],
  );
}
export async function refreshMatching(id: string) {
  await transaction(async (client) => {
    const result = await client.query('SELECT * FROM trips WHERE id=$1 FOR UPDATE', [id]);
    if (result.rowCount) await matchLocked(client, result.rows[0]);
  });
}
export async function refreshWaiting() {
  // Bounded batches keep incoming-offer polling light. Oldest requests have priority.
  await transaction(async (client) => {
    const waiting = await client.query(
      "SELECT * FROM trips WHERE status='requested' ORDER BY requested_at LIMIT 30 FOR UPDATE SKIP LOCKED",
    );
    for (const trip of waiting.rows) await matchLocked(client, trip);
  });
}
