import { afterEach, expect, it, vi } from 'vitest';
import { landmarks } from '@biyahe/shared';
import { roadRoute } from '../src/lib/routing';
afterEach(() => vi.unstubAllGlobals());
it('uses road distance in meters and converts route duration to minutes', async () => {
  const fetcher = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      code: 'Ok',
      routes: [
        {
          distance: 2350,
          duration: 181,
          geometry: {
            type: 'LineString',
            coordinates: [
              [124.59, 12.06],
              [124.6, 12.07],
            ],
          },
        },
      ],
    }),
  });
  vi.stubGlobal('fetch', fetcher);
  expect(await roadRoute(landmarks[0], landmarks[1])).toMatchObject({
    distanceKm: 2.35,
    durationMinutes: 4,
  });
  expect(String(fetcher.mock.calls[0][0])).toContain('124.596784,12.070726;124.6025,12.0669');
});
it('does not silently substitute a straight-line fare when routing fails', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));
  await expect(roadRoute(landmarks[0], landmarks[1])).rejects.toThrow(
    'could not find a road route',
  );
});
