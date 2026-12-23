import { z } from 'zod';
export * from './trips';

export const discountSchema = z.enum(['none', 'student', 'pwd', 'senior']);
export const roleSchema = z.enum(['passenger', 'driver', 'admin']);
export const pointSchema = z.object({
  lat: z.number().min(11.9).max(12.3),
  lng: z.number().min(124.4).max(124.8),
  label: z.string().trim().min(2).max(140),
});
export const loginSchema = z.object({
  email: z
    .email()
    .max(254)
    .transform((value) => value.toLowerCase()),
  password: z.string().min(12).max(128),
});
export const registerSchema = loginSchema.extend({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().regex(/^(09\d{9}|\+639\d{9})$/, 'Use 09xxxxxxxxx or +639xxxxxxxxx.'),
  role: z.literal('passenger').default('passenger'),
});
export const refreshSchema = z.object({ refreshToken: z.string().min(40).max(200) });
export const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  discountType: discountSchema,
  avatarUrl: z.string().max(350000).nullable().optional(),
});
export const estimateSchema = z
  .object({
    pickup: pointSchema,
    dropoff: pointSchema,
    discountType: discountSchema.default('none'),
  })
  .refine((data) => data.pickup.lat !== data.dropoff.lat || data.pickup.lng !== data.dropoff.lng, {
    message: 'Choose two different locations.',
  });
export const applicationSchema = z.object({
  plateNumber: z
    .string()
    .trim()
    .min(4)
    .max(16)
    .regex(/^[a-zA-Z0-9 -]+$/)
    .transform((v) => v.toUpperCase()),
  todaZone: z.string().trim().min(3).max(100),
  licenseNo: z.string().trim().min(6).max(40),
  govId: z.string().trim().min(6).max(60),
});
export const adminCreateDriverSchema = loginSchema.extend({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().regex(/^(09\d{9}|\+639\d{9})$/, 'Use 09xxxxxxxxx or +639xxxxxxxxx.'),
  plateNumber: applicationSchema.shape.plateNumber,
  todaZone: applicationSchema.shape.todaZone,
  licenseNo: applicationSchema.shape.licenseNo,
  govId: applicationSchema.shape.govId,
});
export const verificationSchema = z
  .object({
    status: z.enum(['approved', 'rejected']),
    reason: z.string().trim().max(300).default(''),
  })
  .refine((v) => v.status !== 'rejected' || v.reason.length >= 5, {
    message: 'Give a reason so the driver knows what to correct.',
  });
export const availabilitySchema = z.object({ isOnline: z.boolean() });
export const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export const fareRulesSchema = z.object({
  baseFarePhp: z.coerce.number().min(5).max(500),
  baseDistanceKm: z.coerce.number().min(0.5).max(20),
  perKmPhp: z.coerce.number().min(1).max(200),
  discountPct: z.coerce.number().min(0).max(50),
});
export const driverActionSchema = z.object({
  action: z.enum(['suspend', 'ban', 'activate', 'remove', 'report_authority']),
  reason: z.string().trim().min(5).max(300),
});
export type Discount = z.infer<typeof discountSchema>;
export type Point = z.infer<typeof pointSchema>;
export type Role = z.infer<typeof roleSchema>;
export type User = {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  discountType: Discount;
  phone?: string;
  avatarUrl?: string | null;
};
export type Session = { user: User; accessToken: string; refreshToken: string };
export type DriverProfile = {
  userId: string;
  fullName?: string;
  plateNumber: string;
  todaZone: string;
  verificationStatus: 'pending' | 'approved' | 'rejected' | 'suspended';
  isOnline: boolean;
  rejectionReason: string | null;
};
export type ManagedDriver = DriverProfile & { email: string; isActive: boolean };
export type DriverReview = DriverProfile & { licenseNo: string; govId: string };
export type FareConfig = {
  baseFarePhp: number;
  baseDistanceKm: number;
  perKmPhp: number;
  studentDiscountPct: number;
  pwdSeniorDiscountPct: number;
  provisional: boolean;
};
export type FareEstimate = {
  quoteId: string;
  distanceKm: number;
  durationMinutes: number;
  baseFarePhp: number;
  extraFarePhp: number;
  discountPhp: number;
  farePhp: number;
  discountType: Discount;
  provisional: boolean;
  geometry: { type: 'LineString'; coordinates: number[][] };
};
export const landmarks: Point[] = [
  { lat: 12.070726, lng: 124.596784, label: 'NwSSU Main Gate' },
  { lat: 12.0669, lng: 124.6025, label: 'Coffee Haus, Bugallon St.' },
  { lat: 12.0661, lng: 124.6049, label: 'Calbayog City Hall' },
  { lat: 12.0694, lng: 124.6041, label: 'Sts. Peter and Paul Cathedral' },
  { lat: 12.0679, lng: 124.6054, label: 'Calbayog City Public Market' },
  { lat: 12.06811, lng: 124.593126, label: 'Nijaga Park, Calbayog' },
  { lat: 12.0638, lng: 124.6095, label: 'Gaisano Grand Calbayog' },
  { lat: 12.0725, lng: 124.5446, label: 'Calbayog Airport' },
];
