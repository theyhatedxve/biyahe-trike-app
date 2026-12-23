import { expect, it } from 'vitest';
import { registerSchema, estimateSchema, verificationSchema, landmarks } from '../src';
it('cannot register an admin through public sign-up', () => {
  expect(
    registerSchema.safeParse({
      fullName: 'Test Admin',
      email: 'admin@example.com',
      phone: '09123456789',
      password: 'long-password-here',
      role: 'admin',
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
