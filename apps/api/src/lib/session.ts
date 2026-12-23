import { SignJWT, jwtVerify } from 'jose';
import type { PoolClient } from 'pg';
import type { User } from '@biyahe/shared';
import { env } from '../config/env.js';
import { newRefreshToken, tokenHash } from './crypto.js';

const key = Buffer.from(env.JWT_ACCESS_SECRET, 'base64');
export const publicUser = (row: Record<string, any>): User => ({
  id: row.id,
  fullName: row.full_name,
  email: row.email,
  role: row.role,
  discountType: row.discount_type,
  avatarUrl: row.avatar_url ?? null,
});
export async function issueSession(client: PoolClient, row: Record<string, any>) {
  const user = publicUser(row);
  const accessToken = await new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuer('biyahe-api')
    .setAudience('biyahe-mobile')
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(key);
  const refreshToken = newRefreshToken();
  await client.query(
    "INSERT INTO refresh_tokens(user_id,token_hash,expires_at) VALUES($1,$2,now()+interval '14 days')",
    [user.id, tokenHash(refreshToken)],
  );
  return { user, accessToken, refreshToken };
}
export async function verifyAccess(token: string) {
  const { payload } = await jwtVerify(token, key, {
    algorithms: ['HS256'],
    issuer: 'biyahe-api',
    audience: 'biyahe-mobile',
  });
  return payload.sub;
}
