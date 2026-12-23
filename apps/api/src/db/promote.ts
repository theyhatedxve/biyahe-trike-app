import { z } from 'zod';
import { pool } from './pool.js';

// Explicit operator action only. No public API can create or promote an admin.
try {
  const email = z.email().parse(process.argv[2]).toLowerCase();
  const result = await pool.query(
    "UPDATE users SET role='admin',updated_at=now() WHERE email=$1 AND role='passenger' RETURNING id",
    [email],
  );
  if (!result.rowCount)
    throw new Error('Register an active passenger account first; drivers cannot be promoted here.');
  console.log('Admin role assigned. Sign in again.');
} finally {
  await pool.end();
}
