import { defineConfig } from 'tsup';
export default defineConfig({
  entry: ['src/index.ts', 'src/db/migrate.ts', 'src/db/promote.ts'],
  format: ['esm'],
  outDir: 'dist',
  splitting: false,
  clean: true,
  noExternal: ['@biyahe/shared'],
});
