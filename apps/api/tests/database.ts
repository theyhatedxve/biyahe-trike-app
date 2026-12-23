import { PGlite, type PGliteInterface } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { postgis } from '@electric-sql/pglite-postgis';
import { readFile, readdir } from 'node:fs/promises';

export function pgAdapter(engine: Pick<PGliteInterface, 'query'>) {
  return {
    query: async (sql: string, values?: unknown[]) => {
      const result = await engine.query<Record<string, unknown>>(sql, values);
      // Match node-postgres's bytea and rowCount representations.
      const rows = result.rows.map((row) =>
        Object.fromEntries(
          Object.entries(row).map(([key, value]) => [
            key,
            value instanceof Uint8Array ? Buffer.from(value) : value,
          ]),
        ),
      );
      return { rows, rowCount: rows.length || result.affectedRows || 0 };
    },
  };
}
export async function testDatabase() {
  const engine = new PGlite({ extensions: { pgcrypto, postgis } });
  await engine.waitReady;
  const folder = new URL('../src/db/migrations/', import.meta.url);
  for (const file of (await readdir(folder)).filter((v) => v.endsWith('.sql')).sort())
    await engine.exec(await readFile(new URL(file, folder), 'utf8'));
  return engine;
}
