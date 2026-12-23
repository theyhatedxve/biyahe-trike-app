import { serve } from '@hono/node-server';
import { app } from './app.js';
import { env } from './config/env.js';
import { pool } from './db/pool.js';

const server = serve({ fetch: app.fetch, port: env.PORT }, () =>
  console.log(`Biyahe API listening on ${env.PORT}`),
);
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => {
    const timeout = setTimeout(() => process.exit(1), 10000).unref();
    server.close(() => {
      void pool.end().then(() => {
        clearTimeout(timeout);
        process.exit(0);
      });
    });
  });
