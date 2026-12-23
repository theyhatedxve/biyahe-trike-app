import { beforeEach, expect, it, vi } from 'vitest';
import type { Trip } from '@biyahe/shared';
const memory = vi.hoisted(() => new Map<string, string>());
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (key: string) => memory.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      memory.set(key, value);
    },
    removeItem: async (key: string) => {
      memory.delete(key);
    },
  },
}));
import { loadTrip, saveTrip, clearTrip } from '../src/data/tripCache';
const passenger = 'b2b58065-dd7b-4af7-9101-806b7086a499';
const trip: Trip = {
  id: '77b405f0-fcb3-46f6-90b6-06ef73e9ce46',
  passengerId: passenger,
  passengerName: 'Passenger',
  driverId: 'a71a2da0-dd7b-4af7-9101-806b7086a499',
  driverName: 'Local Driver',
  plateNumber: 'TRK 1234',
  pickup: { lat: 12.0672, lng: 124.5961, label: 'NwSSU' },
  dropoff: { lat: 12.0669, lng: 124.6025, label: 'Coffee Haus' },
  distanceKm: 3,
  durationMinutes: 5,
  estimatedFarePhp: 16,
  finalFarePhp: null,
  discountType: 'student',
  provisional: true,
  status: 'in_progress',
  shareToken: 'test-share-token',
  requestedAt: '2026-12-23T08:00:00.000Z',
  acceptedAt: '2026-12-23T08:00:10.000Z',
  takeoffAt: '2026-12-23T08:01:00.000Z',
  completedAt: null,
  cancelledAt: null,
  cancelReason: null,
  geometry: {
    type: 'LineString',
    coordinates: [
      [124.5961, 12.0672],
      [124.6025, 12.0669],
    ],
  },
};
beforeEach(() => {
  memory.clear();
});
it('restores driver, plate, takeoff and fare from local storage without a network', async () => {
  await saveTrip(passenger, trip);
  const saved = await loadTrip(passenger);
  expect(saved?.trip).toMatchObject({
    driverName: 'Local Driver',
    plateNumber: 'TRK 1234',
    takeoffAt: trip.takeoffAt,
    estimatedFarePhp: 16,
  });
});
it('keeps saved safety cards separate between accounts and clears them on logout', async () => {
  await saveTrip(passenger, trip);
  expect(await loadTrip('another-user')).toBeNull();
  await clearTrip(passenger);
  expect(await loadTrip(passenger)).toBeNull();
});
it('rejects corrupt cache instead of displaying invented safety details', async () => {
  memory.set(`biyahe.active-trip:${passenger}`, JSON.stringify({ trip: { driverName: 123 } }));
  expect(await loadTrip(passenger)).toBeNull();
  expect(memory.size).toBe(0);
});
it('opening an old receipt does not erase a different active safety card', async () => {
  await saveTrip(passenger, trip);
  await clearTrip(passenger, '4339f415-d109-4c88-a0f8-d4f4b6edfe8c');
  expect((await loadTrip(passenger))?.trip.id).toBe(trip.id);
  await clearTrip(passenger, trip.id);
  expect(await loadTrip(passenger)).toBeNull();
});
