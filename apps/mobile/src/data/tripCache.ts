import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import { tripStatusSchema, type Trip } from '@biyahe/shared';

const point = z.object({ lat: z.number(), lng: z.number(), label: z.string() });
const cached = z.object({
  savedAt: z.iso.datetime(),
  trip: z.object({
    id: z.uuid(),
    passengerId: z.uuid(),
    passengerName: z.string(),
    driverId: z.uuid().nullable(),
    driverName: z.string().nullable(),
    plateNumber: z.string().nullable(),
    pickup: point,
    dropoff: point,
    distanceKm: z.number(),
    durationMinutes: z.number(),
    estimatedFarePhp: z.number(),
    finalFarePhp: z.number().nullable(),
    discountType: z.enum(['none', 'student', 'pwd', 'senior']),
    provisional: z.boolean(),
    status: tripStatusSchema,
    shareToken: z.string(),
    requestedAt: z.iso.datetime(),
    acceptedAt: z.iso.datetime().nullable(),
    takeoffAt: z.iso.datetime().nullable(),
    completedAt: z.iso.datetime().nullable(),
    cancelledAt: z.iso.datetime().nullable(),
    cancelReason: z.string().nullable(),
    geometry: z.object({
      type: z.literal('LineString'),
      coordinates: z.array(z.array(z.number()).length(2)),
    }),
  }),
});
export type SavedTrip = { trip: Trip; savedAt: string };
const key = (userId: string) => `biyahe.active-trip:${userId}`;
export async function loadTrip(userId: string): Promise<SavedTrip | null> {
  try {
    const raw = await AsyncStorage.getItem(key(userId));
    if (!raw) return null;
    const parsed = cached.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      await clearTrip(userId);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}
export async function saveTrip(userId: string, trip: Trip) {
  const value = { trip, savedAt: new Date().toISOString() };
  await AsyncStorage.setItem(key(userId), JSON.stringify(value));
  return value;
}
export async function clearTrip(userId: string, tripId?: string) {
  if (tripId) {
    const value = await loadTrip(userId);
    if (value?.trip.id !== tripId) return;
  }
  await AsyncStorage.removeItem(key(userId));
}
