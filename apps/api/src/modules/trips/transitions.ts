import { HTTPException } from 'hono/http-exception';
import type { User } from '@biyahe/shared';
import { transaction } from '../../db/pool.js';
import { logTransition, readTrip } from './read.js';
import { matchLocked } from './matching.js';

export async function transitionTrip(
  id: string,
  user: User,
  action: 'accept' | 'skip' | 'start' | 'complete' | 'cancel',
  reason = '',
) {
  return transaction(async (client) => {
    const result = await client.query('SELECT * FROM trips WHERE id=$1 FOR UPDATE', [id]);
    if (!result.rowCount) throw new HTTPException(404, { message: 'Trip not found.' });
    const trip = result.rows[0];
    if (action === 'accept' || action === 'skip') {
      if (user.role !== 'driver')
        throw new HTTPException(403, {
          message: 'Only a verified driver can respond to a request.',
        });
      const offer = await client.query(
        "SELECT * FROM trip_offers WHERE trip_id=$1 AND driver_id=$2 AND status='pending' AND expires_at>now()",
        [id, user.id],
      );
      if (!offer.rowCount || trip.status !== 'requested')
        throw new HTTPException(409, { message: 'This request is no longer available.' });
      const verified = await client.query(
        `SELECT 1 FROM driver_profiles WHERE user_id=$1 AND verification_status='approved'
        AND is_online AND last_ping_at>now()-interval '90 seconds' FOR UPDATE`,
        [user.id],
      );
      if (!verified.rowCount)
        throw new HTTPException(403, {
          message: 'Go online with an up-to-date location before accepting.',
        });
      if (action === 'skip') {
        await client.query("UPDATE trip_offers SET status='skipped' WHERE id=$1", [
          offer.rows[0].id,
        ]);
        await matchLocked(client, trip);
        return null;
      }
      const busy = await client.query(
        "SELECT 1 FROM trips WHERE driver_id=$1 AND status IN ('matched','in_progress')",
        [user.id],
      );
      if (busy.rowCount)
        throw new HTTPException(409, { message: 'Finish your current trip first.' });
      await client.query("UPDATE trip_offers SET status='accepted' WHERE id=$1", [
        offer.rows[0].id,
      ]);
      await client.query(
        "UPDATE trips SET driver_id=$2,status='matched',accepted_at=now(),updated_at=now() WHERE id=$1",
        [id, user.id],
      );
      await logTransition(client, id, user.id, 'requested', 'matched');
      return readTrip(id, client);
    }
    const participant = user.id === trip.passenger_id || user.id === trip.driver_id;
    if (!participant) throw new HTTPException(404, { message: 'Trip not found.' });
    const next =
      action === 'start' ? 'in_progress' : action === 'complete' ? 'completed' : 'cancelled';
    if (action !== 'cancel' && (user.role !== 'driver' || user.id !== trip.driver_id))
      throw new HTTPException(403, { message: 'Only the assigned driver can update this trip.' });
    if (trip.status === next) return readTrip(id, client); // Safe retry after a lost response.
    if (
      (action === 'start' && trip.status !== 'matched') ||
      (action === 'complete' && trip.status !== 'in_progress') ||
      (action === 'cancel' && !['requested', 'matched'].includes(trip.status))
    )
      throw new HTTPException(409, {
        message: 'The trip has moved on. Refresh its latest status.',
      });
    if (action === 'start')
      await client.query(
        "UPDATE trips SET status='in_progress',takeoff_at=now(),updated_at=now() WHERE id=$1",
        [id],
      );
    if (action === 'complete')
      await client.query(
        "UPDATE trips SET status='completed',completed_at=now(),final_fare_php=estimated_fare_php,updated_at=now() WHERE id=$1",
        [id],
      );
    if (action === 'cancel') {
      if (user.id === trip.passenger_id) {
        const countRes = await client.query<{ count: number }>(
          `SELECT COUNT(*)::int AS count FROM trip_status_logs
          WHERE actor_id=$1 AND to_status='cancelled'
            AND COALESCE(note,'') <> 'No driver available within the search window'
            AND created_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Manila') AT TIME ZONE 'Asia/Manila'`,
          [user.id],
        );
        if ((countRes.rows[0]?.count ?? 0) >= 2) {
          throw new HTTPException(429, {
            message: 'You have reached the limit of 2 passenger cancellations today.',
          });
        }
      }
      await client.query(
        "UPDATE trips SET status='cancelled',cancelled_at=now(),cancel_reason=$2,updated_at=now() WHERE id=$1",
        [id, reason],
      );
      await client.query(
        "UPDATE trip_offers SET status='expired' WHERE trip_id=$1 AND status='pending'",
        [id],
      );
    }
    await logTransition(client, id, user.id, trip.status, next, reason);
    return readTrip(id, client);
  });
}
