import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

let failed = false;
async function check(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.expo', 'android', 'ios'].includes(entry.name)) continue;
    const path = join(folder, entry.name);
    if (entry.isDirectory()) await check(path);
    else if (/\.(ts|tsx|mjs)$/.test(entry.name)) {
      const count = (await readFile(path, 'utf8')).trimEnd().split('\n').length;
      if (count > 300) {
        console.error(`${path}: ${count} lines`);
        failed = true;
      }
    }
  }
}
for (const folder of ['apps', 'packages', 'scripts']) await check(folder);
if (failed) process.exitCode = 1;
else console.log('All handwritten app files are within 300 lines.');
