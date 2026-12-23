import { z } from 'zod';

const key = z.string().regex(/^[A-Za-z0-9+/]{43}=$/, 'Generate a 32-byte base64 secret.');
const schema = z
  .object({
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
    DATABASE_URL: z.url(),
    DATABASE_SSL: z.enum(['true', 'false']).default('true'),
    DATABASE_CA: z.string().optional(),
    JWT_ACCESS_SECRET: key,
    DATA_ENCRYPTION_KEY: key,
    BLIND_INDEX_KEY: key,
    ROUTING_API_URL: z.url(),
    CORS_ORIGINS: z.string().min(1),
  })
  .superRefine((v, ctx) => {
    if (new Set([v.JWT_ACCESS_SECRET, v.DATA_ENCRYPTION_KEY, v.BLIND_INDEX_KEY]).size !== 3)
      ctx.addIssue({ code: 'custom', message: 'Use independent secrets for each purpose.' });
    if (['staging', 'production'].includes(v.NODE_ENV) && v.DATABASE_SSL !== 'true')
      ctx.addIssue({ code: 'custom', message: 'Hosted databases require TLS.' });
  });
export const env = schema.parse(process.env);
