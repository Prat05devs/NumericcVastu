/**
 * Prints the database migrations in prisma/migrations that this database has not finished, one per line.
 * The Hostinger build (scripts/hostinger-build.mjs) starts Prisma's migration program only when there are some.
 */
import {readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {prisma} from '../lib/db.js';

const folder = join(import.meta.dirname, '../../../../prisma/migrations');
const all = (await readdir(folder, {withFileTypes: true})).filter((d) => d.isDirectory()).map((d) => d.name).sort();
// A new database has no migrations table yet: everything is pending. Any other database error stops the build.
const [table] = await prisma.$queryRaw<{n: bigint}[]>`SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = '_prisma_migrations'`;
const done = table?.n ? await prisma.$queryRaw<{name: string}[]>`SELECT migration_name AS name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL` : [];
const applied = new Set(done.map((r) => r.name));
for (const name of all) if (!applied.has(name)) console.log(name);
await prisma.$disconnect();
