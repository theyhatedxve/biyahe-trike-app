import type { Discount, FareConfig } from '@biyahe/shared';

export function calculateFare(distanceKm: number, config: FareConfig, discount: Discount) {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) throw new Error('Invalid route distance');
  const extraFarePhp = Math.max(0, distanceKm - config.baseDistanceKm) * config.perKmPhp;
  const subtotal = config.baseFarePhp + extraFarePhp;
  const percent =
    discount === 'none'
      ? 0
      : discount === 'student'
        ? config.studentDiscountPct
        : config.pwdSeniorDiscountPct;
  const discountPhp = (subtotal * percent) / 100;
  return {
    baseFarePhp: config.baseFarePhp,
    extraFarePhp: Math.round(extraFarePhp * 100) / 100,
    discountPhp: Math.round(discountPhp * 100) / 100,
    farePhp: Math.round(subtotal - discountPhp),
    discountType: discount,
    provisional: config.provisional,
  };
}
