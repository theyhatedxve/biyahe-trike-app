import { expect, it } from 'vitest';
import {
  adminCreateDriverSchema,
  registerSchema,
  estimateSchema,
  verificationSchema,
  landmarks,
} from '../src';
it('cannot register an admin or driver through public sign-up', () => {
  for (const role of ['admin', 'driver']) {
    expect(
      registerSchema.safeParse({
        fullName: 'Test User',
        email: `${role}@example.com`,
        phone: '09123456789',
        password: 'long-password-here',
        role,
      }).success,
    ).toBe(false);
  }
});
it('requires license and plate number when admin creates a driver', () => {
  expect(
    adminCreateDriverSchema.safeParse({
      fullName: 'Ramon Santos',
      email: 'ramon@biyahe.ph',
      phone: '09123456789',
      password: 'long-password-here',
      plateNumber: 'TODA-0428',
      todaZone: 'Calbayog Central',
      licenseNo: 'L12-34-567890',
      govId: 'ID-987654',
    }).success,
  ).toBe(true);
  expect(
    adminCreateDriverSchema.safeParse({
      fullName: 'Ramon Santos',
      email: 'ramon@biyahe.ph',
      phone: '09123456789',
      password: 'long-password-here',
      plateNumber: '',
      todaZone: 'Calbayog Central',
      licenseNo: '123',
      govId: 'ID-987654',
    }).success,
  ).toBe(false);
});
it('rejects identical locations and locations outside Calbayog', () => {
  expect(estimateSchema.safeParse({ pickup: landmarks[0], dropoff: landmarks[0] }).success).toBe(
    false,
  );
  expect(
    estimateSchema.safeParse({ pickup: landmarks[0], dropoff: { ...landmarks[1], lat: 14.5 } })
      .success,
  ).toBe(false);
});
it('requires a correction reason when rejecting an application', () => {
  expect(verificationSchema.safeParse({ status: 'rejected' }).success).toBe(false);
  expect(verificationSchema.safeParse({ status: 'approved' }).success).toBe(true);
});
