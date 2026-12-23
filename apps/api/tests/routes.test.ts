import { beforeEach, describe, expect, it, vi } from 'vitest';
const db = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('../src/db/pool.js', () => ({
  pool: db,
  transaction: (work: (client: typeof db) => unknown) => work(db),
}));
vi.mock('@hono/node-server/conninfo', () => ({
  getConnInfo: () => ({ remote: { address: '127.0.0.1' } }),
}));
import { app } from '../src/app';
import { issueSession } from '../src/lib/session';
const person = {
  id: 'b2b58065-dd7b-4af7-9101-806b7086a499',
  full_name: 'Test Person',
  email: 'test@example.com',
  role: 'passenger',
  discount_type: 'none',
};
beforeEach(() => {
  db.query.mockReset();
});
async function token(role = 'passenger') {
  db.query.mockResolvedValue({ rowCount: 1, rows: [] });
  const session = await issueSession(db as never, { ...person, role });
  db.query.mockReset();
  return session.accessToken;
}
describe('HTTP authorization and validation', () => {
  it('rejects an unauthenticated protected endpoint', async () => {
    expect((await app.request('/api/v1/admin/drivers/pending')).status).toBe(401);
    expect(db.query).not.toHaveBeenCalled();
  });
  it('blocks passengers from the admin review queue', async () => {
    const access = await token();
    db.query.mockResolvedValue({ rowCount: 1, rows: [person] });
    const response = await app.request('/api/v1/admin/drivers/pending', {
      headers: { Authorization: `Bearer ${access}` },
    });
    expect(response.status).toBe(403);
    expect(db.query).toHaveBeenCalledTimes(1);
  });
  it('blocks an unapproved driver from going online', async () => {
    const access = await token('driver');
    db.query
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ ...person, role: 'driver' }] })
      .mockResolvedValueOnce({ rowCount: 0, rows: [] });
    const response = await app.request('/api/v1/drivers/availability', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ isOnline: true }),
    });
    expect(response.status).toBe(403);
  });
  it('rejects a reused or expired refresh token', async () => {
    db.query
      .mockResolvedValueOnce({ rowCount: 0, rows: [] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ hits: 1 }] })
      .mockResolvedValueOnce({ rowCount: 0, rows: [] });
    const response = await app.request('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: 'a'.repeat(64) }),
    });
    expect(response.status).toBe(401);
  });
  it('returns a conflict when an application was already reviewed', async () => {
    const access = await token('admin');
    db.query
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ ...person, role: 'admin' }] })
      .mockResolvedValueOnce({ rowCount: 0, rows: [] });
    const response = await app.request(`/api/v1/admin/drivers/${person.id}/verify`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'approved' }),
    });
    expect(response.status).toBe(409);
  });
  it('reports database failure as an unhealthy API', async () => {
    db.query.mockRejectedValue(new Error('Database unavailable'));
    const response = await app.request('/api/v1/health');
    expect(response.status).toBe(503);
  });
});
