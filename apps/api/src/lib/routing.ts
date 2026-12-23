import { z } from 'zod';
import { HTTPException } from 'hono/http-exception';
import type { Point } from '@biyahe/shared';
import { env } from '../config/env.js';

const responseSchema = z.object({
  code: z.literal('Ok'),
  routes: z
    .array(
      z.object({
        distance: z.number().positive().max(100000),
        duration: z.number().nonnegative(),
        geometry: z.object({
          type: z.literal('LineString'),
          coordinates: z.array(z.array(z.number()).length(2)).min(2),
        }),
      }),
    )
    .min(1),
});
export async function roadRoute(pickup: Point, dropoff: Point) {
  const path = `${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}`;
  try {
    const url = new URL(
      `/route/v1/driving/${path}?overview=full&geometries=geojson`,
      env.ROUTING_API_URL,
    );
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('Routing unavailable');
    const route = responseSchema.parse(await response.json()).routes[0];
    return {
      distanceKm: route.distance / 1000,
      durationMinutes: Math.ceil(route.duration / 60),
      geometry: route.geometry,
    };
  } catch {
    throw new HTTPException(503, {
      message: 'We could not find a road route. Check the locations and try again.',
    });
  }
}
