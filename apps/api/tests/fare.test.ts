import { describe, expect, it } from 'vitest';
import { calculateFare } from '../src/lib/fare';
const config = {
  baseFarePhp: 15,
  baseDistanceKm: 2,
  perKmPhp: 5,
  studentDiscountPct: 20,
  pwdSeniorDiscountPct: 20,
  provisional: true,
};
describe('cash fare invariant', () => {
  it.each([0, 0.5, 2])('charges the base fare for %s km', (distance) => {
    expect(calculateFare(distance, config, 'none').farePhp).toBe(15);
  });
  it('charges only the distance beyond the base allowance', () => {
    expect(calculateFare(3, config, 'none')).toMatchObject({ farePhp: 20, extraFarePhp: 5 });
  });
  it.each(['student', 'pwd', 'senior'] as const)('applies %s discount', (discount) => {
    expect(calculateFare(3, config, discount)).toMatchObject({ farePhp: 16, discountPhp: 4 });
  });
  it('rounds the total to whole pesos after the discount', () => {
    expect(calculateFare(2.31, config, 'student').farePhp).toBe(13);
  });
  it.each([-1, NaN, Infinity])('rejects invalid distance %s', (distance) => {
    expect(() => calculateFare(distance, config, 'none')).toThrow();
  });
});
