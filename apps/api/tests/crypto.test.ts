import { describe, it, expect } from 'vitest';
import {
  encryptField,
  decryptField,
  hashPassword,
  verifyPassword,
  phoneIndex,
} from '../src/lib/crypto';

describe('security primitive interoperability', () => {
  it('round-trips encrypted personal information with independent nonces', () => {
    const a = encryptField('license-example');
    const b = encryptField('license-example');
    expect(a.equals(b)).toBe(false);
    expect(decryptField(a)).toBe('license-example');
    expect(decryptField(b)).toBe('license-example');
  });
  it('rejects modified and truncated encrypted records', () => {
    const value = encryptField('test phone');
    value[value.length - 1] ^= 1;
    expect(() => decryptField(value)).toThrow();
    expect(() => decryptField(value.subarray(0, 15))).toThrow();
  });
  it('normalizes equivalent Philippine numbers for unique indexing', () => {
    expect(phoneIndex('09123456789')).toBe(phoneIndex('+639123456789'));
  });
  it('hashes and verifies an Argon2id password', async () => {
    const hash = await hashPassword('a-long-test-password');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await verifyPassword(hash, 'a-long-test-password')).toBe(true);
    expect(await verifyPassword(hash, 'wrong-password')).toBe(false);
  });
});
