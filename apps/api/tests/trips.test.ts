import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import type { Trip, SharedTrip } from '@biyahe/shared';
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
  getConnInfo: () => ({ remote: { address: '127.0.0.3' } }),
}));
import { app } from '../src/app';
import {
  seedRiders,
  resetTrips,
  quote,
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

describe('booking and trip lifecycle against PostgreSQL/PostGIS', () => {
  it('deduplicates retrying bookings and enforces one active passenger trip', async () => {
    const fare = await quote(people.passenger);
    const body = { quoteId: fare.quoteId, requestId: crypto.randomUUID() };
    const results = await Promise.all([
      send('/trips', body, people.passenger),
      send('/trips', body, people.passenger),
    ]);
    expect(results.map((result) => result.status)).toEqual([201, 201]);
    expect(((await results[0].json()) as Trip).id).toBe(((await results[1].json()) as Trip).id);
    const duplicate = await send(
      '/trips',
      { ...body, requestId: crypto.randomUUID() },
      people.passenger,
    );
    expect(duplicate.status).toBe(409);
    expect((await state.engine!.query('SELECT * FROM trips')).rows).toHaveLength(1);
  });
  it('rejects another passenger’s quote and changed tariff before booking', async () => {
    const fare = await quote(people.passenger);
    const body = { quoteId: fare.quoteId, requestId: crypto.randomUUID() };
    expect((await send('/trips', body, people.otherPassenger)).status).toBe(409);
    await state.engine!.exec('UPDATE fare_configs SET base_fare_php=25');
    expect((await send('/trips', body, people.passenger)).status).toBe(409);
    expect((await state.engine!.query('SELECT * FROM trips')).rows).toHaveLength(0);
  });
  it('allows exactly one acceptance, then start and complete retries preserve time and fare', async () => {
    const trip = await book(people.passenger);
    const driver = await offeredDriver(state.engine!, trip.id, people);
    const accept = await Promise.all([
      send(`/trips/${trip.id}/accept`, undefined, driver, 'PATCH'),
      send(`/trips/${trip.id}/accept`, undefined, driver, 'PATCH'),
    ]);
    expect(accept.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(
      (await send(`/trips/${trip.id}/start`, undefined, people.passenger, 'PATCH')).status,
    ).toBe(403);
    const started = await send(`/trips/${trip.id}/start`, undefined, driver, 'PATCH');
    const first = (await started.json()) as Trip;
    expect(first.takeoffAt).toBeTruthy();
    const retried = await send(`/trips/${trip.id}/start`, undefined, driver, 'PATCH');
    expect(((await retried.json()) as Trip).takeoffAt).toBe(first.takeoffAt);
    expect(
      (
        await send(
          `/trips/${trip.id}/cancel`,
          { reason: 'Too late to cancel' },
          people.passenger,
          'PATCH',
        )
      ).status,
    ).toBe(409);
    await expect(
      state.engine!.query("UPDATE trips SET takeoff_at=now()+interval '1 second' WHERE id=$1", [
        trip.id,
      ]),
    ).rejects.toThrow('immutable');
    const completed = await send(`/trips/${trip.id}/complete`, undefined, driver, 'PATCH');
    expect(await completed.json()).toMatchObject({
      status: 'completed',
      finalFarePhp: 16,
      takeoffAt: first.takeoffAt,
    });
    expect((await send(`/trips/${trip.id}/complete`, undefined, driver, 'PATCH')).status).toBe(200);
    await expect(
      state.engine!.query('UPDATE trips SET final_fare_php=99 WHERE id=$1', [trip.id]),
    ).rejects.toThrow('immutable');
    const log = await state.engine!.query<{ to_status: string }>(
      'SELECT to_status FROM trip_status_logs WHERE trip_id=$1 ORDER BY id',
      [trip.id],
    );
    expect(log.rows.map((row) => row.to_status)).toEqual([
      'requested',
      'matched',
      'in_progress',
      'completed',
    ]);
  });
  it('hides trips from unrelated accounts and keeps public shares limited and expiring', async () => {
    const trip = await book(people.passenger);
    const driver = await offeredDriver(state.engine!, trip.id, people);
    await send(`/trips/${trip.id}/accept`, undefined, driver, 'PATCH');
    expect(
      (await app.request(`/api/v1/trips/${trip.id}`, { headers: headers(people.outsider) })).status,
    ).toBe(404);
    const shared = await app.request(`/api/v1/trips/share/${trip.shareToken}`);
    const card = (await shared.json()) as SharedTrip;
    expect(Object.keys(card).sort()).toEqual(['driverName', 'plateNumber', 'status', 'takeoffAt']);
    expect(card.driverName).toBe('Rider');
    await send(`/trips/${trip.id}/cancel`, { reason: 'Plans changed' }, people.passenger, 'PATCH');
    await state.engine!.query(
      "UPDATE trips SET cancelled_at=now()-interval '3 hours' WHERE id=$1",
      [trip.id],
    );
    expect((await app.request(`/api/v1/trips/share/${trip.shareToken}`)).status).toBe(404);
  });
  it('cancels before takeoff, releases the offer, and allows another booking', async () => {
    const trip = await book(people.passenger);
    expect(
      (
        await send(
          `/trips/${trip.id}/cancel`,
          { reason: 'Wrong pickup' },
          people.passenger,
          'PATCH',
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await state.engine!.query(
          "SELECT 1 FROM trip_offers WHERE trip_id=$1 AND status='pending'",
          [trip.id],
        )
      ).rows,
    ).toHaveLength(0);
    expect((await book(people.passenger)).id).not.toBe(trip.id);
  });
});
