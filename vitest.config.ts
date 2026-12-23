import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    include: [
      'apps/api/tests/**/*.test.ts',
      'apps/mobile/tests/**/*.test.ts',
      'packages/shared/tests/**/*.test.ts',
    ],
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgres://test:test@localhost:5432/biyahe_test',
      DATABASE_SSL: 'false',
      JWT_ACCESS_SECRET: Buffer.alloc(32, 1).toString('base64'),
      DATA_ENCRYPTION_KEY: Buffer.alloc(32, 2).toString('base64'),
      BLIND_INDEX_KEY: Buffer.alloc(32, 3).toString('base64'),
      ROUTING_API_URL: 'https://router.project-osrm.org',
      CORS_ORIGINS: 'http://localhost:8081',
    },
  },
});
