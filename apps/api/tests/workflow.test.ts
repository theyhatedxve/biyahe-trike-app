import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import type { Session } from '@biyahe/shared';
import { pgAdapter, testDatabase } from './database';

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
  getConnInfo: () => ({ remote: { address: '127.0.0.2' } }),
}));
import { app } from '../src/app';

let passenger: Session;
let driver: Session;
let admin: Session;
const headers = (session?: Session) => ({
  'Content-Type': 'application/json',
  ...(session ? { Authorization: `Bearer ${session.accessToken}` } : {}),
});
async function send(path: string, body: unknown, session?: Session, method = 'POST') {
  return app.request(`/api/v1${path}`, {
    method,
    headers: headers(session),
    body: JSON.stringify(body),
  });
}
async function register(name: string, phone: string): Promise<Session> {
  const response = await send('/auth/register', {
    fullName: name,
    email: `${name}@example.com`,
    password: 'local-integration-test-password',
    phone,
    role: 'passenger',
  });
  expect(response.status).toBe(201);
  return response.json();
}
beforeAll(async () => {
  state.engine = await testDatabase();
  passenger = await register('passenger', '09111111111');
  driver = await register('driver', '09222222222');
  await state.engine.query("UPDATE users SET role='driver' WHERE id=$1", [driver.user.id]);
  driver.user.role = 'driver';
  admin = await register('reviewer', '09333333333');
  await state.engine.query("UPDATE users SET role='admin' WHERE id=$1", [admin.user.id]);
}, 60000);
afterAll(async () => {
  await state.engine?.close();
});

describe('PostgreSQL + PostGIS end-to-end API workflow', () => {
  it('migrates spatial schema, keeps phone data encrypted, and masks profile output', async () => {
    const result = await state.engine!.query<{ phone_enc: Uint8Array; password_hash: string }>(
      'SELECT phone_enc,password_hash FROM users WHERE id=$1',
      [passenger.user.id],
    );
    expect(Buffer.from(result.rows[0].phone_enc).toString()).not.toContain('09111111111');
    expect(result.rows[0].password_hash).toMatch(/^\$argon2id\$/);
    const me = await app.request('/api/v1/users/me', { headers: headers(passenger) });
    expect(await me.json()).toMatchObject({ phone: '+63 ••• ••• 1111' });
  });
  it('validates sign-in and atomically rotates a refresh token only once', async () => {
    const login = await send('/auth/login', {
      email: 'passenger@example.com',
      password: 'local-integration-test-password',
    });
    expect(login.status).toBe(200);
    const session = (await login.json()) as Session;
    const results = await Promise.all([
      send('/auth/refresh', { refreshToken: session.refreshToken }),
      send('/auth/refresh', { refreshToken: session.refreshToken }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 401]);
    const renewed = (await results.find((r) => r.status === 200)!.json()) as Session;
    expect(
      (await send('/auth/logout', { refreshToken: renewed.refreshToken }, renewed)).status,
    ).toBe(200);
    expect((await send('/auth/refresh', { refreshToken: renewed.refreshToken })).status).toBe(401);
  });
  it('prevents an unverified driver from going online', async () => {
    expect((await send('/drivers/availability', { isOnline: true }, driver, 'PATCH')).status).toBe(
      403,
    );
  });
  it('submits encrypted credentials, audits credential views, and permits one review decision', async () => {
    const application = {
      plateNumber: 'abc 1234',
      todaZone: 'Calbayog Central',
      licenseNo: 'TEST-LICENSE-123',
      govId: 'TEST-GOV-ID-456',
    };
    expect((await send('/drivers/apply', application, driver)).status).toBe(201);
    expect((await send('/drivers/apply', application, driver)).status).toBe(409);
    expect(
      (await app.request('/api/v1/admin/drivers/pending', { headers: headers(passenger) })).status,
    ).toBe(403);
    const queue = await app.request('/api/v1/admin/drivers/pending', { headers: headers(admin) });
    expect(((await queue.json()) as unknown[]).length).toBe(1);
    const review = await app.request(`/api/v1/admin/drivers/${driver.user.id}`, {
      headers: headers(admin),
    });
    expect(await review.json()).toMatchObject({
      plateNumber: 'ABC 1234',
      licenseNo: application.licenseNo,
      govId: application.govId,
    });
    const decisions = await Promise.all([
      send(`/admin/drivers/${driver.user.id}/verify`, { status: 'approved' }, admin, 'PATCH'),
      send(`/admin/drivers/${driver.user.id}/verify`, { status: 'approved' }, admin, 'PATCH'),
    ]);
    expect(decisions.map((r) => r.status).sort()).toEqual([200, 409]);
    const logs = await state.engine!.query('SELECT action FROM admin_audit_logs ORDER BY id');
    expect(logs.rows).toEqual([{ action: 'view_credentials' }, { action: 'approved' }]);
  });
  it('stores an approved driver’s PostGIS location and allows availability changes', async () => {
    expect(
      (await send('/drivers/location', { lat: 12.0672, lng: 124.5961 }, driver, 'PATCH')).status,
    ).toBe(200);
    expect((await send('/drivers/availability', { isOnline: true }, driver, 'PATCH')).status).toBe(
      200,
    );
    const result = await state.engine!.query<{ point: string }>(
      'SELECT ST_AsText(current_location::geometry) AS point FROM driver_profiles WHERE user_id=$1',
      [driver.user.id],
    );
    expect(result.rows[0].point).toBe('POINT(124.5961 12.0672)');
  });
  it('computes fare from road routing and stored tariff, ignoring client totals', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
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
      ),
    );
    try {
      const response = await send(
        '/fare/estimate',
        {
          pickup: { lat: 12.0672, lng: 124.5961, label: 'NwSSU' },
          dropoff: { lat: 12.0669, lng: 124.6025, label: 'Coffee Haus' },
          discountType: 'student',
          estimatedFarePhp: 1,
        },
        passenger,
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        farePhp: 16,
        distanceKm: 3,
        provisional: true,
      });
    } finally {
      fetcher.mockRestore();
    }
  });
  it('denies table access to a public role while permitting the backend group', async () => {
    await state.engine!.exec(
      'CREATE ROLE test_public; GRANT USAGE ON SCHEMA public TO test_public; GRANT SELECT ON users TO test_public; SET ROLE test_public;',
    );
    try {
      expect((await state.engine!.query('SELECT * FROM users')).rows).toEqual([]);
    } finally {
      await state.engine!.exec('RESET ROLE');
    }
    await state.engine!.exec('SET ROLE biyahe_backend');
    try {
      expect((await state.engine!.query('SELECT * FROM users')).rows.length).toBe(3);
    } finally {
      await state.engine!.exec('RESET ROLE');
    }
  });
  it('rolls back a failed transaction without partial account updates', async () => {
    await expect(
      state.engine!.transaction(async (tx) => {
        await tx.query('UPDATE users SET full_name=$1 WHERE id=$2', [
          'Should roll back',
          passenger.user.id,
        ]);
        throw new Error('Simulated database failure');
      }),
    ).rejects.toThrow('Simulated database failure');
    const result = await pgAdapter(state.engine!).query('SELECT full_name FROM users WHERE id=$1', [
      passenger.user.id,
    ]);
    expect(result.rows[0].full_name).toBe('passenger');
  });
});
