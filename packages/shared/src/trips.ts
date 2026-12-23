import { z } from 'zod';
import type { Point, Discount } from './index';

export const tripStatusSchema = z.enum([
  'requested',
  'matched',
  'in_progress',
  'completed',
  'cancelled',
]);
export const bookingSchema = z.object({ quoteId: z.uuid(), requestId: z.uuid() });
export const cancelSchema = z.object({ reason: z.string().trim().min(3).max(240) });
export const historySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
});
export type TripStatus = z.infer<typeof tripStatusSchema>;
export type Trip = {
  id: string;
  passengerId: string;
  passengerName: string;
  passengerAvatarUrl?: string | null;
  driverId: string | null;
  driverName: string | null;
  driverAvatarUrl?: string | null;
  plateNumber: string | null;
  pickup: Point;
  dropoff: Point;
  distanceKm: number;
  durationMinutes: number;
  estimatedFarePhp: number;
  finalFarePhp: number | null;
  discountType: Discount;
  provisional: boolean;
  status: TripStatus;
  shareToken: string;
  requestedAt: string;
  acceptedAt: string | null;
  takeoffAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  geometry: { type: 'LineString'; coordinates: number[][] };
  driverPath?: number[][];
};
export type TripOffer = { trip: Trip; expiresAt: string };
export type SharedTrip = {
  driverName: string | null;
  plateNumber: string | null;
  takeoffAt: string | null;
  status: TripStatus;
};
export type Earnings = { date: string; tripCount: number; cashPhp: number };
export const isActiveTrip = (trip: Pick<Trip, 'status'>) =>
  ['requested', 'matched', 'in_progress'].includes(trip.status);
