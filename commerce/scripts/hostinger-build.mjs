#!/usr/bin/env node
/**
 * Build step for Hostinger's managed Node.js apps (docs/runbooks/hostinger-deployment.md). Hostinger installs the
 * pnpm workspace from this folder, then runs `pnpm run build`; each app's BUILD_TARGET variable (api | web) picks
 * what to build. `build:api` / `build:web` pass the target explicitly; with no target, every package is built.
 * Hostinger's Express preset runs no build command, so `postinstall` also calls this with --postinstall: it builds
 * when BUILD_TARGET is set (Hostinger) and does nothing otherwise (local installs, CI).
 *
 *   api → prisma generate, build contracts + API, then (unless SKIP_MIGRATIONS=true) apply any new migrations, seed the base
 *         taxonomy (idempotent) and, when BOOTSTRAP_OWNER_EMAIL + STAFF_PASSWORD are set, create the owner if missing.
 *         Entry file: server.js (starts apps/api/dist/server.js)
 *   web → build contracts + the Next app (served in place from apps/web).
 *         Entry file: server.js (both targets)
 */
import {execFileSync, execSync} from 'node:child_process';
import {chmodSync, existsSync, readdirSync, realpathSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const postinstall = process.argv[2] === '--postinstall';
const target = (postinstall ? undefined : process.argv[2]) ?? process.env.BUILD_TARGET;
if (postinstall && !target) process.exit(0);
// Tools run from node_modules/.bin rather than through `pnpm`, which Hostinger's install step does not put on PATH.
const run = (tool, args, dir = '.') => {
  const cwd = join(root, dir);
  const bin = [join(cwd, 'node_modules/.bin', tool), join(root, 'node_modules/.bin', tool)].find((p) => existsSync(p));
  if (!bin) throw new Error(`${tool} is not installed (looked in ${dir}/node_modules/.bin and node_modules/.bin).`);
  console.log(`\n$ ${dir === '.' ? '' : `(${dir}) `}${tool} ${args}`);
  execSync(`"${bin}" ${args}`, {cwd, stdio: 'inherit', env: process.env});
};

// The API's own compiled scripts, run by Node itself: no other program has to be allowed to run on the host.
const script = (name, args = [], stdio = 'inherit') => {
  console.log(`\n$ (apps/api) node dist/scripts/${name}.js`);
  return execFileSync(process.execPath, [`dist/scripts/${name}.js`, ...args], {cwd: join(root, 'apps/api'), stdio, env: process.env});
};
/**
 * Prisma applies migrations with a separate program (schema-engine-*) that Hostinger has refused to run (EACCES), which
 * failed the whole deployment. So it is started only when a migration is waiting, after restoring its execute permission.
 */
const migrate = () => {
  const pending = script('pending-migrations', [], ['ignore', 'pipe', 'inherit']).toString().split('\n').filter(Boolean);
  if (!pending.length) return console.log('Database is up to date: no migrations to apply.');
  console.log(`Migrations to apply: ${pending.join(', ')}`);
  const engines = dirname(createRequire(realpathSync(join(root, 'node_modules/prisma/package.json'))).resolve('@prisma/engines/package.json'));
  for (const file of readdirSync(engines)) if (file.startsWith('schema-engine-')) chmodSync(join(engines, file), 0o755);
  run('prisma', 'migrate deploy');
};

if (target === 'api') {
  run('prisma', 'generate');
  run('tsc', '-p tsconfig.json', 'packages/contracts');
  run('tsc', '-p tsconfig.build.json', 'apps/api');
  if (process.env.SKIP_MIGRATIONS === 'true') {
    console.log('\nSKIP_MIGRATIONS=true: database left unchanged.');
  } else {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set; add it in hPanel → the API app → Environment variables.');
    migrate();
    script('seed');
    const {BOOTSTRAP_OWNER_EMAIL: email, BOOTSTRAP_OWNER_NAME: name = 'Owner', STAFF_PASSWORD: password} = process.env;
    if (email) {
      if (!password) throw new Error('BOOTSTRAP_OWNER_EMAIL is set but STAFF_PASSWORD is not.');
      script('create-staff', ['--if-missing', email, name, 'OWNER']);
    }
  }
} else if (target === 'web') {
  if (!process.env.API_INTERNAL_URL) throw new Error('API_INTERNAL_URL is not set; the /api/v1 proxy is fixed at build time.');
  run('tsc', '-p tsconfig.json', 'packages/contracts');
  run('next', 'build --webpack', 'apps/web'); // webpack: Hostinger's glibc cannot load native SWC, and Turbopack refuses the WASM fallback
  console.log('\nWeb build ready; server.js serves it from apps/web.');
} else if (!target) {
  execSync('pnpm run build:all', {cwd: root, stdio: 'inherit'});
} else {
  console.error(`Unknown BUILD_TARGET "${target}"; use api or web.`);
  process.exit(1);
}
