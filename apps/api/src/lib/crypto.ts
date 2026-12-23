import { createCipheriv, createDecipheriv, createHmac, randomBytes, createHash } from 'node:crypto';
import argon2 from 'argon2';
import { env } from '../config/env.js';

export const hashPassword = (value: string) =>
  argon2.hash(value, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
export const verifyPassword = (hash: string, value: string) => argon2.verify(hash, value);
export function encryptField(value: string): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(env.DATA_ENCRYPTION_KEY, 'base64'), iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return Buffer.concat([Buffer.from([1]), iv, cipher.getAuthTag(), encrypted]);
}
export function decryptField(value: Buffer): string {
  if (value.length < 30 || value[0] !== 1) throw new Error('Unsupported encrypted field');
  const cipher = createDecipheriv(
    'aes-256-gcm',
    Buffer.from(env.DATA_ENCRYPTION_KEY, 'base64'),
    value.subarray(1, 13),
  );
  cipher.setAuthTag(value.subarray(13, 29));
  return Buffer.concat([cipher.update(value.subarray(29)), cipher.final()]).toString('utf8');
}
export const normalizePhone = (phone: string) =>
  phone.startsWith('09') ? `+63${phone.slice(1)}` : phone;
export const phoneIndex = (phone: string) =>
  createHmac('sha256', Buffer.from(env.BLIND_INDEX_KEY, 'base64'))
    .update(normalizePhone(phone))
    .digest('hex');
export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
export const newRefreshToken = () => randomBytes(48).toString('base64url');
