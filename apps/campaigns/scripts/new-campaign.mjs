// Usage: pnpm --filter @dimensiondev/firefly-campaigns new <slug>
// Copies src/app/_starter to src/app/<slug> and points its imports at the new folder.
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const slug = process.argv[2];
if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug === 'api') {
    console.error('Usage: new <slug> (lowercase letters, digits and dashes, e.g. cs2-major-2027)');
    process.exit(1);
}

const appDir = resolve(import.meta.dirname, '../src/app');
const target = join(appDir, slug);
if (existsSync(target)) {
    console.error(`src/app/${slug} already exists`);
    process.exit(1);
}

cpSync(join(appDir, '_starter'), target, { recursive: true });
for (const entry of readdirSync(target, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.tsx?$/.test(entry.name)) continue;
    const file = join(entry.parentPath, entry.name);
    writeFileSync(file, readFileSync(file, 'utf8').replaceAll('_starter', slug));
}

console.log(`Created src/app/${slug}
  Dev:     http://localhost:3008/campaigns-iframe/${slug}
  Launch:  set the backend activity "${slug}" iframe field to /campaigns-iframe/${slug}`);
