import type { PGlite } from '@electric-sql/pglite';
import type { Session, FareEstimate, Trip } from '@biyahe/shared';
import { app } from '../src/app';
import { encryptField } from '../src/lib/crypto';

export const headers = (session?: Session) => ({
  'Content-Type': 'application/json',
  ...(session ? { Authorization: `Bearer ${session.accessToken}` } : {}),
});
export const send = (path: string, body: unknown, session?: Session, method = 'POST') =>
  app.request(`/api/v1${path}`, {
    method,
    headers: headers(session),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
export async function seedRiders(engine: PGlite) {
  const sessions: Session[] = [];
  for (let i = 0; i < 5; i++) {
    const response = await send('/auth/register', {
      fullName: `Rider ${i} Example`,
      email: `rider${i}@example.com`,
      phone: `0911111111${i}`,
      password: 'integration-test-password',
      role: 'passenger',
    });
    if (response.status !== 201)
      throw new Error(`Fixture registration failed: ${await response.text()}`);
    sessions.push((await response.json()) as Session);
  }
  for (let i = 0; i < 2; i++) {
    await engine.query("UPDATE users SET role='driver' WHERE id=$1", [sessions[i].user.id]);
    sessions[i].user.role = 'driver';
    await engine.query(
      `INSERT INTO driver_profiles(user_id,toda_zone,plate_number,license_no_enc,gov_id_enc,verification_status)
      VALUES($1,'Calbayog Central',$2,$3,$4,'approved')`,
      [sessions[i].user.id, `TRK 100${i}`, encryptField('TEST-LICENSE'), encryptField('TEST-ID')],
    );
  }
  return {
    driver: sessions[0],
    otherDriver: sessions[1],
    passenger: sessions[2],
    otherPassenger: sessions[3],
    outsider: sessions[4],
  };
}
export async function resetTrips(engine: PGlite) {
  await engine.exec('TRUNCATE trip_offers,trip_status_logs,trips,fare_quotes,rate_limits');
  await engine.exec(`UPDATE driver_profiles SET is_online=true,verification_status='approved',last_ping_at=now(),
    current_location=ST_SetSRID(ST_MakePoint(124.5962,12.0672),4326)::geography;
    UPDATE fare_configs SET base_fare_php=15`);
}
export async function quote(session: Session): Promise<FareEstimate> {
  const response = await send(
    '/fare/estimate',
    {
      pickup: { lat: 12.0672, lng: 124.5961, label: 'NwSSU' },
      dropoff: { lat: 12.0669, lng: 124.6025, label: 'Coffee Haus' },
      discountType: 'student',
    },
    session,
  );
  if (response.status !== 200) throw new Error(`Quote failed: ${await response.text()}`);
  return response.json();
}
export async function book(session: Session): Promise<Trip> {
  const fare = await quote(session);
  const response = await send(
    '/trips',
    { quoteId: fare.quoteId, requestId: crypto.randomUUID() },
    session,
  );
  if (response.status !== 201) throw new Error(`Booking failed: ${await response.text()}`);
  return response.json();
}
export async function offeredDriver(
  engine: PGlite,
  tripId: string,
  sessions: Awaited<ReturnType<typeof seedRiders>>,
) {
  const offer = await engine.query<{ driver_id: string }>(
    "SELECT driver_id FROM trip_offers WHERE trip_id=$1 AND status='pending'",
    [tripId],
  );
  return offer.rows[0].driver_id === sessions.driver.user.id
    ? sessions.driver
    : sessions.otherDriver;
}
export const roadResponse = () =>
  new Response(
    JSON.stringify({
      code: 'Ok',
      routes: [
        {
          distance: 3000,
          duration: 300,
          geometry: {
            type: 'LineString',
            coordinates: [
              [124.5961, 12.0672],
              [124.6025, 12.0669],
            ],
          },
        },
      ],
    }),
  );
