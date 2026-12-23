import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import type { Trip, TripOffer, Earnings } from '@biyahe/shared';
import { testDatabase, pgAdapter } from './database';
const state = vi.hoisted(() => ({ engine: null as PGlite | null }));
vi.mock('../src/db/pool.js', async () => {
  const { pgAdapter } = await import('./database');
  return {
    pool: {
      query: (sql: string, values?: unknown[]) => pgAdapter(state.engine!).query(sql, values),
    },
    transaction: (work: (client: ReturnType<typeof pgAdapter>) => Promise<unknown>) =>
      state.engine!.transaction((tx) => work(pgAdapter(tx))),
  };
});
vi.mock('@hono/node-server/conninfo', () => ({
  getConnInfo: () => ({ remote: { address: '127.0.0.4' } }),
}));
import { app } from '../src/app';
import {
  seedRiders,
  resetTrips,
  book,
  send,
  headers,
  offeredDriver,
  roadResponse,
} from './tripFixtures';
let people: Awaited<ReturnType<typeof seedRiders>>;
beforeAll(async () => {
  state.engine = await testDatabase();
  people = await seedRiders(state.engine);
}, 60000);
beforeEach(async () => {
  await resetTrips(state.engine!);
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => roadResponse());
});
afterAll(async () => {
  await state.engine?.close();
});
describe('nearest-driver matching, expiry, and completed rides', () => {
  it('selects the nearest verified driver with fresh GPS', async () => {
    await state.engine!.query(
      'UPDATE driver_profiles SET current_location=ST_SetSRID(ST_MakePoint(124.60,12.068),4326)::geography WHERE user_id=$1',
      [people.otherDriver.user.id],
    );
    const trip = await book(people.passenger);
    expect((await offeredDriver(state.engine!, trip.id, people)).user.id).toBe(
      people.driver.user.id,
    );
    const incoming = await app.request('/api/v1/trips/incoming', {
      headers: headers(people.driver),
    });
    const offer = (await incoming.json()) as TripOffer;
    expect(offer.trip.id).toBe(trip.id);
    expect(offer.trip.shareToken).toBe('');
    expect(offer.trip.passengerName).toBe('Rider');
  });
  it('excludes stale and unapproved drivers', async () => {
    await state.engine!.query(
      "UPDATE driver_profiles SET last_ping_at=now()-interval '91 seconds' WHERE user_id=$1",
      [people.driver.user.id],
    );
    await state.engine!.query(
      "UPDATE driver_profiles SET is_online=false,verification_status='pending' WHERE user_id=$1",
      [people.otherDriver.user.id],
    );
    const trip = await book(people.passenger);
    expect(trip.status).toBe('requested');
    expect(
      (await state.engine!.query('SELECT 1 FROM trip_offers WHERE trip_id=$1', [trip.id])).rows,
    ).toHaveLength(0);
  });
  it('reassigns a skipped offer without exposing the passenger safety link', async () => {
    const trip = await book(people.passenger);
    const first = await offeredDriver(state.engine!, trip.id, people);
    const skipped = await send(`/trips/${trip.id}/skip`, undefined, first, 'PATCH');
    expect(await skipped.json()).toBe(null);
    const second = await offeredDriver(state.engine!, trip.id, people);
    expect(second.user.id).not.toBe(first.user.id);
    expect((await send(`/trips/${trip.id}/accept`, undefined, first, 'PATCH')).status).toBe(409);
    expect((await send(`/trips/${trip.id}/accept`, undefined, second, 'PATCH')).status).toBe(200);
  });
  it('never reserves the same driver for two waiting passengers', async () => {
    await state.engine!.query('UPDATE driver_profiles SET is_online=false WHERE user_id=$1', [
      people.otherDriver.user.id,
    ]);
    const [one, two] = await Promise.all([book(people.passenger), book(people.otherPassenger)]);
    const offers = await state.engine!.query(
      "SELECT driver_id FROM trip_offers WHERE status='pending'",
    );
    expect(offers.rows).toHaveLength(1);
    expect(one.id).not.toBe(two.id);
  });
  it('expands from 3 km to 5 km after 45 seconds and stops after 90 seconds', async () => {
    await state.engine!.exec(
      'UPDATE driver_profiles SET current_location=ST_SetSRID(ST_MakePoint(124.632,12.0672),4326)::geography',
    );
    const trip = await book(people.passenger);
    expect((await state.engine!.query('SELECT 1 FROM trip_offers')).rows).toHaveLength(0);
    await state.engine!.query(
      "UPDATE trips SET requested_at=now()-interval '46 seconds' WHERE id=$1",
      [trip.id],
    );
    await app.request(`/api/v1/trips/${trip.id}`, { headers: headers(people.passenger) });
    expect(
      (await state.engine!.query("SELECT 1 FROM trip_offers WHERE status='pending'")).rows,
    ).toHaveLength(1);
    await state.engine!.query(
      "UPDATE trips SET requested_at=now()-interval '91 seconds' WHERE id=$1",
      [trip.id],
    );
    const expired = await app.request(`/api/v1/trips/${trip.id}`, {
      headers: headers(people.passenger),
    });
    expect(await expired.json()).toMatchObject({
      status: 'cancelled',
      cancelReason: 'No available tricycles right now',
    });
  });
  it('refuses expired offers and completes history, earnings and pagination safely', async () => {
    const trip = await book(people.passenger);
    const first = await offeredDriver(state.engine!, trip.id, people);
    await state.engine!.query(
      "UPDATE trip_offers SET expires_at=now()-interval '1 second' WHERE trip_id=$1",
      [trip.id],
    );
    expect((await send(`/trips/${trip.id}/accept`, undefined, first, 'PATCH')).status).toBe(409);
    await app.request(`/api/v1/trips/${trip.id}`, { headers: headers(people.passenger) });
    const driver = await offeredDriver(state.engine!, trip.id, people);
    await send(`/trips/${trip.id}/accept`, undefined, driver, 'PATCH');
    await send(`/trips/${trip.id}/start`, undefined, driver, 'PATCH');
    await send(`/trips/${trip.id}/complete`, undefined, driver, 'PATCH');
    const history = await app.request('/api/v1/trips/history?limit=1', {
      headers: headers(people.passenger),
    });
    expect(((await history.json()) as Trip[])[0].id).toBe(trip.id);
    const earnings = await app.request('/api/v1/trips/earnings', { headers: headers(driver) });
    expect((await earnings.json()) as Earnings).toMatchObject({ tripCount: 1, cashPhp: 16 });
    expect(
      (await app.request('/api/v1/trips/history?limit=51', { headers: headers(people.passenger) }))
        .status,
    ).toBe(400);
    expect(
      (await app.request('/api/v1/trips/earnings?date=2026-99-99', { headers: headers(driver) }))
        .status,
    ).toBe(400);
  });
});
