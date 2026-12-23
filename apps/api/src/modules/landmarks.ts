import { Hono } from 'hono';
import type { PoolClient } from 'pg';
import type { Point } from '@biyahe/shared';
import { pool } from '../db/pool.js';
import type { ApiEnv } from '../middleware/security.js';

const IGNORED_LABELS = new Set(['my current location', 'pinned location']);

export async function recordLandmark(
  client: Pick<PoolClient, 'query'>,
  point: Point,
  verified = false,
) {
  const name = point.label.trim().slice(0, 140);
  const normalized = name.toLowerCase();
  if (name.length < 3 || IGNORED_LABELS.has(normalized)) return;

  // Round to ~11m precision so crowdsourced entries represent the landmark, not a private doorstep.
  const lat = Math.round(point.lat * 10000) / 10000;
  const lng = Math.round(point.lng * 10000) / 10000;

  await client.query(
    `INSERT INTO landmarks(name, normalized_name, lat, lng, is_verified)
    VALUES($1, $2, $3, $4, $5)
    ON CONFLICT (normalized_name) DO UPDATE SET
      usage_count = landmarks.usage_count + 1,
      is_verified = landmarks.is_verified OR EXCLUDED.is_verified,
      updated_at = now()`,
    [name, normalized, lat, lng, verified],
  );
}

export const landmarksRoute = new Hono<ApiEnv>();

landmarksRoute.get('/', async (c) => {
  const q = (c.req.query('q') || '').trim().toLowerCase();
  const result = q
    ? await pool.query(
        `SELECT name, lat, lng FROM landmarks
        WHERE normalized_name LIKE $1
        ORDER BY is_verified DESC, usage_count DESC, name ASC LIMIT 12`,
        [`%${q}%`],
      )
    : await pool.query(
        `SELECT name, lat, lng FROM landmarks
        ORDER BY is_verified DESC, usage_count DESC, name ASC LIMIT 12`,
      );
  return c.json(
    result.rows.map((row) => ({
      label: row.name,
      lat: Number(row.lat),
      lng: Number(row.lng),
    })),
  );
});
